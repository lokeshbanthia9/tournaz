import { useState, useEffect, useRef } from 'react';
import { Swords, RefreshCw } from 'lucide-react';
import api from '../lib/api-client';
import {
  SingleEliminationViewer,
  type SEBracketData,
  type SEMatch,
} from '../components/tournament/SingleEliminationViewer';
import {
  DoubleEliminationViewer,
  type DEBracketData,
} from '../components/tournament/DoubleEliminationViewer';
import { cn } from '../lib/utils';

const MIN = 2;
const MAX = 128;

type BracketType = 'se' | 'de';

function clone<T>(b: T): T {
  return JSON.parse(JSON.stringify(b));
}

// ── SE result handler (extracted from MockSEDynamicPage) ───────────────────

function applySEResult(
  bracket: SEBracketData,
  matchId: string,
  winnerId: string,
  scores: [number | null, number | null],
  winType: string
): SEBracketData {
  const next = clone(bracket);
  let foundRI = -1, foundMI = -1;
  let foundMatch: SEMatch | null = null;
  for (let rI = 0; rI < next.rounds.length; rI++) {
    const mI = next.rounds[rI].matches.findIndex(m => m.matchId === matchId);
    if (mI !== -1) { foundRI = rI; foundMI = mI; foundMatch = next.rounds[rI].matches[mI]; break; }
  }
  if (!foundMatch) return next;

  const winner = foundMatch.participants.find(p => p?.id === winnerId) ?? null;
  const prevWinnerId = foundMatch.winner?.id ?? null;
  foundMatch.winner = winner;
  foundMatch.scores = scores;
  foundMatch.winType = winType;

  const nextRI = foundRI + 1;
  if (nextRI < next.rounds.length) {
    const nextMI = Math.floor(foundMI / 2);
    const slot = foundMI % 2 as 0 | 1;
    const nextMatch = next.rounds[nextRI].matches[nextMI];
    if (nextMatch && !nextMatch.winner) {
      nextMatch.participants[slot] = winner;
      if (nextMatch.sources) nextMatch.sources[slot] = null;
      if (prevWinnerId && prevWinnerId !== winnerId) {
        const other = nextMatch.participants[1 - slot];
        if (other?.id === prevWinnerId) nextMatch.participants[1 - slot] = null;
      }
    }
  }
  return next;
}

// ── DE result handler (extracted from MockDEDynamicPage) ───────────────────

function applyDEResult(
  bracket: DEBracketData,
  matchId: string,
  winnerId: string,
  scores: [number | null, number | null],
  winType: string
): DEBracketData {
  const next = clone(bracket);
  const wb = next.winnersBracket;
  const lb = next.losersBracket;
  const gfMatch = next.grandFinals[0].matches[0];

  type Section = 'wb' | 'lb' | 'gf';
  let section: Section = 'gf', rI = 0, mI = 0;
  let match = gfMatch;
  let found = false;

  outer: for (let r = 0; r < wb.length; r++) {
    for (let m = 0; m < wb[r].matches.length; m++) {
      if (wb[r].matches[m].matchId === matchId) {
        section = 'wb'; rI = r; mI = m; match = wb[r].matches[m]; found = true; break outer;
      }
    }
  }
  if (!found) {
    outer: for (let r = 0; r < lb.length; r++) {
      for (let m = 0; m < lb[r].matches.length; m++) {
        if (lb[r].matches[m].matchId === matchId) {
          section = 'lb'; rI = r; mI = m; match = lb[r].matches[m]; found = true; break outer;
        }
      }
    }
  }
  if (!found && gfMatch.matchId !== matchId) return next;

  const winner = match.participants.find(p => p?.id === winnerId) ?? null;
  const loser  = match.participants.find(p => p !== null && p?.id !== winnerId) ?? null;
  match.winner = winner;
  match.scores = scores;
  match.winType = winType;

  if (section === 'wb') {
    if (rI + 1 < wb.length) {
      const nm = wb[rI + 1].matches[Math.floor(mI / 2)];
      if (nm && !nm.winner) { nm.participants[mI % 2] = winner; if (nm.sources) nm.sources[mI % 2] = null; }
    } else {
      if (!gfMatch.winner) { gfMatch.participants[0] = winner; if (gfMatch.sources) gfMatch.sources[0] = null; }
    }
    if (loser) {
      if (rI === 0) {
        const nm = lb[0]?.matches[Math.floor(mI / 2)];
        if (nm && !nm.winner) { nm.participants[mI % 2] = loser; if (nm.sources) nm.sources[mI % 2] = null; }
      } else {
        const nm = lb[2 * rI - 1]?.matches[mI];
        if (nm && !nm.winner) { nm.participants[1] = loser; if (nm.sources) nm.sources[1] = null; }
      }
    }
  } else if (section === 'lb') {
    if (rI + 1 < lb.length) {
      if (rI % 2 === 0) {
        const nm = lb[rI + 1].matches[mI];
        if (nm && !nm.winner) { nm.participants[0] = winner; if (nm.sources) nm.sources[0] = null; }
      } else {
        const nm = lb[rI + 1].matches[Math.floor(mI / 2)];
        if (nm && !nm.winner) { nm.participants[mI % 2] = winner; if (nm.sources) nm.sources[mI % 2] = null; }
      }
    } else {
      if (!gfMatch.winner) { gfMatch.participants[1] = winner; if (gfMatch.sources) gfMatch.sources[1] = null; }
    }
  }
  return next;
}

