// client/src/pages/TournamentRegisterPage.tsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Loader2,
  Users,
  User,
  Trophy,
  Calendar,
  AlertCircle,
  CheckCircle,
  XCircle,
  Shield,
  Plus,
} from 'lucide-react';
import { cn } from '../lib/utils';
import useAuthStore from '../store/authStore';
import { getTournament } from '../services/tournament.service';
import { teamService } from '../services/team.service';
import { tournamentRegistrationService } from '../services/tournamentRegistration.service';
import { CreateTeamModal } from '../components/tournament/CreateTeamModal';
import type { Tournament, Team } from '../types';

export function TournamentRegisterPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [myTeams, setMyTeams] = useState<Team[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [registrationStatus, setRegistrationStatus] = useState<any>(null);
  const [showCreateTeamModal, setShowCreateTeamModal] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [isRegistering, setIsRegistering] = useState(false);

  // Fetch tournament and user data
  useEffect(() => {
    fetchData();
  }, [id, user?._id]);

  const fetchData = async () => {
    if (!id || !user?._id) return;
    console.log('👥 Checking team ownership:', {
      userId: user?._id,
      myTeams: myTeams.map(team => ({
        id: team._id,
        name: team.name,
        captain: team.captain,
        isCaptain:
          team.captain === user?._id ||
          (typeof team.captain === 'object' && team.captain._id === user?._id),
      })),
    });

    try {
      setIsLoading(true);
      console.log('🔄 Fetching data for tournament:', id);

      // Fetch tournament details
      const tournamentResponse = await getTournament(id);
      console.log('📥 Tournament response:', tournamentResponse);

      if (tournamentResponse.success && tournamentResponse.data) {
        const tournamentData =
          tournamentResponse.data.tournament || tournamentResponse.data;
        setTournament(tournamentData);
      } else {
        toast.error(tournamentResponse.message || 'Failed to load tournament');
      }

      // Fetch user's teams
      const teamsResponse = await teamService.getMyTeams();
      console.log('📥 Teams response:', teamsResponse);

      if (teamsResponse.success && teamsResponse.data) {
        // Check if data is nested or direct
        const teamsData = teamsResponse.data || teamsResponse.data;
        setMyTeams(Array.isArray(teamsData) ? teamsData : []);
      } else {
        toast.error(teamsResponse.message || 'Failed to load teams');
      }

      // Check registration status
      const statusResponse =
        await tournamentRegistrationService.getRegistrationStatus(id);
      console.log('📥 Registration status response:', statusResponse);

      if (statusResponse.success && statusResponse.data) {
        setRegistrationStatus(statusResponse.data);
      } else {
        toast.error(
          statusResponse.message || 'Failed to load registration status'
        );
      }
    } catch (error: any) {
      console.error('❌ Error in fetchData:', error);
      toast.error('Failed to load registration data');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle team creation
  const handleCreateTeam = async (teamData: any) => {
    try {
      const response = await teamService.createTeam(teamData);
      if (response.success) {
        toast.success('Team created successfully!');
        setShowCreateTeamModal(false);
        // Refresh teams list
        const teamsResponse = await teamService.getMyTeams();
        if (teamsResponse.success && teamsResponse.data) {
          setMyTeams(teamsResponse.data);
        }
      } else {
        toast.error(response.message || 'Failed to create team');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create team');
    }
  };

  // Handle team registration
  const handleTeamRegistration = async (teamId: string) => {
    if (!id || !teamId) {
      toast.error('Please select a team');
      return;
    }
    const selectedTeam = myTeams.find(t => t._id === teamId);
    console.log('🎯 Selected Team for Registration:', {
      teamId,
      teamName: selectedTeam?.name,
      captainId: selectedTeam?.captain,
      userId: user?._id,
      isCaptain:
        selectedTeam?.captain === user?._id ||
        (typeof selectedTeam?.captain === 'object' &&
          selectedTeam.captain._id === user?._id),
    });

    try {
      setIsRegistering(true);
      console.log('🚀 Attempting to register team:', {
        tournamentId: id,
        teamId,
      });

      const response = await tournamentRegistrationService.registerTeam(
        id,
        teamId
      );
      console.log('✅ Registration response:', response);

      // Check if response has success property
      if (response.data?.success || response.success) {
        const message =
          response.data?.message ||
          response.message ||
          'Team registered successfully!';
        toast.success(message);
        navigate(`/tournaments/${id}`);
      } else {
        const errorMsg =
          response.data?.error ||
          response.error ||
          response.data?.message ||
          'Failed to register team';
        toast.error(errorMsg);
      }
    } catch (error: any) {
      console.error('🔥 Registration error details:', error);

      // Extract error message from different possible locations
      let errorMessage = 'Failed to register team';

      if (error.response) {
        // Axios error with response
        errorMessage =
          error.response.data?.message ||
          error.response.data?.error ||
          error.response.statusText;
      } else if (error.request) {
        // Network error
        errorMessage = 'Network error. Please check your connection.';
      } else if (error.message) {
        // Other error
        errorMessage = error.message;
      }

      toast.error(errorMessage);
    } finally {
      setIsRegistering(false);
    }
  };

  // Handle solo registration
  // In handleSoloRegistration function
  const handleSoloRegistration = async () => {
    if (!id) return;

    try {
      setIsRegistering(true);
      const response = await tournamentRegistrationService.registerSolo(id);

      if (response.data?.success || response.success) {
        const message =
          response.data?.message ||
          response.message ||
          'Registered as solo player!';
        toast.success(message);

        // Refresh registration status
        await fetchData();

        // Optional: Show success for 1.5 seconds before redirecting
        setTimeout(() => {
          navigate(`/tournaments/${id}`);
        }, 1500);
      } else {
        toast.error(response.data?.message || 'Failed to register solo');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to register solo');
    } finally {
      setIsRegistering(false);
    }
  };

  // Format date
  const formatDate = (dateInput: string | Date) => {
    const date =
      typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Loading state
  if (isLoading) {
    return (
      <div className='p-8 text-center'>
        <Loader2 className='h-12 w-12 animate-spin mx-auto text-primary mb-4' />
        <h3 className='text-xl font-black mb-2'>LOADING TOURNAMENT</h3>
        <p className='text-muted-foreground'>Preparing registration...</p>
      </div>
    );
  }

  // Tournament not found
  if (!tournament) {
    return (
      <div className='p-8 text-center'>
        <AlertCircle className='h-12 w-12 mx-auto text-red-500 mb-4' />
        <h3 className='text-2xl font-black mb-2'>TOURNAMENT NOT FOUND</h3>
        <p className='text-muted-foreground mb-6'>
          The tournament you're looking for doesn't exist or you don't have
          access.
        </p>
        <Button onClick={() => navigate('/tournaments')} className='neo-border'>
          <ArrowLeft className='mr-2' size={16} />
          BACK TO TOURNAMENTS
        </Button>
      </div>
    );
  }

  // Check if user can register
  const canRegisterTeam = registrationStatus?.canRegisterTeam;
  const canRegisterSolo = registrationStatus?.canRegisterSolo;
  const alreadyRegistered =
    registrationStatus?.teamRegistration ||
    registrationStatus?.soloRegistration;

  // Only show teams matching the tournament's game
  const gameTeams = myTeams.filter(
    t => t.game?.toLowerCase() === tournament?.game?.toLowerCase()
  );

  return (
    <div className='p-6 max-w-6xl mx-auto'>
      {/* Header */}
      <div className='mb-8'>
        <Button
          variant='ghost'
          onClick={() => navigate(`/tournaments/${id}`)}
          className='mb-6 px-0 hover:bg-transparent'>
          <ArrowLeft className='mr-2' size={16} />
          BACK TO TOURNAMENT
        </Button>

        <div className='neo-card p-6 mb-6'>
          <div className='flex items-start justify-between'>
            <div>
              <h1 className='text-3xl font-black mb-2'>{tournament.name}</h1>
              <p className='text-lg text-muted-foreground uppercase tracking-wide'>
                {tournament.game} •{' '}
                {tournament.tournamentType.replace('-', ' ').toUpperCase()}
              </p>
            </div>
            <div className='text-right'>
              <p className='text-sm font-black text-muted-foreground'>
                REGISTRATION ENDS
              </p>
              <p className='text-lg font-black'>
                {formatDate(tournament.registrationEnd)}
              </p>
            </div>
          </div>

          <div className='grid grid-cols-1 md:grid-cols-3 gap-4 mt-6'>
            <div className='neo-border p-4 text-center'>
              <p className='text-sm font-black text-muted-foreground'>
                TEAM SIZE
              </p>
              <p className='text-2xl font-black'>
                {tournament.minPlayers}
                {tournament.substitutes > 0 ? `+${tournament.substitutes}` : `v${tournament.minPlayers}`}
              </p>
            </div>
            <div className='neo-border p-4 text-center'>
              <p className='text-sm font-black text-muted-foreground'>
                MAX TEAMS
              </p>
              <p className='text-2xl font-black'>
                {tournament.approvedTeamCount || 0}/{tournament.maxTeams}
              </p>
            </div>
            <div className='neo-border p-4 text-center'>
              <p className='text-sm font-black text-muted-foreground'>
                REGISTRATION TYPE
              </p>
              <p className='text-2xl font-black uppercase'>
                {tournament.registrationType}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Already Registered Message */}
      {alreadyRegistered && (
        <div className='neo-card p-6 mb-8 border-green-500 border-2'>
          <div className='flex items-center gap-4'>
            <CheckCircle className='text-green-500' size={32} />
            <div>
              <h3 className='text-xl font-black mb-1'>ALREADY REGISTERED!</h3>
              <p className='text-muted-foreground'>
                {registrationStatus.teamRegistration
                  ? `Your team "${
                      (registrationStatus.teamRegistration.team as any)?.name ||
                      'Unknown Team'
                    }" is registered.`
                  : 'You are registered as a solo player.'}
              </p>
            </div>
          </div>
          <div className='mt-4'>
            <Button
              variant='outline'
              onClick={() => navigate(`/tournaments/${id}`)}
              className='neo-border'>
              VIEW TOURNAMENT DETAILS
            </Button>
          </div>
        </div>
      )}

      {/* Registration Options (if not already registered) */}
      {!alreadyRegistered && (
        <div className='grid grid-cols-1 lg:grid-cols-2 gap-8'>
          {/* Option 1: Register with Team */}
          {tournament.registrationType !== 'solo' && canRegisterTeam && (
            <div className='neo-card p-6'>
              <div className='flex items-center gap-3 mb-6'>
                <div className='p-3 neo-border bg-primary'>
                  <Users className='text-white' size={24} />
                </div>
                <div>
                  <h3 className='text-xl font-black'>REGISTER WITH TEAM</h3>
                  <p className='text-muted-foreground'>Join as a team member</p>
                </div>
              </div>

              {/* Team Selection */}
              {gameTeams.length > 0 ? (
                <div className='space-y-4 mb-6'>
                  <p className='font-bold'>SELECT YOUR TEAM:</p>
                  <div className='space-y-2'>
                    {gameTeams.map(team => (
                      <div
                        key={team._id}
                        className={cn(
                          'neo-border p-4 cursor-pointer transition-all',
                          selectedTeamId === team._id
                            ? 'bg-primary/10 border-primary'
                            : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                        )}
                        onClick={() => setSelectedTeamId(team._id)}>
                        <div className='flex items-center justify-between'>
                          <div>
                            <p className='font-black'>{team.name}</p>
                            <p className='text-sm text-muted-foreground'>
                              {team.playerCount || 0} members •{' '}
                              {team.department || 'All'}
                            </p>
                          </div>
                          {selectedTeamId === team._id && (
                            <CheckCircle className='text-green-500' />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className='pt-4 border-t'>
                    <p className='text-center text-muted-foreground mb-3'>OR</p>
                    <Button
                      className='w-full'
                      onClick={() => setShowCreateTeamModal(true)}>
                      <Plus size={16} className='mr-2' />
                      CREATE NEW TEAM
                    </Button>
                  </div>
                </div>
              ) : (
                <div className='neo-border p-6 text-center mb-6'>
                  <Users
                    className='mx-auto mb-3 text-muted-foreground'
                    size={32}
                  />
                  <h4 className='font-black mb-2'>NO {tournament.game.toUpperCase()} TEAMS</h4>
                  <p className='text-muted-foreground mb-4'>
                    You don't have a {tournament.game} team yet. Create one to register.
                  </p>
                  <Button
                    className='w-full'
                    onClick={() => setShowCreateTeamModal(true)}>
                    <Plus size={16} className='mr-2' />
                    CREATE {tournament.game.toUpperCase()} TEAM
                  </Button>
                </div>
              )}

              {/* Team Requirements Check */}
              {selectedTeamId && (() => {
                const playerCount = gameTeams.find(t => t._id === selectedTeamId)?.playerCount ?? 0;
                const minOk = playerCount >= tournament.minPlayers;
                const maxOk = playerCount <= tournament.minPlayers + tournament.substitutes;
                return (
                  <div className='neo-border p-4 mb-6'>
                    <h4 className='font-black mb-3'>TEAM REQUIREMENTS CHECK:</h4>
                    <div className='space-y-2'>
                      <div className='flex items-center gap-2'>
                        {minOk ? (
                          <CheckCircle className='text-green-500' size={16} />
                        ) : (
                          <XCircle className='text-red-500' size={16} />
                        )}
                        <span className='text-sm'>
                          Min starters: {playerCount}/{tournament.minPlayers} players
                        </span>
                      </div>
                      {tournament.substitutes > 0 && (
                        <div className='flex items-center gap-2'>
                          {maxOk ? (
                            <CheckCircle className='text-green-500' size={16} />
                          ) : (
                            <XCircle className='text-red-500' size={16} />
                          )}
                          <span className='text-sm'>
                            Max roster: {playerCount}/{tournament.minPlayers + tournament.substitutes} players
                          </span>
                        </div>
                      )}
                      <div className='flex items-center gap-2'>
                        <CheckCircle className='text-green-500' size={16} />
                        <span className='text-sm'>Team captain</span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Register Button */}
              {selectedTeamId && (
                <Button
                  onClick={() => handleTeamRegistration(selectedTeamId)}
                  disabled={isRegistering || gameTeams.length === 0}
                  className='w-full py-3 font-black'>
                  {isRegistering ? (
                    <>
                      <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                      REGISTERING...
                    </>
                  ) : (
                    <>
                      <Shield className='mr-2' size={16} />
                      REGISTER TEAM
                    </>
                  )}
                </Button>
              )}
            </div>
          )}

          {/* Option 2: Register Solo */}
          {tournament.registrationType !== 'team' && canRegisterSolo && (
            <div className='neo-card p-6'>
              <div className='flex items-center gap-3 mb-6'>
                <div className='p-3 neo-border bg-yellow-500'>
                  <User className='text-white' size={24} />
                </div>
                <div>
                  <h3 className='text-xl font-black'>REGISTER SOLO</h3>
                  <p className='text-muted-foreground'>
                    Join as an individual player
                  </p>
                </div>
              </div>

              <div className='space-y-4 mb-6'>
                <div className='neo-border p-4'>
                  <h4 className='font-black mb-2'>HOW IT WORKS:</h4>
                  <ul className='space-y-2 text-sm'>
                    <li className='flex items-start gap-2'>
                      <CheckCircle
                        className='text-green-500 mt-0.5'
                        size={16}
                      />
                      <span>
                        You'll be matched with other solo players or teams
                      </span>
                    </li>
                    <li className='flex items-start gap-2'>
                      <CheckCircle
                        className='text-green-500 mt-0.5'
                        size={16}
                      />
                      <span>Perfect if you don't have a team yet</span>
                    </li>
                    <li className='flex items-start gap-2'>
                      <CheckCircle
                        className='text-green-500 mt-0.5'
                        size={16}
                      />
                      <span>Meet new players and form teams later</span>
                    </li>
                  </ul>
                </div>

                <div className='neo-border p-4'>
                  <h4 className='font-black mb-2'>ELIGIBILITY:</h4>
                  <ul className='space-y-2 text-sm'>
                    <li className='flex items-center gap-2'>
                      <CheckCircle className='text-green-500' size={16} />
                      <span>Must be a registered student</span>
                    </li>
                    <li className='flex items-center gap-2'>
                      <CheckCircle className='text-green-500' size={16} />
                      <span>College email verified</span>
                    </li>
                  </ul>
                </div>
              </div>

              <Button
                onClick={handleSoloRegistration}
                disabled={isRegistering}
                variant='outline'
                className='w-full py-3 font-black neo-border'>
                {isRegistering ? (
                  <>
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                    REGISTERING...
                  </>
                ) : (
                  <>
                    <User className='mr-2' size={16} />
                    REGISTER AS SOLO PLAYER
                  </>
                )}
              </Button>
            </div>
          )}

          {/* Cannot Register Message */}
          {!canRegisterTeam && !canRegisterSolo && !alreadyRegistered && (
            <div className='col-span-2 neo-card p-6'>
              <div className='flex items-center gap-4'>
                <AlertCircle className='text-red-500' size={32} />
                <div>
                  <h3 className='text-xl font-black mb-1'>CANNOT REGISTER</h3>
                  <p className='text-muted-foreground'>
                    {tournament.isFull
                      ? 'Tournament is full.'
                      : !tournament.canRegister
                      ? 'Registration is closed.'
                      : 'You do not meet the requirements to register.'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tournament Full Warning */}
      {tournament.isFull && (
        <div className='neo-card p-6 mt-8 border-red-500 border-2'>
          <div className='flex items-center gap-4'>
            <AlertCircle className='text-red-500' size={24} />
            <div>
              <h3 className='text-lg font-black'>TOURNAMENT IS FULL</h3>
              <p className='text-muted-foreground'>
                All {tournament.maxTeams} team slots have been filled. You can
                still register to be on the waiting list.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Requirements */}
      <div className='neo-card p-6 mt-8'>
        <h3 className='text-xl font-black mb-3'>REQUIREMENTS</h3>
        <ul className='space-y-2 text-muted-foreground'>
          <li className='flex items-center gap-2'>
            <Calendar size={16} />
            <span>
              Registration ends: {formatDate(tournament.registrationEnd)}
            </span>
          </li>
          <li className='flex items-center gap-2'>
            <Users size={16} />
            <span>
              {tournament.minPlayers} starters
              {tournament.substitutes > 0 ? ` + ${tournament.substitutes} substitutes` : ''}
              {' '}per team
            </span>
          </li>
          {tournament.department !== 'All' && (
            <li className='flex items-center gap-2'>
              <AlertCircle size={16} />
              <span>Only {tournament.department} department allowed</span>
            </li>
          )}
        </ul>
      </div>

      {/* Create Team Modal */}
      {tournament && (
        <CreateTeamModal
          isOpen={showCreateTeamModal}
          onClose={() => setShowCreateTeamModal(false)}
          onCreateTeam={handleCreateTeam}
          tournamentTeamSize={tournament.minPlayers + tournament.substitutes}
        />
      )}
    </div>
  );
}
