import { useState, useRef, useEffect, useCallback, type MouseEvent } from 'react';
import { ZoomIn, ZoomOut, Maximize2, Lock, Pencil, Plus } from 'lucide-react';
import { type BracketData, type BracketMatch, type BracketParticipant, type WinType } from '../../types';
import { Button } from '../ui/button';

interface BracketViewerProps {
  bracket: BracketData;
  canManage?: boolean;
  onReportResult?: (
    matchId: string,
    winnerId: string,
    scores: [number | null, number | null],
    winType: string
  ) => Promise<void>;
}

// ── Layout constants ──────────────────────────────────────────────
const MATCH_W = 188;
const MATCH_H = 88; // header + 2 participant rows
const SLOT_H = MATCH_H + 24;
const COL_W = MATCH_W + 72;
const HEADER_H = 48;
const CANVAS_PAD = 24;

const WIN_TYPES: { value: WinType; label: string }[] = [
  { value: 'normal', label: 'Normal Win' },
  { value: 'forfeit', label: 'Forfeit' },
  { value: 'walkover', label: 'Walkover' },
  { value: 'disqualification', label: 'Disqualification' },
];

function getRoundLabel(rIndex: number, total: number): string {
  const fromEnd = total - rIndex;
  if (fromEnd === 1) return 'Final';
  if (fromEnd === 2) return 'Semi-Finals';
  if (fromEnd === 3) return 'Quarter-Finals';
  return `Round ${rIndex + 1}`;
}

function matchCenterY(rIndex: number, mIndex: number): number {
  const factor = Math.pow(2, rIndex);
  return HEADER_H + (2 * factor * mIndex + factor - 1) * (SLOT_H / 2) + MATCH_H / 2;
}
function matchTop(rIndex: number, mIndex: number): number {
  return matchCenterY(rIndex, mIndex) - MATCH_H / 2;
}
function matchLeft(rIndex: number): number {
  return CANVAS_PAD + rIndex * COL_W;
}

/** Check if a match result can be edited: has winner AND next match has no winner yet */
function isResultEditable(match: BracketMatch, allRounds: BracketMatch[][]): boolean {
  if (!match.winner) return false;
  if (!match.nextMatchId) return true; // final — always editable unless tournament completed externally
  for (const round of allRounds) {
    const next = round.find(m => m.matchId === match.nextMatchId);
    if (next) return !next.winner;
  }
  return true;
}

/** Check if a match result is locked: next match already has a winner */
function isResultLocked(match: BracketMatch, allRounds: BracketMatch[][]): boolean {
  if (!match.winner) return false;
  if (!match.nextMatchId) return false;
  for (const round of allRounds) {
    const next = round.find(m => m.matchId === match.nextMatchId);
    if (next) return !!next.winner;
  }
  return false;
}

// ── Match Result Modal ────────────────────────────────────────────
interface ModalState {
  match: BracketMatch;
  rIndex: number;
  mIndex: number;
  isEdit: boolean;
}

