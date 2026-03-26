import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  List,
  Gamepad2,
  Filter,
  ExternalLink,
  Loader2,
  Clock,
  Flag,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';
import { getTournaments } from '../services/tournament.service';
import { GAMES } from '../lib/games';
import type { Tournament } from '../types';

// ── Status config ──────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; dot: string }
> = {
  draft:              { label: 'Draft',            bg: 'bg-gray-200',   text: 'text-gray-700',   dot: 'bg-gray-400' },
  pending_approval:   { label: 'Pending',          bg: 'bg-yellow-100', text: 'text-yellow-800', dot: 'bg-yellow-500' },
  registration_open:  { label: 'Registration Open',bg: 'bg-green-100',  text: 'text-green-800',  dot: 'bg-green-500' },
  registration_closed:{ label: 'Reg. Closed',     bg: 'bg-orange-100', text: 'text-orange-800', dot: 'bg-orange-500' },
  ongoing:            { label: 'Ongoing',          bg: 'bg-blue-100',   text: 'text-blue-800',   dot: 'bg-blue-500' },
  completed:          { label: 'Completed',        bg: 'bg-purple-100', text: 'text-purple-800', dot: 'bg-purple-500' },
  cancelled:          { label: 'Cancelled',        bg: 'bg-red-100',    text: 'text-red-800',    dot: 'bg-red-400' },
  rejected:           { label: 'Rejected',         bg: 'bg-red-100',    text: 'text-red-800',    dot: 'bg-red-400' },
};
const ALL_STATUSES = Object.keys(STATUS_CONFIG);
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

