import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { toast } from 'sonner';
import {
  Search,
  Plus,
  Users,
  Crown,
  Shield,
  Gamepad2,
  UserPlus,
  Bell,
  Eye,
  Loader2,
  Calendar,
  Trophy,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { CreateTeamModal } from '../components/team/CreateTeamModal';
import type { CreateTeamData } from '../components/team/CreateTeamModal';
import useAuthStore from '../store/authStore';
import { teamService } from '../services/team.service';
import type { Team, MyInvitation } from '../types';

type Tab = 'my-teams' | 'discover' | 'invitations';

export function TeamsPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<Tab>('my-teams');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // My Teams
  const [myTeams, setMyTeams] = useState<Team[]>([]);
  const [isLoadingMyTeams, setIsLoadingMyTeams] = useState(true);

  // Discover
  const [discoverTeams, setDiscoverTeams] = useState<Team[]>([]);
  const [isLoadingDiscover, setIsLoadingDiscover] = useState(false);
  const [discoverSearch, setDiscoverSearch] = useState('');
  const [discoverGame, setDiscoverGame] = useState('');
  const [requestingTeamId, setRequestingTeamId] = useState<string | null>(null);

  // Invitations
  const [invitations, setInvitations] = useState<MyInvitation[]>([]);
  const [isLoadingInvitations, setIsLoadingInvitations] = useState(false);
  const [respondingId, setRespondingId] = useState<string | null>(null);

  useEffect(() => {
    fetchMyTeams();
    fetchInvitations();
  }, []);

  const fetchMyTeams = async () => {
    try {
      setIsLoadingMyTeams(true);
      const res = await teamService.getMyTeams();
      if (res.success && res.data) setMyTeams(res.data as Team[]);
    } catch {
      toast.error('Failed to load your teams');
    } finally {
      setIsLoadingMyTeams(false);
    }
  };

  const fetchInvitations = async () => {
    try {
      setIsLoadingInvitations(true);
      const res = await teamService.getMyInvitations();
      if (res.success && res.data) setInvitations(res.data as MyInvitation[]);
    } catch {
      toast.error('Failed to load invitations');
    } finally {
      setIsLoadingInvitations(false);
    }
  };

  const fetchDiscoverTeams = useCallback(async () => {
    try {
      setIsLoadingDiscover(true);
      const res = await teamService.searchTeams({ name: discoverSearch || undefined, game: discoverGame || undefined, status: 'active' });
      if (res.success && res.data) {
        // Filter out teams the user is already a member of
        const myTeamIds = new Set(myTeams.map(t => t._id));
        setDiscoverTeams((res.data as Team[]).filter(t => !myTeamIds.has(t._id)));
      }
    } catch {
      toast.error('Failed to search teams');
    } finally {
      setIsLoadingDiscover(false);
    }
  }, [discoverSearch, discoverGame, myTeams]);

  // Fetch discover teams when switching to that tab or search changes
  useEffect(() => {
    if (activeTab === 'discover') {
      fetchDiscoverTeams();
    }
  }, [activeTab, discoverSearch, discoverGame]);

  const handleCreateTeam = async (data: CreateTeamData) => {
    const res = await teamService.createTeam(data);
    if (res.success) {
      toast.success('Team created!');
      fetchMyTeams();
    } else {
      toast.error((res as any).message || 'Failed to create team');
      throw new Error((res as any).message);
    }
  };

  const handleRequestToJoin = async (teamId: string) => {
    try {
      setRequestingTeamId(teamId);
      const res = await teamService.requestToJoin(teamId);
      if (res.success) {
        toast.success('Join request sent!');
        fetchDiscoverTeams();
      } else {
        toast.error((res as any).message || 'Failed to send request');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to send request');
    } finally {
      setRequestingTeamId(null);
    }
  };

  const handleRespondInvitation = async (teamId: string, action: 'accept' | 'decline') => {
    try {
      setRespondingId(teamId);
      const res = await teamService.respondToInvitation(teamId, action);
      if (res.success) {
        toast.success(action === 'accept' ? 'Joined the team!' : 'Invitation declined');
        fetchInvitations();
        if (action === 'accept') fetchMyTeams();
      } else {
        toast.error((res as any).message || 'Failed');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setRespondingId(null);
    }
  };

  const isCaptain = (team: Team) =>
    typeof team.captain === 'object' ? team.captain._id === user?._id : team.captain === user?._id;

  const formatDate = (d: Date | string) =>
    new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const pendingInviteCount = invitations.length;

  const tabs: { id: Tab; label: string; icon: any; badge?: number }[] = [
    { id: 'my-teams', label: 'MY TEAMS', icon: Users, badge: myTeams.length },
    { id: 'discover', label: 'DISCOVER', icon: Search },
    { id: 'invitations', label: 'INVITATIONS', icon: Bell, badge: pendingInviteCount },
  ];

  return (
    <div className='p-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8'>
        <div>
          <h1 className='text-4xl font-black'>TEAM <span className='text-primary'>HUB</span></h1>
          <p className='text-muted-foreground uppercase tracking-wide text-sm mt-1'>MANAGE & CONQUER TOGETHER</p>
        </div>
        <Button className='neo-border px-6 py-3 font-black' onClick={() => setShowCreateModal(true)}>
          <Plus size={18} className='mr-2' /> CREATE TEAM
        </Button>
      </div>

      {/* Tabs */}
      <div className='flex flex-wrap gap-2 mb-8'>
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 font-black text-sm uppercase tracking-wide neo-border transition-all',
                isActive ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
              )}>
              <Icon size={15} />
              {tab.label}
              {tab.badge != null && tab.badge > 0 && (
                <span className={cn('ml-1 px-2 py-0.5 text-xs rounded-full font-black', isActive ? 'bg-white/20' : tab.id === 'invitations' ? 'bg-red-500 text-white' : 'bg-muted-foreground/20')}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ============ MY TEAMS TAB ============ */}
      {activeTab === 'my-teams' && (
        <>
          {isLoadingMyTeams ? (
            <div className='text-center py-20'>
              <Loader2 className='h-10 w-10 animate-spin mx-auto text-primary mb-3' />
              <p className='font-black'>LOADING YOUR TEAMS...</p>
            </div>
          ) : myTeams.length === 0 ? (
            <div className='text-center py-20'>
              <div className='inline-block p-6 neo-border mb-4'><Users size={48} className='text-muted-foreground' /></div>
              <h3 className='text-2xl font-black mb-2'>NO TEAMS YET</h3>
              <p className='text-muted-foreground mb-6'>Create a team or discover public ones to join.</p>
              <div className='flex gap-3 justify-center'>
                <Button className='neo-border' onClick={() => setShowCreateModal(true)}><Plus className='mr-2' size={16} /> CREATE TEAM</Button>
                <Button variant='outline' className='neo-border' onClick={() => setActiveTab('discover')}><Search className='mr-2' size={16} /> DISCOVER TEAMS</Button>
              </div>
            </div>
          ) : (
            <div className='grid md:grid-cols-2 lg:grid-cols-3 gap-5'>
              {myTeams.map(team => {
                const captain = isCaptain(team);
                const captainName = typeof team.captain === 'object' ? team.captain.fullName : 'Unknown';
                return (
                  <div key={team._id} className='neo-card overflow-hidden cursor-pointer hover:translate-x-0.5 hover:translate-y-0.5 transition-transform' onClick={() => navigate(`/teams/${team._id}`)}>
                    <div className={cn('px-4 py-1.5 text-center text-white font-black text-xs uppercase', team.status === 'active' ? 'bg-green-500' : team.status === 'inactive' ? 'bg-yellow-500' : 'bg-red-500')}>
                      {team.status}
                    </div>
                    <div className='p-5'>
                      <div className='flex items-start justify-between mb-3'>
                        <div className='flex items-center gap-3'>
                          <div className='w-10 h-10 bg-primary text-primary-foreground flex items-center justify-center font-black text-sm neo-border flex-shrink-0'>
                            {team.tag || team.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <h3 className='font-black text-lg leading-tight'>{team.name}</h3>
                            <div className='flex items-center gap-1 text-xs text-muted-foreground'>
                              <Gamepad2 size={11} /> {team.game}
                            </div>
                          </div>
                        </div>
                        {captain && <span className='flex items-center gap-1 text-xs font-black text-amber-600'><Crown size={12} /> CAPTAIN</span>}
                      </div>

                      <div className='grid grid-cols-3 gap-2 mb-4 text-center'>
                        <div className='neo-border p-2'><p className='text-lg font-black text-green-600'>{team.stats?.wins ?? 0}</p><p className='text-xs font-bold'>WINS</p></div>
                        <div className='neo-border p-2'><p className='text-lg font-black text-red-600'>{team.stats?.losses ?? 0}</p><p className='text-xs font-bold'>LOSS</p></div>
                        <div className='neo-border p-2'><p className='text-lg font-black'>{team.playerCount ?? team.players?.filter(p => p.isActive).length ?? 0}</p><p className='text-xs font-bold'>PLAYERS</p></div>
                      </div>

                      <div className='flex items-center justify-between text-xs text-muted-foreground mb-4'>
                        <span className='flex items-center gap-1'><Crown size={11} className='text-amber-600' /> {captainName}</span>
                        <span className='flex items-center gap-1'><Calendar size={11} /> {formatDate(team.createdAt)}</span>
                      </div>

                      <div className='flex gap-2'>
                        <Button variant='outline' size='sm' className='flex-1 neo-border font-black text-xs' onClick={e => { e.stopPropagation(); navigate(`/teams/${team._id}`); }}>
                          <Eye size={13} className='mr-1' /> VIEW
                        </Button>
                        {captain && (
                          <Button size='sm' className='flex-1 font-black text-xs' onClick={e => { e.stopPropagation(); navigate(`/teams/${team._id}`); }}>
                            <Shield size={13} className='mr-1' /> MANAGE
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className='px-5 py-2 border-t-2 border-foreground bg-muted/30 flex items-center gap-1 text-xs font-bold'>
                      <Trophy size={11} /> {team.tournaments?.length ?? 0} TOURNAMENTS
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ============ DISCOVER TAB ============ */}
      {activeTab === 'discover' && (
        <>
          <div className='flex flex-col sm:flex-row gap-3 mb-6'>
            <div className='relative flex-1'>
              <Search className='absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground' size={16} />
              <Input placeholder='SEARCH BY TEAM NAME...' value={discoverSearch} onChange={e => setDiscoverSearch(e.target.value)} className='pl-10 neo-border' />
            </div>
            <div className='relative sm:w-52'>
              <Gamepad2 className='absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground' size={16} />
              <Input placeholder='FILTER BY GAME...' value={discoverGame} onChange={e => setDiscoverGame(e.target.value)} className='pl-10 neo-border' />
            </div>
          </div>

          {isLoadingDiscover ? (
            <div className='text-center py-20'>
              <Loader2 className='h-10 w-10 animate-spin mx-auto text-primary mb-3' />
              <p className='font-black'>SEARCHING...</p>
            </div>
          ) : discoverTeams.length === 0 ? (
            <div className='text-center py-20'>
              <div className='inline-block p-6 neo-border mb-4'><Search size={48} className='text-muted-foreground' /></div>
              <h3 className='text-2xl font-black mb-2'>NO TEAMS FOUND</h3>
              <p className='text-muted-foreground'>Try different search terms or create your own team.</p>
            </div>
          ) : (
            <div className='grid md:grid-cols-2 lg:grid-cols-3 gap-5'>
              {discoverTeams.map(team => {
                const captainName = typeof team.captain === 'object' ? team.captain.fullName : 'Unknown';
                const memberCount = team.playerCount ?? team.players?.filter(p => p.isActive).length ?? 0;
                const canRequest = team.settings.joinRequest && team.settings.public;
                return (
                  <div key={team._id} className='neo-card overflow-hidden'>
                    <div className='p-5'>
                      <div className='flex items-start justify-between mb-3'>
                        <div className='flex items-center gap-3'>
                          <div className='w-10 h-10 bg-primary text-primary-foreground flex items-center justify-center font-black text-sm neo-border flex-shrink-0'>
                            {team.tag || team.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <h3 className='font-black text-lg leading-tight'>{team.name}</h3>
                            <div className='flex items-center gap-1 text-xs text-muted-foreground'>
                              <Gamepad2 size={11} /> {team.game}
                            </div>
                          </div>
                        </div>
                        <span className={cn('text-xs font-black px-2 py-1 neo-border', team.settings.public ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-600')}>
                          {team.settings.public ? 'PUBLIC' : 'PRIVATE'}
                        </span>
                      </div>

                      {team.description && <p className='text-sm text-muted-foreground mb-3 line-clamp-2'>{team.description}</p>}

                      <div className='flex items-center justify-between text-xs text-muted-foreground mb-4'>
                        <span className='flex items-center gap-1'><Crown size={11} className='text-amber-600' /> {captainName}</span>
                        <span className='flex items-center gap-1'><Users size={11} /> {memberCount} members</span>
                      </div>

                      <div className='flex gap-2'>
                        <Button variant='outline' size='sm' className='neo-border font-black text-xs' onClick={() => navigate(`/teams/${team._id}`)}>
                          <Eye size={13} className='mr-1' /> VIEW
                        </Button>
                        {canRequest ? (
                          <Button size='sm' className='flex-1 font-black text-xs' disabled={requestingTeamId === team._id} onClick={() => handleRequestToJoin(team._id)}>
                            <UserPlus size={13} className='mr-1' />
                            {requestingTeamId === team._id ? 'SENDING...' : 'REQUEST TO JOIN'}
                          </Button>
                        ) : (
                          <Button size='sm' variant='outline' className='flex-1 neo-border font-black text-xs' disabled>
                            {!team.settings.public ? 'PRIVATE' : 'CLOSED'}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ============ INVITATIONS TAB ============ */}
      {activeTab === 'invitations' && (
        <>
          {isLoadingInvitations ? (
            <div className='text-center py-20'>
              <Loader2 className='h-10 w-10 animate-spin mx-auto text-primary mb-3' />
              <p className='font-black'>LOADING INVITATIONS...</p>
            </div>
          ) : invitations.length === 0 ? (
            <div className='text-center py-20'>
              <div className='inline-block p-6 neo-border mb-4'><Bell size={48} className='text-muted-foreground' /></div>
              <h3 className='text-2xl font-black mb-2'>NO PENDING INVITATIONS</h3>
              <p className='text-muted-foreground'>You have no pending team invitations at the moment.</p>
            </div>
          ) : (
            <div className='space-y-4 max-w-2xl'>
              {invitations.map(inv => {
                const captainName = typeof inv.captain === 'object' ? (inv.captain as any).fullName : 'Unknown';
                const invitedByName = typeof inv.invitedBy === 'object' ? (inv.invitedBy as any).fullName : 'Captain';
                return (
                  <div key={inv.teamId} className='neo-card p-5'>
                    <div className='flex items-start justify-between gap-4'>
                      <div className='flex items-center gap-3'>
                        <div className='w-12 h-12 bg-primary text-primary-foreground flex items-center justify-center font-black neo-border flex-shrink-0'>
                          {inv.teamTag || inv.teamName.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h3 className='font-black text-lg'>{inv.teamName}</h3>
                          <div className='flex items-center gap-2 text-sm text-muted-foreground'>
                            <Gamepad2 size={13} /> {inv.game}
                            <span>·</span>
                            <Users size={13} /> {inv.playerCount} members
                          </div>
                          <p className='text-xs text-muted-foreground mt-1'>
                            Invited by <strong>{invitedByName}</strong> · Captain: {captainName}
                          </p>
                          <p className='text-xs text-muted-foreground'>
                            {formatDate(inv.invitedAt)}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className='flex gap-3 mt-4'>
                      <Button
                        size='sm'
                        className='flex-1 font-black bg-green-600 hover:bg-green-700'
                        disabled={respondingId === inv.teamId}
                        onClick={() => handleRespondInvitation(inv.teamId, 'accept')}>
                        {respondingId === inv.teamId ? 'PROCESSING...' : 'ACCEPT'}
                      </Button>
                      <Button
                        size='sm'
                        variant='outline'
                        className='flex-1 neo-border font-black'
                        disabled={respondingId === inv.teamId}
                        onClick={() => handleRespondInvitation(inv.teamId, 'decline')}>
                        DECLINE
                      </Button>
                      <Button size='sm' variant='ghost' className='font-black text-xs' onClick={() => navigate(`/teams/${inv.teamId}`)}>
                        <Eye size={13} className='mr-1' /> VIEW
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <CreateTeamModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateTeam}
      />
    </div>
  );
}