function MatchResultModal({
  state,
  onSubmit,
  onClose,
  isSubmitting,
}: {
  state: ModalState;
  onSubmit: (winnerId: string, scores: [number | null, number | null], winType: WinType) => void;
  onClose: () => void;
  isSubmitting: boolean;
}) {
  const { match, rIndex, mIndex, isEdit } = state;
  const p0 = match.participants[0];
  const p1 = match.participants[1];

  const [score0, setScore0] = useState<string>(
    isEdit && match.scores?.[0] != null ? String(match.scores[0]) : ''
  );
  const [score1, setScore1] = useState<string>(
    isEdit && match.scores?.[1] != null ? String(match.scores[1]) : ''
  );
  const [winType, setWinType] = useState<WinType>(
    isEdit && match.winType ? match.winType : 'normal'
  );
  const [manualWinnerId, setManualWinnerId] = useState<string | null>(
    isEdit && match.winner ? match.winner.id : null
  );

  // Auto-derive winner from scores, unless manually overridden
  const s0 = score0 !== '' ? parseInt(score0, 10) : null;
  const s1 = score1 !== '' ? parseInt(score1, 10) : null;

  const autoWinnerId =
    s0 != null && s1 != null && s0 !== s1
      ? s0 > s1
        ? p0?.id ?? null
        : p1?.id ?? null
      : null;

  const effectiveWinnerId = manualWinnerId ?? autoWinnerId;

  // Reset manual override when scores change and auto-picks a winner
  const handleScoreChange = (idx: 0 | 1, val: string) => {
    if (idx === 0) setScore0(val);
    else setScore1(val);
    setManualWinnerId(null); // let auto-pick take over on score change
  };

  const canSubmit = !!effectiveWinnerId;

  const handleSubmit = () => {
    if (!effectiveWinnerId) return;
    onSubmit(effectiveWinnerId, [s0, s1], winType);
  };

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70'
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className='bg-white dark:bg-gray-900 border-2 border-black rounded-xl shadow-[4px_4px_0px_#000] w-full max-w-sm'>
        {/* Header */}
        <div className='px-5 py-3 border-b-2 border-black flex items-center justify-between'>
          <div>
            <span className='text-xs font-black text-gray-500 uppercase tracking-wider'>
              Match {rIndex + 1}.{mIndex + 1}
            </span>
            <h3 className='font-black text-lg leading-tight'>
              {isEdit ? 'Edit Result' : 'Record Result'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className='text-gray-400 hover:text-black dark:hover:text-white text-xl font-black leading-none'>
            ×
          </button>
        </div>

        <div className='p-5 space-y-4'>
          {/* Score inputs */}
          <div className='space-y-2'>
            <label className='text-xs font-black uppercase tracking-wider text-gray-500'>Scores</label>
            {[p0, p1].map((p, idx) => {
              const scoreVal = idx === 0 ? score0 : score1;
              const isWinner = effectiveWinnerId === p?.id;
              return (
                <div
                  key={idx}
                  className={[
                    'flex items-center gap-3 p-3 rounded-lg border-2 transition-colors',
                    isWinner
                      ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                      : 'border-black/20 dark:border-white/20',
                  ].join(' ')}
                >
                  <span className='flex-1 font-semibold truncate text-sm'>
                    {p ? p.name : <span className='text-gray-400 italic'>TBD</span>}
                  </span>
                  <input
                    type='number'
                    min={0}
                    placeholder='—'
                    value={scoreVal}
                    onChange={e => handleScoreChange(idx as 0 | 1, e.target.value)}
                    className='w-16 text-center border-2 border-black rounded-lg px-2 py-1.5 font-black text-lg bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary'
                  />
                </div>
              );
            })}
          </div>

          {/* Win type */}
          <div>
            <label className='text-xs font-black uppercase tracking-wider text-gray-500 block mb-1.5'>
              Win Type
            </label>
            <select
              value={winType}
              onChange={e => setWinType(e.target.value as WinType)}
              className='w-full border-2 border-black rounded-lg px-3 py-2 font-semibold bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary'
            >
              {WIN_TYPES.map(wt => (
                <option key={wt.value} value={wt.value}>{wt.label}</option>
              ))}
            </select>
          </div>

          {/* Manual winner override */}
          <div>
            <label className='text-xs font-black uppercase tracking-wider text-gray-500 block mb-1.5'>
              Winner
              {autoWinnerId && !manualWinnerId && (
                <span className='ml-2 text-green-600 font-semibold normal-case'>auto-selected</span>
              )}
            </label>
            <div className='flex flex-col gap-2'>
              {[p0, p1].map((p, idx) => {
                if (!p) return null;
                const selected = effectiveWinnerId === p.id;
                return (
                  <button
                    key={idx}
                    onClick={() => setManualWinnerId(p.id)}
                    className={[
                      'flex items-center gap-3 px-3 py-2 rounded-lg border-2 font-semibold text-sm text-left transition-colors',
                      selected
                        ? 'border-green-600 bg-green-600 text-white'
                        : 'border-black/20 hover:border-black dark:hover:border-white',
                    ].join(' ')}
                  >
                    <span className={[
                      'w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0',
                      selected ? 'border-white bg-white' : 'border-current',
                    ].join(' ')}>
                      {selected && <span className='w-2 h-2 rounded-full bg-green-600' />}
                    </span>
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className='px-5 pb-5 flex gap-3'>
          <Button variant='outline' className='flex-1' onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            className='flex-1 bg-green-600 hover:bg-green-700'
            onClick={handleSubmit}
            disabled={!canSubmit || isSubmitting}
          >
            {isSubmitting ? 'Saving...' : isEdit ? 'Update Result' : 'Save Result'}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Main BracketViewer ────────────────────────────────────────────
export function BracketViewer({ bracket, canManage = false, onReportResult }: BracketViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [modalState, setModalState] = useState<ModalState | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const dragOrigin = useRef({ mx: 0, my: 0, px: 0, py: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.9;
      setZoom(z => Math.min(2.5, Math.max(0.25, z * factor)));
    };
    el.addEventListener('wheel', handler, { passive: false });
    return () => el.removeEventListener('wheel', handler);
  }, []);

  useEffect(() => {
    if (!isDragging) return;
    const onMove = (e: globalThis.MouseEvent) => {
      setPan({
        x: dragOrigin.current.px + (e.clientX - dragOrigin.current.mx),
        y: dragOrigin.current.py + (e.clientY - dragOrigin.current.my),
      });
    };
    const onUp = () => setIsDragging(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }, [isDragging]);

  const onMouseDown = useCallback((e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-match]')) return;
    dragOrigin.current = { mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y };
    setIsDragging(true);
    e.preventDefault();
  }, [pan]);

  const zoomIn = () => setZoom(z => Math.min(2.5, z * 1.2));
  const zoomOut = () => setZoom(z => Math.max(0.25, z / 1.2));
  const resetView = () => { setZoom(1); setPan({ x: 0, y: 0 }); };

  const openModal = (match: BracketMatch, rIndex: number, mIndex: number, isEdit: boolean) => {
    setModalState({ match, rIndex, mIndex, isEdit });
  };

  const handleModalSubmit = async (
    winnerId: string,
    scores: [number | null, number | null],
    winType: WinType
  ) => {
    if (!modalState || !onReportResult) return;
    setIsSubmitting(true);
    try {
      await onReportResult(modalState.match.matchId, winnerId, scores, winType);
      setModalState(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!bracket?.rounds?.length) {
    return <div className='text-gray-500 italic p-4'>No bracket data available.</div>;
  }

  const rounds = bracket.rounds;
  const numRounds = rounds.length;
  const numSlotsR0 = rounds[0].length;
  const canvasW = CANVAS_PAD * 2 + numRounds * COL_W - (COL_W - MATCH_W);
  const canvasH = HEADER_H + numSlotsR0 * SLOT_H + MATCH_H / 2 + CANVAS_PAD;

  // SVG connectors
  const lines: React.ReactNode[] = [];
  for (let r = 0; r < numRounds - 1; r++) {
    rounds[r + 1].forEach((_, nIdx) => {
      const srcA = nIdx * 2;
      const srcB = nIdx * 2 + 1;
      if (srcA >= rounds[r].length) return;
      const xRight = matchLeft(r) + MATCH_W;
      const xLeft = matchLeft(r + 1);
      const midX = xRight + (xLeft - xRight) / 2;
      const cyA = matchCenterY(r, srcA);
      const cyNext = matchCenterY(r + 1, nIdx);
      if (srcB < rounds[r].length) {
        const cyB = matchCenterY(r, srcB);
        lines.push(
          <g key={`c-${r}-${nIdx}`} stroke='#9ca3af' strokeWidth='1.5' fill='none' strokeLinecap='round'>
            <line x1={xRight} y1={cyA} x2={midX} y2={cyA} />
            <line x1={xRight} y1={cyB} x2={midX} y2={cyB} />
            <line x1={midX} y1={cyA} x2={midX} y2={cyB} />
            <line x1={midX} y1={cyNext} x2={xLeft} y2={cyNext} />
          </g>
        );
      } else {
        lines.push(
          <g key={`c-${r}-${nIdx}`} stroke='#9ca3af' strokeWidth='1.5' fill='none' strokeLinecap='round'>
            <line x1={xRight} y1={cyA} x2={xLeft} y2={cyA} />
          </g>
        );
      }
    });
  }

  const WIN_TYPE_LABELS: Record<string, string> = {
    normal: '', forfeit: 'FF', walkover: 'WO', disqualification: 'DQ',
  };

  return (
    <>
      <div
        className='relative select-none rounded-xl border-2 border-black overflow-hidden'
        style={{ height: 520 }}
      >
        {/* Controls */}
        <div className='absolute top-3 right-3 z-20 flex items-center gap-1 bg-white dark:bg-gray-800 border-2 border-black rounded-lg px-1 py-1 shadow-[2px_2px_0px_#000]'>
          <button onClick={zoomOut} className='p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors' title='Zoom out'><ZoomOut size={15} /></button>
          <span className='text-xs font-black px-1 min-w-[38px] text-center tabular-nums'>{Math.round(zoom * 100)}%</span>
          <button onClick={zoomIn} className='p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors' title='Zoom in'><ZoomIn size={15} /></button>
          <div className='w-px h-4 bg-gray-300 dark:bg-gray-600 mx-0.5' />
          <button onClick={resetView} className='p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors' title='Reset view'><Maximize2 size={15} /></button>
        </div>

        <div className='absolute bottom-3 left-3 z-20 text-[11px] text-gray-400 dark:text-gray-600 font-medium pointer-events-none'>
          Drag to pan · Scroll to zoom
        </div>

        {/* Pan/zoom container */}
        <div
          ref={containerRef}
          className='absolute inset-0 overflow-hidden bg-gray-50 dark:bg-gray-900'
          style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
          onMouseDown={onMouseDown}
        >
          <div
            style={{
              position: 'absolute', top: 0, left: 0,
              transformOrigin: 'top left',
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              width: canvasW, height: canvasH,
            }}
          >
            {/* SVG connectors */}
            <svg style={{ position: 'absolute', inset: 0, width: canvasW, height: canvasH, pointerEvents: 'none', overflow: 'visible' }}>
              {lines}
            </svg>

            {/* Round headers */}
            {rounds.map((_, rIndex) => (
              <div key={`hdr-${rIndex}`} style={{ position: 'absolute', top: 8, left: matchLeft(rIndex), width: MATCH_W }} className='flex justify-center'>
                <span className='text-[11px] font-black uppercase tracking-widest px-3 py-1 bg-black text-white rounded-full whitespace-nowrap'>
                  {getRoundLabel(rIndex, numRounds)}
                </span>
              </div>
            ))}

            {/* Match cards */}
            {rounds.map((round, rIndex) =>
              round.map((match, mIndex) => {
                const p0 = match.participants[0];
                const p1 = match.participants[1];
                const bothPresent = !!(p0 && p1);
                const hasResult = !!match.winner;
                const editable = canManage && hasResult && isResultEditable(match, rounds);
                const locked = hasResult && isResultLocked(match, rounds);
                const canRecord = canManage && bothPresent && !hasResult;
                const isBye = p0 && !p1 && match.winner?.id === p0.id;
                const winTypeLabel = hasResult && match.winType ? WIN_TYPE_LABELS[match.winType] : '';

                return (
                  <div
                    key={match.matchId || `${rIndex}-${mIndex}`}
                    data-match='true'
                    style={{ position: 'absolute', top: matchTop(rIndex, mIndex), left: matchLeft(rIndex), width: MATCH_W }}
                    className='border-2 border-black rounded-lg overflow-hidden bg-white dark:bg-gray-800 shadow-[2px_2px_0px_#000] z-10'
                  >
                    {/* Match header strip */}
                    <div className='px-2 py-0.5 bg-black/5 dark:bg-white/5 border-b border-black/10 flex items-center justify-between'>
                      <span className='text-[10px] font-black text-gray-500 uppercase tracking-wide'>
                        {rIndex + 1}.{mIndex + 1}
                      </span>
                      <div className='flex items-center gap-1'>
                        {winTypeLabel && (
                          <span className='text-[10px] font-black bg-orange-100 text-orange-700 px-1.5 rounded uppercase'>{winTypeLabel}</span>
                        )}
                        {isBye && (
                          <span className='text-[10px] font-black bg-gray-200 dark:bg-gray-700 text-gray-500 px-1.5 rounded uppercase'>Bye</span>
                        )}
                        {locked && <Lock size={11} className='text-gray-400' />}
                        {editable && (
                          <button
                            onClick={() => openModal(match, rIndex, mIndex, true)}
                            className='p-0.5 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors'
                            title='Edit result'
                          >
                            <Pencil size={11} className='text-blue-500' />
                          </button>
                        )}
                        {canRecord && (
                          <button
                            onClick={() => openModal(match, rIndex, mIndex, false)}
                            className='p-0.5 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors'
                            title='Record result'
                          >
                            <Plus size={12} className='text-green-600' />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Participants */}
                    {[p0, p1].map((p, pIdx) => {
                      const isWinner = !!(match.winner?.id && p?.id === match.winner.id);
                      const isLoser = !!(match.winner?.id && p?.id && p.id !== match.winner.id);
                      const score = match.scores?.[pIdx];

                      return (
                        <div
                          key={pIdx}
                          className={[
                            'flex items-center gap-2 px-3 py-2 text-sm border-b last:border-0 border-black/10',
                            isWinner ? 'bg-green-50 dark:bg-green-900/30' : '',
                            isLoser ? 'opacity-35' : '',
                          ].join(' ')}
                        >
                          <span className={[
                            'shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black',
                            isWinner ? 'bg-green-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500',
                          ].join(' ')}>
                            {pIdx + 1}
                          </span>
                          <span className={[
                            'flex-1 truncate font-semibold leading-tight',
                            isWinner ? 'text-green-700 dark:text-green-400 font-black' : '',
                            !p ? 'text-gray-400 italic font-normal text-xs' : '',
                          ].join(' ')}>
                            {p ? p.name : 'TBD'}
                          </span>
                          {score != null && (
                            <span className={[
                              'shrink-0 font-black text-sm min-w-[20px] text-center',
                              isWinner ? 'text-green-700 dark:text-green-400' : 'text-gray-500',
                            ].join(' ')}>
                              {score}
                            </span>
                          )}
                          {isWinner && (
                            <span className='shrink-0 text-[10px] font-black bg-green-600 text-white px-1.5 py-0.5 rounded-full leading-none'>W</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Match result modal — rendered outside the bracket box */}
      {modalState && (
        <MatchResultModal
          state={modalState}
          onSubmit={handleModalSubmit}
          onClose={() => setModalState(null)}
          isSubmitting={isSubmitting}
        />
      )}
    </>
  );
}
