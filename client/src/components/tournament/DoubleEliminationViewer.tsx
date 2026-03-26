import { useState, useRef, useEffect, useMemo, type MouseEvent } from 'react';
import { ZoomIn, ZoomOut, Maximize2, Trophy, Pencil, Plus } from 'lucide-react';
import {
  FilterSelect,
  MatchCard,
  MatchResultModal,
  type BMatch,
  type BRound,
  type ModalState,
  type WinType,
} from './BracketShared';

// ── Layout constants ───────────────────────────────────────────────────────
const MATCH_W  = 188;
const MATCH_H  = 88;
const SLOT_H   = MATCH_H + 24;   // 112
const COL_W    = MATCH_W + 72;   // 260
const HEADER_H = 48;
const CANVAS_PAD = 24;

// ── Types ──────────────────────────────────────────────────────────────────
export type DEMatch = BMatch;
export type DERound = BRound;

export interface DEBracketData {
  type: string;
  winnersBracket: DERound[];
  losersBracket: DERound[];
  grandFinals: DERound[];
}

// ── Position helpers ───────────────────────────────────────────────────────
function wbMatchCenterY(rI: number, mI: number): number {
  const factor = Math.pow(2, rI);
  return HEADER_H + (2 * factor * mI + factor - 1) * (SLOT_H / 2) + MATCH_H / 2;
}
// LB: feed rounds (odd rI) share Y coords with preceding consolidation (even rI)
// effectiveR = floor(rI / 2)
function lbMatchCenterY(rI: number, mI: number): number {
  const factor = Math.pow(2, Math.floor(rI / 2));
  return HEADER_H + (2 * factor * mI + factor - 1) * (SLOT_H / 2) + MATCH_H / 2;
}
function matchLeft(rI: number): number { return CANVAS_PAD + rI * COL_W; }

