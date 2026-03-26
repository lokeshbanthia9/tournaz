import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { CreateTournamentModal } from '../components/tournament/CreateTournamentModal';
import { toast } from 'sonner';
import { Input } from '../components/ui/input';
import {
  Search,
  Plus,
  Users,
  Calendar,
  Trophy,
  Clock,
  Zap,
  Eye,
  Play,
  CheckCircle,
  XCircle,
  AlertCircle,
  Crown,
  TrendingUp,
  Loader2,
  Edit,
  Trash2,
  Target,
} from 'lucide-react';
import { cn } from '../lib/utils';
import useAuthStore from '../store/authStore';
import {
  getTournaments,
  createTournament,
  deleteTournament,
  submitForApproval,
} from '../services/tournament.service';
import type {
  Tournament,
  TournamentStatus as TournamentStatusType,
} from '../types';

// Status mapping
const statusMapping: Record<string, TournamentStatusType[]> = {
  all: [],
  ongoing: ['ongoing'],
  upcoming: ['registration_open', 'pending_approval'],
  completed: ['completed'],
  registration: ['registration_open'],
};

export function TournamentsPage() {
  const { user } = useAuthStore();
  const [searchParams] = useSearchParams();

  const initialTab = (() => {
    const s = searchParams.get('status');
    if (s === 'ongoing') return 'ongoing';
    if (s === 'registration_open') return 'registration';
    if (s === 'completed') return 'completed';
    return 'all';
  })();

  const [activeTab, setActiveTab] = useState<
    'all' | 'ongoing' | 'upcoming' | 'completed' | 'registration'
  >(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [filters, setFilters] = useState({
    department: 'All',
    tournamentType: '',
    page: 1,
    limit: 12,
  });

  // Fetch tournaments
  const fetchTournaments = async () => {
    try {
      setIsLoading(true);
      const statusFilter =
        activeTab === 'all' ? undefined : statusMapping[activeTab]?.[0];

      const response = await getTournaments({
        ...filters,
        status: statusFilter,
        search: searchQuery || undefined,
      });

      if (response.success && response.data) {
        setTournaments(response.data.tournaments);
      }
    } catch (error) {
      toast.error('Failed to load tournaments');
      console.error('Error fetching tournaments:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchTournaments();
  }, [activeTab, filters.department, filters.tournamentType, searchQuery]);

  // Handle search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTournaments();
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Handle tournament creation
  const handleCreateTournament = async (data: any) => {
    try {
      const response = await createTournament(data);

      if (response.success) {
        toast.success(
          response.message ||
            (data.requiresFacultyApproval
              ? 'Tournament created! Waiting for faculty approval.'
              : 'Tournament created successfully!')
        );
        setShowCreateModal(false);
        fetchTournaments(); // Refresh list
      } else {
        toast.error(response.error || 'Failed to create tournament');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to create tournament');
      console.error('Error creating tournament:', error);
    }
  };

  // Handle delete tournament
  const handleDeleteTournament = async (
    tournamentId: string,
    tournamentName: string
  ) => {
    if (
      !confirm(
        `Are you sure you want to delete "${tournamentName}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      const response = await deleteTournament(tournamentId);

      if (response.success) {
        toast.success('Tournament deleted successfully');
        fetchTournaments(); // Refresh list
      } else {
        toast.error(response.error || 'Failed to delete tournament');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete tournament');
    }
  };

  // Handle submit for approval
  const handleSubmitForApproval = async (tournamentId: string) => {
    try {
      const response = await submitForApproval(tournamentId);

      if (response.success) {
        toast.success('Tournament submitted for faculty approval');
        fetchTournaments(); // Refresh list
      } else {
        toast.error(response.error || 'Failed to submit for approval');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit for approval');
    }
  };

  // ========== STATUS TABS ==========
  const statusTabs = [
    {
      id: 'all',
      label: 'ALL TOURNAMENTS',
      icon: Trophy,
      count: tournaments.length,
    },
    {
      id: 'ongoing',
      label: 'ONGOING',
      icon: Play,
      count: tournaments.filter(t => t.status === 'ongoing').length,
    },
    {
      id: 'upcoming',
      label: 'UPCOMING',
      icon: Clock,
      count: tournaments.filter(
        t => t.status === 'registration_open' || t.status === 'pending_approval'
      ).length,
    },
    {
      id: 'completed',
      label: 'COMPLETED',
      icon: CheckCircle,
      count: tournaments.filter(t => t.status === 'completed').length,
    },
    {
      id: 'registration',
      label: 'REGISTRATION',
      icon: AlertCircle,
      count: tournaments.filter(t => t.status === 'registration_open').length,
    },
  ];

  // ========== GET STATUS COLOR ==========
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ongoing':
        return {
          bg: 'bg-green-500',
          text: 'text-green-600',
          border: 'border-green-500',
        };
      case 'registration_open':
        return {
          bg: 'bg-yellow-500',
          text: 'text-yellow-600',
          border: 'border-yellow-500',
        };
      case 'pending_approval':
        return {
          bg: 'bg-blue-500',
          text: 'text-blue-600',
          border: 'border-blue-500',
        };
      case 'completed':
        return {
          bg: 'bg-gray-500',
          text: 'text-gray-600',
          border: 'border-gray-500',
        };
      case 'cancelled':
      case 'rejected':
        return {
          bg: 'bg-red-500',
          text: 'text-red-600',
          border: 'border-red-500',
        };
      default:
        return {
          bg: 'bg-primary',
          text: 'text-primary',
          border: 'border-primary',
        };
    }
  };

  // ========== GET BRACKET ICON ==========
  const getBracketIcon = (tournamentType: string) => {
    switch (tournamentType) {
      case 'single-elimination':
        return Target;
      case 'double-elimination':
        return TrendingUp;
      case 'round-robin':
        return Users;
      case 'swiss':
        return Crown;
      default:
        return Trophy;
    }
  };

  // ========== FORMAT DATE ==========
  const formatDate = (dateInput: string | Date) => {
    const date =
      typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // ========== CHECK IF USER CAN MANAGE TOURNAMENT ==========
  const canUserManageTournament = (tournament: Tournament) => {
    if (!user) return false;

    // Admin can manage everything
    if (user.primaryRole === 'admin') return true;

    // Organizer can manage their own tournaments
    if (user.primaryRole === 'organizer') {
      if (typeof tournament.organizer === 'object') {
        return tournament.organizer._id === user._id;
      } else {
        return tournament.organizer === user._id;
      }
    }

    // Faculty can manage tournaments they've approved
    if (user.primaryRole === 'faculty') {
      return tournament.approvalStatus?.approvedBy === user._id;
    }

    return false;
  };

  return (
    <div className='p-6'>
      {/* ========== HEADER ========== */}
      <div className='mb-10'>
        <div className='flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8'>
          <div>
            <h1 className='text-4xl font-black mb-2'>
              TOURNAMENT <span className='text-primary'>ARENA</span>
            </h1>
            <p className='text-lg text-muted-foreground uppercase tracking-wide'>
              FIND, JOIN, AND CONQUER
            </p>
          </div>

          {/* Show create button only for organizer, faculty, admin */}
          {user &&
            ['organizer', 'faculty', 'admin'].includes(user.primaryRole) && (
              <Button
                onClick={() => setShowCreateModal(true)}
                className='neo-border px-8 py-3 font-black text-lg hover:scale-105 transition-transform'>
                <Plus size={22} className='mr-3' />
                CREATE TOURNAMENT
              </Button>
            )}

          {/* Create Tournament Modal */}
          <CreateTournamentModal
            isOpen={showCreateModal}
            onClose={() => setShowCreateModal(false)}
            onSubmit={handleCreateTournament}
          />
        </div>

        {/* ========== STATS BAR ========== */}
        <div className='grid grid-cols-1 md:grid-cols-4 gap-4 mb-8'>
          {[
            {
              label: 'TOTAL TOURNAMENTS',
              value: tournaments.length,
              icon: Trophy,
              color: 'bg-amber-500',
            },
            {
              label: 'ACTIVE BATTLES',
              value: tournaments.filter(t => t.status === 'ongoing').length,
              icon: Play,
              color: 'bg-green-500',
            },
            {
              label: 'REGISTRATIONS OPEN',
              value: tournaments.filter(t => t.status === 'registration_open')
                .length,
              icon: AlertCircle,
              color: 'bg-yellow-500',
            },
            {
              label: 'PENDING APPROVAL',
              value: tournaments.filter(t => t.status === 'pending_approval')
                .length,
              icon: Clock,
              color: 'bg-blue-500',
            },
          ].map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div
                key={index}
                className='neo-card p-4 flex items-center justify-between'>
                <div>
                  <p className='text-xs font-black uppercase tracking-widest text-muted-foreground'>
                    {stat.label}
                  </p>
                  <p className='text-2xl font-black mt-1'>{stat.value}</p>
                </div>
                <div className={cn('p-3 neo-border', stat.color)}>
                  <Icon size={24} className='text-white' />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========== FILTER & SEARCH BAR ========== */}
      <div className='mb-8'>
        <div className='flex flex-col md:flex-row gap-4 mb-6'>
          {/* Search Input */}
          <div className='flex-1 relative'>
            <Search
              className='absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground'
              size={20}
            />
            <Input
              type='text'
              placeholder='SEARCH TOURNAMENTS BY NAME, GAME, OR ORGANIZER...'
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className='pl-12 py-3 text-base neo-border w-full'
            />
          </div>

          {/* Filter Dropdowns */}
          <div className='flex gap-2'>
            <select
              value={filters.department}
              onChange={e =>
                setFilters({ ...filters, department: e.target.value })
              }
              className='neo-border px-4 py-3 font-bold bg-background'>
              <option value='All'>ALL DEPARTMENTS</option>
              <option value='CSE'>CSE</option>
              <option value='ECE'>ECE</option>
              <option value='ME'>ME</option>
              <option value='CE'>CE</option>
              <option value='EEE'>EEE</option>
              <option value='IT'>IT</option>
              <option value='Other'>OTHER</option>
            </select>

            <select
              value={filters.tournamentType}
              onChange={e =>
                setFilters({ ...filters, tournamentType: e.target.value })
              }
              className='neo-border px-4 py-3 font-bold bg-background'>
              <option value=''>ALL FORMATS</option>
              <option value='single-elimination'>SINGLE ELIMINATION</option>
              <option value='double-elimination'>DOUBLE ELIMINATION</option>
              <option value='round-robin'>ROUND ROBIN</option>
              <option value='swiss'>SWISS</option>
            </select>
          </div>
        </div>

        {/* ========== STATUS TABS ========== */}
        <div className='flex flex-wrap gap-2 mb-8'>
          {statusTabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  'flex items-center gap-2 px-4 py-3 font-black text-sm uppercase tracking-wider',
                  'neo-border transition-all duration-200',
                  'hover:translate-x-1 hover:translate-y-1',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-background hover:bg-gray-50 dark:hover:bg-gray-800'
                )}>
                <Icon size={16} />
                {tab.label}
                <span
                  className={cn(
                    'ml-2 px-2 py-1 text-xs rounded',
                    isActive ? 'bg-white/20' : 'bg-gray-200 dark:bg-gray-700'
                  )}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ========== TOURNAMENTS GRID ========== */}
      <div>
        {/* Results Count */}
        <div className='flex items-center justify-between mb-6'>
          <p className='font-black uppercase tracking-wider'>
            {tournaments.length} TOURNAMENTS FOUND
          </p>
          <div className='flex items-center gap-2'>
            <span className='text-sm text-muted-foreground'>SORT BY:</span>
            <select className='neo-border px-3 py-1 font-bold text-sm bg-background'>
              <option>START DATE</option>
              <option>TEAM COUNT</option>
              <option>REGISTRATION DEADLINE</option>
            </select>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className='text-center py-20'>
            <Loader2 className='h-12 w-12 animate-spin mx-auto text-primary mb-4' />
            <h3 className='text-xl font-black mb-2'>LOADING TOURNAMENTS</h3>
            <p className='text-muted-foreground'>
              Fetching the latest tournaments...
            </p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && tournaments.length === 0 && (
          <div className='text-center py-20'>
            <div className='inline-block p-6 neo-border mb-4'>
              <Trophy size={48} className='text-muted-foreground' />
            </div>
            <h3 className='text-2xl font-black mb-2'>NO TOURNAMENTS FOUND</h3>
            <p className='text-muted-foreground mb-6'>
              Try changing your search or filter criteria
            </p>
            <Button
              variant='outline'
              onClick={() => {
                setSearchQuery('');
                setActiveTab('all');
                setFilters({
                  department: 'All',
                  tournamentType: '',
                  page: 1,
                  limit: 12,
                });
              }}
              className='neo-border'>
              CLEAR FILTERS
            </Button>
          </div>
        )}

        {/* Tournaments Grid */}
        {!isLoading && tournaments.length > 0 && (
          <div className='grid md:grid-cols-2 lg:grid-cols-3 gap-6'>
            {tournaments.map(tournament => {
              const BracketIcon = getBracketIcon(tournament.tournamentType);
              const statusColor = getStatusColor(tournament.status);
              const canManage = canUserManageTournament(tournament);

              return (
                <div
                  key={tournament._id}
                  className='neo-card overflow-hidden group hover:translate-x-1 hover:translate-y-1 transition-transform duration-300'>
                  {/* Status Badge */}
                  <div
                    className={`px-4 py-2 text-center ${statusColor.bg} text-white`}>
                    <div className='flex items-center justify-center gap-2 font-black text-sm uppercase'>
                      {tournament.status.replace('_', ' ').toUpperCase()}
                    </div>
                  </div>

                  {/* Card Header */}
                  <div className='p-6 border-b-3 border-foreground'>
                    <div className='flex items-start justify-between mb-4'>
                      <div className='flex-1'>
                        <h3 className='text-xl font-black uppercase tracking-tight mb-1 line-clamp-1'>
                          {tournament.name}
                        </h3>
                        <p className='text-sm text-muted-foreground font-semibold'>
                          {tournament.game}
                        </p>
                      </div>
                      <div
                        className={cn(
                          'px-3 py-1 text-xs font-black neo-border uppercase',
                          tournament.isFull
                            ? 'bg-red-100 text-red-800 border-red-300'
                            : 'bg-green-100 text-green-800 border-green-300'
                        )}>
                        {tournament.approvedTeamCount || 0}/
                        {tournament.maxTeams}
                      </div>
                    </div>

                    <div className='flex items-center gap-3 mb-3'>
                      <div className='flex items-center gap-1'>
                        <Calendar size={14} />
                        <span className='text-xs font-bold'>
                          {formatDate(tournament.startDate)}
                        </span>
                      </div>
                      {tournament.endDate && (
                        <>
                          <span className='text-xs'>→</span>
                          <div className='flex items-center gap-1'>
                            <Calendar size={14} />
                            <span className='text-xs font-bold'>
                              {formatDate(tournament.endDate)}
                            </span>
                          </div>
                        </>
                      )}
                    </div>

                    <div className='flex justify-between items-center'>
                      <div className='flex items-center gap-2'>
                        <div className='p-1 neo-border'>
                          <BracketIcon size={16} />
                        </div>
                        <span className='text-sm font-black'>
                          {tournament.tournamentType
                            .replace('-', ' ')
                            .toUpperCase()}
                        </span>
                      </div>
                      <div className='text-right'>
                        <p className='text-xs font-black uppercase text-muted-foreground'>
                          TEAM SIZE
                        </p>
                        <p className='text-lg font-black'>
                          {tournament.minPlayers}v{tournament.minPlayers}
                          {tournament.substitutes > 0 ? `+${tournament.substitutes}` : ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className='p-6'>
                    {/* Tournament Info */}
                    <div className='space-y-4 mb-6'>
                      <div className='flex justify-between items-center'>
                        <div className='flex items-center gap-2'>
                          <Users size={16} className='text-primary' />
                          <span className='text-sm font-bold'>
                            {tournament.approvedTeamCount || 0} TEAMS
                          </span>
                        </div>
                        <div className='flex items-center gap-2'>
                          <Crown size={16} className='text-amber-600' />
                          <span className='text-sm font-bold truncate max-w-[120px]'>
                            {typeof tournament.organizer === 'object'
                              ? tournament.organizer.fullName
                              : 'Organizer'}
                          </span>
                        </div>
                      </div>

                      {/* Registration Status */}
                      <div className='flex items-center gap-2'>
                        {tournament.status === 'registration_open' &&
                        tournament.canRegister &&
                        !tournament.isFull ? (
                          <>
                            <AlertCircle
                              size={16}
                              className='text-yellow-600'
                            />
                            <span className='text-sm font-bold text-yellow-600'>
                              REGISTRATION OPEN
                            </span>
                          </>
                        ) : tournament.status === 'pending_approval' ? (
                          <>
                            <Clock size={16} className='text-blue-600' />
                            <span className='text-sm font-bold text-blue-600'>
                              PENDING APPROVAL
                            </span>
                          </>
                        ) : tournament.isFull ? (
                          <>
                            <XCircle size={16} className='text-red-600' />
                            <span className='text-sm font-bold text-red-600'>
                              TOURNAMENT FULL
                            </span>
                          </>
                        ) : (
                          <>
                            <XCircle size={16} className='text-gray-600' />
                            <span className='text-sm font-bold text-gray-600'>
                              REGISTRATION CLOSED
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className='flex gap-3'>
                      <Button
                        variant='outline'
                        className='flex-1 neo-border font-black text-sm'
                        asChild>
                        <Link to={`/tournaments/${tournament._id}`}>
                          <Eye size={16} className='mr-2' />
                          VIEW
                        </Link>
                      </Button>

                      {/* Management buttons for organizers/faculty/admin */}
                      {canManage && (
                        <div className='flex gap-2'>
                          {/* Submit for approval button for draft tournaments */}
                          {tournament.status === 'draft' &&
                            tournament.requiresFacultyApproval && (
                              <Button
                                variant='outline'
                                size='sm'
                                onClick={() =>
                                  handleSubmitForApproval(tournament._id)
                                }
                                className='text-xs'>
                                Submit
                              </Button>
                            )}

                          {/* Edit button for draft/pending tournaments */}
                          {(tournament.status === 'draft' ||
                            tournament.status === 'pending_approval') && (
                            <Button
                              variant='outline'
                              size='sm'
                              asChild
                              className='text-xs'>
                              <Link to={`/tournaments/${tournament._id}/edit`}>
                                <Edit size={12} />
                              </Link>
                            </Button>
                          )}

                          {/* Delete button for draft/pending tournaments */}
                          {(tournament.status === 'draft' ||
                            tournament.status === 'pending_approval') && (
                            <Button
                              variant='destructive'
                              size='sm'
                              onClick={() =>
                                handleDeleteTournament(
                                  tournament._id,
                                  tournament.name
                                )
                              }
                              className='text-xs'>
                              <Trash2 size={12} />
                            </Button>
                          )}
                        </div>
                      )}

                      {/* Regular user join button */}
                      {!canManage &&
                        tournament.status === 'registration_open' &&
                        tournament.canRegister &&
                        !tournament.isFull && (
                          <Button className='flex-1 font-black text-sm' asChild>
                            <Link
                              to={`/tournaments/${tournament._id}/register`}>
                              <Plus size={16} className='mr-2' />
                              JOIN
                            </Link>
                          </Button>
                        )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
