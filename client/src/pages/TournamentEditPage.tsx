import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import { ArrowLeft, Save, Trash2, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import useAuthStore from '../store/authStore';
import {
  getTournament,
  updateTournament,
  deleteTournament,
} from '../services/tournament.service';
import { type Tournament } from '../types';

const toLocalDateTimeInput = (iso: string) => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export function TournamentEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    game: '',
    tournamentType: 'single-elimination' as const,
    registrationEnd: '',
    startDate: '',
    endDate: '',
    registrationType: 'team' as const,
    maxTeams: 16,
    minPlayers: 5,
    substitutes: 0,
    department: 'All',
    requiresFacultyApproval: true,
  });

  // Fetch tournament details
  const fetchTournamentDetails = async () => {
    if (!id) return;

    try {
      setIsLoading(true);
      const response = await getTournament(id);
      if (response.success && response.data) {
        const tournamentData = response.data.tournament;
        setTournament(tournamentData);

        // Check if user can edit
        if (!canEdit(tournamentData)) {
          toast.error('You do not have permission to edit this tournament');
          navigate(`/tournaments/${tournamentData._id}`);
          return;
        }

        // Set form data
        setFormData({
          name: tournamentData.name,
          description: tournamentData.description,
          game: tournamentData.game,
          tournamentType: tournamentData.tournamentType,
          registrationEnd: toLocalDateTimeInput(tournamentData.registrationEnd),
          startDate: toLocalDateTimeInput(tournamentData.startDate),
          endDate: tournamentData.endDate ? toLocalDateTimeInput(String(tournamentData.endDate)) : '',
          registrationType: tournamentData.registrationType,
          maxTeams: tournamentData.maxTeams,
          minPlayers: tournamentData.minPlayers,
          substitutes: tournamentData.substitutes,
          department: tournamentData.department,
          requiresFacultyApproval: tournamentData.requiresFacultyApproval,
        });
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

  // Check if user can edit this tournament
  const canEdit = (tournamentData: Tournament) => {
    if (!user) return false;
    if (user.primaryRole === 'admin' || user.primaryRole === 'faculty') return true;
    if (user.primaryRole === 'organizer') {
      return typeof tournamentData.organizer === 'object'
        ? tournamentData.organizer._id === user._id
        : tournamentData.organizer === user._id;
    }
    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!tournament || !canEdit(tournament)) {
      toast.error('You do not have permission to edit this tournament');
      return;
    }

    // Validate dates
    const regEnd = new Date(formData.registrationEnd);
    const tourStart = new Date(formData.startDate);

    if (tourStart <= regEnd) {
      toast.error('Tournament must start after registration ends');
      return;
    }

    try {
      setIsSaving(true);

      // Convert dates to ISO string
      const tourEnd = formData.endDate ? new Date(formData.endDate) : null;
      if (tourEnd && tourEnd <= tourStart) {
        toast.error('Tournament end date must be after the start date');
        return;
      }

      const updateData = {
        name: formData.name,
        description: formData.description,
        game: formData.game,
        tournamentType: formData.tournamentType,
        registrationEnd: regEnd.toISOString(),
        startDate: tourStart.toISOString(),
        endDate: tourEnd ? tourEnd.toISOString() : undefined,
        registrationType: formData.registrationType,
        maxTeams: formData.maxTeams,
        minPlayers: formData.minPlayers,
        substitutes: formData.substitutes,
        department: formData.department,
        requiresFacultyApproval: formData.requiresFacultyApproval,
      };

      const response = await updateTournament(id!, updateData);

      if (response.success) {
        toast.success('Tournament updated successfully');
        navigate(`/tournaments/${id}`);
      } else {
        toast.error(response.error || 'Failed to update tournament');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to update tournament');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!tournament || !canEdit(tournament)) return;

    if (
      !confirm(
        `Are you sure you want to delete "${tournament.name}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      const response = await deleteTournament(tournament._id);

      if (response.success) {
        toast.success('Tournament deleted successfully');
        navigate('/tournaments');
      } else {
        toast.error(response.error || 'Failed to delete tournament');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete tournament');
    }
  };

  if (isLoading) {
    return (
      <div className='p-8 text-center'>
        <div className='inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary'></div>
        <p className='mt-4 text-lg font-semibold'>Loading tournament...</p>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className='p-8 text-center'>
        <AlertCircle className='h-16 w-16 text-red-500 mx-auto mb-4' />
        <h2 className='text-2xl font-bold mb-2'>Tournament Not Found</h2>
        <Button onClick={() => navigate('/tournaments')} className='mt-4'>
          <ArrowLeft className='mr-2' />
          Back to Tournaments
        </Button>
      </div>
    );
  }

  return (
    <div className='p-6 max-w-4xl mx-auto'>
      {/* Header */}
      <div className='mb-8'>
        <Button
          variant='ghost'
          onClick={() => navigate(`/tournaments/${tournament._id}`)}
          className='mb-6'>
          <ArrowLeft className='mr-2' />
          Back to Tournament
        </Button>

        <div className='flex items-center justify-between mb-6'>
          <div>
            <h1 className='text-3xl font-black mb-2'>Edit Tournament</h1>
            <p className='text-gray-600'>
              Update the details of "{tournament.name}"
            </p>
          </div>

          <div className='flex items-center gap-2'>
            <span
              className={cn(
                'px-3 py-1 text-sm font-bold rounded-full border-2',
                tournament.status === 'draft'
                  ? 'bg-yellow-100 text-yellow-800 border-yellow-300'
                  : tournament.status === 'pending_approval'
                  ? 'bg-blue-100 text-blue-800 border-blue-300'
                  : 'bg-gray-100 text-gray-800 border-gray-300'
              )}>
              {tournament.status.replace('_', ' ').toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      {/* Edit Form */}
      <form onSubmit={handleSubmit} className='space-y-6'>
        {/* Basic Info */}
        <div className='neo-card p-6'>
          <h2 className='text-xl font-black mb-4 border-b-2 border-black pb-2'>
            BASIC INFORMATION
          </h2>

          <div className='space-y-4'>
            <div>
              <label className='block text-sm font-bold uppercase mb-2'>
                Tournament Name *
              </label>
              <input
                type='text'
                value={formData.name}
                onChange={e =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className='neo-border w-full px-4 py-3'
                required
              />
            </div>

            <div>
              <label className='block text-sm font-bold uppercase mb-2'>
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={e =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className='neo-border w-full px-4 py-3 min-h-[150px]'
              />
            </div>

            <div className='grid md:grid-cols-2 gap-4'>
              <div>
                <label className='block text-sm font-bold uppercase mb-2'>
                  Game *
                </label>
                <input
                  type='text'
                  value={formData.game}
                  onChange={e =>
                    setFormData({ ...formData, game: e.target.value })
                  }
                  className='neo-border w-full px-4 py-3'
                  required
                />
              </div>

              <div>
                <label className='block text-sm font-bold uppercase mb-2'>
                  Department
                </label>
                <select
                  value={formData.department}
                  onChange={e =>
                    setFormData({ ...formData, department: e.target.value })
                  }
                  className='neo-border w-full px-4 py-3'>
                  <option value='All'>All Departments</option>
                  <option value='CSE'>CSE</option>
                  <option value='ECE'>ECE</option>
                  <option value='ME'>ME</option>
                  <option value='CE'>CE</option>
                  <option value='EEE'>EEE</option>
                  <option value='IT'>IT</option>
                  <option value='Other'>Other</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Tournament Settings */}
        <div className='neo-card p-6'>
          <h2 className='text-xl font-black mb-4 border-b-2 border-black pb-2'>
            TOURNAMENT SETTINGS
          </h2>

          <div className='grid md:grid-cols-2 gap-6'>
            <div className='space-y-4'>
              <div>
                <label className='block text-sm font-bold uppercase mb-2'>
                  Tournament Type *
                </label>
                <select
                  value={formData.tournamentType}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      tournamentType: e.target.value as any,
                    })
                  }
                  className='neo-border w-full px-4 py-3'>
                  <option value='single-elimination'>Single Elimination</option>
                  <option value='double-elimination'>Double Elimination</option>
                  <option value='round-robin'>Round Robin</option>
                  <option value='swiss'>Swiss System</option>
                </select>
              </div>

            </div>

            <div className='space-y-4'>
              <div className='grid grid-cols-4 gap-4'>
                <div className='col-span-2'>
                  <label className='block text-sm font-bold uppercase mb-2'>
                    Registration Type *
                  </label>
                  <div className='flex gap-2'>
                    <button
                      type='button'
                      className={`flex-1 py-3 neo-border text-center font-bold ${
                        formData.registrationType === 'team'
                          ? 'bg-primary text-primary-foreground border-2 border-black'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                      onClick={() =>
                        setFormData({ ...formData, registrationType: 'team' })
                      }>
                      TEAM
                    </button>
                    <button
                      type='button'
                      className={`flex-1 py-3 neo-border text-center font-bold ${
                        formData.registrationType === 'solo'
                          ? 'bg-primary text-primary-foreground border-2 border-black'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                      onClick={() =>
                        setFormData({ ...formData, registrationType: 'solo' })
                      }>
                      SOLO
                    </button>
                  </div>
                </div>
                <div>
                  <label className='block text-sm font-bold uppercase mb-2'>
                    Starters
                  </label>
                  <input
                    type='number'
                    value={formData.minPlayers}
                    disabled={formData.registrationType !== 'team'}
                    onChange={e =>
                      setFormData({ ...formData, minPlayers: parseInt(e.target.value, 10) })
                    }
                    className={`neo-border w-full px-4 py-3 font-bold text-center text-lg focus:outline-none ${formData.registrationType !== 'team' ? 'opacity-40 cursor-not-allowed bg-gray-100 dark:bg-gray-800' : ''}`}
                  />
                </div>
                <div>
                  <label className='block text-sm font-bold uppercase mb-2'>
                    Substitutes
                  </label>
                  <input
                    type='number'
                    value={formData.substitutes}
                    disabled={formData.registrationType !== 'team'}
                    onChange={e =>
                      setFormData({ ...formData, substitutes: parseInt(e.target.value, 10) })
                    }
                    className={`neo-border w-full px-4 py-3 font-bold text-center text-lg focus:outline-none ${formData.registrationType !== 'team' ? 'opacity-40 cursor-not-allowed bg-gray-100 dark:bg-gray-800' : ''}`}
                  />
                </div>
              </div>

              <div>
                <label className='block text-sm font-bold uppercase mb-2'>
                  Maximum Teams *
                </label>
                <div className='flex items-center gap-2'>
                  {[4, 8, 16, 32].map(num => (
                    <button
                      key={num}
                      type='button'
                      className={`
                        flex-1 py-3 neo-border text-center font-bold
                        ${
                          formData.maxTeams === num
                            ? 'bg-primary text-primary-foreground border-2 border-black'
                            : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                        }
                      `}
                      onClick={() =>
                        setFormData({ ...formData, maxTeams: num })
                      }>
                      {num}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className='mt-6'>
            <label className='flex items-center gap-2 cursor-pointer'>
              <input
                type='checkbox'
                checked={formData.requiresFacultyApproval}
                onChange={e =>
                  setFormData({
                    ...formData,
                    requiresFacultyApproval: e.target.checked,
                  })
                }
                className='h-4 w-4'
              />
              <span className='font-bold'>Requires Faculty Approval</span>
            </label>
            <p className='text-sm text-gray-600 mt-2'>
              Tournament needs faculty approval before registration opens
            </p>
          </div>
        </div>

        {/* Schedule */}
        <div className='neo-card p-6'>
          <h2 className='text-xl font-black mb-4 border-b-2 border-black pb-2'>
            SCHEDULE
          </h2>

          <div className='grid md:grid-cols-3 gap-6'>
            <div>
              <label className='block text-sm font-bold uppercase mb-2'>
                Registration End Date *
              </label>
              <input
                type='datetime-local'
                value={formData.registrationEnd}
                onChange={e =>
                  setFormData({ ...formData, registrationEnd: e.target.value })
                }
                className='neo-border w-full px-4 py-3'
                required
              />
              <p className='text-sm text-gray-600 mt-2'>
                Teams cannot register after this date
              </p>
            </div>

            <div>
              <label className='block text-sm font-bold uppercase mb-2'>
                Tournament Start Date *
              </label>
              <input
                type='datetime-local'
                value={formData.startDate}
                onChange={e =>
                  setFormData({ ...formData, startDate: e.target.value })
                }
                className='neo-border w-full px-4 py-3'
                required
              />
              <p className='text-sm text-gray-600 mt-2'>
                First matches begin on this date
              </p>
            </div>

            <div>
              <label className='block text-sm font-bold uppercase mb-2'>
                Tournament End Date
              </label>
              <input
                type='datetime-local'
                value={formData.endDate}
                onChange={e =>
                  setFormData({ ...formData, endDate: e.target.value })
                }
                className='neo-border w-full px-4 py-3'
              />
              <p className='text-sm text-gray-600 mt-2'>
                Expected completion date (optional)
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className='flex justify-between items-center pt-6 border-t border-gray-200 dark:border-gray-700'>
          <Button
            type='button'
            variant='destructive'
            onClick={handleDelete}
            disabled={isSaving}>
            <Trash2 className='mr-2' />
            Delete Tournament
          </Button>

          <div className='flex gap-3'>
            <Button
              type='button'
              variant='outline'
              onClick={() => navigate(`/tournaments/${tournament._id}`)}
              disabled={isSaving}>
              Cancel
            </Button>
            <Button type='submit' disabled={isSaving}>
              {isSaving ? (
                <>
                  <div className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2' />
                  Saving...
                </>
              ) : (
                <>
                  <Save className='mr-2' />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
