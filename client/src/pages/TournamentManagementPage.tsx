import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import {
  ChevronLeft,
  Users,
  User,
  CheckCircle,
  Clock,
  XCircle,
  Eye,
  Shield,
  Gamepad2,
  Calendar,
  Trophy,
  Loader2,
  Search,
  Filter,
  Hash,
  Save,
  Pencil,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { getTournament, updateSeeds } from '../services/tournament.service';
import { tournamentRegistrationService } from '../services/tournamentRegistration.service';
import useAuthStore from '../store/authStore';
import type { Tournament } from '../types';

export function TournamentManagementPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [processingTeam, setProcessingTeam] = useState<string | null>(null);
  const [filter, setFilter] = useState<
    'all' | 'pending' | 'approved' | 'rejected'
  >('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [seeds, setSeeds] = useState<Record<string, string>>({});
  const [isSavingSeeds, setIsSavingSeeds] = useState(false);

  useEffect(() => {
    fetchTournament();
  }, [id]);

  // Initialize seed state from tournament data
  useEffect(() => {
    if (tournament) {
      const initialSeeds: Record<string, string> = {};
      tournament.registeredTeams?.forEach(reg => {
        const teamId = typeof reg.team === 'object' ? reg.team._id : reg.team;
        initialSeeds[teamId] = reg.seed != null ? String(reg.seed) : '';
      });
      setSeeds(initialSeeds);
    }
  }, [tournament]);

  const canSeedTeams =
    user &&
    !tournament?.bracketStarted &&
    ['faculty', 'admin', 'organizer'].includes(user.primaryRole);

  const handleSaveSeeds = async () => {
    if (!tournament?._id) return;
    try {
      setIsSavingSeeds(true);
      const seedPayload = Object.entries(seeds).map(([teamId, seed]) => ({
        teamId,
        seed: seed !== '' ? parseInt(seed, 10) : null,
      }));
      const response = await updateSeeds(tournament._id, seedPayload);
      if (response.success) {
        toast.success('Seeds saved!');
        fetchTournament();
      } else {
        toast.error(response.error || 'Failed to save seeds');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save seeds');
    } finally {
      setIsSavingSeeds(false);
    }
  };

  const fetchTournament = async () => {
    if (!id) return;

    try {
      setIsLoading(true);
      const response = await getTournament(id);

      if (response.success && response.data) {
        const tournamentData = response.data.tournament || response.data;
        setTournament(tournamentData);
      } else {
        toast.error('Failed to load tournament');
        navigate(`/tournaments/${id}`);
      }
    } catch (error) {
      toast.error('Failed to load tournament');
      navigate(`/tournaments/${id}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApproveTeam = async (teamId: string, teamName: string) => {
    if (!tournament?._id) return;

    if (!confirm(`Approve "${teamName}" for the tournament?`)) {
      return;
    }

    try {
      setProcessingTeam(teamId);
      const response =
        await tournamentRegistrationService.approveTeamRegistration(
          tournament._id,
          teamId
        );

      if (response.success) {
        toast.success('Team approved!');
        fetchTournament(); // Refresh data
      } else {
        toast.error(response.message || 'Failed to approve team');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to approve team');
    } finally {
      setProcessingTeam(null);
    }
  };

  const handleRejectTeam = async (teamId: string, teamName: string) => {
    if (!tournament?._id) return;

    const reason = prompt(`Enter rejection reason for "${teamName}":`);
    if (!reason?.trim()) return;

    try {
      setProcessingTeam(teamId);
      const response =
        await tournamentRegistrationService.rejectTeamRegistration(
          tournament._id,
          teamId,
          reason
        );

      if (response.success) {
        toast.success('Team rejected');
        fetchTournament(); // Refresh data
      } else {
        toast.error(response.message || 'Failed to reject team');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to reject team');
    } finally {
      setProcessingTeam(null);
    }
  };

  const canManage =
    tournament &&
    user &&
    (user.primaryRole === 'admin' ||
      user.primaryRole === 'faculty' ||
      (typeof tournament.organizer === 'object' &&
        tournament.organizer._id === user._id) ||
      tournament.organizer === user._id);

  // Filter registrations
  const filteredRegistrations =
    tournament?.registeredTeams?.filter(team => {
      const teamData = typeof team.team === 'object' ? team.team : null;
      const teamName = teamData?.name?.toLowerCase() || '';

      // Apply status filter
      if (filter !== 'all' && team.status !== filter) return false;

      // Apply search filter
      if (searchTerm && !teamName.includes(searchTerm.toLowerCase()))
        return false;

      return true;
    }) || [];

  if (isLoading) {
    return (
      <div className='p-8 text-center'>
        <Loader2 className='h-12 w-12 animate-spin mx-auto text-primary mb-4' />
        <h3 className='text-xl font-black mb-2'>LOADING REGISTRATIONS</h3>
        <p className='text-muted-foreground'>Fetching tournament data...</p>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className='p-8 text-center'>
        <h3 className='text-2xl font-black mb-2'>TOURNAMENT NOT FOUND</h3>
        <Button onClick={() => navigate('/tournaments')} className='mt-4'>
          Back to Tournaments
        </Button>
      </div>
    );
  }

  if (!canManage) {
    return (
      <div className='p-8 text-center'>
        <Shield className='h-16 w-16 mx-auto text-red-500 mb-4' />
        <h3 className='text-2xl font-black mb-2'>ACCESS DENIED</h3>
        <p className='text-muted-foreground mb-6'>
          You don't have permission to manage registrations for this tournament.
        </p>
        <Button onClick={() => navigate(`/tournaments/${id}`)}>
          Back to Tournament
        </Button>
      </div>
    );
  }

  return (
    <div className='p-6 max-w-6xl mx-auto'>
      {/* Header */}
      <div className='mb-8'>
        <Button
          variant='ghost'
          onClick={() => navigate(`/tournaments/${id}`)}
          className='mb-6'>
          <ChevronLeft className='mr-2' />
          Back to Tournament
        </Button>

        <div className='flex flex-col lg:flex-row lg:items-start justify-between gap-6 mb-6'>
          <div>
            <h1 className='text-3xl font-black mb-2'>
              {tournament.name} - Registrations
            </h1>
            <div className='flex flex-wrap items-center gap-4'>
              <span className='px-3 py-1 bg-primary text-white text-sm font-bold rounded-full'>
                {tournament.registrationType.toUpperCase()}
              </span>
              <span className='text-gray-600'>
                {tournament.registeredTeams?.length || 0} teams registered
              </span>
              <span className='text-gray-600'>
                {tournament.soloPlayers?.length || 0} solo players
              </span>
            </div>
          </div>

          <div className='flex items-center gap-3'>
            {canSeedTeams && (
              <Button
                variant='outline'
                onClick={handleSaveSeeds}
                disabled={isSavingSeeds}
                className='neo-border flex items-center gap-2'>
                <Save size={16} />
                {isSavingSeeds ? 'Saving...' : 'Save Seeds'}
              </Button>
            )}
            <Button
              variant='outline'
              onClick={() => navigate(`/tournaments/${id}/edit`)}
              className='neo-border flex items-center gap-2'>
              <Pencil size={16} />
              Edit Tournament
            </Button>
            <Button variant='outline' onClick={fetchTournament}>
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* Stats */}
      {/* Stats */}
      <div className='grid grid-cols-1 md:grid-cols-5 gap-4 mb-8'>
        <div className='neo-card p-4 text-center'>
          <div className='text-2xl font-black'>
            {tournament.registeredTeams?.length || 0}
          </div>
          <div className='text-sm font-bold uppercase'>TEAMS</div>
        </div>
        <div className='neo-card p-4 text-center'>
          <div className='text-2xl font-black text-green-600'>
            {tournament.registeredTeams?.filter(t => t.status === 'approved')
              .length || 0}
          </div>
          <div className='text-sm font-bold uppercase'>APPROVED</div>
        </div>
        <div className='neo-card p-4 text-center'>
          <div className='text-2xl font-black text-yellow-600'>
            {tournament.registeredTeams?.filter(t => t.status === 'pending')
              .length || 0}
          </div>
          <div className='text-sm font-bold uppercase'>PENDING</div>
        </div>
        <div className='neo-card p-4 text-center'>
          <div className='text-2xl font-black text-red-600'>
            {tournament.registeredTeams?.filter(t => t.status === 'rejected')
              .length || 0}
          </div>
          <div className='text-sm font-bold uppercase'>REJECTED</div>
        </div>
        <div className='neo-card p-4 text-center'>
          <div className='text-2xl font-black text-blue-600'>
            {tournament.soloPlayers?.length || 0}
          </div>
          <div className='text-sm font-bold uppercase'>SOLO</div>
        </div>
      </div>

      {/* Filters */}
      <div className='neo-card p-4 mb-6'>
        <div className='flex flex-col md:flex-row md:items-center justify-between gap-4'>
          <div className='flex-1'>
            <div className='relative'>
              <Search
                className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400'
                size={18}
              />
              <input
                type='text'
                placeholder='Search teams...'
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className='w-full pl-10 pr-4 py-2 border-2 border-black rounded-lg'
              />
            </div>
          </div>

          <div className='flex flex-wrap gap-2'>
            <Button
              variant={filter === 'all' ? 'default' : 'outline'}
              onClick={() => setFilter('all')}
              className='neo-border'>
              All
            </Button>
            <Button
              variant={filter === 'pending' ? 'default' : 'outline'}
              onClick={() => setFilter('pending')}
              className='neo-border'>
              Pending
            </Button>
            <Button
              variant={filter === 'approved' ? 'default' : 'outline'}
              onClick={() => setFilter('approved')}
              className='neo-border'>
              Approved
            </Button>
            <Button
              variant={filter === 'rejected' ? 'default' : 'outline'}
              onClick={() => setFilter('rejected')}
              className='neo-border'>
              Rejected
            </Button>
          </div>
        </div>
      </div>

      {/* Seeding note */}
      {canSeedTeams && !tournament.bracketStarted && (
        <div className='neo-card p-4 mb-4 bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-300'>
          <div className='flex items-center gap-2 text-blue-700 dark:text-blue-300'>
            <Hash size={16} />
            <span className='font-bold text-sm'>
              SEEDING — Assign seed numbers to approved teams. Seed 1 is the strongest. Unseeded teams are placed randomly. Click "Save Seeds" when done.
              {tournament.bracketGenerated && ' Regenerate the bracket after changing seeds.'}
            </span>
          </div>
        </div>
      )}
      {tournament.bracketStarted && (
        <div className='neo-card p-4 mb-4 bg-gray-50 dark:bg-gray-800 border-2 border-gray-300'>
          <span className='font-bold text-sm text-gray-600'>Bracket has started — seeding is locked.</span>
        </div>
      )}

      {/* Registrations List */}
      <div className='space-y-4'>
        {filteredRegistrations.length === 0 ? (
          <div className='neo-card p-12 text-center'>
            <Users className='h-16 w-16 mx-auto text-muted-foreground mb-4' />
            <h3 className='text-2xl font-black mb-2'>NO REGISTRATIONS FOUND</h3>
            <p className='text-muted-foreground'>
              {searchTerm || filter !== 'all'
                ? 'Try changing your search or filter criteria.'
                : 'No teams have registered yet.'}
            </p>
          </div>
        ) : (
          filteredRegistrations.map((team, index) => {
            const teamId =
              typeof team.team === 'object' ? team.team._id : team.team;
            const teamData = typeof team.team === 'object' ? team.team : null;
            const captainData =
              typeof team.captain === 'object' ? team.captain : null;
            const teamName = teamData?.name || 'Unknown Team';

            return (
              <div key={index} className='neo-card p-6'>
                <div className='flex flex-col lg:flex-row lg:items-center justify-between gap-4'>
                  <div className='flex-1'>
                    <div className='flex items-center gap-3 mb-3'>
                      <div
                        className={cn(
                          'w-10 h-10 rounded-full flex items-center justify-center',
                          team.status === 'approved' && 'bg-green-100',
                          team.status === 'pending' && 'bg-yellow-100',
                          team.status === 'rejected' && 'bg-red-100'
                        )}>
                        {team.status === 'approved' && (
                          <CheckCircle className='text-green-600' />
                        )}
                        {team.status === 'pending' && (
                          <Clock className='text-yellow-600' />
                        )}
                        {team.status === 'rejected' && (
                          <XCircle className='text-red-600' />
                        )}
                      </div>
                      <div>
                        <div className='flex items-center gap-2'>
                          <h3 className='text-xl font-black'>
                            {teamData?.name || 'Unknown Team'}
                          </h3>
                          {teamData?.tag && (
                            <span className='px-2 py-0.5 bg-black text-white text-xs font-bold rounded'>
                              [{teamData.tag}]
                            </span>
                          )}
                          <span
                            className={cn(
                              'px-2 py-0.5 text-xs font-bold rounded',
                              team.status === 'approved' &&
                                'bg-green-100 text-green-800',
                              team.status === 'pending' &&
                                'bg-yellow-100 text-yellow-800',
                              team.status === 'rejected' &&
                                'bg-red-100 text-red-800'
                            )}>
                            {team.status.toUpperCase()}
                          </span>
                        </div>
                        <div className='flex flex-wrap items-center gap-3 mt-2'>
                          <span className='text-sm flex items-center gap-1'>
                            <Shield size={14} />
                            Captain: {captainData?.fullName || 'Unknown'}
                          </span>
                          <span className='text-sm flex items-center gap-1'>
                            <Users size={14} />
                            {team.players?.length || 0}/{tournament.minPlayers + (tournament.substitutes ?? 0)}{' '}
                            players
                          </span>
                          <span className='text-sm text-gray-600'>
                            Registered:{' '}
                            {new Date(team.registeredAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className='flex flex-col sm:flex-row gap-2 items-center'>
                    {/* Seed input for approved teams */}
                    {team.status === 'approved' && canSeedTeams && teamId && (
                      <div className='flex items-center gap-1'>
                        <Hash size={14} className='text-gray-500' />
                        <input
                          type='number'
                          min={1}
                          placeholder='Seed'
                          value={seeds[teamId] ?? ''}
                          onChange={e =>
                            setSeeds(prev => ({ ...prev, [teamId]: e.target.value }))
                          }
                          className='w-20 px-2 py-1 border-2 border-black rounded text-sm font-bold text-center'
                        />
                      </div>
                    )}
                    {/* Show seed badge when locked */}
                    {team.status === 'approved' && tournament.bracketStarted && team.seed != null && (
                      <span className='px-2 py-1 bg-black text-white text-xs font-bold rounded flex items-center gap-1'>
                        <Hash size={12} /> Seed {team.seed}
                      </span>
                    )}

                    {teamId && (
                      <Button variant='outline' asChild className='neo-border'>
                        <Link to={`/teams/${teamId}`}>
                          <Eye size={16} className='mr-2' />
                          View Team
                        </Link>
                      </Button>
                    )}

                    {team.status === 'pending' && (
                      <>
                        <Button
                          variant='outline'
                          className='text-green-600 border-green-600 hover:bg-green-50'
                          onClick={() => {
                            if (!teamId) {
                              toast.error('Team ID is missing');
                              return;
                            }
                            handleApproveTeam(teamId, teamName);
                          }}
                          disabled={processingTeam === teamData?._id}>
                          {processingTeam === teamData?._id
                            ? 'Approving...'
                            : 'Approve'}
                        </Button>
                        <Button
                          variant='outline'
                          className='text-red-600 border-red-600 hover:bg-red-50'
                          onClick={() => {
                            if (!teamId) {
                              toast.error('Team ID is missing');
                              return;
                            }
                            handleRejectTeam(teamId, teamName);
                          }}
                          disabled={processingTeam === teamData?._id}>
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {/* Rejection reason */}
                {team.status === 'rejected' && team.rejectionReason && (
                  <div className='mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 rounded-lg'>
                    <p className='font-bold text-red-700 dark:text-red-300'>
                      Rejection Reason:
                    </p>
                    <p className='text-red-600 dark:text-red-400'>
                      {team.rejectionReason}
                    </p>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
      {/* Solo Players Section */}
      {(filter === 'all' || filter === 'solo') &&
        tournament.soloPlayers &&
        tournament.soloPlayers.length > 0 && (
          <div className='mt-8'>
            <h2 className='text-2xl font-black mb-4 flex items-center gap-2'>
              <User className='text-blue-600' />
              SOLO PLAYERS ({tournament.soloPlayers.length})
            </h2>

            <div className='grid md:grid-cols-2 lg:grid-cols-3 gap-4'>
              {tournament.soloPlayers.map((player, index) => {
                const playerData =
                  typeof player.player === 'object' ? player.player : null;

                return (
                  <div key={index} className='neo-card p-4'>
                    <div className='flex items-center gap-3 mb-3'>
                      <div className='w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center'>
                        <User className='text-blue-600' />
                      </div>
                      <div>
                        <h4 className='font-bold'>
                          {playerData?.fullName || 'Unknown Player'}
                        </h4>
                        <p className='text-sm text-gray-600'>
                          {playerData?.collegeId}
                        </p>
                        <p className='text-xs text-gray-500'>
                          {playerData?.department}
                        </p>
                      </div>
                    </div>

                    <div className='space-y-2'>
                      <div className='flex justify-between text-sm'>
                        <span className='text-gray-600'>Registered:</span>
                        <span className='font-bold'>
                          {new Date(player.registeredAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className='flex justify-between text-sm'>
                        <span className='text-gray-600'>Status:</span>
                        <span className='font-bold text-green-600'>
                          REGISTERED
                        </span>
                      </div>
                    </div>

                    <div className='mt-4'>
                      <Button variant='outline' className='w-full' size='sm'>
                        View Profile
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
    </div>
  );
}
