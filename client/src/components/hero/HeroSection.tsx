import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Trophy,
  Zap,
  Users,
  Calendar,
  ArrowRight,
  LayoutDashboard,
  Search,
  Shield,
  ChevronRight,
  Gamepad2,
  CheckCircle,
  Clock,
  UserPlus,
  Flame,
  Swords,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { getTournaments, getPublicStats } from '../../services/tournament.service';
import type { PublicStats } from '../../services/tournament.service';
import useAuthStore from '../../store/authStore';
import type { Tournament } from '../../types';

// ─────────────────────────────────────────────────────────────────────────────
// Brand palette — derived from the BATTLEGROUND shimmer gradient:
//   blue   #2563eb · purple  #9333ea · red  #dc2626
//
// Usage rules:
//   • Large boxes  → neutral bg (neo-card), icon tinted with brand color
//   • Small badges → very soft tint (10-15% opacity bg, full-sat text)
//   • Red          → icons / tiny dots only, never fills
//   • Gradients    → buttons + thin card accent lines only
// ─────────────────────────────────────────────────────────────────────────────

const STYLES = `
  @keyframes fadeInUp {
    from { opacity:0; transform:translateY(26px); }
    to   { opacity:1; transform:translateY(0);    }
  }
  @keyframes shimmer {
    0%   { background-position:-200% center; }
    100% { background-position: 200% center; }
  }
  @keyframes scaleIn {
    from { opacity:0; transform:scale(.9); }
    to   { opacity:1; transform:scale(1);  }
  }

  .anim-up   { animation: fadeInUp .55s cubic-bezier(.22,1,.36,1) both; }
  .anim-scale{ animation: scaleIn  .45s cubic-bezier(.22,1,.36,1) both; }
  .d1{animation-delay: 80ms;} .d2{animation-delay:160ms;}
  .d3{animation-delay:240ms;} .d4{animation-delay:320ms;}
  .d5{animation-delay:400ms;} .d6{animation-delay:480ms;}

  /* card hover lift — neutral shadow, no colour change */
  .lift {
    transition: transform .2s cubic-bezier(.22,1,.36,1),
                box-shadow .2s ease;
  }
  .lift:hover {
    transform: translateY(-4px);
    box-shadow: 4px 8px 0 0 rgba(0,0,0,.8);
  }
  .dark .lift:hover { box-shadow: 4px 8px 0 0 rgba(255,255,255,.15); }

  /* gradient button: hover reveals alternate gradient via opacity overlay */
  .btn-grad {
    position:relative; overflow:hidden;
    transition: transform .2s cubic-bezier(.22,1,.36,1),
                box-shadow .2s ease;
  }
  .btn-grad::before {
    content:''; position:absolute; inset:0;
    background: linear-gradient(135deg, #9333ea, #dc2626);
    opacity:0; transition: opacity .3s ease;
  }
  .btn-grad:hover { transform:translateY(-3px); box-shadow:4px 6px 0 0 rgba(0,0,0,.85); }
  .btn-grad:hover::before { opacity:1; }
  .btn-grad > * { position:relative; z-index:1; }

  .btn-outline {
    transition: transform .2s cubic-bezier(.22,1,.36,1),
                background .2s ease, color .2s ease,
                box-shadow .2s ease;
  }
  .btn-outline:hover {
    transform: translateY(-3px);
    box-shadow: 4px 6px 0 0 rgba(0,0,0,.85);
    background: var(--foreground);
    color: var(--background);
  }
  .dark .btn-outline:hover { box-shadow: 4px 6px 0 0 rgba(255,255,255,.15); }
`;

// ── helpers ───────────────────────────────────────────────────────────────────

const ESPORTS = new Set([
  'BGMI','Valorant','Counter-Strike 2','Free Fire','Call of Duty: Mobile',
  'EA FC (FIFA)','Rocket League','League of Legends','Dota 2','Mobile Legends',
  'Clash Royale','PUBG Mobile','Apex Legends','Street Fighter 6','Tekken 8','Minecraft',
]);

const TYPE_SHORT: Record<string,string> = {
  'single-elimination':'Single Elim.',
  'double-elimination':'Double Elim.',
  'round-robin':'Round Robin',
  swiss:'Swiss',
};

function fmt(d: Date | string) {
  return new Date(d).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
}

// ── count-up ──────────────────────────────────────────────────────────────────

function useCountUp(target: number, duration = 1100) {
  const [n, setN] = useState(0);
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current || target === 0) { setN(target); return; }
    ran.current = true;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - t0) / duration, 1);
      setN(Math.round((1 - Math.pow(1 - p, 3)) * target));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [target]);
  return n;
}