// ── Helpers ────────────────────────────────────────────────────────────────
function toDateKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}
function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}
function buildCalendarGrid(year: number, month: number): (Date | null)[][] {
  const firstDay = new Date(year, month, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

// ── Types ──────────────────────────────────────────────────────────────────
interface DayEvents {
  starts: Tournament[];
  regEnds: Tournament[];
  ongoing: Tournament[];
}

// ── Component ──────────────────────────────────────────────────────────────
export function SchedulePage() {
  const navigate = useNavigate();

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');

  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterGame, setFilterGame] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Fetch all tournaments once
  useEffect(() => {
    (async () => {
      try {
        setIsLoading(true);
        const res = await getTournaments({ limit: 200 });
        if (res.success && res.data) {
          setTournaments(res.data.tournaments);
        }
      } catch {
        toast.error('Failed to load schedule');
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  // Apply game + status filters
  const filtered = useMemo(() => {
    return tournaments.filter(t => {
      if (filterGame && t.game !== filterGame) return false;
      if (filterStatus && t.status !== filterStatus) return false;
      return true;
    });
  }, [tournaments, filterGame, filterStatus]);

  // Build a map: dateKey → { starts, regEnds, ongoing }
  const eventMap = useMemo(() => {
    const map = new Map<string, DayEvents>();
    const get = (key: string): DayEvents => {
      if (!map.has(key)) map.set(key, { starts: [], regEnds: [], ongoing: [] });
      return map.get(key)!;
    };
    for (const t of filtered) {
      const start = new Date(t.startDate);
      get(toDateKey(start)).starts.push(t);
      const regEnd = new Date(t.registrationEnd);
      get(toDateKey(regEnd)).regEnds.push(t);
      if (t.endDate) {
        const end = new Date(t.endDate);
        // Normalize to midnight (local) so time-of-day doesn't cut the range short
        const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
        const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
        while (cursor <= endDay) {
          get(toDateKey(cursor)).ongoing.push(t);
          cursor.setDate(cursor.getDate() + 1);
        }
      }
    }
    return map;
  }, [filtered]);

  // Calendar grid
  const weeks = useMemo(
    () => buildCalendarGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  // Navigation
  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
    setSelectedDay(null);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
    setSelectedDay(null);
  };
  const goToday = () => {
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDay(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  };

  // Selected day events
  const selectedEvents: DayEvents = selectedDay
    ? (eventMap.get(toDateKey(selectedDay)) ?? { starts: [], regEnds: [], ongoing: [] })
    : { starts: [], regEnds: [], ongoing: [] };
  const selectedTotal = selectedEvents.starts.length + selectedEvents.regEnds.length + selectedEvents.ongoing.length;

  // List view: tournaments in this month sorted by startDate
  const monthTournaments = useMemo(() => {
    return filtered
      .filter(t => {
        const d = new Date(t.startDate);
        return d.getFullYear() === viewYear && d.getMonth() === viewMonth;
      })
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  }, [filtered, viewYear, viewMonth]);

  const fmt = (d: Date | string) =>
    new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const fmtShort = (d: Date | string) =>
    new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

  if (isLoading) {
    return (
      <div className='flex items-center justify-center min-h-[60vh]'>
        <div className='text-center'>
          <Loader2 className='h-12 w-12 animate-spin mx-auto text-primary mb-4' />
          <p className='font-black text-xl'>LOADING SCHEDULE...</p>
        </div>
      </div>
    );
  }

  return (
    <div className='max-w-6xl mx-auto'>
      {/* ── Header ── */}
      <div className='mb-6'>
        <h1 className='text-4xl font-black mb-1'>
          TOURNAMENT <span className='text-primary'>SCHEDULE</span>
        </h1>
        <p className='text-muted-foreground uppercase tracking-wide text-sm'>
          {filtered.length} tournaments · click a day to see events
        </p>
      </div>

      {/* ── Controls ── */}
      <div className='flex flex-wrap items-center gap-3 mb-6'>
        {/* Month navigation */}
        <div className='flex items-center gap-1 neo-border bg-background'>
          <button onClick={prevMonth} className='p-2 hover:bg-muted transition-colors'>
            <ChevronLeft size={18} />
          </button>
          <span className='px-4 font-black text-lg min-w-[160px] text-center'>
            {MONTH_NAMES[viewMonth]} {viewYear}
          </span>
          <button onClick={nextMonth} className='p-2 hover:bg-muted transition-colors'>
            <ChevronRight size={18} />
          </button>
        </div>

        <Button variant='outline' className='neo-border font-black text-sm' onClick={goToday}>
          TODAY
        </Button>

        <div className='flex-1' />

        {/* Game filter */}
        <div className='relative'>
          <Gamepad2 className='absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground' size={14} />
          <select
            value={filterGame}
            onChange={e => setFilterGame(e.target.value)}
            className='neo-border pl-8 pr-4 py-2 font-bold text-sm bg-background min-w-[150px]'>
            <option value=''>All Games</option>
            <optgroup label='── SPORTS ──'>
              {GAMES.filter(g => g.category === 'sports').map(g => (
                <option key={g.label} value={g.label}>{g.label}</option>
              ))}
            </optgroup>
            <optgroup label='── ESPORTS ──'>
              {GAMES.filter(g => g.category === 'esports').map(g => (
                <option key={g.label} value={g.label}>{g.label}</option>
              ))}
            </optgroup>
            <optgroup label='── OTHER ──'>
              {GAMES.filter(g => g.category === 'other').map(g => (
                <option key={g.label} value={g.label}>{g.label}</option>
              ))}
            </optgroup>
          </select>
        </div>

        {/* Status filter */}
        <div className='relative'>
          <Filter className='absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground' size={14} />
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className='neo-border pl-8 pr-4 py-2 font-bold text-sm bg-background min-w-[150px]'>
            <option value=''>All Statuses</option>
            {ALL_STATUSES.map(s => (
              <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
            ))}
          </select>
        </div>

        {/* View toggle */}
        <div className='flex neo-border overflow-hidden'>
          <button
            onClick={() => setViewMode('calendar')}
            className={cn('px-3 py-2 transition-colors', viewMode === 'calendar' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted')}>
            <Calendar size={16} />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={cn('px-3 py-2 transition-colors border-l-2 border-foreground', viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted')}>
            <List size={16} />
          </button>
        </div>
      </div>

      {/* ── Legend ── */}
      <div className='flex flex-wrap gap-3 mb-4'>
        {Object.entries(STATUS_CONFIG).slice(0, 6).map(([key, cfg]) => (
          <div key={key} className='flex items-center gap-1.5 text-xs font-bold'>
            <span className={cn('w-2.5 h-2.5 rounded-full', cfg.dot)} />
            {cfg.label}
          </div>
        ))}
        <div className='flex items-center gap-1.5 text-xs font-bold text-muted-foreground'>
          <span className='w-2.5 h-2.5 rounded-full border-2 border-dashed border-orange-400' />
          Reg. Deadline
        </div>
      </div>

      {/* ── Calendar View ── */}
      {viewMode === 'calendar' && (
        <div className='neo-card overflow-hidden'>
          {/* Day headers */}
          <div className='grid grid-cols-7 border-b-4 border-foreground'>
            {DAY_NAMES.map(d => (
              <div key={d} className='py-2 text-center text-xs font-black uppercase tracking-widest border-r-2 last:border-r-0 border-foreground/20'>
                {d}
              </div>
            ))}
          </div>

          {/* Weeks */}
          {weeks.map((week, wi) => (
            <div key={wi} className='grid grid-cols-7 border-b-2 last:border-b-0 border-foreground/10'>
              {week.map((day, di) => {
                if (!day) {
                  return <div key={di} className='min-h-[90px] border-r-2 last:border-r-0 border-foreground/10 bg-muted/20' />;
                }
                const key = toDateKey(day);
                const events = eventMap.get(key);
                const isToday = sameDay(day, now);
                const isSelected = selectedDay ? sameDay(day, selectedDay) : false;
                const isPast = day < new Date(now.getFullYear(), now.getMonth(), now.getDate());
                const totalDots = (events?.starts.length ?? 0) + (events?.regEnds.length ?? 0) + (events?.ongoing.length ?? 0);

                return (
                  <div
                    key={di}
                    onClick={() => setSelectedDay(isSelected ? null : day)}
                    className={cn(
                      'min-h-[90px] p-1.5 border-r-2 last:border-r-0 border-foreground/10 cursor-pointer transition-colors',
                      isSelected ? 'bg-primary/10 ring-2 ring-inset ring-primary' : 'hover:bg-muted/40',
                      isPast && !isToday && 'opacity-60'
                    )}>
                    {/* Date number */}
                    <div className={cn(
                      'w-7 h-7 flex items-center justify-center text-sm font-black mb-1',
                      isToday ? 'bg-primary text-primary-foreground rounded-none neo-border' : ''
                    )}>
                      {day.getDate()}
                    </div>

                    {/* Event chips — up to 3 visible, then +N */}
                    <div className='space-y-0.5'>
                      {events?.starts.slice(0, 2).map(t => {
                        const cfg = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.draft;
                        return (
                          <div
                            key={t._id + '-start'}
                            onClick={e => { e.stopPropagation(); navigate(`/tournaments/${t._id}`); }}
                            title={t.name}
                            className={cn('flex items-center gap-1 px-1.5 py-0.5 text-xs font-bold truncate cursor-pointer hover:opacity-80', cfg.bg, cfg.text)}>
                            <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', cfg.dot)} />
                            <span className='truncate hidden sm:block'>{t.name}</span>
                          </div>
                        );
                      })}
                      {events?.ongoing.slice(0, Math.max(0, 2 - (events?.starts.length ?? 0))).map(t => {
                        const cfg = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.draft;
                        return (
                          <div
                            key={t._id + '-ongoing'}
                            onClick={e => { e.stopPropagation(); navigate(`/tournaments/${t._id}`); }}
                            title={t.name}
                            className={cn('flex items-center gap-1 px-1.5 py-0.5 text-xs font-bold truncate cursor-pointer hover:opacity-80', cfg.bg, cfg.text)}>
                            <span className={cn('w-1.5 h-1.5 flex-shrink-0 opacity-60', cfg.dot)} />
                            <span className='truncate hidden sm:block'>{t.name}</span>
                          </div>
                        );
                      })}
                      {events?.regEnds.slice(0, totalDots < 3 ? 1 : 0).map(t => (
                        <div
                          key={t._id + '-reg'}
                          onClick={e => { e.stopPropagation(); navigate(`/tournaments/${t._id}`); }}
                          title={`Reg. closes: ${t.name}`}
                          className='flex items-center gap-1 px-1.5 py-0.5 text-xs font-bold truncate border border-dashed border-orange-400 text-orange-700 cursor-pointer hover:opacity-80 bg-orange-50 dark:bg-orange-950/30 dark:text-orange-400'>
                          <Clock size={10} className='flex-shrink-0' />
                          <span className='truncate hidden sm:block'>{t.name}</span>
                        </div>
                      ))}
                      {totalDots > 2 && (
                        <div className='px-1.5 py-0.5 text-xs font-black text-muted-foreground'>
                          +{totalDots - 2} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* ── List View ── */}
      {viewMode === 'list' && (
        <div className='space-y-3'>
          {monthTournaments.length === 0 ? (
            <div className='neo-card p-12 text-center'>
              <Calendar size={48} className='mx-auto text-muted-foreground mb-4' />
              <h3 className='text-2xl font-black mb-2'>NO TOURNAMENTS THIS MONTH</h3>
              <p className='text-muted-foreground'>Try changing your filters or navigating to another month.</p>
            </div>
          ) : (
            monthTournaments.map(t => {
              const cfg = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.draft;
              const startD = new Date(t.startDate);
              return (
                <div
                  key={t._id}
                  className='neo-card p-4 flex items-start gap-4 cursor-pointer hover:translate-x-0.5 hover:translate-y-0.5 transition-transform'
                  onClick={() => navigate(`/tournaments/${t._id}`)}>
                  {/* Date block */}
                  <div className='neo-border flex-shrink-0 w-14 text-center py-2'>
                    <p className='text-xs font-black text-muted-foreground uppercase'>{MONTH_NAMES[startD.getMonth()].slice(0, 3)}</p>
                    <p className='text-2xl font-black leading-none'>{startD.getDate()}</p>
                  </div>

                  <div className='flex-1 min-w-0'>
                    <div className='flex items-start justify-between gap-2 mb-1'>
                      <h3 className='font-black text-lg leading-tight truncate'>{t.name}</h3>
                      <span className={cn('flex-shrink-0 text-xs font-black px-2 py-1 neo-border', cfg.bg, cfg.text)}>
                        {cfg.label.toUpperCase()}
                      </span>
                    </div>
                    <div className='flex flex-wrap gap-3 text-sm text-muted-foreground'>
                      <span className='flex items-center gap-1'><Gamepad2 size={13} /> {t.game}</span>
                      <span className='flex items-center gap-1'><Flag size={13} /> Starts {fmtShort(t.startDate)}</span>
                      <span className='flex items-center gap-1'><Clock size={13} /> Reg. ends {fmtShort(t.registrationEnd)}</span>
                    </div>
                  </div>

                  <ExternalLink size={16} className='flex-shrink-0 text-muted-foreground mt-1' />
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ── Selected Day Panel ── */}
      {selectedDay && viewMode === 'calendar' && (
        <div className='mt-4 neo-card p-5'>
          <h3 className='font-black text-xl mb-4 flex items-center gap-2'>
            <Calendar size={18} className='text-primary' />
            {selectedDay.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase()}
            {selectedTotal === 0 && <span className='text-muted-foreground font-normal text-base ml-2'>— No events</span>}
          </h3>

          {selectedTotal === 0 ? (
            <p className='text-muted-foreground text-sm'>No tournaments are active or have events on this day.</p>
          ) : (
            <div className='space-y-3'>
              {selectedEvents.starts.length > 0 && (
                <div>
                  <p className='text-xs font-black uppercase tracking-widest text-muted-foreground mb-2'>TOURNAMENT STARTS</p>
                  <div className='space-y-2'>
                    {selectedEvents.starts.map(t => {
                      const cfg = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.draft;
                      return (
                        <div
                          key={t._id}
                          className='flex items-center justify-between neo-border p-3 cursor-pointer hover:bg-muted/30 transition-colors'
                          onClick={() => navigate(`/tournaments/${t._id}`)}>
                          <div className='flex items-center gap-3'>
                            <span className={cn('w-3 h-3 rounded-full flex-shrink-0', cfg.dot)} />
                            <div>
                              <p className='font-black'>{t.name}</p>
                              <p className='text-xs text-muted-foreground'>{t.game} · {t.tournamentType.replace('-', ' ').toUpperCase()}</p>
                            </div>
                          </div>
                          <div className='flex items-center gap-2'>
                            <span className={cn('text-xs font-black px-2 py-1', cfg.bg, cfg.text)}>{cfg.label.toUpperCase()}</span>
                            <ExternalLink size={14} className='text-muted-foreground' />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {selectedEvents.ongoing.length > 0 && (
                <div>
                  <p className='text-xs font-black uppercase tracking-widest text-muted-foreground mb-2'>ONGOING</p>
                  <div className='space-y-2'>
                    {selectedEvents.ongoing.map(t => {
                      const cfg = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.draft;
                      return (
                        <div
                          key={t._id}
                          className='flex items-center justify-between neo-border p-3 cursor-pointer hover:bg-muted/30 transition-colors'
                          onClick={() => navigate(`/tournaments/${t._id}`)}>
                          <div className='flex items-center gap-3'>
                            <span className={cn('w-3 h-3 rounded-full flex-shrink-0 opacity-60', cfg.dot)} />
                            <div>
                              <p className='font-black'>{t.name}</p>
                              <p className='text-xs text-muted-foreground'>{t.game} · Ends {fmtShort(t.endDate!)}</p>
                            </div>
                          </div>
                          <div className='flex items-center gap-2'>
                            <span className={cn('text-xs font-black px-2 py-1', cfg.bg, cfg.text)}>{cfg.label.toUpperCase()}</span>
                            <ExternalLink size={14} className='text-muted-foreground' />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {selectedEvents.regEnds.length > 0 && (
                <div>
                  <p className='text-xs font-black uppercase tracking-widest text-muted-foreground mb-2'>REGISTRATION DEADLINES</p>
                  <div className='space-y-2'>
                    {selectedEvents.regEnds.map(t => {
                      const cfg = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.draft;
                      return (
                        <div
                          key={t._id}
                          className='flex items-center justify-between border-2 border-dashed border-orange-400 p-3 cursor-pointer hover:bg-orange-50 dark:hover:bg-orange-950/20 transition-colors'
                          onClick={() => navigate(`/tournaments/${t._id}`)}>
                          <div className='flex items-center gap-3'>
                            <Clock size={14} className='text-orange-500 flex-shrink-0' />
                            <div>
                              <p className='font-black'>{t.name}</p>
                              <p className='text-xs text-muted-foreground'>{t.game} · Reg. closes {fmt(t.registrationEnd)}</p>
                            </div>
                          </div>
                          <div className='flex items-center gap-2'>
                            <span className={cn('text-xs font-black px-2 py-1', cfg.bg, cfg.text)}>{cfg.label.toUpperCase()}</span>
                            <ExternalLink size={14} className='text-muted-foreground' />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
