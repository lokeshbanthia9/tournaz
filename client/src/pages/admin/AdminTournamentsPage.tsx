import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { toast } from 'sonner';
import apiClient from '../../lib/api-client';
import { approveTournament, rejectTournament, deleteTournament } from '../../services/tournament.service';
import type { Tournament } from '../../types';
import {
  Trophy, Search, CheckCircle, XCircle, Trash2, Eye, Users,
  Calendar, Clock, RefreshCw, ChevronDown, ChevronUp, Plus,
} from 'lucide-react';
import { cn } from '../../lib/utils';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'draft', label: 'Draft' },
  { id: 'pending_approval', label: 'Pending' },
  { id: 'registration_open', label: 'Open' },
  { id: 'ongoing', label: 'Ongoing' },
  { id: 'completed', label: 'Completed' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'cancelled', label: 'Cancelled' },
];

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700 border-gray-300',
  pending_approval: 'bg-yellow-100 text-yellow-700 border-yellow-300',
  registration_open: 'bg-green-100 text-green-700 border-green-300',
  registration_closed: 'bg-orange-100 text-orange-700 border-orange-300',
  ongoing: 'bg-blue-100 text-blue-700 border-blue-300',
  completed: 'bg-purple-100 text-purple-700 border-purple-300',
  rejected: 'bg-red-100 text-red-700 border-red-300',
  cancelled: 'bg-red-100 text-red-700 border-red-300',
};