// ── useInView ─────────────────────────────────────────────────────────────────

function useInView(threshold = 0.12) {
  const ref = useRef<HTMLElement>(null);
  const [v, setV] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setV(true); obs.disconnect(); } },
      { threshold },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, v };
}

// ── stat tile — neutral card, brand-coloured icon ─────────────────────────────

function StatTile({
  icon: Icon, target, label, loading, iconCls, gradient, delay,
}: {
  icon: React.ElementType;
  target: number; label: string; loading: boolean;
  iconCls: string;      // icon colour class, e.g. "text-blue-600"
  gradient: string;     // inline CSS gradient for the tile background
  delay: string;
}) {
  const n = useCountUp(loading ? 0 : target);
  return (
    <div
      className={cn('neo-card px-5 py-4 flex items-center gap-4 anim-scale lift cursor-default select-none', delay)}
      style={{ background: gradient }}
    >
      {/* Icon — sits on the same row as number+label, no container box */}
      <Icon className={cn('h-9 w-9 shrink-0', iconCls)} />

      {/* Number + label stacked, naturally aligned to icon */}
      <div className='flex flex-col gap-0.5'>
        {loading
          ? <div className='h-8 w-12 bg-muted/60 animate-pulse rounded' />
          : <span className='text-3xl font-black tabular-nums leading-none'>{n}</span>
        }
        <span className='text-xs font-black uppercase tracking-widest text-muted-foreground leading-tight'>{label}</span>
      </div>
    </div>
  );
}

// ── tournament card ───────────────────────────────────────────────────────────

