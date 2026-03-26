import { useState } from 'react';
import { Play, FlaskConical, ChevronDown, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import apiClient from '../lib/api-client';

// ── Types ────────────────────────────────────────────────────────────────────

type BracketType = 'single_elimination' | 'double_elimination';
type ProbDist = 'linear' | 'logistic' | 'exponential' | 'normal' | 'fixed';

interface SimConfig {
  numTeams: number | '';
  bracketType: BracketType;
  numSimulations: number | '';
  probDistribution: ProbDist;
  logisticK: number | '';
  exponentialLambda: number | '';
  normalSigma: number | '';
  fixedUpsetChance: number | '';
}

interface TeamStrength {
  name: string;
  value: number;
}

interface SimResult {
  team: string;
  strength: number;
  probabilities: Record<string, number>;
}

interface SimResponse {
  standings: string[];
  results: SimResult[];
  simulations: number;
}

// ── Constants ────────────────────────────────────────────────────────────────

const BRACKET_OPTIONS: { value: BracketType; label: string }[] = [
  { value: 'single_elimination', label: 'Single Elimination' },
  { value: 'double_elimination', label: 'Double Elimination' },
];

const DIST_OPTIONS: { value: ProbDist; label: string; desc: string }[] = [
  {
    value: 'linear',
    label: 'Linear',
    desc: 'P(A) = sA / (sA + sB) — win chance scales directly with strength, no parameters',
  },
  {
    value: 'logistic',
    label: 'Logistic',
    desc: 'P(A) = 1 / (1 + 10^((sB−sA)/k)) — ELO-style curve, tunable via Upset Factor k',
  },
  {
    value: 'exponential',
    label: 'Exponential',
    desc: 'P(A) = e^(λ·sA) / (e^(λ·sA) + e^(λ·sB)) — softmax scaling, tunable via Competitive Intensity λ',
  },
  {
    value: 'normal',
    label: 'Normal',
    desc: 'P(A) = Φ((sA−sB)/σ) — probit model using the normal CDF, tunable via Performance Variability σ',
  },
  {
    value: 'fixed',
    label: 'Fixed',
    desc: 'Stronger team always wins except when an upset fires — base upset % set by you, slightly reduced for larger skill gaps',
  },
];

const TEAM_COUNT_PRESETS = [4, 8, 16, 32];

const DIST_COLORS: Record<ProbDist, string> = {
  linear:      '#2563eb',
  logistic:    '#9333ea',
  exponential: '#ea580c',
  normal:      '#16a34a',
  fixed:       '#dc2626',
};

function clamp(v: number, min: number, max: number) {
  return Math.min(Math.max(v, min), max);
}

// ── Reusable distribution parameter block ────────────────────────────────────

interface DistParamProps {
  label: string;
  formula: string;
  recommended: string;
  min: number;
  max: number;
  step: number;
  defaultVal: number;
  value: number | '';
  leftNote: string;
  rightNote: string;
  desc: string;
  onChange: (v: number | '') => void;
}

function DistParam({ label, formula, recommended, min, max, step, defaultVal, value, leftNote, rightNote, desc, onChange }: DistParamProps) {
  const numVal = typeof value === 'number' ? value : defaultVal;
  return (
    <div className='space-y-2 md:col-span-2'>
      <div className='flex items-baseline gap-3 flex-wrap'>
        <label className='text-xs font-bold tracking-widest'>{label}</label>
        <code className='text-xs text-muted-foreground font-mono'>{formula}</code>
        <span className='text-xs text-muted-foreground ml-auto'>Recommended: {recommended}</span>
      </div>
      <div className='flex gap-4 items-start'>
        <div className='flex-1 flex flex-col gap-1 pt-1'>
          <input
            type='range'
            min={min}
            max={max}
            step={step}
            value={numVal}
            onChange={e => onChange(parseFloat(e.target.value))}
            className='w-full cursor-pointer accent-primary'
          />
          <div className='flex justify-between text-[11px] font-bold text-muted-foreground select-none'>
            <span>{min}</span>
            <span className='text-muted-foreground/60 text-[10px]'>← {leftNote} · {rightNote} →</span>
            <span>{max}</span>
          </div>
        </div>
        <input
          type='number'
          min={min}
          max={max}
          step={step}
          value={value === '' ? '' : value}
          onChange={e => {
            const v = e.target.value;
            if (v === '') { onChange(''); return; }
            const n = parseFloat(v);
            if (!isNaN(n)) onChange(Math.min(max, Math.max(min, n)));
          }}
          className='w-20 px-2 py-1 text-sm font-bold text-right bg-background neo-border focus:outline-none'
        />
      </div>
      <p className='text-xs text-muted-foreground'>{desc}</p>
    </div>
  );
}

// ── Probability cell heat colour ─────────────────────────────────────────────

function cellStyle(prob: number, accentColor: string): React.CSSProperties {
  if (prob <= 0.005) return {};
  const mix = Math.round(prob * 70 + 5);
  return { backgroundColor: `color-mix(in srgb, ${accentColor} ${mix}%, transparent)` };
}

// ── Page ─────────────────────────────────────────────────────────────────────

export function TournamentSimPage() {
  const [config, setConfig] = useState<SimConfig>({
    numTeams: 8,
    bracketType: 'single_elimination',
    numSimulations: 1000,
    probDistribution: 'logistic',
    logisticK: 5,
    exponentialLambda: 0.5,
    normalSigma: 2,
    fixedUpsetChance: 20,
  });

  const [teams, setTeams] = useState<TeamStrength[]>(() =>
    Array.from({ length: 8 }, (_, i) => ({ name: `Team ${i + 1}`, value: 5 }))
  );

  const [simData, setSimData] = useState<SimResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Handlers ───────────────────────────────────────────────────────────────

  function handleNumTeams(raw: string) {
    if (raw === '') { setConfig(c => ({ ...c, numTeams: '' })); return; }
    const parsed = parseInt(raw, 10);
    if (isNaN(parsed) || parsed < 2) return;
    const n = clamp(parsed, 2, 64);
    setConfig(c => ({ ...c, numTeams: n }));
    setTeams(prev =>
      Array.from({ length: n }, (_, i) => prev[i] ?? { name: `Team ${i + 1}`, value: 5 })
    );
    setSimData(null);
  }

  function handlePresetTeams(n: number) {
    setConfig(c => ({ ...c, numTeams: n }));
    setTeams(prev =>
      Array.from({ length: n }, (_, i) => prev[i] ?? { name: `Team ${i + 1}`, value: 5 })
    );
    setSimData(null);
  }

  function setTeamValue(index: number, raw: string) {
    const parsed = parseFloat(raw);
    setTeams(prev =>
      prev.map((t, i) => {
        if (i !== index) return t;
        if (raw === '' || raw === '.') return { ...t, value: 0 };
        if (isNaN(parsed)) return t;
        return { ...t, value: clamp(parsed, 0, 10) };
      })
    );
    setSimData(null);
  }

  function setTeamSlider(index: number, raw: string) {
    const v = clamp(Math.round(parseFloat(raw) * 100) / 100, 0, 10);
    setTeams(prev => prev.map((t, i) => (i === index ? { ...t, value: v } : t)));
    setSimData(null);
  }

  async function handleRun() {
    setLoading(true);
    setError(null);
    setSimData(null);
    try {
      const res = await apiClient.post('/tournaments/sim', {
        bracketType: config.bracketType,
        numSimulations: config.numSimulations,
        probDistribution: config.probDistribution,
        logisticK: config.logisticK,
        exponentialLambda: config.exponentialLambda,
        normalSigma: config.normalSigma,
        fixedUpsetChance: config.fixedUpsetChance,
        teams,
      });
      setSimData(res.data);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        'Simulation failed.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  const showTeamList = typeof config.numTeams === 'number' && config.numTeams >= 2;
  const selectedDist = DIST_OPTIONS.find(d => d.value === config.probDistribution)!;
  const accentColor = DIST_COLORS[config.probDistribution];

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className='max-w-5xl mx-auto p-6 space-y-8'>

      {/* ── Header ── */}
      <div className='mb-6'>
        <div className='flex items-center gap-3 mb-3 flex-wrap'>
          <FlaskConical size={26} style={{ color: accentColor }} className='shrink-0' />
          <h1 className='text-3xl font-black uppercase tracking-widest'>Tournament Simulator</h1>
          <span
            className='px-3 py-1 border-2 border-black text-white text-xs font-black uppercase tracking-widest'
            style={{ backgroundColor: accentColor }}>
            {selectedDist.label}
          </span>
        </div>
        <p className='text-muted-foreground text-sm max-w-2xl'>
          Monte Carlo bracket simulation — run thousands of tournaments instantly
        </p>
      </div>

      {/* ── Config Card ── */}
      <div className='neo-card p-6 space-y-6'>
        <h2 className='text-sm font-bold tracking-widest text-muted-foreground'>CONFIGURATION</h2>

        <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>

          {/* Number of Teams */}
          <div className='space-y-2'>
            <label className='text-xs font-bold tracking-widest'>NUMBER OF TEAMS</label>
            <div className='flex gap-2 flex-wrap'>
              {TEAM_COUNT_PRESETS.map(n => (
                <button
                  key={n}
                  onClick={() => handlePresetTeams(n)}
                  className={cn(
                    'px-3 py-1.5 text-sm font-bold neo-border transition-colors',
                    config.numTeams === n
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background hover:bg-muted'
                  )}>
                  {n}
                </button>
              ))}
              <input
                type='number'
                min={2}
                max={64}
                placeholder='Custom'
                value={config.numTeams === '' ? '' : String(config.numTeams)}
                onChange={e => handleNumTeams(e.target.value)}
                className='w-24 px-3 py-1.5 text-sm font-bold bg-background neo-border focus:outline-none'
              />
            </div>
          </div>

          {/* Bracket Type */}
          <div className='space-y-2'>
            <label className='text-xs font-bold tracking-widest'>BRACKET TYPE</label>
            <div className='flex gap-2'>
              {BRACKET_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => { setConfig(c => ({ ...c, bracketType: opt.value })); setSimData(null); }}
                  className={cn(
                    'flex-1 px-3 py-2 text-sm font-bold text-center neo-border transition-colors',
                    config.bracketType === opt.value
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background hover:bg-muted'
                  )}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Number of Simulations */}
          <div className='space-y-2'>
            <label className='text-xs font-bold tracking-widest'>NUMBER OF SIMULATIONS</label>
            <input
              type='number'
              min={1}
              max={100000}
              value={config.numSimulations === '' ? '' : String(config.numSimulations)}
              onChange={e => {
                const v = e.target.value;
                if (v === '') { setConfig(c => ({ ...c, numSimulations: '' })); return; }
                const n = parseInt(v, 10);
                if (!isNaN(n) && n >= 1) setConfig(c => ({ ...c, numSimulations: Math.min(n, 1000000) }));
              }}
              className='w-full px-3 py-2 text-sm font-bold bg-background neo-border focus:outline-none'
            />
            <p className='text-xs text-muted-foreground'>Max 1,000,000 simulations</p>
          </div>

          {/* Probability Distribution */}
          <div className='space-y-2'>
            <label className='text-xs font-bold tracking-widest'>PROBABILITY DISTRIBUTION</label>
            <div className='relative'>
              <select
                value={config.probDistribution}
                onChange={e => {
                  setConfig(c => ({ ...c, probDistribution: e.target.value as ProbDist }));
                  setSimData(null);
                }}
                className='w-full appearance-none px-3 py-2 pr-8 text-sm font-bold bg-background neo-border focus:outline-none cursor-pointer'>
                {DIST_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <ChevronDown className='pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
            </div>
            <p className='text-xs text-muted-foreground'>{selectedDist.desc}</p>
          </div>

          {/* Distribution parameter — shown only for parameterised distributions */}
          {config.probDistribution === 'logistic' && (
            <DistParam
              label='UPSET FACTOR  k'
              formula='P(A) = 1 / (1 + 10^((sB−sA) / k))'
              recommended='2 – 8'
              min={0.5} max={20} step={0.5} defaultVal={5}
              value={config.logisticK}
              leftNote='favourites dominate'
              rightNote='more upsets'
              desc='How decisive the skill gap is per match. Low k (2–3): favourites almost always win. High k (8+): upsets are common even against far weaker opponents.'
              onChange={v => { setConfig(c => ({ ...c, logisticK: v })); setSimData(null); }}
            />
          )}
          {config.probDistribution === 'exponential' && (
            <DistParam
              label='COMPETITIVE INTENSITY  λ'
              formula='P(A) = e^(λ·sA) / (e^(λ·sA) + e^(λ·sB))'
              recommended='0.3 – 1'
              min={0.1} max={2} step={0.05} defaultVal={0.5}
              value={config.exponentialLambda}
              leftNote='near 50/50'
              rightNote='skill dominates'
              desc="How sharply each extra point of strength multiplies a team's winning chances. Low λ (0.1–0.2): differences barely matter. High λ (1+): top-rated teams overwhelm opponents."
              onChange={v => { setConfig(c => ({ ...c, exponentialLambda: v })); setSimData(null); }}
            />
          )}
          {config.probDistribution === 'normal' && (
            <DistParam
              label='PERFORMANCE VARIABILITY  σ'
              formula='P(A) = Φ((sA − sB) / σ)'
              recommended='1 – 3'
              min={0.5} max={5} step={0.1} defaultVal={2}
              value={config.normalSigma}
              leftNote='predictable'
              rightNote='more variance'
              desc='How much random day-to-day form affects the result. Low σ (0.5–1): skill usually decides. High σ (4–5): even a heavy favourite can have a bad day and lose.'
              onChange={v => { setConfig(c => ({ ...c, normalSigma: v })); setSimData(null); }}
            />
          )}
          {config.probDistribution === 'fixed' && (
            <DistParam
              label='UPSET CHANCE  u'
              formula='P(upset) = u · (1 − 0.4 · |sA−sB| / 10)'
              recommended='10% – 35%'
              min={0} max={50} step={1} defaultVal={20}
              value={config.fixedUpsetChance}
              leftNote='almost no upsets'
              rightNote='very chaotic'
              desc='Base probability that the weaker team wins any given match. Slightly decreases when the skill gap is large (up to 40% lower at a 10-point gap), but stays close to the value you set.'
              onChange={v => { setConfig(c => ({ ...c, fixedUpsetChance: v })); setSimData(null); }}
            />
          )}
        </div>
      </div>

      {/* ── Team Strength Ratings ── */}
      {showTeamList && (
        <div className='neo-card p-6 space-y-4'>
          <h2 className='text-sm font-bold tracking-widest text-muted-foreground'>
            TEAM STRENGTH RATINGS
          </h2>

          {/* Column headers */}
          <div className='grid grid-cols-[160px_1fr_96px] gap-4 items-center'>
            <span className='text-xs font-bold tracking-widest text-muted-foreground'>TEAM</span>
            <span className='text-xs font-bold tracking-widest text-muted-foreground'>STRENGTH (0 – 10)</span>
            <span className='text-xs font-bold tracking-widest text-muted-foreground text-right'>VALUE</span>
          </div>

          <div className='space-y-5'>
            {teams.map((team, i) => (
              <div key={i} className='grid grid-cols-[160px_1fr_96px] gap-4 items-start'>
                <input
                  type='text'
                  value={team.name}
                  onChange={e => {
                    const val = e.target.value;
                    setTeams(prev => prev.map((t, idx) => idx === i ? { ...t, name: val } : t));
                  }}
                  onBlur={e => {
                    if (!e.target.value.trim())
                      setTeams(prev => prev.map((t, idx) => idx === i ? { ...t, name: `Team ${i + 1}` } : t));
                  }}
                  className='text-sm font-bold bg-transparent border-b-2 border-transparent hover:border-foreground/30 focus:border-foreground focus:outline-none px-0 py-0.5 w-full truncate transition-colors'
                />

                <div className='flex flex-col gap-1 pt-1'>
                  <input
                    type='range'
                    min={0}
                    max={10}
                    step={0.01}
                    value={team.value}
                    onChange={e => setTeamSlider(i, e.target.value)}
                    className='w-full cursor-pointer accent-primary'
                  />
                  <div className='flex justify-between'>
                    {Array.from({ length: 11 }, (_, t) => (
                      <span
                        key={t}
                        className='text-[11px] font-bold w-0 flex justify-center select-none text-muted-foreground'>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <input
                  type='number'
                  min={0}
                  max={10}
                  step={0.01}
                  value={team.value}
                  onChange={e => setTeamValue(i, e.target.value)}
                  className='w-full px-2 py-1 text-sm font-bold text-right bg-background neo-border focus:outline-none'
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Run Button ── */}
      {showTeamList && (
        <div className='flex justify-end'>
          <button
            onClick={handleRun}
            disabled={loading}
            className='flex items-center gap-2 px-8 py-3 border-2 border-black text-white font-black uppercase tracking-widest text-base hover:opacity-90 active:translate-y-px disabled:opacity-50 transition-opacity'
            style={{ backgroundColor: accentColor }}>
            {loading ? (
              <><Loader2 className='h-5 w-5 animate-spin' />SIMULATING…</>
            ) : (
              <><Play className='h-5 w-5' />RUN SIMULATION</>
            )}
          </button>
        </div>
      )}

      {/* ── Error ── */}
      {error && (
        <div className='neo-card p-4 border-red-500 text-red-600 text-sm font-bold'>
          {error}
        </div>
      )}

      {/* ── Results Table ── */}
      {simData && (
        <div className='neo-card p-6 space-y-4'>
          <div className='flex items-center justify-between'>
            <h2 className='text-sm font-bold tracking-widest text-muted-foreground'>
              SIMULATION RESULTS
            </h2>
            <span
              className='text-xs font-bold text-white px-2 py-1 border-2 border-black'
              style={{ backgroundColor: accentColor }}>
              {simData.simulations.toLocaleString()} sims ·{' '}
              {config.bracketType === 'single_elimination' ? 'Single Elim' : 'Double Elim'} ·{' '}
              {selectedDist.label}
            </span>
          </div>

          <div className='overflow-x-auto'>
            <table className='w-full text-sm border-collapse'>
              <thead>
                <tr>
                  <th className='text-left text-xs font-bold tracking-widest text-muted-foreground pb-3 pr-4 whitespace-nowrap'>
                    TEAM
                  </th>
                  <th className='text-right text-xs font-bold tracking-widest text-muted-foreground pb-3 px-3 whitespace-nowrap'>
                    STR
                  </th>
                  {simData.standings.map(s => (
                    <th
                      key={s}
                      className='text-center text-xs font-bold tracking-widest text-muted-foreground pb-3 px-2 whitespace-nowrap'>
                      {s.toUpperCase()}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className='divide-y divide-border'>
                {simData.results.map((row, ri) => (
                  <tr key={ri} className='hover:bg-muted/30 transition-colors'>
                    <td className='py-2 pr-4 font-bold whitespace-nowrap'>{row.team}</td>
                    <td className='py-2 px-3 text-right text-muted-foreground font-mono text-xs'>
                      {row.strength.toFixed(2)}
                    </td>
                    {simData.standings.map(s => {
                      const prob = row.probabilities[s] ?? 0;
                      const pct = (prob * 100).toFixed(1);
                      return (
                        <td
                          key={s}
                          className='py-2 px-2 text-center font-mono text-xs font-bold'
                          style={cellStyle(prob, accentColor)}>
                          {prob > 0.0005 ? `${pct}%` : <span className='text-muted-foreground/40'>—</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className='text-xs text-muted-foreground'>
            Teams sorted by strength (descending). Rows sum to 100%.
            Cell shade intensity indicates probability.
          </p>
        </div>
      )}
    </div>
  );
}