export function AdminTournamentsPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Reject modal state
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState<string | null>(null);

  // Bulk add teams modal state
  const [bulkTournamentId, setBulkTournamentId] = useState<string | null>(null);
  const [bulkTournamentName, setBulkTournamentName] = useState('');
  const [teamNamesInput, setTeamNamesInput] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);

  const LIMIT = 15;

  const fetchTournaments = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
      if (activeTab !== 'all') params.set('status', activeTab);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiClient.get(`/admin/tournaments?${params}`);
      setTournaments(res.data.data.tournaments);
      setTotal(res.data.data.total);
    } catch {
      toast.error('Failed to load tournaments');
    } finally {
      setLoading(false);
    }
  }, [activeTab, search, page]);

  useEffect(() => {
    setPage(1);
  }, [activeTab, search]);

  useEffect(() => {
    fetchTournaments();
  }, [fetchTournaments]);

  const handleApprove = async (id: string) => {
    try {
      setProcessing(id);
      await approveTournament(id);
      toast.success('Tournament approved');
      fetchTournaments();
    } catch (e: any) {
      toast.error(e.message || 'Failed to approve');
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async () => {
    if (!rejectingId || rejectReason.trim().length < 10) return;
    try {
      setProcessing(rejectingId);
      await rejectTournament(rejectingId, rejectReason);
      toast.success('Tournament rejected');
      setRejectingId(null);
      setRejectReason('');
      fetchTournaments();
    } catch (e: any) {
      toast.error(e.message || 'Failed to reject');
    } finally {
      setProcessing(null);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      setProcessing(id);
      await deleteTournament(id);
      toast.success('Tournament deleted');
      fetchTournaments();
    } catch (e: any) {
      toast.error(e.message || 'Failed to delete');
    } finally {
      setProcessing(null);
    }
  };

  const handleBulkAdd = async () => {
    if (!bulkTournamentId) return;
    const names = teamNamesInput.split('\n').map(n => n.trim()).filter(Boolean);
    if (names.length === 0) { toast.error('Enter at least one team name'); return; }

    try {
      setBulkLoading(true);
      const res = await apiClient.post(`/admin/tournaments/${bulkTournamentId}/bulk-teams`, { teamNames: names });
      const { added, skipped, errors } = res.data.data;
      toast.success(`Added ${added.length} team(s)${skipped.length ? `, skipped ${skipped.length} duplicates` : ''}${errors.length ? `, ${errors.length} error(s)` : ''}`);
      if (errors.length) {
        errors.forEach((e: any) => toast.error(`"${e.name}": ${e.error}`));
      }
      setBulkTournamentId(null);
      setTeamNamesInput('');
      fetchTournaments();
    } catch (e: any) {
      toast.error(e.response?.data?.error || 'Failed to add teams');
    } finally {
      setBulkLoading(false);
    }
  };

  const fmt = (d: string | Date) =>
    new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  const organiserName = (t: Tournament) =>
    typeof t.organizer === 'object' ? t.organizer.fullName : 'Unknown';
  const organiserEmail = (t: Tournament) =>
    typeof t.organizer === 'object' ? t.organizer.email : '';

  const canApproveReject = (status: string) => ['draft', 'pending_approval'].includes(status);
  // Admin can delete any tournament regardless of status
  const canDelete = (_status: string) => true;

  const pages = Math.ceil(total / LIMIT);

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-3xl font-black'>Tournament Management</h1>
          <p className='text-muted-foreground'>{total} total tournaments</p>
        </div>
        <Button variant='outline' size='sm' onClick={fetchTournaments}>
          <RefreshCw className='h-4 w-4 mr-2' />
          Refresh
        </Button>
      </div>

      {/* Status Tabs */}
      <div className='flex flex-wrap gap-2'>
        {STATUS_TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'px-4 py-2 text-sm font-bold rounded-lg border-2 transition-all',
              activeTab === tab.id
                ? 'bg-primary text-primary-foreground border-primary'
                : 'border-foreground/20 hover:border-primary'
            )}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className='relative max-w-md'>
        <Search className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
        <Input
          placeholder='Search by name or game...'
          value={search}
          onChange={e => setSearch(e.target.value)}
          className='pl-9'
        />
      </div>

      {/* Tournament List */}
      {loading ? (
        <div className='text-center py-16'>
          <RefreshCw className='h-8 w-8 animate-spin mx-auto text-primary mb-3' />
          <p className='text-muted-foreground'>Loading tournaments...</p>
        </div>
      ) : tournaments.length === 0 ? (
        <div className='text-center py-16 border-2 border-dashed rounded-lg'>
          <Trophy className='h-12 w-12 text-muted-foreground mx-auto mb-3' />
          <p className='text-xl font-bold'>No tournaments found</p>
        </div>
      ) : (
        <div className='space-y-3'>
          {tournaments.map(t => {
            const isExpanded = expandedId === t._id;
            const isBusy = processing === t._id;

            return (
              <div key={t._id} className='border-2 border-foreground/10 rounded-lg overflow-hidden'>
                {/* Row */}
                <div className='p-4 bg-card'>
                  <div className='flex flex-col lg:flex-row lg:items-center gap-4'>
                    {/* Info */}
                    <div className='flex-1 min-w-0'>
                      <div className='flex flex-wrap items-center gap-2 mb-1'>
                        <span className={cn('px-2 py-0.5 text-xs font-bold rounded border', STATUS_COLORS[t.status] || 'bg-gray-100 text-gray-700 border-gray-300')}>
                          {t.status.replace(/_/g, ' ').toUpperCase()}
                        </span>
                        {t.requiresFacultyApproval && (
                          <span className='px-2 py-0.5 text-xs font-bold rounded border bg-blue-50 text-blue-600 border-blue-200'>
                            NEEDS APPROVAL
                          </span>
                        )}
                      </div>
                      <h3 className='text-lg font-black truncate'>{t.name}</h3>
                      <p className='text-sm text-muted-foreground'>
                        {t.game} · {t.tournamentType.replace(/-/g, ' ')} · Dept: {t.department}
                      </p>
                      <p className='text-xs text-muted-foreground mt-0.5'>
                        By {organiserName(t)} · Created {fmt(t.createdAt)}
                      </p>
                    </div>

                    {/* Stats */}
                    <div className='flex gap-4 text-center shrink-0'>
                      <div>
                        <p className='text-xs text-muted-foreground font-bold'>TEAMS</p>
                        <p className='text-lg font-black'>{t.approvedTeamCount ?? 0}/{t.maxTeams}</p>
                      </div>
                      <div>
                        <p className='text-xs text-muted-foreground font-bold'>SIZE</p>
                        <p className='text-lg font-black'>{t.minPlayers}v{t.minPlayers}{t.substitutes > 0 ? `+${t.substitutes}` : ''}</p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className='flex flex-wrap gap-2 shrink-0'>
                      {canApproveReject(t.status) && (
                        <>
                          <Button
                            size='sm'
                            className='bg-green-600 hover:bg-green-700 text-white'
                            disabled={isBusy}
                            onClick={() => handleApprove(t._id)}>
                            <CheckCircle className='h-3.5 w-3.5 mr-1' />
                            Approve
                          </Button>
                          <Button
                            size='sm'
                            variant='destructive'
                            disabled={isBusy}
                            onClick={() => { setRejectingId(t._id); setRejectReason(''); }}>
                            <XCircle className='h-3.5 w-3.5 mr-1' />
                            Reject
                          </Button>
                        </>
                      )}

                      <Button
                        size='sm'
                        variant='outline'
                        onClick={() => { setBulkTournamentId(t._id); setBulkTournamentName(t.name); setTeamNamesInput(''); }}>
                        <Plus className='h-3.5 w-3.5 mr-1' />
                        Add Teams
                      </Button>

                      <Button size='sm' variant='outline' asChild>
                        <Link to={`/tournaments/${t._id}`}>
                          <Eye className='h-3.5 w-3.5 mr-1' />
                          View
                        </Link>
                      </Button>

                      {canDelete(t.status) && (
                        <Button
                          size='sm'
                          variant='destructive'
                          disabled={isBusy}
                          onClick={() => handleDelete(t._id, t.name)}>
                          <Trash2 className='h-3.5 w-3.5' />
                        </Button>
                      )}

                      <Button
                        size='sm'
                        variant='ghost'
                        onClick={() => setExpandedId(isExpanded ? null : t._id)}>
                        {isExpanded ? <ChevronUp className='h-4 w-4' /> : <ChevronDown className='h-4 w-4' />}
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className='border-t-2 border-foreground/10 p-4 bg-muted/30 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm'>
                    <div className='min-w-0 overflow-hidden'>
                      <p className='font-bold uppercase text-xs text-muted-foreground mb-1'>Description</p>
                      <p className='text-foreground break-words whitespace-normal'>{t.description || '—'}</p>
                    </div>
                    <div className='min-w-0 overflow-hidden'>
                      <p className='font-bold uppercase text-xs text-muted-foreground mb-1'>Organiser</p>
                      <p className='font-semibold break-words'>{organiserName(t)}</p>
                      <p className='text-muted-foreground break-all'>{organiserEmail(t)}</p>
                      {typeof t.organizer === 'object' && (
                        <p className='text-muted-foreground break-words'>{t.organizer.collegeId} · {t.organizer.department}</p>
                      )}
                    </div>
                    <div className='min-w-0 overflow-hidden'>
                      <p className='font-bold uppercase text-xs text-muted-foreground mb-1'>Dates</p>
                      <div className='space-y-1'>
                        <div className='flex items-center gap-1'>
                          <Calendar className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                          <span className='break-words'>Start: {fmt(t.startDate)}</span>
                        </div>
                        <div className='flex items-center gap-1'>
                          <Clock className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
                          <span className='break-words'>Reg closes: {fmt(t.registrationEnd)}</span>
                        </div>
                      </div>
                    </div>
                    <div className='min-w-0 overflow-hidden'>
                      <p className='font-bold uppercase text-xs text-muted-foreground mb-1'>Registration</p>
                      <p>Type: {t.registrationType}</p>
                      <p>Max teams: {t.maxTeams}</p>
                      <p>Approved: {t.approvedTeamCount ?? 0}</p>
                      <p>Pending: {(t.registeredTeams?.length ?? 0) - (t.approvedTeamCount ?? 0)}</p>
                    </div>
                    <div className='min-w-0 overflow-hidden'>
                      <p className='font-bold uppercase text-xs text-muted-foreground mb-1'>Approval Info</p>
                      {t.approvalStatus?.approvedBy ? (
                        <>
                          <p>{t.approvalStatus.approved ? '✅ Approved' : '❌ Rejected'}</p>
                          {t.approvalStatus.approvedAt && <p className='text-muted-foreground'>{fmt(t.approvalStatus.approvedAt)}</p>}
                          {t.approvalStatus.rejectionReason && (
                            <p className='text-red-600 text-xs mt-1 break-words'>Reason: {t.approvalStatus.rejectionReason}</p>
                          )}
                        </>
                      ) : (
                        <p className='text-muted-foreground'>Not yet reviewed</p>
                      )}
                    </div>
                    <div className='min-w-0 overflow-hidden'>
                      <p className='font-bold uppercase text-xs text-muted-foreground mb-1'>Bracket</p>
                      <p>{t.bracketGenerated ? '✅ Generated' : 'Not generated'}</p>
                      <p className='text-muted-foreground break-words'>Format: {t.tournamentType}</p>
                      {t.winner?.team && <p className='text-green-600 font-semibold'>Winner set</p>}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className='flex items-center justify-center gap-3 pt-2'>
          <Button variant='outline' size='sm' disabled={page === 1} onClick={() => setPage(p => p - 1)}>
            Previous
          </Button>
          <span className='text-sm font-semibold'>{page} / {pages}</span>
          <Button variant='outline' size='sm' disabled={page === pages} onClick={() => setPage(p => p + 1)}>
            Next
          </Button>
        </div>
      )}

      {/* Reject Modal */}
      {rejectingId && (
        <div className='fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50'>
          <div className='bg-background border-2 border-foreground rounded-lg w-full max-w-md p-6'>
            <h3 className='text-xl font-black mb-3'>Reject Tournament</h3>
            <textarea
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              className='w-full border-2 rounded px-3 py-2 min-h-[100px] mb-1 bg-background'
              placeholder='Reason for rejection (min 10 characters)...'
            />
            <p className='text-xs text-muted-foreground mb-4'>{rejectReason.trim().length}/10 minimum</p>
            <div className='flex gap-3 justify-end'>
              <Button variant='outline' onClick={() => { setRejectingId(null); setRejectReason(''); }}>
                Cancel
              </Button>
              <Button
                variant='destructive'
                disabled={rejectReason.trim().length < 10 || !!processing}
                onClick={handleReject}>
                Reject Tournament
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Add Teams Modal */}
      {bulkTournamentId && (
        <div className='fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50'>
          <div className='bg-background border-2 border-foreground rounded-lg w-full max-w-lg p-6'>
            <div className='flex items-center gap-2 mb-1'>
              <Users className='h-5 w-5 text-primary' />
              <h3 className='text-xl font-black'>Bulk Add Teams</h3>
            </div>
            <p className='text-sm text-muted-foreground mb-4'>
              Adding to: <span className='font-semibold text-foreground'>{bulkTournamentName}</span>
            </p>
            <label className='block text-sm font-bold mb-2'>
              TEAM NAMES <span className='font-normal text-muted-foreground'>(one per line)</span>
            </label>
            <textarea
              value={teamNamesInput}
              onChange={e => setTeamNamesInput(e.target.value)}
              className='w-full border-2 rounded px-3 py-2 min-h-[160px] mb-2 bg-background font-mono text-sm'
              placeholder={'Team Alpha\nTeam Beta\nTeam Gamma\n...'}
            />
            <p className='text-xs text-muted-foreground mb-4'>
              {teamNamesInput.split('\n').filter(n => n.trim()).length} team(s) · Existing teams will be reused · Duplicates in this tournament will be skipped
            </p>
            <div className='flex gap-3 justify-end'>
              <Button variant='outline' onClick={() => { setBulkTournamentId(null); setTeamNamesInput(''); }}>
                Cancel
              </Button>
              <Button
                disabled={bulkLoading || !teamNamesInput.trim()}
                onClick={handleBulkAdd}>
                {bulkLoading ? (
                  <><RefreshCw className='h-4 w-4 mr-2 animate-spin' />Adding...</>
                ) : (
                  <><Plus className='h-4 w-4 mr-2' />Add Teams</>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
