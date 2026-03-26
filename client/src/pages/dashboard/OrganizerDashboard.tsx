import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { QuickActions } from '../../components/dashboard/QuickActions';
import { StatCard } from '../../components/dashboard/StatCard';
import { TournamentCard } from '../../components/dashboard/TournamentCard';
import {
  Trophy,
  Users,
  Zap,
  Flame,
  Shield,
  ArrowRight,
  FileText,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { type DashboardData } from '../../types';

interface OrganizerDashboardProps {
  user: any;
  dashboardData: DashboardData;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  myTournaments?: any[];
}

export function OrganizerDashboard({
  user,
  dashboardData,
  loading = false,
  error = null,
  onRetry,
  myTournaments = [],
}: OrganizerDashboardProps) {
  const { stats, activeTournaments = [], myTeams = [] } = dashboardData;

  // Stats cards (inline)
  const statCards = [
    {
      label: 'TOURNAMENTS',
      value: stats.tournamentsJoined,
      icon: Trophy,
      color: 'bg-amber-500',
      change: '+0',
    },
    {
      label: 'TEAMS',
      value: stats.teamsCount,
      icon: Users,
      color: 'bg-blue-500',
      change: '+0',
    },
    {
      label: 'WIN RATE',
      value: `${stats.winRate}%`,
      icon: Zap,
      color: 'bg-emerald-500',
      change: stats.winRate > 50 ? '+5' : '-2',
    },
    {
      label: 'RATING',
      value: stats.rating || 1500,
      icon: Flame,
      color: 'bg-rose-500',
      change: '+0',
    },
  ];

  // Filter organizer's tournaments by status
  const draftTournaments = myTournaments.filter(t => t.status === 'draft');
  const pendingTournaments = myTournaments.filter(
    t => t.status === 'pending_approval'
  );
  const activeTournamentsCount = myTournaments.filter(t =>
    ['registration_open', 'ongoing', 'registration_closed'].includes(t.status)
  ).length;

  return (
    <DashboardLayout
      user={user}
      loading={loading}
      error={error}
      onRetry={onRetry}>
      {/* Quick Actions */}
      <QuickActions userRole={user.primaryRole} />

      {/* Stats Cards (inline) */}
      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10'>
        {statCards.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      {/* Organizer Stats (inline) */}
      <div className='grid grid-cols-1 md:grid-cols-3 gap-4 mb-10'>
        <Card className='neo-card'>
          <CardContent className='p-6'>
            <h3 className='text-lg font-bold mb-4 flex items-center gap-2'>
              <FileText className='text-gray-600' />
              Tournament Status
            </h3>
            <div className='space-y-3'>
              <div className='flex justify-between items-center'>
                <span className='text-gray-600'>Drafts:</span>
                <Badge className='bg-gray-500'>{draftTournaments.length}</Badge>
              </div>
              <div className='flex justify-between items-center'>
                <span className='text-gray-600'>Pending Approval:</span>
                <Badge className='bg-blue-500'>
                  {pendingTournaments.length}
                </Badge>
              </div>
              <div className='flex justify-between items-center'>
                <span className='text-gray-600'>Active:</span>
                <Badge className='bg-green-500'>{activeTournamentsCount}</Badge>
              </div>
            </div>
            <Button asChild className='w-full mt-6' variant='outline'>
              <Link to='/tournaments/my'>Manage Tournaments</Link>
            </Button>
          </CardContent>
        </Card>

        {/* Add more organizer widgets here if needed */}
      </div>

      {/* Active Tournaments (inline) */}
      {activeTournaments.length > 0 && (
        <div className='mb-10'>
          <div className='flex items-center justify-between mb-6'>
            <h2 className='text-2xl font-black uppercase tracking-wider'>
              <span className='inline-block w-3 h-3 bg-primary mr-3'></span>
              YOUR ACTIVE TOURNAMENTS
            </h2>
            <Button
              variant='ghost'
              asChild
              className='font-black uppercase tracking-wider'>
              <Link to='/tournaments'>
                VIEW ALL
                <ArrowRight size={16} className='ml-2' />
              </Link>
            </Button>
          </div>

          <div className='grid lg:grid-cols-3 gap-6'>
            {activeTournaments.slice(0, 3).map(tournament => (
              <TournamentCard key={tournament._id} tournament={tournament} />
            ))}
          </div>
        </div>
      )}

      {/* My Teams (inline) */}
      {myTeams.length > 0 && (
        <div className='mb-10'>
          <div className='flex items-center justify-between mb-6'>
            <h2 className='text-2xl font-black uppercase tracking-wider'>
              <span className='inline-block w-3 h-3 bg-green-500 mr-3'></span>
              YOUR TEAMS
            </h2>
            <Button
              variant='ghost'
              asChild
              className='font-black uppercase tracking-wider'>
              <Link to='/teams'>
                VIEW ALL
                <ArrowRight size={16} className='ml-2' />
              </Link>
            </Button>
          </div>

          <div className='grid md:grid-cols-2 lg:grid-cols-3 gap-6'>
            {myTeams.slice(0, 3).map(team => (
              <Card key={team._id} className='neo-card overflow-hidden'>
                <CardContent className='p-6'>
                  <div className='flex items-center justify-between mb-4'>
                    <div className='flex items-center gap-3'>
                      <div className='p-2 neo-border bg-primary/10'>
                        <Shield size={20} className='text-primary' />
                      </div>
                      <div>
                        <h3 className='text-xl font-black'>{team.name}</h3>
                        {team.tag && (
                          <p className='text-sm text-muted-foreground font-semibold'>
                            [{team.tag}]
                          </p>
                        )}
                      </div>
                    </div>
                    <div
                      className={cn(
                        'px-3 py-1 text-xs font-black neo-border uppercase',
                        team.status === 'active'
                          ? 'bg-green-500'
                          : 'bg-gray-500',
                        'text-white'
                      )}>
                      {team.status.toUpperCase()}
                    </div>
                  </div>

                  <div className='space-y-3'>
                    <div className='flex items-center justify-between'>
                      <span className='text-sm font-semibold'>Players</span>
                      <span className='font-black'>
                        {team.playerCount || team.players?.length || 0}
                      </span>
                    </div>
                    <div className='flex items-center justify-between'>
                      <span className='text-sm font-semibold'>Tournaments</span>
                      <span className='font-black'>
                        {team.currentTournaments?.length || 0}
                      </span>
                    </div>
                  </div>

                  <Button className='w-full mt-6' asChild>
                    <Link to={`/teams/${team._id}`}>VIEW TEAM</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