// ── Bracket Canvas ─────────────────────────────────────────────────────────
function BracketCanvas({
  rounds,
  matchCenterYFn,
  feedRoundIndices,
  wbDropInIndices,
  sectionLabel,
  accentClass,
  canManage,
  onReportResult,
  gfHasResult,
}: {
  rounds: DERound[];
  matchCenterYFn: (rI: number, mI: number) => number;
  feedRoundIndices: number[];
  wbDropInIndices: number[];
  sectionLabel: string;
  accentClass: string;
  canManage?: boolean;
  onReportResult?: (matchId: string, winnerId: string, scores: [number | null, number | null], winType: string) => void;
  gfHasResult?: boolean;
}) {
  const [zoom, setZoom]       = useState(1);
  const [pan, setPan]         = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [filterIdx, setFilterIdx]   = useState(0);
  const [modalState, setModalState] = useState<ModalState | null>(null);
  const dragStart    = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const filterOptions = useMemo(() => {
    const opts: { label: string; startRound: number }[] = [{ label: 'Full', startRound: 0 }];
    const seen = new Set<number>();
    if (rounds[0]) seen.add(rounds[0].matches.length);
    for (let k = 1; k < rounds.length; k++) {
      const mc = rounds[k].matches.length;
      if (!seen.has(mc)) { seen.add(mc); opts.push({ label: `Top ${mc * 2}`, startRound: k }); }
    }
    return opts;
  }, [rounds]);

  useEffect(() => { setFilterIdx(0); }, [rounds]);

  const safeIdx    = Math.min(filterIdx, filterOptions.length - 1);
  const startRound = filterOptions[safeIdx].startRound;
  const visRounds  = rounds.slice(startRound);
  const numBaseSlots = visRounds[0]?.matches.length ?? 1;

  const effectiveFeedIndices = feedRoundIndices.filter(i => i >= startRound).map(i => i - startRound);
  const effectiveDropInIndices = wbDropInIndices.filter(i => i >= startRound).map(i => i - startRound);

  const canvasW = CANVAS_PAD * 2 + visRounds.length * COL_W - (COL_W - MATCH_W);
  const canvasH = HEADER_H + numBaseSlots * SLOT_H + MATCH_H / 2 + CANVAS_PAD;

  // SVG connectors
  const lines: React.ReactNode[] = [];
  for (let r = 0; r < visRounds.length - 1; r++) {
    const xRight = matchLeft(r) + MATCH_W;
    const xLeft  = matchLeft(r + 1);
    const midX   = xRight + (xLeft - xRight) / 2;

    if (effectiveFeedIndices.includes(r + 1)) {
      // Consolidation → Feed: 1-to-1
      visRounds[r].matches.forEach((_, mI) => {
        const y = matchCenterYFn(r, mI);
        lines.push(<line key={`c-${r}-${mI}`} x1={xRight} y1={y} x2={xLeft} y2={y}
          stroke='#9ca3af' strokeWidth='1.5' strokeLinecap='round' />);
      });
    } else {
      // Merge pairs → next round
      visRounds[r + 1].matches.forEach((_, nIdx) => {
        const srcA = nIdx * 2, srcB = nIdx * 2 + 1;
        if (srcA >= visRounds[r].matches.length) return;
        const cyA    = matchCenterYFn(r, srcA);
        const cyNext = matchCenterYFn(r + 1, nIdx);
        if (srcB < visRounds[r].matches.length) {
          const cyB = matchCenterYFn(r, srcB);
          lines.push(
            <g key={`c-${r}-${nIdx}`} stroke='#9ca3af' strokeWidth='1.5' fill='none' strokeLinecap='round'>
              <line x1={xRight} y1={cyA}    x2={midX}  y2={cyA}    />
              <line x1={xRight} y1={cyB}    x2={midX}  y2={cyB}    />
              <line x1={midX}   y1={cyA}    x2={midX}  y2={cyB}    />
              <line x1={midX}   y1={cyNext} x2={xLeft} y2={cyNext} />
            </g>
          );
        } else {
          lines.push(<line key={`c-${r}-${nIdx}`} x1={xRight} y1={cyA} x2={xLeft} y2={cyA}
            stroke='#9ca3af' strokeWidth='1.5' strokeLinecap='round' />);
        }
      });
    }
  }

  const onMouseDown = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-match]')) return;
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };
  const onMouseMove = (e: MouseEvent) => {
    if (!isDragging || !dragStart.current) return;
    setPan({ x: dragStart.current.panX + e.clientX - dragStart.current.x, y: dragStart.current.panY + e.clientY - dragStart.current.y });
  };
  const onMouseUp  = () => { setIsDragging(false); dragStart.current = null; };
  const zoomIn     = () => setZoom(z => Math.min(z * 1.12, 2.5));
  const zoomOut    = () => setZoom(z => Math.max(z / 1.12, 0.25));
  const resetView  = () => { setZoom(1); setPan({ x: 0, y: 0 }); };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom(z => Math.min(Math.max(e.deltaY < 0 ? z * 1.12 : z / 1.12, 0.25), 2.5));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const handleFilterChange = (idx: number) => { setFilterIdx(idx); setPan({ x: 0, y: 0 }); };

  const handleModalSubmit = (winnerId: string, scores: [number | null, number | null], winType: WinType) => {
    if (!modalState || !onReportResult) return;
    onReportResult(modalState.match.matchId, winnerId, scores, winType);
    setModalState(null);
  };

  return (
    <>
      <div>
        <div className={`inline-flex items-center gap-2 px-4 py-1.5 mb-3 border-2 border-black font-black text-sm uppercase tracking-widest ${accentClass}`}>
          {sectionLabel}
        </div>

        <div className='relative select-none rounded-xl border-2 border-black overflow-hidden' style={{ height: 520 }}>
          <div className='absolute top-3 right-3 z-20 flex items-center gap-1 bg-white dark:bg-gray-800 border-2 border-black rounded-lg px-1 py-1 shadow-[2px_2px_0px_#000]'>
            <button onClick={zoomOut} className='p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors' title='Zoom out'><ZoomOut size={15} /></button>
            <span className='text-xs font-black px-1 min-w-[38px] text-center tabular-nums'>{Math.round(zoom * 100)}%</span>
            <button onClick={zoomIn} className='p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors' title='Zoom in'><ZoomIn size={15} /></button>
            <div className='w-px h-4 bg-gray-300 dark:bg-gray-600 mx-0.5' />
            <button onClick={resetView} className='p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors' title='Reset view'><Maximize2 size={15} /></button>
            {filterOptions.length > 1 && (
              <>
                <div className='w-px h-4 bg-gray-300 dark:bg-gray-600 mx-0.5' />
                <FilterSelect options={filterOptions} value={safeIdx} onChange={handleFilterChange} />
              </>
            )}
          </div>

          <div className='absolute bottom-3 left-3 z-20 text-[11px] text-gray-400 dark:text-gray-600 font-medium pointer-events-none'>
            Drag to pan · Scroll to zoom
          </div>

          <div ref={containerRef}
            className='absolute inset-0 overflow-hidden bg-gray-50 dark:bg-gray-900'
            style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
            onMouseDown={onMouseDown} onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseUp}
          >
            <div style={{
              position: 'absolute', top: 0, left: 0,
              transformOrigin: 'top left',
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              width: canvasW, height: canvasH,
            }}>
              <svg style={{ position: 'absolute', inset: 0, width: canvasW, height: canvasH, pointerEvents: 'none', overflow: 'visible' }}>
                {lines}
              </svg>

              {visRounds.map((round, rI) => (
                <div key={`hdr-${rI}`}
                  style={{ position: 'absolute', top: 8, left: matchLeft(rI), width: MATCH_W }}
                  className='flex flex-col items-center gap-1'>
                  <span className='text-[11px] font-black uppercase tracking-widest px-3 py-1 bg-black text-white rounded-full whitespace-nowrap'>
                    {round.name}
                  </span>
                  {effectiveDropInIndices.includes(rI) && (
                    <span className='text-[9px] text-gray-400 dark:text-gray-500 font-medium whitespace-nowrap'>
                      ↓ WB losers drop in
                    </span>
                  )}
                </div>
              ))}

              {visRounds.map((round, rI) =>
                round.matches.map((match, mI) => {
                  const absRI = startRound + rI;
                  const isLastRound = absRI === rounds.length - 1;
                  const hasResult = !!match.winner;
                  const isBye = match.winType === 'bye';

                  let nextMatchWinner = null;
                  if (!isLastRound) {
                    const nextMI = effectiveFeedIndices.includes(rI + 1) ? mI : Math.floor(mI / 2);
                    nextMatchWinner = visRounds[rI + 1]?.matches[nextMI]?.winner ?? null;
                  } else {
                    nextMatchWinner = gfHasResult ? {} : null; // truthy if GF done
                  }

                  const isLocked   = canManage && hasResult && !isBye && !!nextMatchWinner;
                  const isEditable = canManage && hasResult && !isBye && !nextMatchWinner;
                  const bothPresent = !!(match.participants[0] && match.participants[1]);

                  return (
                    <MatchCard key={match.matchId} match={match}
                      top={matchCenterYFn(rI, mI) - MATCH_H / 2}
                      left={matchLeft(rI)}
                      label={`${absRI + 1}.${mI + 1}`}
                      isLocked={isLocked}
                      isEditable={isEditable}
                      onEdit={() => setModalState({ match, rI: absRI, mI, isEdit: true })}
                      onRecord={canManage && bothPresent && !hasResult
                        ? () => setModalState({ match, rI: absRI, mI, isEdit: false })
                        : undefined}
                    />
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {modalState && (
        <MatchResultModal
          state={modalState}
          onSubmit={handleModalSubmit}
          onClose={() => setModalState(null)}
        />
      )}
    </>
  );
}

// ── Grand Final card ───────────────────────────────────────────────────────
function GrandFinalCard({ match, canManage, onReportResult }: {
  match: DEMatch;
  canManage?: boolean;
  onReportResult?: (matchId: string, winnerId: string, scores: [number | null, number | null], winType: string) => void;
}) {
  const [modalState, setModalState] = useState<ModalState | null>(null);
  const [p0, p1] = match.participants;
  const hasResult   = !!match.winner;
  const bothPresent = !!(p0 && p1);
  const src = match.sources ?? [null, null];

  const handleModalSubmit = (winnerId: string, scores: [number | null, number | null], winType: WinType) => {
    onReportResult?.(match.matchId, winnerId, scores, winType);
    setModalState(null);
  };

  const card = (
    <div data-match='true'
      className='border-2 border-black rounded-lg overflow-hidden bg-white dark:bg-gray-800 shadow-[4px_4px_0px_#000]'
      style={{ width: MATCH_W }}
    >
      <div className='px-2 py-0.5 bg-[#9333ea] border-b border-black/10 flex items-center justify-between'>
        <span className='text-[10px] font-black text-white uppercase tracking-wide flex items-center gap-1'>
          <Trophy size={10} /> Grand Final
        </span>
        <div className='flex items-center gap-1'>
          {hasResult ? (
            <span className='text-[10px] font-black bg-white/20 text-white px-1.5 rounded uppercase'>Done</span>
          ) : bothPresent ? (
            <span className='text-[10px] font-black bg-white/20 text-white px-1.5 rounded uppercase'>Live</span>
          ) : (
            <span className='text-[10px] font-black bg-white/20 text-white px-1.5 rounded uppercase'>TBD</span>
          )}
          {canManage && hasResult && (
            <button onClick={() => setModalState({ match, rI: 0, mI: 0, isEdit: true, label: 'Grand Final' })}
              className='p-0.5 rounded hover:bg-white/20 transition-colors' title='Edit result'>
              <Pencil size={11} className='text-white/80' />
            </button>
          )}
          {canManage && !hasResult && bothPresent && (
            <button onClick={() => setModalState({ match, rI: 0, mI: 0, isEdit: false, label: 'Grand Final' })}
              className='p-0.5 rounded hover:bg-white/20 transition-colors' title='Record result'>
              <Plus size={12} className='text-white/80' />
            </button>
          )}
        </div>
      </div>

      {[p0, p1].map((p, pIdx) => {
        const isWinner = !!(match.winner?.id && p?.id === match.winner.id);
        const isLoser  = !!(match.winner?.id && p?.id && p.id !== match.winner.id);
        const score    = match.scores?.[pIdx] ?? null;
        return (
          <div key={pIdx} className={[
            'flex items-center gap-2 px-3 py-2 text-sm border-b last:border-0 border-black/10',
            isWinner ? 'bg-green-50 dark:bg-green-900/30' : '',
            isLoser  ? 'opacity-35' : '',
          ].join(' ')}>
            <span className={[
              'shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black',
              isWinner ? 'bg-green-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500',
            ].join(' ')}>{pIdx + 1}</span>
            <span className={[
              'flex-1 truncate font-semibold leading-tight',
              isWinner ? 'text-green-700 dark:text-green-400 font-black' : '',
              !p ? 'text-gray-400 italic font-normal text-xs' : '',
            ].join(' ')}>{p?.name ?? src[pIdx] ?? 'TBD'}</span>
            {score != null && (
              <span className={[
                'shrink-0 font-black text-sm min-w-[20px] text-center',
                isWinner ? 'text-green-700 dark:text-green-400' : 'text-gray-500',
              ].join(' ')}>{score}</span>
            )}
            {isWinner && (
              <span className='shrink-0 text-[10px] font-black bg-green-600 text-white px-1.5 py-0.5 rounded-full leading-none'>W</span>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      <div className='flex flex-col items-center gap-4'>
        <div className='inline-flex items-center gap-2 px-4 py-1.5 border-2 border-black bg-[#9333ea] text-white font-black text-sm uppercase tracking-widest'>
          <Trophy size={14} />
          Grand Final
        </div>

        <div className='flex items-center gap-6'>
          <div className='text-right'>
            <p className='text-[10px] font-black uppercase tracking-widest text-[#2563eb]'>WB Champion</p>
            <p className='text-[10px] text-muted-foreground'>Winners bracket finalist</p>
          </div>
          {card}
          <div className='text-left'>
            <p className='text-[10px] font-black uppercase tracking-widest text-[#dc2626]'>LB Champion</p>
            <p className='text-[10px] text-muted-foreground'>Losers bracket finalist</p>
          </div>
        </div>

        {hasResult && match.winner && (
          <div className='mt-2 flex items-center gap-3 px-6 py-3 border-2 border-black bg-[#9333ea] text-white shadow-[4px_4px_0px_#000]'>
            <Trophy size={20} />
            <div>
              <p className='text-[10px] uppercase tracking-widest font-bold opacity-80'>Tournament Champion</p>
              <p className='text-xl font-black'>{match.winner.name}</p>
            </div>
          </div>
        )}
      </div>

      {modalState && (
        <MatchResultModal
          state={modalState}
          onSubmit={handleModalSubmit}
          onClose={() => setModalState(null)}
        />
      )}
    </>
  );
}

// ── Section divider ────────────────────────────────────────────────────────
function SectionDivider({ label }: { label: string }) {
  return (
    <div className='relative border-t-2 border-dashed border-foreground/20 pt-8 mt-2'>
      <div className='absolute -top-3 left-1/2 -translate-x-1/2 bg-background px-4 text-[10px] text-muted-foreground font-black uppercase tracking-widest whitespace-nowrap'>
        {label}
      </div>
    </div>
  );
}

// ── Main export ────────────────────────────────────────────────────────────
export function DoubleEliminationViewer({
  bracket,
  canManage,
  onReportResult,
}: {
  bracket: DEBracketData;
  canManage?: boolean;
  onReportResult?: (matchId: string, winnerId: string, scores: [number | null, number | null], winType: string) => void;
}) {
  const hasLB = bracket.losersBracket.length > 0;
  const gfMatch = bracket.grandFinals[0].matches[0];
  const gfHasResult = !!gfMatch.winner;

  // feedRoundIndices: odd LB round indices — used for SVG 1-to-1 connectors
  const lbFeedRoundIndices = bracket.losersBracket.map((_, i) => i).filter(i => i % 2 === 1);
  // wbDropInIndices: LB rounds where WB losers drop in (rI=0 + all odd rI)
  const lbWBDropInIndices  = bracket.losersBracket.map((_, i) => i).filter(i => i === 0 || i % 2 === 1);

  return (
    <div className='space-y-8'>
      <BracketCanvas
        rounds={bracket.winnersBracket}
        matchCenterYFn={wbMatchCenterY}
        feedRoundIndices={[]}
        wbDropInIndices={[]}
        sectionLabel='Winners Bracket'
        accentClass='bg-[#2563eb] text-white'
        canManage={canManage}
        onReportResult={onReportResult}
        gfHasResult={gfHasResult}
      />

      {hasLB && (
        <>
          <SectionDivider label='WB losers continue in Losers Bracket' />
          <BracketCanvas
            rounds={bracket.losersBracket}
            matchCenterYFn={lbMatchCenterY}
            feedRoundIndices={lbFeedRoundIndices}
            wbDropInIndices={lbWBDropInIndices}
            sectionLabel='Losers Bracket'
            accentClass='bg-[#dc2626] text-white'
            canManage={canManage}
            onReportResult={onReportResult}
            gfHasResult={gfHasResult}
          />
        </>
      )}

      <SectionDivider label={hasLB ? 'WB Champion vs LB Champion' : 'Grand Final'} />

      <GrandFinalCard
        match={gfMatch}
        canManage={canManage}
        onReportResult={onReportResult}
      />
    </div>
  );
}
