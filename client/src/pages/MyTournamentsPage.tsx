import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { CreateTournamentModal } from '../components/tournament/CreateTournamentModal';
import { toast } from 'sonner';
import {
  Trophy,
  FileText,
  Send,
  Zap,
  CheckCircle,
  Edit,
  Trash2,
  Eye,
  Plus,
  Users,
  Calendar,
} from 'lucide-react';
import { cn } from '../lib/utils';
import useAuthStore from '../store/authStore';
import {
  getMyTournaments,
  deleteTournament,
  submitForApproval,
} from '../services/tournament.service';
import { type Tournament } from '../types';
import { createTournament } from '../services/tournament.service';

type OrganizerView = 'all' | 'drafts' | 'pending' | 'active' | 'past';

export function MyTournamentsPage() {
  const { user } = useAuthStore();
  const [organizerView, setOrganizerView] = useState<OrganizerView>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);

  const isOrganizer =
    user && ['organizer', 'faculty', 'admin'].includes(user.primaryRole);

  // Redirect if not organizer
  useEffect(() => {
    if (!isOrganizer) {
      toast.error('Only organizers can access this page');
      window.location.href = '/tournaments';
    }
  }, [isOrganizer]);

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
        fetchMyTournaments(); // Refresh list
      } else {
        toast.error(response.error || 'Failed to create tournament');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to create tournament');
      console.error('Error creating tournament:', error);
    }
  };

  // Fetch tournaments
  const fetchMyTournaments = async () => {
    if (!isOrganizer) return;

    try {
      setIsLoading(true);
      const response = await getMyTournaments();
      if (response.success && response.data) {
        setTournaments(response.data.tournaments);
      } else {
        toast.error(response.error || 'Failed to load tournaments');
      }
    } catch (error) {
      toast.error('Failed to load your tournaments');
      console.error('Error fetching tournaments:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOrganizer) {
      fetchMyTournaments();
    }
  }, [isOrganizer]);

  // Organizer view tabs
  const organizerTabs = [
    {
      id: 'all',
      label: 'ALL TOURNAMENTS',
      icon: Trophy,
      filter: (t: Tournament) => true,
      description: "All tournaments you've created",
    },
    {
      id: 'drafts',
      label: 'DRAFTS',
      icon: FileText,
      filter: (t: Tournament) => t.status === 'draft',
      description: 'Tournaments being prepared',
    },
    {
      id: 'pending',
      label: 'PENDING APPROVAL',
      icon: Send,
      filter: (t: Tournament) => t.status === 'pending_approval',
      description: 'Waiting for faculty approval',
    },
    {
      id: 'active',
      label: 'ACTIVE',
      icon: Zap,
      filter: (t: Tournament) =>
        t.status === 'registration_open' ||
        t.status === 'ongoing' ||
        t.status === 'registration_closed',
      description: 'Currently running tournaments',
    },
    {
      id: 'past',
      label: 'PAST',
      icon: CheckCircle,
      filter: (t: Tournament) =>
        t.status === 'completed' || t.status === 'cancelled',
      description: 'Completed or cancelled tournaments',
    },
  ];

  // Filter tournaments
  const filteredTournaments = tournaments.filter(tournament => {
    if (organizerView === 'all') return true;
    const tab = organizerTabs.find(t => t.id === organizerView);
    return tab ? tab.filter(tournament) : true;
  });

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
        fetchMyTournaments();
      } else {
        toast.error(response.error || 'Failed to delete tournament');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete tournament');
    }
  };

  const handleSubmitForApproval = async (tournamentId: string) => {
    try {
      const response = await submitForApproval(tournamentId);

      if (response.success) {
        toast.success('Tournament submitted for faculty approval');
        fetchMyTournaments();
      } else {
        toast.error(response.error || 'Failed to submit for approval');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit for approval');
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft':
        return 'bg-gray-100 text-gray-800 border-gray-300';
      case 'pending_approval':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'registration_open':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'ongoing':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'completed':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  if (!isOrganizer) {
    return (
      <div className='p-8 text-center'>
        <h1 className='text-3xl font-black mb-4'>Access Denied</h1>
        <p className='text-gray-600 mb-6'>
          Only organizers can access this page.
        </p>
        <Button asChild>
          <Link to='/tournaments'>Browse Public Tournaments</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className='p-6'>
      {/* Header */}
      <div className='mb-10'>
        <div className='flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8'>
          <div>
            <h1 className='text-4xl font-black mb-2'>
              MY <span className='text-primary'>TOURNAMENTS</span>
            </h1>
            <p className='text-lg text-muted-foreground uppercase tracking-wide'>
              MANAGE AND TRACK YOUR TOURNAMENTS
            </p>
          </div>

          <Button
            onClick={() => setShowCreateModal(true)}
            className='neo-border px-8 py-3 font-black text-lg hover:scale-105 transition-transform'>
            <Plus size={22} className='mr-3' />
            CREATE TOURNAMENT
          </Button>
        </div>

        {/* Stats */}
        <div className='grid grid-cols-1 md:grid-cols-4 gap-4 mb-8'>
          {organizerTabs.map((tab, index) => {
            const Icon = tab.icon;
            const count = tournaments.filter(tab.filter).length;

            return (
              <div
                key={tab.id}
                className='neo-card p-4 flex items-center justify-between cursor-pointer hover:translate-x-1 hover:translate-y-1 transition-transform'
                onClick={() => setOrganizerView(tab.id as OrganizerView)}>
                <div>
                  <p className='text-xs font-black uppercase tracking-widest text-muted-foreground'>
                    {tab.label}
                  </p>
                  <p className='text-2xl font-black mt-1'>{count}</p>
                </div>
                <div
                  className={cn(
                    'p-3 neo-border',
                    tab.id === 'all'
                      ? 'bg-amber-500'
                      : tab.id === 'drafts'
                      ? 'bg-gray-500'
                      : tab.id === 'pending'
                      ? 'bg-blue-500'
                      : tab.id === 'active'
                      ? 'bg-green-500'
                      : 'bg-purple-500'
                  )}>
                  <Icon size={24} className='text-white' />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabs */}
      <div className='flex flex-wrap gap-2 mb-8'>
        {organizerTabs.map(tab => {
          const Icon = tab.icon;
          const isActive = organizerView === tab.id;
          const count = tournaments.filter(tab.filter).length;

          return (
            <button
              key={tab.id}
              onClick={() => setOrganizerView(tab.id as OrganizerView)}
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
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Description */}
      <div className='neo-card p-6 mb-8'>
        <h3 className='text-xl font-black mb-2'>
          {organizerTabs.find(t => t.id === organizerView)?.label}
        </h3>
        <p className='text-gray-600'>
          {organizerTabs.find(t => t.id === organizerView)?.description}
        </p>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className='text-center py-20'>
          <div className='inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary'></div>
          <p className='mt-4 text-lg font-semibold'>
            Loading your tournaments...
          </p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredTournaments.length === 0 && (
        <div className='text-center py-20'>
          <div className='inline-block p-6 neo-border mb-4'>
            <Trophy size={48} className='text-muted-foreground' />
          </div>
          <h3 className='text-2xl font-black mb-2'>
            {organizerView === 'all'
              ? 'NO TOURNAMENTS YET'
              : 'NO TOURNAMENTS FOUND'}
          </h3>
          <p className='text-muted-foreground mb-6'>
            {organizerView === 'all'
              ? 'Create your first tournament to get started!'
              : `No ${organizerView} tournaments found`}
          </p>
          {organizerView === 'all' && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className='neo-border px-8 py-3 font-black'>
              <Plus size={20} className='mr-2' />
              CREATE YOUR FIRST TOURNAMENT
            </Button>
          )}
        </div>
      )}

      {/* Tournaments Grid */}
      {!isLoading && filteredTournaments.length > 0 && (
        <div className='grid md:grid-cols-2 lg:grid-cols-3 gap-6'>
          {filteredTournaments.map(tournament => (
            <div
              key={tournament._id}
              className='neo-card overflow-hidden group hover:translate-x-1 hover:translate-y-1 transition-transform duration-300'>
              {/* Status Badge */}
              <div
                className={`px-4 py-2 text-center ${
                  getStatusColor(tournament.status).split(' ')[0]
                } text-white`}>
                <div className='flex items-center justify-center gap-2 font-black text-sm uppercase'>
                  {tournament.status.replace('_', ' ').toUpperCase()}
                </div>
              </div>

              {/* Card Content */}
              <div className='p-6'>
                <h3 className='text-xl font-black mb-2 truncate'>
                  {tournament.name}
                </h3>
                <p className='text-sm text-gray-600 mb-4 truncate'>
                  {tournament.game}
                </p>

                <div className='space-y-3 mb-6'>
                  <div className='flex items-center justify-between'>
                    <div className='flex items-center gap-2'>
                      <Calendar size={14} />
                      <span className='text-xs font-bold'>
                        {formatDate(tournament.startDate)}
                      </span>
                    </div>
                    <div className='flex items-center gap-2'>
                      <Users size={14} />
                      <span className='text-xs font-bold'>
                        {tournament.approvedTeamCount || 0}/
                        {tournament.maxTeams}
                      </span>
                    </div>
                  </div>

                  <div className='flex items-center gap-2'>
                    <span
                      className={cn(
                        'px-2 py-1 text-xs font-bold rounded-full border-2',
                        getStatusColor(tournament.status)
                      )}>
                      {tournament.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className='flex gap-2'>
                  <Button
                    variant='outline'
                    className='flex-1 neo-border text-xs font-black'
                    asChild>
                    <Link to={`/tournaments/${tournament._id}`}>
                      <Eye size={14} className='mr-1' />
                      VIEW
                    </Link>
                  </Button>

                  {/* Draft Actions */}
                  {tournament.status === 'draft' && (
                    <>
                      <Button
                        variant='outline'
                        className='flex-1 neo-border text-xs font-black'
                        asChild>
                        <Link to={`/tournaments/${tournament._id}/edit`}>
                          <Edit size={14} className='mr-1' />
                          EDIT
                        </Link>
                      </Button>

                      {tournament.requiresFacultyApproval && (
                        <Button
                          variant='default'
                          className='flex-1 text-xs font-black'
                          onClick={() =>
                            handleSubmitForApproval(tournament._id)
                          }>
                          <Send size={14} className='mr-1' />
                          SUBMIT
                        </Button>
                      )}

                      <Button
                        variant='destructive'
                        className='text-xs font-black px-3'
                        onClick={() =>
                          handleDeleteTournament(
                            tournament._id,
                            tournament.name
                          )
                        }>
                        <Trash2 size={14} />
                      </Button>
                    </>
                  )}

                  {/* Pending Actions */}
                  {tournament.status === 'pending_approval' && (
                    <Button
                      variant='outline'
                      className='flex-1 neo-border text-xs font-black'
                      asChild>
                      <Link to={`/tournaments/${tournament._id}`}>
                        <Eye size={14} className='mr-1' />
                        VIEW STATUS
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Tournament Modal */}
      <CreateTournamentModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={async data => {
          // Your create tournament logic here
          await handleCreateTournament(data);
          fetchMyTournaments();
        }}
      />
    </div>
  );
}
