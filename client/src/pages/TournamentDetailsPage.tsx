import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import {
  Calendar,
  Users,
  Trophy,
  Clock,
  MapPin,
  Settings,
  AlertCircle,
  CheckCircle,
  XCircle,
  ChevronLeft,
  Share2,
  Bookmark,
  Crown,
  Target,
  TrendingUp,
  User,
  Shield,
  Award,
  Gamepad2,
  Edit,
  Trash2,
  Eye,
  Users as UsersIcon,
  Zap,
  Flag,
  Layers,
  UserPlus,
} from 'lucide-react';
import { cn } from '../lib/utils';
import useAuthStore from '../store/authStore';
import {
  getTournament,
  deleteTournament,
  submitForApproval,
  approveTournament,
  rejectTournament,
  generateBracket,
  reportMatchResult,
  startBracket,
  resetBracket,
} from '../services/tournament.service';
import { tournamentRegistrationService } from '../services/tournamentRegistration.service';
import { type Tournament, type BracketData } from '../types';
import { SingleEliminationViewer, type SEBracketData } from '../components/tournament/SingleEliminationViewer';
import { DoubleEliminationViewer, type DEBracketData } from '../components/tournament/DoubleEliminationViewer';

export function TournamentDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [isGeneratingBracket, setIsGeneratingBracket] = useState(false);
  const [isStartingBracket, setIsStartingBracket] = useState(false);
  const [isResettingBracket, setIsResettingBracket] = useState(false);

  // Fetch tournament details
  const fetchTournamentDetails = async () => {
    if (!id) return;

    try {
      setIsLoading(true);
      const response = await getTournament(id);
      console.log('getTournament returns:', response);
      console.log('response.data:', response.data);
      console.log('response.data.tournament:', response.data?.tournament);
      if (response.success && response.data) {
        setTournament(response.data.tournament);
      } else {
        toast.error(response.error || 'Failed to load tournament');
        navigate('/tournaments');
      }
    } catch (error) {
      toast.error('Failed to load tournament details');
      console.error(error);
      navigate('/tournaments');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTournamentDetails();
  }, [id]);

  // Check if user can manage this tournament
  const canManageTournament = () => {
    if (!user || !tournament) return false;
    if (user.primaryRole === 'admin' || user.primaryRole === 'faculty') return true;
    if (user.primaryRole === 'organizer') {
      return typeof tournament.organizer === 'object'
        ? tournament.organizer._id === user._id
        : tournament.organizer === user._id;
    }
    return false;
  };

  // Faculty and admin can delete any tournament regardless of status
  const canDeleteTournament = () => {
    if (!user || !tournament) return false;
    return ['faculty', 'admin'].includes(user.primaryRole);
  };

  // Check if user can edit this tournament
  const canEditTournament = () => {
    if (!user || !tournament) return false;
    if (user.primaryRole === 'admin' || user.primaryRole === 'faculty') return true;
    if (user.primaryRole === 'organizer') {
      return typeof tournament.organizer === 'object'
        ? tournament.organizer._id === user._id
        : tournament.organizer === user._id;
    }
    return false;
  };

  // Check if user can approve this tournament (faculty only)
  const canApproveTournament = () => {
    if (!user || !tournament) return false;

    // Only faculty can approve
    if (user.primaryRole !== 'faculty') return false;

    // Tournament must be pending approval and require faculty approval
    return (
      tournament.status === 'pending_approval' &&
      tournament.requiresFacultyApproval
    );
  };

  // Handle delete tournament
  const handleDeleteTournament = async () => {
    if (!tournament || (!canEditTournament() && !canDeleteTournament())) return;

    if (
      !confirm(
        `Are you sure you want to delete "${tournament.name}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      setIsProcessing(true);
      const response = await deleteTournament(tournament._id);

      if (response.success) {
        toast.success('Tournament deleted successfully');
        navigate('/tournaments');
      } else {
        toast.error(response.error || 'Failed to delete tournament');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete tournament');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle submit for approval
  const handleSubmitForApproval = async () => {
    if (!tournament || !canEditTournament()) return;

    try {
      setIsProcessing(true);
      const response = await submitForApproval(tournament._id);

      if (response.success) {
        toast.success('Tournament submitted for faculty approval');
        fetchTournamentDetails(); // Refresh data
      } else {
        toast.error(response.error || 'Failed to submit for approval');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit for approval');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle approve tournament
  const handleApproveTournament = async () => {
    if (!tournament || !canApproveTournament()) return;

    try {
      setIsProcessing(true);
      const response = await approveTournament(tournament._id);

      if (response.success) {
        toast.success('Tournament approved successfully');
        fetchTournamentDetails(); // Refresh data
      } else {
        toast.error(response.error || 'Failed to approve tournament');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to approve tournament');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle reject tournament
  const handleRejectTournament = async () => {
    if (!tournament || !canApproveTournament() || !rejectionReason.trim())
      return;

    try {
      setIsProcessing(true);
      const response = await rejectTournament(tournament._id, rejectionReason);

      if (response.success) {
        toast.success('Tournament rejected');
        setShowRejectModal(false);
        setRejectionReason('');
        fetchTournamentDetails(); // Refresh data
      } else {
        toast.error(response.error || 'Failed to reject tournament');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to reject tournament');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle generate bracket
  const handleGenerateBracket = async () => {
    if (!tournament || !canManageTournament()) return;
    try {
      setIsGeneratingBracket(true);
      const response = await generateBracket(tournament._id);
      if (response.success) {
        toast.success('Bracket generated successfully!');
        fetchTournamentDetails(); // Refresh data
      } else {
        toast.error(response.error || 'Failed to generate bracket');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to generate bracket');
    } finally {
      setIsGeneratingBracket(false);
    }
  };

  // Handle start bracket
  const handleStartBracket = async () => {
    if (!tournament || !canManageTournament()) return;
    if (!confirm('Start the tournament? This will lock seeding and prevent bracket regeneration.')) return;
    try {
      setIsStartingBracket(true);
      const response = await startBracket(tournament._id);
      if (response.success) {
        toast.success('Tournament started! Bracket is now locked.');
        fetchTournamentDetails();
      } else {
        toast.error(response.error || 'Failed to start tournament');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to start tournament');
    } finally {
      setIsStartingBracket(false);
    }
  };

  // Handle report match result — updates bracket in-place, no page re-fetch
  const handleReportResult = async (
    matchId: string,
    winnerId: string,
    scores: [number | null, number | null],
    winType: string
  ) => {
    if (!tournament) return;
    try {
      const response = await reportMatchResult(tournament._id, matchId, winnerId, scores, winType);
      if (response.success) {
        toast.success('Match result saved');
        setTournament(prev =>
          prev
            ? { ...prev, bracket: response.data?.bracket ?? prev.bracket, status: response.data?.status ?? prev.status }
            : prev
        );
      } else {
        toast.error(response.error || 'Failed to report result');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || error.message || 'Failed to report result');
    }
  };

  // Handle reset bracket (faculty/admin)
  const handleResetBracket = async () => {
    if (!tournament) return;
    if (!confirm('Reset the bracket? This will delete ALL match results and regenerate a fresh bracket. This cannot be undone.')) return;
    try {
      setIsResettingBracket(true);
      const response = await resetBracket(tournament._id);
      if (response.success) {
        toast.success('Bracket reset successfully');
        fetchTournamentDetails();
      } else {
        toast.error(response.error || 'Failed to reset bracket');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || error.message || 'Failed to reset bracket');
    } finally {
      setIsResettingBracket(false);
    }
  };

  // Convert server SE bracket (flat arrays) to SEBracketData format (named rounds)
  const toSEBracketData = (bracket: BracketData): SEBracketData => {
    const n = bracket.rounds.length;
    const seRoundName = (rI: number) => {
      const fromEnd = n - 1 - rI;
      if (fromEnd === 0) return 'Grand Final';
      if (fromEnd === 1) return 'Semifinals';
      if (fromEnd === 2) return 'Quarterfinals';
      return `Round ${rI + 1}`;
    };
    return {
      type: 'single-elimination',
      rounds: bracket.rounds.map((matches, rI) => ({
        name: seRoundName(rI),
        matches: matches.map(m => ({
          matchId: m.matchId,
          participants: m.participants as [any, any],
          winner: m.winner,
          scores: (m.scores as any) ?? null,
          winType: m.winType ?? null,
        })),
      })),
    };
  };

  // Format date
  const formatDate = (dateString: string | Date) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Format date time
  const formatDateTime = (dateString: string | Date) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Get status color and icon
  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'draft':
        return {
          color: 'bg-gray-100 text-gray-800 border-gray-300',
          icon: Clock,
          label: 'DRAFT',
          description: 'Tournament is being prepared',
        };
      case 'pending_approval':
        return {
          color: 'bg-blue-100 text-blue-800 border-blue-300',
          icon: AlertCircle,
          label: 'PENDING APPROVAL',
          description: 'Waiting for faculty approval',
        };
      case 'registration_open':
        return {
          color: 'bg-yellow-100 text-yellow-800 border-yellow-300',
          icon: AlertCircle,
          label: 'REGISTRATION OPEN',
          description: 'Teams can register now',
        };
      case 'registration_closed':
        return {
          color: 'bg-orange-100 text-orange-800 border-orange-300',
          icon: XCircle,
          label: 'REGISTRATION CLOSED',
          description: 'Registration period has ended',
        };
      case 'ongoing':
        return {
          color: 'bg-green-100 text-green-800 border-green-300',
          icon: Zap,
          label: 'ONGOING',
          description: 'Tournament is in progress',
        };
      case 'completed':
        return {
          color: 'bg-purple-100 text-purple-800 border-purple-300',
          icon: Trophy,
          label: 'COMPLETED',
          description: 'Tournament has concluded',
        };
      case 'cancelled':
        return {
          color: 'bg-red-100 text-red-800 border-red-300',
          icon: XCircle,
          label: 'CANCELLED',
          description: 'Tournament was cancelled',
        };
      case 'rejected':
        return {
          color: 'bg-red-100 text-red-800 border-red-300',
          icon: XCircle,
          label: 'REJECTED',
          description: 'Faculty rejected this tournament',
        };
      default:
        return {
          color: 'bg-gray-100 text-gray-800 border-gray-300',
          icon: Clock,
          label: 'UNKNOWN',
          description: 'Status unknown',
        };
    }
  };

  // Get bracket icon
  const getBracketIcon = (tournamentType: string) => {
    switch (tournamentType) {
      case 'single-elimination':
        return Target;
      case 'double-elimination':
        return TrendingUp;
      case 'round-robin':
        return Layers;
      case 'swiss':
        return Crown;
      default:
        return Trophy;
    }
  };

  if (isLoading) {
    return (
      <div className='p-8 text-center'>
        <div className='inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary'></div>
        <p className='mt-4 text-lg font-semibold'>
          Loading tournament details...
        </p>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className='p-8 text-center'>
        <AlertCircle className='h-16 w-16 text-red-500 mx-auto mb-4' />
        <h2 className='text-2xl font-bold mb-2'>Tournament Not Found</h2>
        <p className='text-gray-600 mb-6'>
          The tournament you're looking for doesn't exist or has been removed.
        </p>
        <Button asChild>
          <Link to='/tournaments'>Browse Tournaments</Link>
        </Button>
      </div>
    );
  }

  const statusInfo = getStatusInfo(tournament.status);
  const StatusIcon = statusInfo.icon;
  const BracketIcon = getBracketIcon(tournament.tournamentType);
  const canManage = canManageTournament();
  const canEdit = canEditTournament();
  const canApprove = canApproveTournament();
  const canDelete = canDeleteTournament();

  return (
    <div className='p-6 max-w-6xl mx-auto'>
      {/* Header */}
      <div className='mb-8'>
        <Button
          variant='ghost'
          onClick={() => navigate('/tournaments')}
          className='mb-6'>
          <ChevronLeft className='mr-2' />
          Back to Tournaments
        </Button>

        <div className='flex flex-col lg:flex-row lg:items-start justify-between gap-6 mb-6'>
          <div className='flex-1'>
            <div className='flex items-center gap-3 mb-4'>
              <span
                className={cn(
                  'px-4 py-2 text-sm font-bold rounded-full border-2 flex items-center gap-2',
                  statusInfo.color
                )}>
                <StatusIcon size={16} />
                {statusInfo.label}
              </span>

              {tournament.isFull && (
                <span className='px-3 py-1 text-sm font-bold rounded-full bg-red-100 text-red-800 border-2 border-red-300'>
                  FULL
                </span>
              )}

              {tournament.canRegister && !tournament.isFull && (
                <span className='px-3 py-1 text-sm font-bold rounded-full bg-green-100 text-green-800 border-2 border-green-300'>
                  JOIN NOW
                </span>
              )}
            </div>

            <h1 className='text-4xl font-black mb-3'>{tournament.name}</h1>

            <div className='flex flex-wrap items-center gap-4 text-gray-600 mb-4'>
              <div className='flex items-center gap-2'>
                <Gamepad2 size={18} />
                <span className='font-semibold'>{tournament.game}</span>
              </div>
              <div className='flex items-center gap-2'>
                <BracketIcon size={18} />
                <span className='font-semibold'>
                  {tournament.tournamentType.replace('-', ' ').toUpperCase()}
                </span>
              </div>
              <div className='flex items-center gap-2'>
                <Users size={18} />
                <span className='font-semibold'>
                  {tournament.minPlayers}
                  {tournament.substitutes > 0 ? `+${tournament.substitutes}` : `v${tournament.minPlayers}`}
                </span>
              </div>
              {tournament.department !== 'All' && (
                <div className='flex items-center gap-2'>
                  <MapPin size={18} />
                  <span className='font-semibold'>{tournament.department}</span>
                </div>
              )}
            </div>
          </div>

          <div className='flex items-center gap-3'>
            {tournament.canRegister && !tournament.isFull && (
              <Button asChild>
                <Link to={`/tournaments/${tournament._id}/register`}>
                  <UserPlus size={18} className='mr-2' />
                  Join Tournament
                </Link>
              </Button>
            )}
            {canManage && (
              <>
                {canEdit && (
                  <Button variant='outline' className='neo-border' asChild>
                    <Link to={`/tournaments/${tournament._id}/edit`}>
                      <Edit size={18} className='mr-2' />
                      Edit
                    </Link>
                  </Button>
                )}
                <Button
                  variant='outline'
                  className='neo-border'
                  onClick={() => {
                    const url = window.location.href;
                    if (navigator.share) {
                      navigator.share({ title: tournament.name, url });
                    } else {
                      navigator.clipboard.writeText(url).then(() =>
                        toast.success('Link copied to clipboard!')
                      );
                    }
                  }}>
                  <Share2 size={18} className='mr-2' />
                  Share
                </Button>
              </>
            )}
            {!canManage && (
              <Button
                variant='outline'
                className='neo-border'
                onClick={() => {
                  const url = window.location.href;
                  if (navigator.share) {
                    navigator.share({ title: tournament.name, url });
                  } else {
                    navigator.clipboard.writeText(url).then(() =>
                      toast.success('Link copied to clipboard!')
                    );
                  }
                }}>
                <Share2 size={18} className='mr-2' />
                Share
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className='grid lg:grid-cols-3 gap-8'>
        {/* Left Column - Main Content */}
        <div className='lg:col-span-2'>
          {/* Status Banner */}
          <div
            className={cn(
              'neo-card p-6 mb-6 border-l-4',
              tournament.status === 'draft'
                ? 'border-l-gray-400'
                : tournament.status === 'pending_approval'
                ? 'border-l-blue-400'
                : tournament.status === 'registration_open'
                ? 'border-l-yellow-400'
                : tournament.status === 'ongoing'
                ? 'border-l-green-400'
                : tournament.status === 'completed'
                ? 'border-l-purple-400'
                : 'border-l-red-400'
            )}>
            <div className='flex items-start gap-4'>
              <div className='p-3 rounded-full bg-opacity-20 bg-current'>
                <StatusIcon size={24} />
              </div>
              <div className='flex-1'>
                <h3 className='text-xl font-black mb-2'>{statusInfo.label}</h3>
                <p className='text-gray-700 dark:text-gray-300'>
                  {statusInfo.description}
                </p>
                {tournament.status === 'rejected' &&
                  tournament.approvalStatus?.rejectionReason && (
                    <div className='mt-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg'>
                      <p className='font-bold text-red-700 dark:text-red-300 mb-1'>
                        Rejection Reason:
                      </p>
                      <p className='text-red-600 dark:text-red-400'>
                        {tournament.approvalStatus.rejectionReason}
                      </p>
                    </div>
                  )}
              </div>
            </div>
          </div>

          {/* Description */}
          <div className='neo-card p-6 mb-6'>
            <h2 className='text-2xl font-black mb-4 flex items-center gap-2'>
              <Trophy className='text-primary' />
              TOURNAMENT OVERVIEW
            </h2>
            <div className='prose max-w-none'>
              <p className='whitespace-pre-line text-gray-700 dark:text-gray-300'>
                {tournament.description || 'No description provided.'}
              </p>
            </div>
          </div>

          {/* Schedule */}
          <div className='neo-card p-6 mb-6'>
            <h2 className='text-2xl font-black mb-4 flex items-center gap-2'>
              <Calendar className='text-primary' />
              SCHEDULE
            </h2>
            <div className='space-y-4'>
              <div className='grid md:grid-cols-2 gap-4'>
                <div className='p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border-2 border-black'>
                  <h3 className='font-bold text-lg mb-2 flex items-center gap-2'>
                    <Clock className='text-blue-600' />
                    Registration Period
                  </h3>
                  <div className='space-y-1'>
                    <div className='flex justify-between'>
                      <span className='text-gray-600'>Opens:</span>
                      <span className='font-semibold'>
                        {tournament.registrationStart
                          ? formatDateTime(tournament.registrationStart)
                          : 'Immediately'}
                      </span>
                    </div>
                    <div className='flex justify-between'>
                      <span className='text-gray-600'>Closes:</span>
                      <span className='font-semibold'>
                        {formatDateTime(tournament.registrationEnd)}
                      </span>
                    </div>
                    {tournament.isRegistrationOpen !== undefined && (
                      <div className='flex justify-between mt-2 pt-2 border-t border-gray-200 dark:border-gray-700'>
                        <span className='text-gray-600'>Status:</span>
                        <span
                          className={cn(
                            'font-bold',
                            tournament.isRegistrationOpen
                              ? 'text-green-600'
                              : 'text-red-600'
                          )}>
                          {tournament.isRegistrationOpen ? 'OPEN' : 'CLOSED'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className='p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border-2 border-black'>
                  <h3 className='font-bold text-lg mb-2 flex items-center gap-2'>
                    <Calendar className='text-green-600' />
                    Tournament Dates
                  </h3>
                  <div className='space-y-1'>
                    <div className='flex justify-between'>
                      <span className='text-gray-600'>Starts:</span>
                      <span className='font-semibold'>
                        {formatDateTime(tournament.startDate)}
                      </span>
                    </div>
                    {tournament.endDate && (
                      <div className='flex justify-between'>
                        <span className='text-gray-600'>Ends:</span>
                        <span className='font-semibold'>
                          {formatDateTime(tournament.endDate)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Rules & Requirements */}
          <div className='neo-card p-6'>
            <h2 className='text-2xl font-black mb-4 flex items-center gap-2'>
              <Shield className='text-primary' />
              RULES & REQUIREMENTS
            </h2>
            <div className='space-y-4'>
              <div className='p-4 bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-300 rounded-lg'>
                <h3 className='font-bold text-lg mb-2 flex items-center gap-2'>
                  <AlertCircle className='text-yellow-600' />
                  Eligibility
                </h3>
                <ul className='list-disc list-inside space-y-2'>
                  <li>All participants must be currently enrolled students</li>
                  {tournament.department !== 'All' && (
                    <li>
                      Only {tournament.department} department students can
                      participate
                    </li>
                  )}
                  {tournament.yearRestriction?.enabled &&
                    tournament.yearRestriction.allowedYears && (
                      <li>
                        Only{' '}
                        {tournament.yearRestriction.allowedYears.join(', ')}{' '}
                        year students can participate
                      </li>
                    )}
                  <li>
                    Teams need {tournament.minPlayers} starters
                    {tournament.substitutes > 0 ? ` (up to ${tournament.minPlayers + tournament.substitutes} with substitutes)` : ''}
                  </li>
                  <li>Fair play and sportsmanship are mandatory</li>
                </ul>
              </div>

              <div className='p-4 bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-300 rounded-lg'>
                <h3 className='font-bold text-lg mb-2 flex items-center gap-2'>
                  <Settings className='text-blue-600' />
                  Tournament Format
                </h3>
                <p className='mb-3'>
                  This tournament uses{' '}
                  <strong className='text-lg'>
                    {tournament.tournamentType.replace('-', ' ').toUpperCase()}
                  </strong>{' '}
                  format.
                </p>
                {tournament.tournamentType === 'single-elimination' && (
                  <p>
                    Lose once and you're eliminated from the tournament.
                    Fast-paced and intense competition.
                  </p>
                )}
                {tournament.tournamentType === 'double-elimination' && (
                  <p>
                    Teams get a second chance after their first loss. Lose twice
                    to be eliminated.
                  </p>
                )}
                {tournament.tournamentType === 'round-robin' && (
                  <p>
                    All teams play against each other in the group stage. Most
                    fair but time-consuming format.
                  </p>
                )}
                {tournament.tournamentType === 'swiss' && (
                  <p>
                    Teams are paired against opponents with similar records.
                    Popular in chess and card games.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Sidebar */}
        <div className='space-y-6'>
          {/* Stats Card */}
          {/* Stats Card */}
          <div className='neo-card p-6'>
            <h3 className='text-xl font-black mb-4 flex items-center gap-2'>
              <Award className='text-primary' />
              TOURNAMENT STATS
            </h3>

            <div className='space-y-4'>
              {/* Capacity - Updated to show solo players too */}
              <div className='p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border-2 border-black'>
                <div className='flex justify-between items-center mb-2'>
                  <span className='font-bold'>Capacity</span>
                  <span
                    className={cn(
                      'font-black text-lg',
                      tournament.isFull ? 'text-red-600' : 'text-green-600'
                    )}>
                    {(tournament.approvedTeamCount || 0) +
                      (tournament.soloPlayers?.length || 0)}
                    /{tournament.maxTeams}
                  </span>
                </div>
                <div className='w-full bg-gray-200 rounded-full h-2.5'>
                  <div
                    className={cn(
                      'h-2.5 rounded-full',
                      tournament.isFull ? 'bg-red-600' : 'bg-green-600'
                    )}
                    style={{
                      width: `${Math.min(
                        100,
                        ((tournament.approvedTeamCount || 0) /
                          tournament.maxTeams) *
                          100
                      )}%`,
                    }}></div>
                </div>
                <div className='flex justify-between text-sm text-gray-600 mt-2'>
                  <span>{tournament.approvedTeamCount || 0} teams</span>
                  <span>{tournament.soloPlayers?.length || 0} solo</span>
                </div>
              </div>

              {/* Registration Type - Updated */}
              <div className='p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border-2 border-black'>
                <div className='font-bold mb-2'>Registration Type</div>
                <div className='flex items-center gap-2 mb-2'>
                  {tournament.registrationType === 'team' && (
                    <UsersIcon size={24} className='text-blue-600' />
                  )}
                  {tournament.registrationType === 'solo' && (
                    <User size={24} className='text-green-600' />
                  )}
                  {tournament.registrationType === 'hybrid' && (
                    <>
                      <UsersIcon size={20} className='text-blue-600' />
                      <User size={20} className='text-green-600' />
                    </>
                  )}
                  <span className='font-black text-lg'>
                    {tournament.registrationType.toUpperCase()}
                  </span>
                </div>
                <p className='text-sm text-gray-600'>
                  {tournament.registrationType === 'team' &&
                    `Teams of ${tournament.minPlayers}${tournament.substitutes > 0 ? `+${tournament.substitutes}` : ''} players`}
                  {tournament.registrationType === 'solo' &&
                    'Individual players only'}
                  {tournament.registrationType === 'hybrid' &&
                    `Teams (${tournament.minPlayers}${tournament.substitutes > 0 ? `+${tournament.substitutes}` : ''}) or individual players`}
                </p>
                {/* Show solo player count if applicable */}
                {(tournament.registrationType === 'solo' ||
                  tournament.registrationType === 'hybrid') && (
                  <div className='mt-2 p-2 bg-green-50 dark:bg-green-900/20 rounded'>
                    <div className='flex items-center gap-2'>
                      <User size={16} className='text-green-600' />
                      <span className='text-sm font-bold'>
                        {tournament.soloPlayers?.length || 0} solo players
                        registered
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Team Size & Format */}
              <div className='grid grid-cols-2 gap-3'>
                <div className='p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border-2 border-black text-center'>
                  <div className='text-xs font-bold uppercase text-gray-600 mb-1'>
                    Team Size
                  </div>
                  <div className='text-2xl font-black'>
                    {tournament.minPlayers}
                    {tournament.substitutes > 0 ? `+${tournament.substitutes}` : `v${tournament.minPlayers}`}
                  </div>
                </div>
                <div className='p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border-2 border-black text-center'>
                  <div className='text-xs font-bold uppercase text-gray-600 mb-1'>
                    Format
                  </div>
                  <div className='text-lg font-bold truncate'>
                    {tournament.tournamentType
                      .split('-')
                      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                      .join(' ')}
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Organizer Info */}
          <div className='neo-card p-6'>
            <h3 className='text-xl font-black mb-4 flex items-center gap-2'>
              <Crown className='text-primary' />
              ORGANIZED BY
            </h3>
            {typeof tournament.organizer === 'object' ? (
              <div className='flex items-center gap-3'>
                <div className='w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center'>
                  <Crown className='text-primary' />
                </div>
                <div>
                  <h4 className='font-bold text-lg'>
                    {tournament.organizer.fullName}
                  </h4>
                  <p className='text-sm text-gray-600'>
                    {tournament.organizer.collegeId}
                  </p>
                  <p className='text-sm text-gray-600'>
                    {tournament.organizer.department}
                  </p>
                </div>
              </div>
            ) : (
              <p className='text-gray-600'>Organizer information</p>
            )}
          </div>
          {/* Approval Status */}
          {tournament.requiresFacultyApproval && (
            <div className='neo-card p-6'>
              <h3 className='text-xl font-black mb-4 flex items-center gap-2'>
                <Shield className='text-primary' />
                APPROVAL STATUS
              </h3>
              <div className='space-y-3'>
                {tournament.approvalStatus?.approved ? (
                  <div className='p-3 bg-green-50 dark:bg-green-900/20 border-2 border-green-300 rounded-lg'>
                    <div className='flex items-center gap-2 mb-1'>
                      <CheckCircle className='text-green-600' />
                      <span className='font-bold text-green-700'>APPROVED</span>
                    </div>
                    <p className='text-sm text-green-600'>
                      Approved on{' '}
                      {tournament.approvalStatus.approvedAt
                        ? formatDate(tournament.approvalStatus.approvedAt)
                        : 'N/A'}
                    </p>
                  </div>
                ) : tournament.status === 'rejected' ? (
                  <div className='p-3 bg-red-50 dark:bg-red-900/20 border-2 border-red-300 rounded-lg'>
                    <div className='flex items-center gap-2 mb-1'>
                      <XCircle className='text-red-600' />
                      <span className='font-bold text-red-700'>REJECTED</span>
                    </div>
                    <p className='text-sm text-red-600'>
                      Rejected on{' '}
                      {tournament.approvalStatus?.approvedAt
                        ? formatDate(tournament.approvalStatus.approvedAt)
                        : 'N/A'}
                    </p>
                  </div>
                ) : (
                  <div className='p-3 bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-300 rounded-lg'>
                    <div className='flex items-center gap-2 mb-1'>
                      <Clock className='text-yellow-600' />
                      <span className='font-bold text-yellow-700'>PENDING</span>
                    </div>
                    <p className='text-sm text-yellow-600'>
                      Waiting for faculty approval
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
          {/* Management Actions */}
          {(canManage || canApprove) && (
            <div className='neo-card p-6'>
              <h3 className='text-xl font-black mb-4'>MANAGEMENT ACTIONS</h3>

              <div className='space-y-3'>
                {/* Submit for approval */}
                {canEdit &&
                  tournament.status === 'draft' &&
                  tournament.requiresFacultyApproval && (
                    <Button
                      className='w-full'
                      onClick={handleSubmitForApproval}
                      disabled={isProcessing}>
                      {isProcessing ? (
                        <div className='flex items-center justify-center gap-2'>
                          <div className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                          Submitting...
                        </div>
                      ) : (
                        <>
                          <Flag className='mr-2' />
                          Submit for Approval
                        </>
                      )}
                    </Button>
                  )}

                {/* Faculty approval buttons */}
                {canApprove && (
                  <>
                    <Button
                      className='w-full bg-green-600 hover:bg-green-700'
                      onClick={handleApproveTournament}
                      disabled={isProcessing}>
                      {isProcessing ? (
                        <div className='flex items-center justify-center gap-2'>
                          <div className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                          Approving...
                        </div>
                      ) : (
                        <>
                          <CheckCircle className='mr-2' />
                          Approve Tournament
                        </>
                      )}
                    </Button>

                    <Button
                      variant='destructive'
                      className='w-full'
                      onClick={() => setShowRejectModal(true)}
                      disabled={isProcessing}>
                      <XCircle className='mr-2' />
                      Reject Tournament
                    </Button>
                  </>
                )}

                {/* Delete button — organizer (draft/pending only) or faculty/admin (any status) */}
                {(canEdit || canDelete) && (
                  <Button
                    variant='destructive'
                    className='w-full'
                    onClick={handleDeleteTournament}
                    disabled={isProcessing}>
                    {isProcessing ? (
                      <div className='flex items-center justify-center gap-2'>
                        <div className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                        Deleting...
                      </div>
                    ) : (
                      <>
                        <Trash2 className='mr-2' />
                        Delete Tournament
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          )}
          {/* View Registrations Button */}
          {/* Registered Teams Component */}
          {tournament.status !== 'draft' && (
            <div className='neo-card p-6'>
              <h3 className='text-xl font-black mb-4'>REGISTERED TEAMS</h3>
              <div className='space-y-3'>
                {/* Progress Bar */}
                <div className='mb-4'>
                  <div className='flex justify-between items-center mb-1'>
                    <span className='text-sm font-bold'>TOURNAMENT FILLED</span>
                    <span className='text-sm font-black'>
                      {Math.round(
                        ((tournament.approvedTeamCount || 0) /
                          tournament.maxTeams) *
                          100
                      )}
                      %
                    </span>
                  </div>
                  <div className='w-full h-2 bg-gray-200 rounded-full overflow-hidden'>
                    <div
                      className='h-full bg-primary'
                      style={{
                        width: `${Math.min(
                          100,
                          ((tournament.approvedTeamCount || 0) /
                            tournament.maxTeams) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                  <p className='text-xs text-gray-600 mt-2 text-center'>
                    {tournament.approvedTeamCount || 0}/{tournament.maxTeams}{' '}
                    teams approved
                  </p>
                </div>

                {/* Quick Stats */}
                <div className='grid grid-cols-2 gap-2 mb-4'>
                  <div className='p-2 bg-green-50 dark:bg-green-900/20 border border-green-200 rounded text-center'>
                    <div className='text-lg font-black text-green-600'>
                      {tournament.registeredTeams?.filter(
                        t => t.status === 'approved'
                      ).length || 0}
                    </div>
                    <div className='text-xs font-bold'>APPROVED</div>
                  </div>
                  <div className='p-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 rounded text-center'>
                    <div className='text-lg font-black text-yellow-600'>
                      {tournament.registeredTeams?.filter(
                        t => t.status === 'pending'
                      ).length || 0}
                    </div>
                    <div className='text-xs font-bold'>PENDING</div>
                  </div>
                </div>

                {/* View All Button */}
                <Button className='w-full' asChild>
                  <Link to={`/tournaments/${tournament._id}/registrations`}>
                    <Eye className='mr-2' />
                    MANAGE REGISTRATIONS
                  </Link>
                </Button>

                {/* Register Button for Non-Managers */}
                {!canManage && tournament.canRegister && !tournament.isFull && (
                  <Button variant='outline' className='w-full mt-2' asChild>
                    <Link to={`/tournaments/${tournament._id}/register`}>
                      REGISTER YOUR TEAM
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          )}
          {/* // After the Registered Teams section, add Solo Players section */}
          {tournament.soloPlayers && tournament.soloPlayers.length > 0 && (
            <div className='neo-card p-6'>
              <h2 className='text-2xl font-black mb-4 flex items-center gap-2'>
                <User className='text-primary' />
                SOLO PLAYERS ({tournament.soloPlayers.length})
              </h2>

              <div className='space-y-2'>
                {tournament.soloPlayers.slice(0, 5).map((player, index) => {
                  const playerData =
                    typeof player.player === 'object' ? player.player : null;

                  return (
                    <div
                      key={index}
                      className='p-3 border-2 border-black rounded-lg flex items-center justify-between'>
                      <div className='flex items-center gap-3'>
                        <div className='w-8 h-8 rounded-full bg-green-100 flex items-center justify-center'>
                          <User size={14} className='text-green-600' />
                        </div>
                        <div>
                          <span className='font-bold'>
                            {playerData?.fullName || 'Unknown Player'}
                          </span>
                          <p className='text-sm text-gray-600'>
                            {playerData?.collegeId}
                          </p>
                        </div>
                      </div>
                      <span className='text-xs font-bold bg-green-100 text-green-800 px-2 py-1 rounded'>
                        SOLO
                      </span>
                    </div>
                  );
                })}

                {tournament.soloPlayers.length > 5 && (
                  <div className='text-center pt-3 border-t border-gray-200'>
                    <p className='text-sm text-gray-600'>
                      +{tournament.soloPlayers.length - 5} more solo players
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Pending Approvals Section (for Organizers/Faculty) */}
          {canManage &&
            tournament.registeredTeams &&
            tournament.registeredTeams.filter(t => t.status === 'pending')
              .length > 0 && (
              <div className='neo-card p-6 border-2 border-yellow-300'>
                <h2 className='text-2xl font-black mb-4 flex items-center gap-2'>
                  <Clock className='text-yellow-600' />
                  PENDING APPROVALS (
                  {
                    tournament.registeredTeams.filter(
                      t => t.status === 'pending'
                    ).length
                  }
                  )
                </h2>

                <div className='space-y-3'>
                  {tournament.registeredTeams
                    .filter(team => team.status === 'pending')
                    .map((team, index) => {
                      const teamData =
                        typeof team.team === 'object' ? team.team : null;
                      const captainData =
                        typeof team.captain === 'object' ? team.captain : null;

                      return (
                        <div
                          key={index}
                          className='p-4 border-2 border-yellow-300 rounded-lg bg-yellow-50 dark:bg-yellow-900/20'>
                          <div className='flex flex-col md:flex-row md:items-center justify-between gap-3'>
                            <div className='flex items-center gap-3'>
                              <div className='w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center'>
                                <Users className='text-yellow-600' />
                              </div>
                              <div>
                                <div className='flex items-center gap-2'>
                                  <span className='font-bold'>
                                    {teamData?.name || 'Unknown Team'}
                                  </span>
                                  {teamData?.tag && (
                                    <span className='text-xs bg-black text-white px-2 py-0.5 rounded'>
                                      [{teamData.tag}]
                                    </span>
                                  )}
                                </div>
                                <p className='text-sm text-gray-600'>
                                  Captain: {captainData?.fullName || 'Unknown'}{' '}
                                  • Players: {team.players?.length || 0}/
                                  {tournament.minPlayers + tournament.substitutes}
                                </p>
                                <p className='text-xs text-yellow-600 font-bold mt-1'>
                                  WAITING FOR APPROVAL
                                </p>
                              </div>
                            </div>

                            <div className='flex gap-2'>
                              <Button
                                size='sm'
                                variant='outline'
                                className='text-green-600 border-green-600 hover:bg-green-50'
                                onClick={async () => {
                                  if (!teamData?._id) return;

                                  if (
                                    confirm(
                                      `Approve "${teamData.name}" for the tournament?`
                                    )
                                  ) {
                                    try {
                                      const response =
                                        await tournamentRegistrationService.approveTeamRegistration(
                                          tournament._id,
                                          teamData._id
                                        );

                                      if (response.success) {
                                        toast.success('Team approved!');
                                        fetchTournamentDetails(); // Refresh data
                                      } else {
                                        toast.error(
                                          response.message ||
                                            'Failed to approve team'
                                        );
                                      }
                                    } catch (error: any) {
                                      toast.error(
                                        error.response?.data?.message ||
                                          'Failed to approve team'
                                      );
                                    }
                                  }
                                }}>
                                <CheckCircle size={14} className='mr-1' />
                                Approve
                              </Button>

                              <Button
                                size='sm'
                                variant='outline'
                                className='text-red-600 border-red-600 hover:bg-red-50'
                                onClick={async () => {
                                  if (!teamData?._id) return;

                                  const reason = prompt(
                                    'Enter rejection reason:'
                                  );
                                  if (reason?.trim()) {
                                    try {
                                      const response =
                                        await tournamentRegistrationService.rejectTeamRegistration(
                                          tournament._id,
                                          teamData._id,
                                          reason
                                        );

                                      if (response.success) {
                                        toast.success('Team rejected');
                                        fetchTournamentDetails(); // Refresh data
                                      } else {
                                        toast.error(
                                          response.message ||
                                            'Failed to reject team'
                                        );
                                      }
                                    } catch (error: any) {
                                      toast.error(
                                        error.response?.data?.message ||
                                          'Failed to reject team'
                                      );
                                    }
                                  }
                                }}>
                                <XCircle size={14} className='mr-1' />
                                Reject
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
        </div>
      </div>

      {/* Bracket Section */}
      <div className='mt-8 neo-card p-6'>
        <div className='flex flex-wrap gap-4 justify-between items-center mb-6'>
          <h2 className='text-2xl font-black flex items-center gap-2'>
            <Target className='text-primary' />
            TOURNAMENT BRACKET
          </h2>
          {canManage && tournament.tournamentType === 'single-elimination' && (
            <div className='flex items-center gap-3 flex-wrap'>
              {!tournament.bracketStarted && (
                <Button
                  variant='outline'
                  onClick={handleGenerateBracket}
                  disabled={isGeneratingBracket}>
                  {isGeneratingBracket ? (
                    <div className='flex items-center justify-center gap-2'>
                      <div className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                      Generating...
                    </div>
                  ) : tournament.bracketGenerated ? 'Re-generate Bracket' : 'Generate Bracket'}
                </Button>
              )}
              {tournament.bracketGenerated && !tournament.bracketStarted && (
                <Button
                  className='bg-green-600 hover:bg-green-700'
                  onClick={handleStartBracket}
                  disabled={isStartingBracket}>
                  {isStartingBracket ? (
                    <div className='flex items-center justify-center gap-2'>
                      <div className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                      Starting...
                    </div>
                  ) : (
                    <>
                      <Zap className='mr-2' size={16} />
                      Start Tournament
                    </>
                  )}
                </Button>
              )}
              {tournament.bracketGenerated &&
                user &&
                ['faculty', 'admin'].includes(user.primaryRole) && (
                  <Button
                    variant='destructive'
                    onClick={handleResetBracket}
                    disabled={isResettingBracket}>
                    {isResettingBracket ? (
                      <div className='flex items-center justify-center gap-2'>
                        <div className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                        Resetting...
                      </div>
                    ) : (
                      'Reset Bracket'
                    )}
                  </Button>
                )}
            </div>
          )}
        </div>
        
        {tournament.bracketGenerated && tournament.bracket ? (
          <>
            {tournament.status === 'completed' && tournament.winner && (
              <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-400 rounded-lg flex items-center gap-3">
                <Trophy className="text-yellow-500" size={24} />
                <div>
                  <p className="font-black text-lg">TOURNAMENT CHAMPION</p>
                  <p className="text-yellow-700 dark:text-yellow-300 font-semibold">
                    {(() => {
                      if (tournament.tournamentType === 'double-elimination') {
                        const b = tournament.bracket as unknown as DEBracketData;
                        return b?.grandFinals?.[0]?.matches?.[0]?.winner?.name ?? 'Champion';
                      }
                      const b = tournament.bracket as BracketData;
                      const lastRound = b.rounds[b.rounds.length - 1];
                      return lastRound?.[0]?.winner?.name ?? 'Champion';
                    })()}
                  </p>
                </div>
              </div>
            )}
            {canManage && tournament.status === 'ongoing' && tournament.bracketStarted && (
              <p className="text-sm text-blue-600 dark:text-blue-400 mb-3 font-semibold">
                Use <strong>+</strong> on a match to record a result, or the <strong>pencil</strong> icon to edit one. Results are locked once the next match has been decided.
              </p>
            )}
            {tournament.tournamentType === 'single-elimination' ? (
              <SingleEliminationViewer
                bracket={toSEBracketData(tournament.bracket as BracketData)}
                canManage={canManage && tournament.status === 'ongoing' && !!tournament.bracketStarted}
                onReportResult={handleReportResult}
              />
            ) : tournament.tournamentType === 'double-elimination' ? (
              <DoubleEliminationViewer
                bracket={tournament.bracket as unknown as DEBracketData}
                canManage={canManage && tournament.status === 'ongoing' && !!tournament.bracketStarted}
                onReportResult={handleReportResult}
              />
            ) : null}
          </>
        ) : (
          <div className='text-center py-12 text-gray-500 bg-gray-50 dark:bg-gray-800 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700'>
            {!['single-elimination', 'double-elimination'].includes(tournament.tournamentType) ? (
               <p className='font-bold'>Bracket generation is only supported for Single Elimination and Double Elimination tournaments.</p>
            ) : canManage && !tournament.bracketGenerated ? (
               <p className='font-bold'>Bracket has not been generated yet. Click "Generate Bracket" to create it, then "Start Tournament" to begin.</p>
            ) : canManage && tournament.bracketGenerated && !tournament.bracketStarted ? (
               <p className='font-bold'>Bracket is ready. Click "Start Tournament" to lock seeding and begin.</p>
            ) : (
               <p className='font-bold'>The bracket has not been generated for this tournament yet.</p>
            )}
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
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
                  setShowRejectModal(false);
                  setRejectionReason('');
                }}
                disabled={isProcessing}>
                Cancel
              </Button>
              <Button
                variant='destructive'
                onClick={handleRejectTournament}
                disabled={isProcessing || rejectionReason.trim().length < 10}>
                {isProcessing ? 'Rejecting...' : 'Reject Tournament'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
