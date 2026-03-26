import { useState, useEffect, useRef } from 'react';
import { Swords, RefreshCw } from 'lucide-react';
import api from '../lib/api-client';
import {
  DoubleEliminationViewer,
  type DEBracketData,
} from '../components/tournament/DoubleEliminationViewer';

const MIN = 2;
const MAX = 128;

function cloneBracket(b: DEBracketData): DEBracketData {
  return JSON.parse(JSON.stringify(b));
}

export function MockDEDynamicPage() {
  const [input, setInput]           = useState('16');
  const [inputError, setInputError] = useState<string | null>(null);
  const [bracket, setBracket]       = useState<DEBracketData | null>(null);
  const [activeTeams, setActiveTeams] = useState<number | null>(null);
  const [loading, setLoading]       = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const fetchBracket = (n: number) => {
    setLoading(true);
    setFetchError(null);
    setBracket(null);
    setActiveTeams(n);
    api
      .get(`/tournaments/mock/de?teams=${n}`)
      .then(res => setBracket(cloneBracket(res.data.data.bracket)))
      .catch(() => setFetchError('Failed to load bracket'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchBracket(16); }, []);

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

  const handleReportResult = (
    matchId: string,
    winnerId: string,
    scores: [number | null, number | null],
    winType: string
  ) => {
    if (!bracket) return;
    const next = cloneBracket(bracket);
    const wb = next.winnersBracket;
    const lb = next.losersBracket;
    const gfMatch = next.grandFinals[0].matches[0];

    // Locate match across all sections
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
    if (!found && gfMatch.matchId !== matchId) return;

    const winner = match.participants.find(p => p?.id === winnerId) ?? null;
    const loser  = match.participants.find(p => p !== null && p?.id !== winnerId) ?? null;

    match.winner  = winner;
    match.scores  = scores;
    match.winType = winType;

    if (section === 'wb') {
      // Winner → next WB match or GF slot 0
      if (rI + 1 < wb.length) {
        const nm = wb[rI + 1].matches[Math.floor(mI / 2)];
        if (nm && !nm.winner) {
          nm.participants[mI % 2] = winner;
          if (nm.sources) nm.sources[mI % 2] = null;
        }
      } else {
        if (!gfMatch.winner) {
          gfMatch.participants[0] = winner;
          if (gfMatch.sources) gfMatch.sources[0] = null;
        }
      }
      // Loser → LB
      if (loser) {
        if (rI === 0) {
          // WB R1 losers pair into LB R0
          const nm = lb[0]?.matches[Math.floor(mI / 2)];
          if (nm && !nm.winner) {
            nm.participants[mI % 2] = loser;
            if (nm.sources) nm.sources[mI % 2] = null;
          }
        } else {
          // WB R(rI+1) losers → LB feed round R(2*rI - 1), slot 1
          const lbRound = 2 * rI - 1;
          const nm = lb[lbRound]?.matches[mI];
          if (nm && !nm.winner) {
            nm.participants[1] = loser;
            if (nm.sources) nm.sources[1] = null;
          }
        }
      }
    } else if (section === 'lb') {
      // Winner → next LB match or GF slot 1
      if (rI + 1 < lb.length) {
        if (rI % 2 === 0) {
          // Consolidation → Feed: 1-to-1, LB survivor goes to slot 0
          const nm = lb[rI + 1].matches[mI];
          if (nm && !nm.winner) {
            nm.participants[0] = winner;
            if (nm.sources) nm.sources[0] = null;
          }
        } else {
          // Feed → Consolidation: pair up
          const nm = lb[rI + 1].matches[Math.floor(mI / 2)];
          if (nm && !nm.winner) {
            nm.participants[mI % 2] = winner;
            if (nm.sources) nm.sources[mI % 2] = null;
          }
        }
      } else {
        if (!gfMatch.winner) {
          gfMatch.participants[1] = winner;
          if (gfMatch.sources) gfMatch.sources[1] = null;
        }
      }
    }
    // GF: no propagation

    setBracket(next);
  };

  const bracketSize = activeTeams != null
    ? Math.pow(2, Math.ceil(Math.log2(Math.max(activeTeams, 2))))
    : null;
  const byes = bracketSize != null && activeTeams != null ? bracketSize - activeTeams : 0;

  return (
    <div className='p-6 max-w-none'>
      <div className='mb-6'>
        <div className='flex items-center gap-3 mb-2 flex-wrap'>
          <Swords size={26} className='text-[#9333ea] shrink-0' />
          <h1 className='text-3xl font-black uppercase tracking-widest'>Double Elimination</h1>
          <span className='px-3 py-1 border-2 border-black bg-[#9333ea] text-white text-xs font-black uppercase tracking-widest'>
            DYNAMIC GENERATOR
          </span>
        </div>
        <p className='text-muted-foreground text-sm max-w-2xl'>
          Enter the number of teams to generate a randomly seeded double-elimination bracket.
          Winners Round 1 shows the actual matchups — all other rounds display sources.
          Byes are distributed using standard seeding.
        </p>
        <div className='mt-3 flex flex-wrap gap-4 text-xs font-semibold'>
          <span className='flex items-center gap-1.5'><span className='w-3 h-3 rounded-full bg-[#2563eb]' />Winners Bracket</span>
          <span className='flex items-center gap-1.5'><span className='w-3 h-3 rounded-full bg-[#dc2626]' />Losers Bracket</span>
          <span className='flex items-center gap-1.5'><span className='w-3 h-3 rounded-full bg-[#9333ea]' />Grand Final</span>
        </div>
      </div>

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
              <button onClick={handleGenerate} disabled={loading}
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
                    <p className='text-[10px] font-black uppercase tracking-widest text-muted-foreground'>Byes (WR1)</p>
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

      {bracket && (
        <DoubleEliminationViewer
          bracket={bracket}
          canManage={true}
          onReportResult={handleReportResult}
        />
      )}
    </div>
  );
}
