import { useState, useRef, useEffect, useMemo, type MouseEvent } from 'react';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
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
export type SEMatch = BMatch;
export type SERound = BRound;
export interface SEBracketData { type: string; rounds: SERound[] }

// ── Position helpers ───────────────────────────────────────────────────────
function matchCenterY(rI: number, mI: number): number {
  const factor = Math.pow(2, rI);
  return HEADER_H + (2 * factor * mI + factor - 1) * (SLOT_H / 2) + MATCH_H / 2;
}
function matchLeft(rI: number): number { return CANVAS_PAD + rI * COL_W; }

// ── Main viewer ────────────────────────────────────────────────────────────
export function SingleEliminationViewer({
  bracket,
  canManage = false,
  onReportResult,
}: {
  bracket: SEBracketData;
  canManage?: boolean;
  onReportResult?: (matchId: string, winnerId: string, scores: [number | null, number | null], winType: string) => void;
}) {
  const [zoom, setZoom]       = useState(1);
  const [pan, setPan]         = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [filterIdx, setFilterIdx]   = useState(0);
  const [modalState, setModalState] = useState<ModalState | null>(null);
  const dragStart    = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const rounds = bracket.rounds;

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

  const safeIdx     = Math.min(filterIdx, filterOptions.length - 1);
  const startRound  = filterOptions[safeIdx].startRound;
  const visRounds   = rounds.slice(startRound);
  const numBaseSlots = visRounds[0]?.matches.length ?? 1;

  const canvasW = CANVAS_PAD * 2 + visRounds.length * COL_W - (COL_W - MATCH_W);
  const canvasH = HEADER_H + numBaseSlots * SLOT_H + MATCH_H / 2 + CANVAS_PAD;

  const lines: React.ReactNode[] = [];
  for (let r = 0; r < visRounds.length - 1; r++) {
    const xRight = matchLeft(r) + MATCH_W;
    const xLeft  = matchLeft(r + 1);
    const midX   = xRight + (xLeft - xRight) / 2;
    visRounds[r + 1].matches.forEach((_, nIdx) => {
      const srcA = nIdx * 2, srcB = nIdx * 2 + 1;
      if (srcA >= visRounds[r].matches.length) return;
      const cyA = matchCenterY(r, srcA);
      const cyN = matchCenterY(r + 1, nIdx);
      if (srcB < visRounds[r].matches.length) {
        const cyB = matchCenterY(r, srcB);
        lines.push(
          <g key={`c-${r}-${nIdx}`} stroke='#9ca3af' strokeWidth='1.5' fill='none' strokeLinecap='round'>
            <line x1={xRight} y1={cyA} x2={midX}  y2={cyA} />
            <line x1={xRight} y1={cyB} x2={midX}  y2={cyB} />
            <line x1={midX}   y1={cyA} x2={midX}  y2={cyB} />
            <line x1={midX}   y1={cyN} x2={xLeft} y2={cyN} />
          </g>
        );
      } else {
        lines.push(<line key={`c-${r}-${nIdx}`} x1={xRight} y1={cyA} x2={xLeft} y2={cyA}
          stroke='#9ca3af' strokeWidth='1.5' strokeLinecap='round' />);
      }
    });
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
                className='flex justify-center'>
                <span className='text-[11px] font-black uppercase tracking-widest px-3 py-1 bg-black text-white rounded-full whitespace-nowrap'>
                  {round.name}
                </span>
              </div>
            ))}

            {visRounds.map((round, rI) =>
              round.matches.map((match, mI) => {
                const absRI = startRound + rI;
                const nextMatch = rounds[absRI + 1]?.matches[Math.floor(mI / 2)] ?? null;
                const hasResult = !!match.winner;
                const isBye = match.winType === 'bye';
                const isLocked   = canManage && hasResult && !isBye && !!nextMatch?.winner;
                const isEditable = canManage && hasResult && !isBye && !nextMatch?.winner;
                const bothPresent = !!(match.participants[0] && match.participants[1]);
                return (
                  <MatchCard key={match.matchId} match={match}
                    top={matchCenterY(rI, mI) - MATCH_H / 2}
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
