import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { QuickActions } from '../../components/dashboard/QuickActions';
import { OrganizerApplications } from '../../components/dashboard/OrganizerApplications';
import { StatCard } from '../../components/dashboard/StatCard';
import { TournamentCard } from '../../components/dashboard/TournamentCard';
import { approveTournament, rejectTournament } from '../../services/tournament.service';
import {
  Trophy,
  Users,
  Zap,
  Flame,
  CheckCircle,
  RefreshCw,
  ArrowRight,
  Clock,
  XCircle,
} from 'lucide-react';
import { facultyService } from '../../services/faculty.service';
import { toast } from 'sonner';
import { type DashboardData } from '../../types';

interface FacultyDashboardProps {
  user: any;
  dashboardData: DashboardData;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onRefresh?: () => void;
}

export function FacultyDashboard({
  user,
  dashboardData,
  loading = false,
  error = null,
  onRetry,
  onRefresh,
}: FacultyDashboardProps) {
  const [processingApplication, setProcessingApplication] = useState<
    string | null
  >(null);

  const [processingTournament, setProcessingTournament] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const {
    stats,
    activeTournaments = [],
    availableTournaments = [],
    organizerApplications = [],
    pendingApprovals = [],
  } = dashboardData;

  const handleApproveTournament = async (tournamentId: string) => {
    try {
      setProcessingTournament(tournamentId);
      await approveTournament(tournamentId);
      toast.success('Tournament approved');
      onRefresh?.();
    } catch (error: any) {
      toast.error(error.message || 'Failed to approve tournament');
    } finally {
      setProcessingTournament(null);
    }
  };

  const handleRejectTournament = async () => {
    if (!rejectingId || rejectionReason.trim().length < 10) return;
    try {
      setProcessingTournament(rejectingId);
      await rejectTournament(rejectingId, rejectionReason);
      toast.success('Tournament rejected');
      setRejectingId(null);
      setRejectionReason('');
      onRefresh?.();
    } catch (error: any) {
      toast.error(error.message || 'Failed to reject tournament');
    } finally {
      setProcessingTournament(null);
    }
  };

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

  const handleReviewApplications = () => {
    document.getElementById('applications-section')?.scrollIntoView({
      behavior: 'smooth',
    });
  };

  const handleApproveApplication = async (userId: string) => {
    try {
      setProcessingApplication(userId);
      await facultyService.verifyOrganizer(userId, 'approved');
      toast.success('Application approved successfully');
      onRefresh?.();
    } catch (error: any) {
      toast.error(error.message || 'Failed to approve application');
    } finally {
      setProcessingApplication(null);
    }
  };

  const handleRejectApplication = async (userId: string) => {
    const feedback = prompt('Enter rejection reason (minimum 10 characters):');
    if (!feedback || feedback.trim().length < 10) {
      toast.error('Rejection reason must be at least 10 characters');
      return;
    }

    try {
      setProcessingApplication(userId);
      await facultyService.verifyOrganizer(userId, 'rejected', feedback);
      toast.success('Application rejected');
      onRefresh?.();
    } catch (error: any) {
      toast.error(error.message || 'Failed to reject application');
    } finally {
      setProcessingApplication(null);
    }
  };

  return (
    <DashboardLayout
      user={user}
      loading={loading}
      error={error}
      onRetry={onRetry}>
      {/* Quick Actions */}
      <QuickActions
        userRole={user.primaryRole}
        onReviewApplications={handleReviewApplications}
        pendingApplications={organizerApplications.length}
      />

      {/* Stats Cards (inline) */}
      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10'>
        {statCards.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      {/* Pending Tournament Approvals */}
      <div className='mb-10' id='pending-approvals-section'>
        <div className='flex items-center justify-between mb-6'>
          <h2 className='text-2xl font-black uppercase tracking-wider'>
            <span className='inline-block w-3 h-3 bg-yellow-500 mr-3'></span>
            PENDING TOURNAMENT APPROVALS
            {pendingApprovals.length > 0 && (
              <span className='ml-3 px-2 py-0.5 text-sm bg-yellow-500 text-white rounded-full'>
                {pendingApprovals.length}
              </span>
            )}
          </h2>
          <Button variant='ghost' asChild className='font-black uppercase tracking-wider'>
            <Link to='/faculty/approvals'>
              VIEW ALL
              <ArrowRight size={16} className='ml-2' />
            </Link>
          </Button>
        </div>

        {pendingApprovals.length === 0 ? (
          <Card>
            <CardContent className='p-6 text-center'>
              <CheckCircle className='h-10 w-10 text-green-500 mx-auto mb-3' />
              <p className='font-semibold text-muted-foreground'>No tournaments awaiting approval</p>
            </CardContent>
          </Card>
        ) : (
          <div className='space-y-4'>
            {pendingApprovals.slice(0, 5).map(tournament => (
              <Card key={tournament._id} className='neo-card'>
                <CardContent className='p-5'>
                  <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
                    <div className='flex-1'>
                      <div className='flex items-center gap-2 mb-1'>
                        <Clock className='h-4 w-4 text-yellow-500' />
                        <span className='text-xs font-bold uppercase text-yellow-600'>Pending Approval</span>
                      </div>
                      <h3 className='text-lg font-black'>{tournament.name}</h3>
                      <p className='text-sm text-muted-foreground'>
                        {tournament.game} · {tournament.tournamentType.replace('-', ' ')} ·{' '}
                        {typeof tournament.organizer === 'object' ? tournament.organizer.fullName : 'Organizer'}
                      </p>
                    </div>
                    <div className='flex gap-2'>
                      <Button
                        size='sm'
                        className='bg-green-600 hover:bg-green-700'
                        disabled={processingTournament === tournament._id}
                        onClick={() => handleApproveTournament(tournament._id)}>
                        <CheckCircle className='h-4 w-4 mr-1' />
                        Approve
                      </Button>
                      <Button
                        size='sm'
                        variant='destructive'
                        disabled={processingTournament === tournament._id}
                        onClick={() => setRejectingId(tournament._id)}>
                        <XCircle className='h-4 w-4 mr-1' />
                        Reject
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {rejectingId && (
        <div className='fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50'>
          <div className='neo-card w-full max-w-md bg-white dark:bg-gray-900 p-6'>
            <h3 className='text-xl font-black mb-4'>Reject Tournament</h3>
            <textarea
              value={rejectionReason}
              onChange={e => setRejectionReason(e.target.value)}
              className='neo-border w-full px-4 py-3 min-h-[100px] mb-2'
              placeholder='Explain why this tournament is being rejected (min 10 chars)...'
            />
            <p className='text-xs text-muted-foreground mb-4'>Must be at least 10 characters</p>
            <div className='flex justify-end gap-3'>
              <Button variant='outline' onClick={() => { setRejectingId(null); setRejectionReason(''); }}>
                Cancel
              </Button>
              <Button
                variant='destructive'
                onClick={handleRejectTournament}
                disabled={rejectionReason.trim().length < 10 || !!processingTournament}>
                Reject Tournament
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Organizer Applications */}
      {organizerApplications.length > 0 ? (
        <div className='mb-10'>
          <OrganizerApplications
            applications={organizerApplications}
            onApprove={handleApproveApplication}
            onReject={handleRejectApplication}
            processingId={processingApplication}
          />
        </div>
      ) : (
        <Card className='mb-10'>
          <CardContent className='p-8 text-center'>
            <CheckCircle className='h-12 w-12 text-green-500 mx-auto mb-4' />
            <h3 className='text-xl font-bold mb-2'>No Pending Applications</h3>
            <p className='text-muted-foreground mb-4'>
              All organizer applications have been reviewed.
            </p>
            <Button variant='outline' onClick={onRefresh}>
              <RefreshCw className='h-4 w-4 mr-2' />
              Refresh
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Active Tournaments (inline) */}
      {activeTournaments.length > 0 && (
        <div className='mb-10'>
          <div className='flex items-center justify-between mb-6'>
            <h2 className='text-2xl font-black uppercase tracking-wider'>
              <span className='inline-block w-3 h-3 bg-primary mr-3'></span>
              ACTIVE TOURNAMENTS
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

      {/* Available Tournaments (inline) */}
      {availableTournaments.length > 0 && (
        <div>
          <div className='flex items-center justify-between mb-6'>
            <h2 className='text-2xl font-black uppercase tracking-wider'>
              <span className='inline-block w-3 h-3 bg-blue-500 mr-3'></span>
              AVAILABLE TOURNAMENTS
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
            {availableTournaments.slice(0, 3).map(tournament => (
              <TournamentCard
                key={tournament._id}
                tournament={tournament}
                showActions={tournament.status === 'registration_open'}
              />
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