function TournamentCard({
  t, gradientLine, delay,
}: {
  t: Tournament;
  gradientLine: string;   // inline CSS background value for the top accent line
  delay: string;
}) {
  const navigate = useNavigate();
  const approved = t.approvedTeamCount
    ?? t.registeredTeams?.filter(r => r.status === 'approved').length
    ?? 0;
  const fillPct = t.maxTeams ? Math.min((approved / t.maxTeams) * 100, 100) : 0;
  const isEs = ESPORTS.has(t.game);

  // fill bar: blue → purple → soft red
  const barGradient =
    fillPct > 85 ? 'linear-gradient(90deg,#9333ea,#dc2626)'
    : fillPct > 55 ? 'linear-gradient(90deg,#2563eb,#9333ea)'
    : 'linear-gradient(90deg,#2563eb,#9333ea)';

  return (
    <div
      onClick={() => navigate(`/tournaments/${t._id}`)}
      className={cn('neo-card flex flex-col cursor-pointer overflow-hidden lift anim-up', delay)}
    >
      {/* 2px gradient accent line — the only colour on the card */}
      <div className='h-0.5 shrink-0' style={{ background: gradientLine }} />

      <div className='p-4 flex flex-col gap-3 flex-1'>
        {/* game badge + live indicator */}
        <div className='flex items-center justify-between gap-2'>
          <span className={cn(
            'text-xs font-black px-2 py-0.5 neo-border truncate max-w-[72%]',
            isEs
              ? 'bg-purple-50 text-purple-600 dark:bg-purple-950/30 dark:text-purple-400'
              : 'bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400',
          )}>
            {t.game}
          </span>
          {t.status === 'ongoing' && (
            <span className='flex items-center gap-1 text-xs font-black text-red-600 dark:text-red-500 shrink-0'>
              <span className='w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse' />
              LIVE
            </span>
          )}
        </div>

        {/* name */}
        <h3 className='font-black text-sm leading-snug line-clamp-2 flex-1'>{t.name}</h3>

        {/* fill bar */}
        <div>
          <div className='flex justify-between text-xs text-muted-foreground mb-1'>
            <span className='flex items-center gap-1'><Users className='h-3 w-3'/>{approved}/{t.maxTeams}</span>
            <span>{Math.round(fillPct)}% full</span>
          </div>
          <div className='h-1 bg-muted rounded-full overflow-hidden'>
            <div
              className='h-full rounded-full transition-all duration-700'
              style={{ width:`${fillPct}%`, background: barGradient }}
            />
          </div>
        </div>

        {/* date + type */}
        <div className='flex items-center justify-between text-xs text-muted-foreground'>
          <span className='flex items-center gap-1'><Calendar className='h-3 w-3'/>{fmt(t.startDate)}</span>
          <span className='font-mono'>{TYPE_SHORT[t.tournamentType] ?? t.tournamentType}</span>
        </div>

        {/* view link */}
        <div className='pt-1 border-t border-border flex justify-end'>
          <span className='text-xs font-black flex items-center gap-0.5'
            style={{ background:'linear-gradient(90deg,#2563eb,#9333ea)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>
            VIEW DETAILS <ChevronRight className='h-3 w-3 text-purple-600' />
          </span>
        </div>
      </div>
    </div>
  );
}

// ── section header ────────────────────────────────────────────────────────────

function SectionHead({
  icon: Icon, title, iconCls, onViewAll, visible,
}: {
  icon: React.ElementType; title: string; iconCls: string;
  onViewAll: () => void; visible: boolean;
}) {
  return (
    <div className={cn(
      'flex items-center gap-3 mb-5 transition-all duration-500',
      visible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4',
    )}>
      <div className={cn('p-2 neo-border', iconCls)}>
        <Icon className='h-4 w-4' />
      </div>
      <h2 className='text-xl font-black uppercase tracking-wider flex-1'>{title}</h2>
      <div className='flex-1 hidden sm:block h-px bg-border' />
      <button onClick={onViewAll}
        className='text-xs font-black hover:underline flex items-center gap-1 shrink-0'
        style={{ background:'linear-gradient(90deg,#2563eb,#9333ea)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}
      >
        VIEW ALL <ChevronRight className='h-3 w-3 text-purple-600' />
      </button>
    </div>
  );
}

// ── skeleton ──────────────────────────────────────────────────────────────────

function CardSkeleton() {
  return (
    <div className='neo-card overflow-hidden'>
      <div className='h-0.5 bg-muted' />
      <div className='p-4 space-y-3'>
        <div className='h-4 bg-muted animate-pulse rounded w-1/3' />
        <div className='h-5 bg-muted animate-pulse rounded w-4/5' />
        <div className='h-2 bg-muted animate-pulse rounded' />
        <div className='h-3 bg-muted animate-pulse rounded w-2/3' />
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className='neo-card p-10 text-center text-muted-foreground col-span-full'>
      <Trophy className='h-10 w-10 mx-auto mb-3 opacity-20' />
      <p className='font-semibold'>{message}</p>
    </div>
  );
}

// ── main ──────────────────────────────────────────────────────────────────────

export const HeroSection: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();

  const [stats, setStats] = useState<PublicStats | null>(null);
  const [live,  setLive]  = useState<Tournament[]>([]);
  const [open,  setOpen]  = useState<Tournament[]>([]);
  const [loading, setLoad]= useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [sR, lR, oR] = await Promise.all([
          getPublicStats(),
          getTournaments({ status:'ongoing',            limit:3 }),
          getTournaments({ status:'registration_open',  limit:3 }),
        ]);
        if (sR.success && sR.data) setStats(sR.data);
        if (lR.success && lR.data) setLive(lR.data.tournaments);
        if (oR.success && oR.data) setOpen(oR.data.tournaments);
      } finally { setLoad(false); }
    })();
  }, []);

  const liveSection = useInView();
  const openSection = useInView();
  const howSection  = useInView();

  const firstName = user?.fullName?.split(' ')[0];

  return (
    <>
      <style>{STYLES}</style>

      <div className='max-w-6xl mx-auto px-4 py-8 space-y-14'>

        {/* ── HERO ─────────────────────────────────────────────── */}
        <section className='text-center space-y-7 pt-4'>

          {/* top badge — neutral fill */}
          <div className='inline-flex items-center gap-2 px-4 py-2 neo-border bg-foreground text-background text-xs font-black uppercase tracking-widest anim-up'>
            <Swords className='h-3.5 w-3.5' />
            {isAuthenticated ? `Welcome back, ${firstName}!` : 'VIT Bhopal Tournament Platform'}
            <Swords className='h-3.5 w-3.5' />
          </div>

          {/* headline */}
          <h1 className='text-5xl lg:text-8xl font-black leading-none tracking-tight anim-up d1'>
            <span className='block'>YOUR CAMPUS</span>
            <span className='relative block mt-1'>
              <span style={{
                backgroundImage:'linear-gradient(90deg,#2563eb,#9333ea,#dc2626,#9333ea,#2563eb)',
                backgroundSize:'200% auto',
                animation:'shimmer 4s linear infinite',
                WebkitBackgroundClip:'text',
                WebkitTextFillColor:'transparent',
                backgroundClip:'text',
              }}>
                BATTLEGROUND
              </span>
              {/* subtle glow behind the gradient text */}
              <div className='absolute inset-0 blur-3xl opacity-20 pointer-events-none scale-110'
                style={{ background:'linear-gradient(90deg,#2563eb,#9333ea,#dc2626)' }} />
            </span>
          </h1>

          {/* tagline */}
          <p className='text-lg lg:text-xl font-semibold text-muted-foreground max-w-xl mx-auto anim-up d2'>
            {isAuthenticated && (stats?.ongoingTournaments ?? 0) > 0 ? (
              <>
                <span className='font-black text-foreground'>
                  {stats!.ongoingTournaments} tournament{stats!.ongoingTournaments !== 1 ? 's' : ''}
                </span>{' '}
                live right now. Jump in.
              </>
            ) : (
              'The ultimate arena for campus sports & esports competitions at VIT Bhopal.'
            )}
          </p>

          {/* CTA buttons — gradient primary, outline secondary */}
          <div className='flex flex-col sm:flex-row gap-4 justify-center items-center anim-up d3'>
            {isAuthenticated ? (
              <>
                {/* primary: blue→purple gradient, hover shifts to purple→red */}
                <button
                  className='btn-grad neo-border text-white font-black text-base px-12 py-4 group'
                  style={{ background:'linear-gradient(135deg,#2563eb,#9333ea)', borderColor:'rgba(0,0,0,1)' }}
                  onClick={() => navigate('/dashboard')}
                >
                  <span className='relative z-10 flex items-center gap-3'>
                    <LayoutDashboard className='h-5 w-5' />
                    GO TO DASHBOARD
                    <ArrowRight className='h-4 w-4 group-hover:translate-x-1 transition-transform duration-200' />
                  </span>
                </button>
                <button
                  className='btn-outline neo-border bg-background font-black text-base px-12 py-4 flex items-center gap-3'
                  onClick={() => navigate('/tournaments')}
                >
                  <Search className='h-5 w-5' />
                  BROWSE TOURNAMENTS
                </button>
              </>
            ) : (
              <>
                <button
                  className='btn-grad neo-border text-white font-black text-base px-12 py-4 group'
                  style={{ background:'linear-gradient(135deg,#2563eb,#9333ea)', borderColor:'rgba(0,0,0,1)' }}
                  onClick={() => navigate('/register')}
                >
                  <span className='relative z-10 flex items-center gap-3'>
                    <UserPlus className='h-5 w-5' />
                    GET STARTED FREE
                    <ArrowRight className='h-4 w-4 group-hover:translate-x-1 transition-transform duration-200' />
                  </span>
                </button>
                <button
                  className='btn-outline neo-border bg-background font-black text-base px-12 py-4 flex items-center gap-3'
                  onClick={() => navigate('/tournaments')}
                >
                  <Search className='h-5 w-5' />
                  BROWSE TOURNAMENTS
                </button>
              </>
            )}
          </div>
        </section>

        {/* ── STATS ────────────────────────────────────────────── */}
        <section className='grid grid-cols-2 lg:grid-cols-4 gap-4'>
          <StatTile icon={Flame}    target={stats?.ongoingTournaments   ?? 0} label='Live Now'      loading={loading} iconCls='text-red-500'    gradient='linear-gradient(135deg,rgba(220,38,38,0.06) 0%,transparent 60%)'    delay='d1' />
          <StatTile icon={Clock}    target={stats?.openRegistrations    ?? 0} label='Open Reg.'     loading={loading} iconCls='text-blue-600'   gradient='linear-gradient(135deg,rgba(37,99,235,0.07) 0%,transparent 60%)'     delay='d2' />
          <StatTile icon={Users}    target={stats?.totalTeamsRegistered ?? 0} label='Teams In'      loading={loading} iconCls='text-purple-600' gradient='linear-gradient(225deg,rgba(147,51,234,0.07) 0%,transparent 60%)'    delay='d3' />
          <StatTile icon={Gamepad2} target={stats?.activeGames          ?? 0} label='Active Games'  loading={loading} iconCls='text-blue-600'   gradient='linear-gradient(225deg,rgba(37,99,235,0.06) 0%,transparent 60%)'    delay='d4' />
        </section>

        {/* ── LIVE NOW ─────────────────────────────────────────── */}
        <section ref={liveSection.ref as React.RefObject<HTMLElement>}>
          <SectionHead
            icon={Zap} title='Live Now'
            iconCls='text-red-600 bg-red-50 dark:bg-red-950/30'
            onViewAll={() => navigate('/tournaments?status=ongoing')}
            visible={liveSection.v}
          />
          {loading ? (
            <div className='grid md:grid-cols-3 gap-4'>{[1,2,3].map(i=><CardSkeleton key={i}/>)}</div>
          ) : live.length === 0 ? (
            <EmptyState message='No tournaments are live right now — check back soon!' />
          ) : (
            <div className='grid md:grid-cols-3 gap-4'>
              {live.map((t,i) => (
                <TournamentCard key={t._id} t={t}
                  gradientLine='linear-gradient(90deg,#dc2626,#9333ea)'
                  delay={`d${i+1}`}
                />
              ))}
            </div>
          )}
        </section>

        {/* ── OPEN REGISTRATIONS ───────────────────────────────── */}
        <section ref={openSection.ref as React.RefObject<HTMLElement>}>
          <SectionHead
            icon={Calendar} title='Open Registrations'
            iconCls='text-blue-600 bg-blue-50 dark:bg-blue-950/30'
            onViewAll={() => navigate('/tournaments?status=registration_open')}
            visible={openSection.v}
          />
          {loading ? (
            <div className='grid md:grid-cols-3 gap-4'>{[1,2,3].map(i=><CardSkeleton key={i}/>)}</div>
          ) : open.length === 0 ? (
            <EmptyState message='No registrations are open right now.' />
          ) : (
            <div className='grid md:grid-cols-3 gap-4'>
              {open.map((t,i) => (
                <TournamentCard key={t._id} t={t}
                  gradientLine='linear-gradient(90deg,#2563eb,#9333ea)'
                  delay={`d${i+1}`}
                />
              ))}
            </div>
          )}
        </section>

        {/* ── HOW IT WORKS — neutral cards, coloured icon boxes ── */}
        {!isAuthenticated && (
          <section ref={howSection.ref as React.RefObject<HTMLElement>}>
            <div className={cn(
              'text-center mb-8 transition-all duration-500',
              howSection.v ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6',
            )}>
              <h2 className='text-3xl font-black uppercase tracking-wider'>How It Works</h2>
              <p className='text-muted-foreground mt-2'>Get competing in three steps</p>
            </div>

            <div className='grid md:grid-cols-3 gap-6'>
              {([
                {
                  step:'01', icon:Shield, title:'Register',
                  iconCls:'text-blue-600 bg-blue-50 dark:bg-blue-950/30',
                  desc:'Sign up with your VIT Bhopal college email and complete your profile.',
                  action:'Create Account', path:'/register', delay:'d1',
                },
                {
                  step:'02', icon:Users, title:'Form a Team',
                  iconCls:'text-purple-600 bg-purple-50 dark:bg-purple-950/30',
                  desc:'Create or join a team for your game. Set it public so others can request to join.',
                  action:null, path:null, delay:'d2',
                },
                {
                  step:'03', icon:Trophy, title:'Compete',
                  iconCls:'text-blue-600 bg-blue-50 dark:bg-blue-950/30',
                  desc:'Register for open tournaments, battle through the bracket, and claim glory.',
                  action:'Browse Tournaments', path:'/tournaments', delay:'d3',
                },
              ] as const).map(({ step, icon: Icon, title, iconCls, desc, action, path, delay }) => (
                <div key={step}
                  className={cn(
                    'neo-card p-6 relative overflow-hidden lift',
                    howSection.v ? `anim-up ${delay}` : 'opacity-0',
                  )}
                >
                  {/* large ghost step number */}
                  <div className='absolute top-3 right-4 text-6xl font-black text-muted-foreground/10 select-none leading-none'>
                    {step}
                  </div>
                  <div className='relative z-10 space-y-3'>
                    <div className={cn('p-2 w-fit neo-border', iconCls)}>
                      <Icon className='h-5 w-5' />
                    </div>
                    <h3 className='text-lg font-black'>{title}</h3>
                    <p className='text-sm text-muted-foreground leading-relaxed'>{desc}</p>
                    {action && path && (
                      <button onClick={() => navigate(path)}
                        className='text-xs font-black flex items-center gap-1'
                        style={{ background:'linear-gradient(90deg,#2563eb,#9333ea)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}
                      >
                        {action} <ChevronRight className='h-3 w-3 text-purple-600' />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* sign-in strip */}
            <div className={cn(
              'mt-6 neo-card p-5 flex flex-col sm:flex-row items-center justify-between gap-4',
              howSection.v ? 'anim-up d5' : 'opacity-0',
            )}>
              <div className='flex items-center gap-3'>
                <CheckCircle className='h-5 w-5 text-blue-600 shrink-0' />
                <p className='text-sm font-semibold'>
                  Already have an account?{' '}
                  <span className='text-muted-foreground'>Sign in to access your dashboard.</span>
                </p>
              </div>
              <button
                className='btn-outline neo-border bg-background font-black px-8 py-2.5 shrink-0 text-sm'
                onClick={() => navigate('/login')}
              >
                SIGN IN
              </button>
            </div>
          </section>
        )}
      </div>
    </>
  );
};
