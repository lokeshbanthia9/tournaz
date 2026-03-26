import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Lock, Pencil, Plus } from 'lucide-react';

// ── Shared types ──────────────────────────────────────────────────────────
export interface BParticipant { id: string; name: string }

export interface BMatch {
  matchId: string;
  participants: [BParticipant | null, BParticipant | null];
  winner: BParticipant | null;
  scores: [number | null, number | null] | null;
  winType?: string | null;
  sources?: [string | null, string | null];
}

export interface BRound { name: string; matches: BMatch[] }

export type WinType = 'normal' | 'forfeit' | 'walkover' | 'disqualification';

export const WIN_TYPES: { value: WinType; label: string }[] = [
  { value: 'normal',           label: 'Normal Win' },
  { value: 'forfeit',          label: 'Forfeit' },
  { value: 'walkover',         label: 'Walkover' },
  { value: 'disqualification', label: 'Disqualification' },
];

export const WIN_TYPE_LABELS: Record<string, string> = {
  forfeit: 'FF', walkover: 'WO', disqualification: 'DQ', bye: 'Bye',
};

// ── FilterSelect ──────────────────────────────────────────────────────────
export function FilterSelect({ options, value, onChange }: {
  options: { label: string; startRound: number }[];
  value: number;
  onChange: (idx: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: Event) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);
  return (
    <div ref={ref} className='relative'>
      <button onClick={() => setOpen(o => !o)}
        className='text-xs font-black px-1.5 flex items-center gap-1 focus:outline-none cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors'>
        {options[value]?.label}
        <ChevronDown size={10} />
      </button>
      {open && (
        <div className='absolute right-0 top-full mt-0.5 z-50 bg-white dark:bg-gray-800 border-2 border-black shadow-[2px_2px_0px_#000] min-w-[80px]'>
          {options.map((opt, i) => (
            <button key={i} onClick={() => { onChange(i); setOpen(false); }}
              className={['w-full text-left px-2 py-1 text-xs font-black hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors',
                i === value ? 'bg-gray-100 dark:bg-gray-700' : ''].join(' ')}>
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── MatchResultModal ──────────────────────────────────────────────────────
export interface ModalState {
  match: BMatch;
  rI: number;
  mI: number;
  isEdit: boolean;
  label?: string; // optional header override, e.g. 'Grand Final'
}

export function MatchResultModal({ state, onSubmit, onClose, isSubmitting = false }: {
  state: ModalState;
  onSubmit: (winnerId: string, scores: [number | null, number | null], winType: WinType) => void;
  onClose: () => void;
  isSubmitting?: boolean;
}) {
  const { match, rI, mI, isEdit, label } = state;
  const p0 = match.participants[0];
  const p1 = match.participants[1];

  const [score0, setScore0] = useState<string>(
    isEdit && match.scores?.[0] != null ? String(match.scores[0]) : ''
  );
  const [score1, setScore1] = useState<string>(
    isEdit && match.scores?.[1] != null ? String(match.scores[1]) : ''
  );
  const [winType, setWinType] = useState<WinType>(
    isEdit && match.winType ? (match.winType as WinType) : 'normal'
  );
  const [manualWinnerId, setManualWinnerId] = useState<string | null>(
    isEdit && match.winner ? match.winner.id : null
  );

  const s0 = score0 !== '' ? parseInt(score0, 10) : null;
  const s1 = score1 !== '' ? parseInt(score1, 10) : null;
  const autoWinnerId = s0 != null && s1 != null && s0 !== s1
    ? s0 > s1 ? (p0?.id ?? null) : (p1?.id ?? null) : null;
  const effectiveWinnerId = manualWinnerId ?? autoWinnerId;

  const handleScoreChange = (idx: 0 | 1, val: string) => {
    if (idx === 0) setScore0(val); else setScore1(val);
    setManualWinnerId(null);
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70'
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className='bg-white dark:bg-gray-900 border-2 border-black rounded-xl shadow-[4px_4px_0px_#000] w-full max-w-sm'>
        <div className='px-5 py-3 border-b-2 border-black flex items-center justify-between'>
          <div>
            <span className='text-xs font-black text-gray-500 uppercase tracking-wider'>
              {label ?? `Match ${rI + 1}.${mI + 1}`}
            </span>
            <h3 className='font-black text-lg leading-tight'>{isEdit ? 'Edit Result' : 'Record Result'}</h3>
          </div>
          <button onClick={onClose} className='text-gray-400 hover:text-black dark:hover:text-white text-xl font-black leading-none'>×</button>
        </div>

        <div className='p-5 space-y-4'>
          <div className='space-y-2'>
            <label className='text-xs font-black uppercase tracking-wider text-gray-500'>Scores</label>
            {[p0, p1].map((p, idx) => {
              const scoreVal = idx === 0 ? score0 : score1;
              const isWinner = effectiveWinnerId === p?.id;
              return (
                <div key={idx} className={['flex items-center gap-3 p-3 rounded-lg border-2 transition-colors',
                  isWinner ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : 'border-black/20 dark:border-white/20'].join(' ')}>
                  <span className='flex-1 font-semibold truncate text-sm'>
                    {p ? p.name : <span className='text-gray-400 italic'>TBD</span>}
                  </span>
                  <input type='number' min={0} placeholder='—' value={scoreVal}
                    onChange={e => handleScoreChange(idx as 0 | 1, e.target.value)}
                    className='w-16 text-center border-2 border-black rounded-lg px-2 py-1.5 font-black text-lg bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary'
                  />
                </div>
              );
            })}
          </div>

          <div>
            <label className='text-xs font-black uppercase tracking-wider text-gray-500 block mb-1.5'>Win Type</label>
            <select value={winType} onChange={e => setWinType(e.target.value as WinType)}
              className='w-full border-2 border-black rounded-lg px-3 py-2 font-semibold bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary'>
              {WIN_TYPES.map(wt => <option key={wt.value} value={wt.value}>{wt.label}</option>)}
            </select>
          </div>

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
                  <button key={idx} onClick={() => setManualWinnerId(p.id)}
                    className={['flex items-center gap-3 px-3 py-2 rounded-lg border-2 font-semibold text-sm text-left transition-colors',
                      selected ? 'border-green-600 bg-green-600 text-white' : 'border-black/20 hover:border-black dark:hover:border-white'].join(' ')}>
                    <span className={['w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0',
                      selected ? 'border-white bg-white' : 'border-current'].join(' ')}>
                      {selected && <span className='w-2 h-2 rounded-full bg-green-600' />}
                    </span>
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className='px-5 pb-5 flex gap-3'>
          <button onClick={onClose} disabled={isSubmitting}
            className='flex-1 px-4 py-2 border-2 border-black rounded-lg font-black text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50'>
            Cancel
          </button>
          <button
            onClick={() => effectiveWinnerId && onSubmit(effectiveWinnerId, [s0, s1], winType)}
            disabled={!effectiveWinnerId || isSubmitting}
            className='flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white border-2 border-black rounded-lg font-black text-sm transition-colors disabled:opacity-50'>
            {isSubmitting ? 'Saving…' : isEdit ? 'Update Result' : 'Save Result'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Match card (shared between SE and DE) ─────────────────────────────────
const CARD_W = 188;

export function MatchCard({ match, top, left, label, isLocked, isEditable, onRecord, onEdit }: {
  match: BMatch; top: number; left: number; label: string;
  isLocked?: boolean; isEditable?: boolean;
  onRecord?: () => void; onEdit?: () => void;
}) {
  const [p0, p1] = match.participants;
  const hasResult   = !!match.winner;
  const bothPresent = !!(p0 && p1);
  const src = match.sources ?? [null, null];
  const isBye = match.winType === 'bye';
  const winTypeLabel = hasResult && match.winType && !isBye ? (WIN_TYPE_LABELS[match.winType] ?? '') : '';

  return (
    <div data-match='true'
      style={{ position: 'absolute', top, left, width: CARD_W }}
      className='border-2 border-black rounded-lg overflow-hidden bg-white dark:bg-gray-800 shadow-[2px_2px_0px_#000] z-10'
    >
      <div className='px-2 py-0.5 bg-black/5 dark:bg-white/5 border-b border-black/10 flex items-center justify-between'>
        <span className='text-[10px] font-black text-gray-500 uppercase tracking-wide'>{label}</span>
        <div className='flex items-center gap-1'>
          {isBye && (
            <span className='text-[10px] font-black bg-gray-200 dark:bg-gray-700 text-gray-500 px-1.5 rounded uppercase'>Bye</span>
          )}
          {winTypeLabel && (
            <span className='text-[10px] font-black bg-orange-100 text-orange-700 px-1.5 rounded uppercase'>{winTypeLabel}</span>
          )}
          {hasResult && !winTypeLabel && !isBye && (
            <span className='text-[10px] font-black bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400 px-1.5 rounded uppercase'>Done</span>
          )}
          {!hasResult && bothPresent && (
            <span className='text-[10px] font-black bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 px-1.5 rounded uppercase'>Live</span>
          )}
          {!hasResult && !bothPresent && (
            <span className='text-[10px] font-black bg-gray-100 dark:bg-gray-700 text-gray-500 px-1.5 rounded uppercase'>TBD</span>
          )}
          {isLocked && !isBye && <Lock size={11} className='text-gray-400' />}
          {isEditable && !isBye && (
            <button onClick={onEdit}
              className='p-0.5 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors' title='Edit result'>
              <Pencil size={11} className='text-blue-500' />
            </button>
          )}
          {!hasResult && bothPresent && onRecord && (
            <button onClick={onRecord}
              className='p-0.5 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors' title='Record result'>
              <Plus size={12} className='text-green-600' />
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
}
