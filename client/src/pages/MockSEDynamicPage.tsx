import { useState, useEffect, useRef } from 'react';
import { Swords, RefreshCw } from 'lucide-react';
import api from '../lib/api-client';
import {
  SingleEliminationViewer,
  type SEBracketData,
  type SEMatch,
} from '../components/tournament/SingleEliminationViewer';

const MIN = 2;
const MAX = 128;

/** Deep-clone bracket data so we can mutate it locally */
function cloneBracket(b: SEBracketData): SEBracketData {
  return JSON.parse(JSON.stringify(b));
}

export function MockSEDynamicPage() {
  const [input, setInput]           = useState('16');
  const [inputError, setInputError] = useState<string | null>(null);
  const [bracket, setBracket]       = useState<SEBracketData | null>(null);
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
      .get(`/tournaments/mock/se?teams=${n}`)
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

    // Find the match and its position
    let foundRI = -1, foundMI = -1;
    let foundMatch: SEMatch | null = null;
    for (let rI = 0; rI < next.rounds.length; rI++) {
      const mI = next.rounds[rI].matches.findIndex(m => m.matchId === matchId);
      if (mI !== -1) { foundRI = rI; foundMI = mI; foundMatch = next.rounds[rI].matches[mI]; break; }
    }
    if (!foundMatch) return;

    const winner = foundMatch.participants.find(p => p?.id === winnerId) ?? null;
    const prevWinnerId = foundMatch.winner?.id ?? null;

    // Update the match
    foundMatch.winner = winner;
    foundMatch.scores = scores;
    foundMatch.winType = winType;

    // Propagate winner into next round's participant slot
    const nextRI = foundRI + 1;
    if (nextRI < next.rounds.length) {
      const nextMI = Math.floor(foundMI / 2);
      const slot   = foundMI % 2 as 0 | 1;
      const nextMatch = next.rounds[nextRI].matches[nextMI];
      if (nextMatch) {
        // Only update if next match has no result yet (editable guard)
        if (!nextMatch.winner) {
          nextMatch.participants[slot] = winner;
          // Clear source label for this slot
          if (nextMatch.sources) nextMatch.sources[slot] = null;

          // If winner changed during edit, also clear any downstream propagation
          // (next match has no winner so it's safe — just ensure old participant is gone)
          if (prevWinnerId && prevWinnerId !== winnerId) {
            // If the old winner was already placed as a participant in a further round,
            // we only need to clear within this next match (it can't have advanced further
            // since we enforce locking when the next match has a result)
            const otherParticipant = nextMatch.participants[1 - slot];
            if (otherParticipant?.id === prevWinnerId) {
              nextMatch.participants[1 - slot] = null;
            }
          }
        }
      }
    }

    setBracket(next);
  };

  const bracketSize = activeTeams != null
    ? Math.pow(2, Math.ceil(Math.log2(Math.max(activeTeams, 2))))
    : null;
  const byes = bracketSize != null && activeTeams != null ? bracketSize - activeTeams : 0;

  return (
    <div className='p-6 max-w-none'>
      {/* Header */}
      <div className='mb-6'>
        <div className='flex items-center gap-3 mb-2 flex-wrap'>
          <Swords size={26} className='text-[#2563eb] shrink-0' />
          <h1 className='text-3xl font-black uppercase tracking-widest'>Single Elimination</h1>
          <span className='px-3 py-1 border-2 border-black bg-[#2563eb] text-white text-xs font-black uppercase tracking-widest'>
            DYNAMIC GENERATOR
          </span>
        </div>
        <p className='text-muted-foreground text-sm max-w-2xl'>
          Enter the number of teams to generate a randomly seeded single-elimination bracket.
          Round 1 shows the actual matchups — remaining rounds display sources.
          Byes are distributed evenly using standard seeding so no team receives two consecutive byes.
        </p>
      </div>

      {/* Team count input */}
      <div className='mb-8'>
        <div className='flex items-start gap-3 flex-wrap'>
          <div className='flex flex-col gap-1'>
            <div className='flex items-center gap-2'>
              <input
                ref={inputRef}
                type='number'
                min={MIN}
                max={MAX}
                value={input}
                onChange={e => { setInput(e.target.value); setInputError(null); }}
                onKeyDown={e => e.key === 'Enter' && handleGenerate()}
                className='w-24 px-3 py-2.5 border-2 border-black bg-background font-black text-center text-lg focus:outline-none focus:ring-2 focus:ring-black'
                placeholder='16'
              />
              <button
                onClick={handleGenerate}
                disabled={loading}
                className='flex items-center gap-2 px-5 py-2.5 border-2 border-black bg-primary text-primary-foreground font-black uppercase tracking-widest hover:opacity-90 active:translate-y-px disabled:opacity-50 transition-opacity'
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                Generate
              </button>
            </div>
            {inputError && (
              <p className='text-xs font-semibold text-red-600 dark:text-red-400'>{inputError}</p>
            )}
            <p className='text-xs text-muted-foreground'>Min {MIN} · Max {MAX} teams</p>
          </div>

          {/* Active bracket info */}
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
                    <p className='text-[10px] font-black uppercase tracking-widest text-muted-foreground'>Byes (R1)</p>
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
        <SingleEliminationViewer
          bracket={bracket}
          canManage={true}
          onReportResult={handleReportResult}
        />
      )}
    </div>
  );
}
