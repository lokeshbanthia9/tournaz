import { useState, useEffect } from 'react';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import {
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  Eye,
  User,
  Trophy,
  Calendar,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import {
  getPendingApprovals,
  approveTournament,
  rejectTournament,
} from '../services/tournament.service';
import { type Tournament } from '../types';

export function FacultyApprovalPage() {
  const { user } = useAuthStore();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Check if user is faculty
  const isFaculty = user?.primaryRole === 'faculty';

  // Fetch pending approvals
  const fetchPendingApprovals = async () => {
    try {
      setIsLoading(true);
      const response = await getPendingApprovals();
      if (response.success && response.data) {
        setTournaments(response.data.tournaments);
      }
    } catch (error) {
      toast.error('Failed to load pending approvals');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isFaculty) {
      fetchPendingApprovals();
    }
  }, [isFaculty]);

  // Handle approve tournament
  const handleApprove = async (tournamentId: string) => {
    try {
      const response = await approveTournament(tournamentId);
      if (response.success) {
        toast.success('Tournament approved successfully');
        fetchPendingApprovals(); // Refresh list
      } else {
        toast.error(response.error || 'Failed to approve tournament');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to approve tournament');
    }
  };

  // Handle reject tournament
  const handleReject = async (tournamentId: string) => {
    if (!rejectionReason.trim() || rejectionReason.trim().length < 10) {
      toast.error('Please provide a rejection reason (min 10 characters)');
      return;
    }

    try {
      const response = await rejectTournament(tournamentId, rejectionReason);
      if (response.success) {
        toast.success('Tournament rejected');
        setRejectingId(null);
        setRejectionReason('');
        fetchPendingApprovals(); // Refresh list
      } else {
        toast.error(response.error || 'Failed to reject tournament');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to reject tournament');
    }
  };

  // Filter tournaments
  const filteredTournaments = tournaments.filter(
    tournament =>
      tournament.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tournament.game.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (typeof tournament.organizer === 'object' &&
        tournament.organizer.fullName
          .toLowerCase()
          .includes(searchQuery.toLowerCase()))
  );

  // Format date
  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (!isFaculty) {
    return (
      <div className='p-8 text-center'>
        <AlertCircle className='h-16 w-16 text-red-500 mx-auto mb-4' />
        <h2 className='text-2xl font-bold mb-2'>Access Denied</h2>
        <p className='text-gray-600'>
          Only faculty members can access this page.
        </p>
      </div>
    );
  }

  return (
    <div className='p-6 max-w-6xl mx-auto'>
      {/* Header */}
      <div className='mb-8'>
        <h1 className='text-4xl font-black mb-2'>
          TOURNAMENT <span className='text-primary'>APPROVALS</span>
        </h1>
        <p className='text-lg text-muted-foreground uppercase tracking-wide'>
          REVIEW AND APPROVE TOURNAMENTS
        </p>
      </div>

      {/* Stats */}
      <div className='grid grid-cols-1 md:grid-cols-3 gap-4 mb-8'>
        <div className='neo-card p-4 flex items-center justify-between'>
          <div>
            <p className='text-xs font-black uppercase tracking-widest text-muted-foreground'>
              PENDING REVIEW
            </p>
            <p className='text-2xl font-black mt-1'>{tournaments.length}</p>
          </div>
          <div className='p-3 neo-border bg-yellow-500'>
            <Clock size={24} className='text-white' />
          </div>
        </div>

        <div className='neo-card p-4 flex items-center justify-between'>
          <div>
            <p className='text-xs font-black uppercase tracking-widest text-muted-foreground'>
              THIS MONTH
            </p>
            <p className='text-2xl font-black mt-1'>
              {
                tournaments.filter(
                  t =>
                    new Date(t.createdAt).getMonth() === new Date().getMonth()
                ).length
              }
            </p>
          </div>
          <div className='p-3 neo-border bg-blue-500'>
            <Calendar size={24} className='text-white' />
          </div>
        </div>

        <div className='neo-card p-4 flex items-center justify-between'>
          <div>
            <p className='text-xs font-black uppercase tracking-widest text-muted-foreground'>
              ORGANIZERS
            </p>
            <p className='text-2xl font-black mt-1'>
              {
                [
                  ...new Set(
                    tournaments.map(t =>
                      typeof t.organizer === 'object'
                        ? t.organizer._id
                        : t.organizer
                    )
                  ),
                ].length
              }
            </p>
          </div>
          <div className='p-3 neo-border bg-green-500'>
            <User size={24} className='text-white' />
          </div>
        </div>
      </div>

      {/* Search */}
      <div className='mb-6'>
        <div className='relative'>
          <Search
            className='absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground'
            size={20}
          />
          <input
            type='text'
            placeholder='SEARCH TOURNAMENTS BY NAME, GAME, OR ORGANIZER...'
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className='neo-border w-full pl-12 py-3 text-base'
          />
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className='text-center py-20'>
          <div className='inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary'></div>
          <p className='mt-4 text-lg font-semibold'>
            Loading pending approvals...
          </p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredTournaments.length === 0 && (
        <div className='text-center py-20'>
          <div className='inline-block p-6 neo-border mb-4'>
            <CheckCircle size={48} className='text-green-500' />
          </div>
          <h3 className='text-2xl font-black mb-2'>NO PENDING APPROVALS</h3>
          <p className='text-muted-foreground'>
            All tournaments have been reviewed!
          </p>
        </div>
      )}

      {/* Tournaments List */}
      {!isLoading && filteredTournaments.length > 0 && (
        <div className='space-y-6'>
          {filteredTournaments.map(tournament => (
            <div key={tournament._id} className='neo-card overflow-hidden'>
              <div className='p-6'>
                <div className='flex flex-col lg:flex-row lg:items-start justify-between gap-6 mb-6'>
                  <div className='flex-1'>
                    <div className='flex items-center gap-3 mb-3'>
                      <span className='px-3 py-1 text-sm font-bold rounded-full bg-blue-100 text-blue-800 border-2 border-blue-300'>
                        PENDING APPROVAL
                      </span>
                      <span className='text-sm text-gray-600'>
                        Created: {formatDate(tournament.createdAt)}
                      </span>
                    </div>

                    <h3 className='text-2xl font-black mb-2'>
                      {tournament.name}
                    </h3>

                    <div className='flex flex-wrap items-center gap-4 text-gray-600 mb-4'>
                      <div className='flex items-center gap-2'>
                        <Trophy size={16} />
                        <span className='font-semibold'>{tournament.game}</span>
                      </div>
                      <div className='flex items-center gap-2'>
                        <User size={16} />
                        <span className='font-semibold'>
                          {typeof tournament.organizer === 'object'
                            ? tournament.organizer.fullName
                            : 'Organizer'}
                        </span>
                      </div>
                      <div className='flex items-center gap-2'>
                        <Calendar size={16} />
                        <span className='font-semibold'>
                          Starts: {formatDate(tournament.startDate)}
                        </span>
                      </div>
                    </div>

                    <p className='text-gray-700 line-clamp-2'>
                      {tournament.description}
                    </p>
                  </div>

                  <div className='flex flex-col gap-3 min-w-[200px]'>
                    <Button
                      className='w-full bg-green-600 hover:bg-green-700'
                      onClick={() => handleApprove(tournament._id)}>
                      <CheckCircle className='mr-2' size={18} />
                      Approve
                    </Button>

                    <Button
                      variant='destructive'
                      className='w-full'
                      onClick={() => setRejectingId(tournament._id)}>
                      <XCircle className='mr-2' size={18} />
                      Reject
                    </Button>

                    <Button
                      variant='outline'
                      className='w-full neo-border'
                      asChild>
                      <a
                        href={`/tournaments/${tournament._id}`}
                        target='_blank'
                        rel='noopener noreferrer'>
                        <Eye className='mr-2' size={18} />
                        View Details
                      </a>
                    </Button>
                  </div>
                </div>

                {/* Tournament Details */}
                <div className='grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg'>
                  <div className='text-center'>
                    <div className='text-xs font-bold uppercase text-gray-600'>
                      Format
                    </div>
                    <div className='font-black'>
                      {tournament.tournamentType.replace('-', ' ')}
                    </div>
                  </div>
                  <div className='text-center'>
                    <div className='text-xs font-bold uppercase text-gray-600'>
                      Team Size
                    </div>
                    <div className='font-black'>
                      {tournament.minPlayers}v{tournament.minPlayers}{tournament.substitutes > 0 ? `+${tournament.substitutes}` : ''}
                    </div>
                  </div>
                  <div className='text-center'>
                    <div className='text-xs font-bold uppercase text-gray-600'>
                      Max Teams
                    </div>
                    <div className='font-black'>{tournament.maxTeams}</div>
                  </div>
                  <div className='text-center'>
                    <div className='text-xs font-bold uppercase text-gray-600'>
                      Department
                    </div>
                    <div className='font-black'>{tournament.department}</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reject Modal */}
      {rejectingId && (
        <div className='fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50'>
          <div className='neo-card w-full max-w-md bg-white dark:bg-gray-900 p-6'>
            <h3 className='text-xl font-black mb-4'>Reject Tournament</h3>
            <p className='text-gray-600 mb-4'>
              Please provide a reason for rejecting this tournament. This will
              be visible to the organizer.
            </p>

            <div className='mb-6'>
              <label className='block text-sm font-bold uppercase mb-2'>
                Rejection Reason *
              </label>
              <textarea
                value={rejectionReason}
                onChange={e => setRejectionReason(e.target.value)}
                className='neo-border w-full px-4 py-3 min-h-[100px]'
                placeholder='Explain why this tournament is being rejected...'
                required
              />
              <p className='text-sm text-gray-600 mt-2'>
                Must be at least 10 characters
              </p>
            </div>

            <div className='flex justify-end gap-3'>
              <Button
                variant='outline'
                onClick={() => {
                  setRejectingId(null);
                  setRejectionReason('');
                }}>
                Cancel
              </Button>
              <Button
                variant='destructive'
                onClick={() => handleReject(rejectingId)}
                disabled={rejectionReason.trim().length < 10}>
                Reject Tournament
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