// ── Page ───────────────────────────────────────────────────────────────────

export function MockPage() {
  const [type, setType] = useState<BracketType>('se');

  // Shared input state — persists across tab switches
  const [input, setInput]       = useState('16');
  const [inputError, setInputError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Per-type bracket state
  const [seBracket, setSeBracket] = useState<SEBracketData | null>(null);
  const [deBracket, setDeBracket] = useState<DEBracketData | null>(null);
  const [activeTeams, setActiveTeams] = useState<number | null>(null);
  const [loading, setLoading]     = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchBracket = (n: number, t: BracketType = type) => {
    setLoading(true);
    setFetchError(null);
    setSeBracket(null);
    setDeBracket(null);
    setActiveTeams(n);
    api
      .get(`/tournaments/mock/${t}?teams=${n}`)
      .then(res => {
        if (t === 'se') setSeBracket(clone(res.data.data.bracket));
        else            setDeBracket(clone(res.data.data.bracket));
      })
      .catch(() => setFetchError('Failed to load bracket'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchBracket(16, 'se'); }, []);

  const handleGenerate = () => {
    const n = parseInt(input, 10);
    if (isNaN(n) || n < MIN || n > MAX) {
      setInputError(`Enter a number between ${MIN} and ${MAX}`);
      inputRef.current?.focus();
      return;
    }
    setInputError(null);
    fetchBracket(n);
  };

  const handleTypeSwitch = (t: BracketType) => {
    if (t === type) return;
    setType(t);
    setFetchError(null);
    // Fetch new type with the same team count (or 16 if none yet)
    const n = activeTeams ?? 16;
    setInput(String(n));
    fetchBracket(n, t);
  };

  const bracketSize = activeTeams != null
    ? Math.pow(2, Math.ceil(Math.log2(Math.max(activeTeams, 2))))
    : null;
  const byes = bracketSize != null && activeTeams != null ? bracketSize - activeTeams : 0;

  const isSE = type === 'se';
  const accentColor = isSE ? '#2563eb' : '#9333ea';

  return (
    <div className='p-6 max-w-none'>

      {/* ── Header ── */}
      <div className='mb-6'>
        <div className='flex items-center gap-3 mb-3 flex-wrap'>
          <Swords size={26} style={{ color: accentColor }} className='shrink-0' />
          <h1 className='text-3xl font-black uppercase tracking-widest'>Mock Bracket</h1>
          <span
            className='px-3 py-1 border-2 border-black text-white text-xs font-black uppercase tracking-widest'
            style={{ backgroundColor: accentColor }}>
            DYNAMIC GENERATOR
          </span>
        </div>

        {/* Type toggle */}
        <div className='flex gap-0 mb-3 w-fit'>
          {(['se', 'de'] as BracketType[]).map(t => (
            <button
              key={t}
              onClick={() => handleTypeSwitch(t)}
              className={cn(
                'px-5 py-2 text-sm font-black uppercase tracking-widest border-2 border-black transition-colors',
                type === t
                  ? 'text-white'
                  : 'bg-background hover:bg-foreground/8'
              )}
              style={type === t ? { backgroundColor: accentColor } : undefined}>
              {t === 'se' ? 'Single Elim' : 'Double Elim'}
            </button>
          ))}
        </div>

        <p className='text-muted-foreground text-sm max-w-2xl'>
          {isSE
            ? 'Enter the number of teams to generate a randomly seeded single-elimination bracket. Round 1 shows actual matchups — remaining rounds display sources. Byes are distributed evenly using standard seeding.'
            : 'Enter the number of teams to generate a randomly seeded double-elimination bracket. Winners Round 1 shows actual matchups — all other rounds display sources. Byes are distributed using standard seeding.'}
        </p>

        {!isSE && (
          <div className='mt-2 flex flex-wrap gap-4 text-xs font-semibold'>
            <span className='flex items-center gap-1.5'><span className='w-3 h-3 rounded-full bg-[#2563eb]' />Winners Bracket</span>
            <span className='flex items-center gap-1.5'><span className='w-3 h-3 rounded-full bg-[#dc2626]' />Losers Bracket</span>
            <span className='flex items-center gap-1.5'><span className='w-3 h-3 rounded-full bg-[#9333ea]' />Grand Final</span>
          </div>
        )}
      </div>

      {/* ── Controls ── */}
      <div className='mb-8'>
        <div className='flex items-start gap-3 flex-wrap'>
          <div className='flex flex-col gap-1'>
            <div className='flex items-center gap-2'>
              <input
                ref={inputRef}
                type='number' min={MIN} max={MAX} value={input}
                onChange={e => { setInput(e.target.value); setInputError(null); }}
                onKeyDown={e => e.key === 'Enter' && handleGenerate()}
                className='w-24 px-3 py-2.5 border-2 border-black bg-background font-black text-center text-lg focus:outline-none focus:ring-2 focus:ring-black'
                placeholder='16'
              />
              <button
                onClick={handleGenerate}
                disabled={loading}
                className='flex items-center gap-2 px-5 py-2.5 border-2 border-black bg-primary text-primary-foreground font-black uppercase tracking-widest hover:opacity-90 active:translate-y-px disabled:opacity-50 transition-opacity'>
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                Generate
              </button>
            </div>
            {inputError && <p className='text-xs font-semibold text-red-600 dark:text-red-400'>{inputError}</p>}
            <p className='text-xs text-muted-foreground'>Min {MIN} · Max {MAX} teams</p>
          </div>

          {activeTeams != null && !loading && (
            <div className='flex items-center gap-3 px-4 py-2.5 border-2 border-black bg-background self-start'>
              <div className='text-center'>
                <p className='text-[10px] font-black uppercase tracking-widest text-muted-foreground'>Teams</p>
                <p className='text-xl font-black leading-none'>{activeTeams}</p>
              </div>
              <div className='w-px h-8 bg-border' />
              <div className='text-center'>
                <p className='text-[10px] font-black uppercase tracking-widest text-muted-foreground'>Bracket Size</p>
                <p className='text-xl font-black leading-none'>{bracketSize}</p>
              </div>
              {byes > 0 && (
                <>
                  <div className='w-px h-8 bg-border' />
                  <div className='text-center'>
                    <p className='text-[10px] font-black uppercase tracking-widest text-muted-foreground'>
                      {isSE ? 'Byes (R1)' : 'Byes (WR1)'}
                    </p>
                    <p className='text-xl font-black leading-none'>{byes}</p>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {loading && (
        <div className='flex items-center justify-center h-48 text-muted-foreground font-semibold'>
          Generating bracket…
        </div>
      )}

      {fetchError && (
        <div className='p-4 border-2 border-black bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 font-semibold'>
          {fetchError}
        </div>
      )}

      {isSE && seBracket && (
        <SingleEliminationViewer
          bracket={seBracket}
          canManage={true}
          onReportResult={(matchId, winnerId, scores, winType) =>
            setSeBracket(applySEResult(seBracket, matchId, winnerId, scores, winType))
          }
        />
      )}

      {!isSE && deBracket && (
        <DoubleEliminationViewer
          bracket={deBracket}
          canManage={true}
          onReportResult={(matchId, winnerId, scores, winType) =>
            setDeBracket(applyDEResult(deBracket, matchId, winnerId, scores, winType))
          }
        />
      )}
    </div>
  );
}
