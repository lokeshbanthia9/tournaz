// client/src/pages/TeamDetailPage.tsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Users,
  Crown,
  Calendar,
  Trophy,
  Plus,
  X,
  Shield,
  AlertCircle,
  Trash2,
  UserPlus,
  UserMinus,
  Target,
  Gamepad2,
  CheckCircle,
  XCircle,
  Loader2,
} from 'lucide-react';
import { cn } from '../lib/utils';
import useAuthStore from '../store/authStore';
import { teamService } from '../services/team.service';
import { AddPlayerModal } from '../components/team/AddPlayerModal';
import { TransferCaptainModal } from '../components/team/TransferCaptainModal';
import type { Team } from '../types';

export function TeamDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [team, setTeam] = useState<Team | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showAddPlayerModal, setShowAddPlayerModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  // Join requests state
  const [joinRequests, setJoinRequests] = useState<any[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState(false);

  // Fetch team details
  useEffect(() => {
    fetchTeam();
  }, [id]);

  const fetchTeam = async () => {
    if (!id) return;

    try {
      setIsLoading(true);
      const response = await teamService.getTeam(id);

      if (response.success && response.data) {
        const teamData = response.data.team || (response.data as any);
        setTeam(teamData);
      } else {
        toast.error('Team not found');
        navigate('/teams');
      }
    } catch (error) {
      toast.error('Failed to load team details');
      navigate('/teams');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchJoinRequests = async () => {
    if (!id || !isCaptain()) return;
    try {
      setIsLoadingRequests(true);
      const res = await teamService.getJoinRequests(id);
      if (res.success && res.data) setJoinRequests(res.data as any[]);
    } catch {
      // silently fail
    } finally {
      setIsLoadingRequests(false);
    }
  };

  // Fetch join requests after team loads and user is captain
  useEffect(() => {
    if (team && isCaptain()) {
      fetchJoinRequests();
    }
  }, [team]);

  // Check if user is team captain
  const isCaptain = () => {
    if (!team || !user) return false;
    return (
      team.captain === user._id ||
      (typeof team.captain === 'object' && team.captain._id === user._id)
    );
  };

  // Check if user is in team
  const isInTeam = () => {
    if (!team || !user) return false;
    return team.players?.some(
      player =>
        player.user === user._id ||
        (typeof player.user === 'object' && player.user._id === user._id)
    );
  };

  // Handle invite player (sends invitation, not direct add)
  const handleInvitePlayer = async (collegeId: string) => {
    if (!team) return;
    try {
      setIsProcessing(true);
      const response = await teamService.invitePlayer(team._id, collegeId);
      if (response.success) {
        toast.success('Invitation sent!');
        setShowAddPlayerModal(false);
      } else {
        toast.error((response as any).message || 'Failed to send invitation');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to send invitation');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle respond to join request
  const handleJoinRequest = async (requestId: string, action: 'approve' | 'reject') => {
    if (!team) return;
    try {
      setIsProcessing(true);
      const res = await teamService.respondToJoinRequest(team._id, requestId, action);
      if (res.success) {
        toast.success(action === 'approve' ? 'Player added to team!' : 'Request rejected');
        fetchJoinRequests();
        if (action === 'approve') fetchTeam();
      } else {
        toast.error((res as any).message || 'Failed');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle remove player
  const handleRemovePlayer = async (playerId: string) => {
    if (!team || !isCaptain()) return;

    if (!confirm('Are you sure you want to remove this player from the team?')) {
      return;
    }

    try {
      setIsProcessing(true);
      const response = await teamService.removePlayer(team._id, playerId);

      if (response.success) {
        toast.success('Player removed from team');
        fetchTeam();
      } else {
        toast.error((response as any).message || 'Failed to remove player');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to remove player');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle leave team
  const handleLeaveTeam = async () => {
    if (!team || !isInTeam() || isCaptain()) return;

    if (!confirm('Are you sure you want to leave this team?')) {
      return;
    }

    try {
      setIsProcessing(true);
      const response = await teamService.leaveTeam(team._id);

      if (response.success) {
        toast.success('Left the team');
        navigate('/teams');
      } else {
        toast.error((response as any).message || 'Failed to leave team');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to leave team');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle delete team
  const handleDeleteTeam = async () => {
    if (!team || !isCaptain()) return;

    if (!confirm(`Are you sure you want to delete "${team.name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      setIsProcessing(true);
      const response = await teamService.deleteTeam(team._id);

      if (response.success) {
        toast.success('Team deleted');
        navigate('/teams');
      } else {
        toast.error((response as any).message || 'Failed to delete team');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete team');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle transfer captaincy
  const handleTransferCaptaincy = async (newCaptainId: string) => {
    if (!team) return;

    try {
      setIsProcessing(true);
      const response = await teamService.transferCaptaincy(team._id, newCaptainId);

      if (response.success) {
        toast.success('Captaincy transferred');
        setShowTransferModal(false);
        fetchTeam();
      } else {
        toast.error((response as any).message || 'Failed to transfer captaincy');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to transfer captaincy');
    } finally {
      setIsProcessing(false);
    }
  };

  // Format date
  const formatDate = (dateString: string | Date) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <div className='p-8 text-center'>
        <Loader2 className='h-12 w-12 animate-spin mx-auto text-primary mb-4' />
        <h3 className='text-xl font-black mb-2'>LOADING TEAM</h3>
        <p className='text-muted-foreground'>Fetching team details...</p>
      </div>
    );
  }

  if (!team) {
    return (
      <div className='p-8 text-center'>
        <AlertCircle className='h-12 w-12 mx-auto text-red-500 mb-4' />
        <h3 className='text-2xl font-black mb-2'>TEAM NOT FOUND</h3>
        <p className='text-muted-foreground mb-6'>
          The team you're looking for doesn't exist or you don't have access.
        </p>
        <Button onClick={() => navigate('/teams')} className='neo-border'>
          <ArrowLeft className='mr-2' size={16} />
          BACK TO TEAMS
        </Button>
      </div>
    );
  }

  const captainIsUser = isCaptain();
  const userInTeam = isInTeam();

  return (
    <div className='p-6 max-w-6xl mx-auto'>
      {/* Header */}
      <div className='mb-8'>
        <Button
          variant='ghost'
          onClick={() => navigate('/teams')}
          className='mb-6'>
          <ArrowLeft className='mr-2' />
          BACK TO TEAMS
        </Button>

        <div className='neo-card p-6'>
          <div className='flex flex-col lg:flex-row lg:items-start justify-between gap-6'>
            <div className='flex-1'>
              <div className='flex items-center gap-3 mb-4 flex-wrap'>
                <h1 className='text-4xl font-black'>{team.name}</h1>
                {team.tag && (
                  <span className='px-3 py-1 bg-primary text-primary-foreground text-sm font-bold rounded-full'>
                    [{team.tag}]
                  </span>
                )}
                <span
                  className={cn(
                    'px-3 py-1 text-sm font-bold rounded-full',
                    team.status === 'active'
                      ? 'bg-green-100 text-green-800'
                      : team.status === 'inactive'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  )}>
                  {team.status.toUpperCase()}
                </span>
              </div>

              {team.game && (
                <div className='flex items-center gap-2 mb-3'>
                  <Gamepad2 size={16} className='text-primary' />
                  <span className='font-bold text-lg'>{team.game}</span>
                </div>
              )}

              <p className='text-lg text-muted-foreground mb-4'>
                {team.description || 'No description provided.'}
              </p>

              <div className='flex flex-wrap items-center gap-4'>
                <div className='flex items-center gap-2'>
                  <Crown className='text-amber-600' />
                  <span className='font-bold'>Captain: </span>
                  <span>
                    {typeof team.captain === 'object'
                      ? team.captain.fullName
                      : 'Unknown'}
                  </span>
                </div>
                <div className='flex items-center gap-2'>
                  <Users className='text-blue-600' />
                  <span className='font-bold'>
                    {team.playerCount || team.players?.length || 0} members
                  </span>
                </div>
                <div className='flex items-center gap-2'>
                  <Calendar className='text-green-600' />
                  <span>Created {formatDate(team.createdAt)}</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className='flex flex-col sm:flex-row lg:flex-col gap-3'>
              {userInTeam && !captainIsUser && (
                <Button
                  variant='destructive'
                  onClick={handleLeaveTeam}
                  disabled={isProcessing}>
                  <UserMinus className='mr-2' />
                  LEAVE TEAM
                </Button>
              )}

              {captainIsUser && (
                <>
                  <Button
                    variant='outline'
                    onClick={() => setShowAddPlayerModal(true)}
                    disabled={isProcessing}>
                    <UserPlus className='mr-2' />
                    INVITE PLAYER
                  </Button>
                  <Button
                    variant='destructive'
                    onClick={handleDeleteTeam}
                    disabled={isProcessing}>
                    <Trash2 className='mr-2' />
                    DELETE TEAM
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className='grid lg:grid-cols-3 gap-8'>
        {/* Left Column - Team Info */}
        <div className='lg:col-span-2'>
          {/* Team Stats */}
          <div className='neo-card p-6 mb-6'>
            <h2 className='text-2xl font-black mb-4 flex items-center gap-2'>
              <Trophy className='text-primary' />
              TEAM STATS
            </h2>
            <div className='grid grid-cols-2 md:grid-cols-4 gap-4'>
              <div className='neo-border p-4 text-center'>
                <div className='text-2xl font-black text-green-600'>
                  {team.stats?.wins || 0}
                </div>
                <div className='text-sm font-bold uppercase'>WINS</div>
              </div>
              <div className='neo-border p-4 text-center'>
                <div className='text-2xl font-black text-red-600'>
                  {team.stats?.losses || 0}
                </div>
                <div className='text-sm font-bold uppercase'>LOSSES</div>
              </div>
              <div className='neo-border p-4 text-center'>
                <div className='text-2xl font-black text-yellow-600'>
                  {team.stats?.draws || 0}
                </div>
                <div className='text-sm font-bold uppercase'>DRAWS</div>
              </div>
              <div className='neo-border p-4 text-center'>
                <div className='text-2xl font-black'>
                  {team.stats?.totalMatches || 0}
                </div>
                <div className='text-sm font-bold uppercase'>TOTAL</div>
              </div>
            </div>
          </div>

          {/* Team Members */}
          <div className='neo-card p-6 mb-6'>
            <div className='flex items-center justify-between mb-6'>
              <h2 className='text-2xl font-black flex items-center gap-2'>
                <Users className='text-primary' />
                TEAM MEMBERS ({team.playerCount || team.players?.length || 0})
              </h2>
              {captainIsUser && (
                <Button size='sm' onClick={() => setShowAddPlayerModal(true)}>
                  <Plus className='mr-2' size={16} />
                  INVITE PLAYER
                </Button>
              )}
            </div>

            <div className='space-y-3'>
              {team.players?.map((player, index) => {
                const playerUser =
                  typeof player.user === 'object' ? player.user : null;
                const isPlayerCaptain =
                  playerUser?._id ===
                  (typeof team.captain === 'object'
                    ? team.captain._id
                    : team.captain);

                return (
                  <div
                    key={playerUser?._id || index}
                    className={cn(
                      'neo-border p-4 flex items-center justify-between',
                      isPlayerCaptain &&
                        'border-amber-300 bg-amber-50 dark:bg-amber-900/20'
                    )}>
                    <div className='flex items-center gap-3'>
                      <div className='w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center'>
                        {isPlayerCaptain ? (
                          <Crown className='text-amber-600' />
                        ) : (
                          <Users className='text-primary' />
                        )}
                      </div>
                      <div>
                        <div className='flex items-center gap-2'>
                          <p className='font-bold'>
                            {playerUser?.fullName || 'Unknown Player'}
                          </p>
                          {isPlayerCaptain && (
                            <span className='px-2 py-0.5 bg-amber-100 text-amber-800 text-xs font-bold rounded-full'>
                              CAPTAIN
                            </span>
                          )}
                        </div>
                        <p className='text-sm text-muted-foreground'>
                          {playerUser?.collegeId} • {playerUser?.department}
                        </p>
                        <p className='text-xs text-muted-foreground'>
                          Joined {formatDate(player.joinedAt)}
                        </p>
                      </div>
                    </div>

                    <div className='flex items-center gap-2'>
                      {captainIsUser && !isPlayerCaptain && (
                        <Button
                          variant='destructive'
                          size='sm'
                          onClick={() =>
                            handleRemovePlayer(playerUser?._id || '')
                          }
                          disabled={isProcessing}>
                          <X size={14} />
                        </Button>
                      )}
                      {captainIsUser && isPlayerCaptain && (
                        <Button
                          variant='outline'
                          size='sm'
                          onClick={() => setShowTransferModal(true)}>
                          <Shield className='mr-1' size={12} />
                          TRANSFER
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Join Requests (captain only) */}
          {captainIsUser && (
            <div className='neo-card p-6 mb-6'>
              <h2 className='text-2xl font-black mb-4 flex items-center gap-2'>
                <UserPlus className='text-primary' />
                JOIN REQUESTS {joinRequests.length > 0 && <span className='ml-2 px-2 py-1 bg-primary text-primary-foreground text-sm rounded-full'>{joinRequests.length}</span>}
              </h2>
              {isLoadingRequests ? (
                <div className='text-center py-6'><Loader2 className='h-6 w-6 animate-spin mx-auto text-primary' /></div>
              ) : joinRequests.length === 0 ? (
                <p className='text-muted-foreground text-sm'>No pending join requests.</p>
              ) : (
                <div className='space-y-3'>
                  {joinRequests.map((req: any) => {
                    const reqUser = typeof req.user === 'object' ? req.user : null;
                    return (
                      <div key={req._id} className='neo-border p-4 flex items-center justify-between'>
                        <div>
                          <p className='font-bold'>{reqUser?.fullName || 'Unknown'}</p>
                          <p className='text-sm text-muted-foreground'>{reqUser?.collegeId} · {reqUser?.department}</p>
                          {req.message && <p className='text-sm italic mt-1'>"{req.message}"</p>}
                        </div>
                        <div className='flex gap-2'>
                          <Button size='sm' className='bg-green-600 hover:bg-green-700 font-black' onClick={() => handleJoinRequest(req._id, 'approve')} disabled={isProcessing}>
                            APPROVE
                          </Button>
                          <Button size='sm' variant='outline' className='neo-border font-black' onClick={() => handleJoinRequest(req._id, 'reject')} disabled={isProcessing}>
                            REJECT
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Active Tournaments */}
          {team.tournaments && team.tournaments.length > 0 && (
            <div className='neo-card p-6'>
              <h2 className='text-2xl font-black mb-4 flex items-center gap-2'>
                <Target className='text-primary' />
                ACTIVE TOURNAMENTS
              </h2>
              <div className='space-y-3'>
                {team.tournaments.map((tournament, index) => {
                  const tournamentData =
                    typeof tournament.tournament === 'object'
                      ? tournament.tournament
                      : null;

                  return (
                    <div key={index} className='neo-border p-4'>
                      <div className='flex items-center justify-between mb-2'>
                        <h3 className='font-bold'>
                          {tournamentData?.name || 'Unknown Tournament'}
                        </h3>
                        <span
                          className={cn(
                            'px-2 py-1 text-xs font-bold rounded',
                            tournament.status === 'approved'
                              ? 'bg-green-100 text-green-800'
                              : tournament.status === 'registered'
                              ? 'bg-yellow-100 text-yellow-800'
                              : tournament.status === 'disqualified'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-gray-100 text-gray-800'
                          )}>
                          {tournament.status.toUpperCase()}
                        </span>
                      </div>
                      <div className='flex items-center gap-4 text-sm text-muted-foreground'>
                        <div className='flex items-center gap-1'>
                          <Gamepad2 size={14} />
                          <span>{tournamentData?.game}</span>
                        </div>
                        <div className='flex items-center gap-1'>
                          <Calendar size={14} />
                          <span>
                            {tournamentData?.startDate
                              ? formatDate(tournamentData.startDate)
                              : 'TBD'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Team Info & Actions */}
        <div className='space-y-6'>
          {/* Team Info */}
          <div className='neo-card p-6'>
            <h3 className='text-xl font-black mb-4'>TEAM INFO</h3>
            <div className='space-y-4'>
              <div>
                <p className='font-bold text-sm uppercase text-muted-foreground'>GAME</p>
                <p className='font-black text-lg flex items-center gap-2'><Gamepad2 size={16} />{team.game || 'Not specified'}</p>
              </div>
              <div>
                <p className='font-bold text-sm uppercase text-muted-foreground'>
                  DEPARTMENT
                </p>
                <p className='font-black text-lg'>{team.department || 'All'}</p>
              </div>
              <div>
                <p className='font-bold text-sm uppercase text-muted-foreground'>
                  COLLEGE
                </p>
                <p className='font-black text-lg'>
                  {team.college || 'Not specified'}
                </p>
              </div>
              <div>
                <p className='font-bold text-sm uppercase text-muted-foreground'>
                  TEAM SETTINGS
                </p>
                <div className='space-y-2 mt-2'>
                  <div className='flex items-center justify-between'>
                    <span className='text-sm'>Public Team</span>
                    {team.settings?.public ? (
                      <CheckCircle className='text-green-600' size={16} />
                    ) : (
                      <XCircle className='text-red-600' size={16} />
                    )}
                  </div>
                  <div className='flex items-center justify-between'>
                    <span className='text-sm'>Allow Join Requests</span>
                    {team.settings?.joinRequest ? (
                      <CheckCircle className='text-green-600' size={16} />
                    ) : (
                      <XCircle className='text-red-600' size={16} />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          {captainIsUser && (
            <div className='neo-card p-6'>
              <h3 className='text-xl font-black mb-4'>QUICK ACTIONS</h3>
              <div className='space-y-3'>
                <Button
                  className='w-full'
                  onClick={() => setShowAddPlayerModal(true)}
                  disabled={isProcessing}>
                  <UserPlus className='mr-2' />
                  INVITE PLAYER
                </Button>
                <Button
                  variant='outline'
                  className='w-full'
                  onClick={() => setShowTransferModal(true)}
                  disabled={isProcessing}>
                  <Shield className='mr-2' />
                  TRANSFER CAPTAINCY
                </Button>
                <Button
                  variant='destructive'
                  className='w-full'
                  onClick={handleDeleteTeam}
                  disabled={isProcessing}>
                  <Trash2 className='mr-2' />
                  DELETE TEAM
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <AddPlayerModal
        isOpen={showAddPlayerModal}
        onClose={() => setShowAddPlayerModal(false)}
        onAddPlayer={handleInvitePlayer}
        isProcessing={isProcessing}
      />

      <TransferCaptainModal
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        onTransfer={handleTransferCaptaincy}
        teamPlayers={team.players || []}
        currentCaptainId={
          typeof team.captain === 'object' ? team.captain._id : team.captain
        }
        isProcessing={isProcessing}
      />
    </div>
  );
}
