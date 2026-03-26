import React, { useState } from 'react';
import {
  X,
  Trophy,
  Users,
  Calendar,
  Gamepad2,
  Clock,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { GAMES } from '../../lib/games';
import { Switch } from '../ui/switch';
import { toast } from 'sonner';
import { type CreateTournamentData } from '../../services/tournament.service';

interface CreateTournamentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (tournamentData: CreateTournamentData) => Promise<void>;
}


// Tournament types mapping from your UI format to backend format
const formatMapping = {
  single_elimination: 'single-elimination',
  double_elimination: 'double-elimination',
  round_robin: 'round-robin',
  swiss: 'swiss',
} as const;

// Format options with descriptions
const formats = [
  {
    value: 'single_elimination',
    label: 'SINGLE ELIMINATION',
    description: "One loss and you're out. Fast and intense.",
  },
  {
    value: 'double_elimination',
    label: 'DOUBLE ELIMINATION',
    description: 'Get a second chance after one loss.',
  },
];

export function CreateTournamentModal({
  isOpen,
  onClose,
  onSubmit,
}: CreateTournamentModalProps) {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  // const [newRule, setNewRule] = useState('');

  // Get default dates as local datetime-local string (no UTC conversion)
  const getDefaultDate = (daysFromNow: number) => {
    const date = new Date();
    date.setDate(date.getDate() + daysFromNow);
    date.setHours(18, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  // Initialize form with default values matching backend requirements
  const [formData, setFormData] = useState<CreateTournamentData>({
    name: '',
    description: '',
    game: '',
    tournamentType: 'single-elimination',
    registrationEnd: getDefaultDate(7), // One week from now
    startDate: getDefaultDate(8), // Day after registration ends
    endDate: getDefaultDate(9), // Day after start
    registrationType: 'team',
    maxTeams: 16,
    minPlayers: 5,
    substitutes: 0,
    department: 'All',
    requiresFacultyApproval: true,
  });

  // const addRule = () => {
  //   if (newRule.trim()) {
  //     // Add rules to description
  //     const updatedDescription = formData.description
  //       ? `${formData.description}\n\nRules:\n• ${newRule.trim()}`
  //       : `Rules:\n• ${newRule.trim()}`;

  //     setFormData({
  //       ...formData,
  //       description: updatedDescription,
  //     });
  //     setNewRule('');
  //   }
  // };

  // const removeRule = (index: number) => {
  //   // Remove rule from description
  //   const rules = formData.description
  //     .split('\n')
  //     .filter(line => !line.includes('•'));
  //   setFormData({
  //     ...formData,
  //     description: rules.join('\n'),
  //   });
  // };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate required fields based on step
    if (step === 1) {
      if (!formData.name.trim()) {
        toast.error('Tournament name is required');
        return;
      }
      if (!formData.game.trim()) {
        toast.error('Please select a game');
        return;
      }
    }

    // Validate dates
    const regEnd = new Date(formData.registrationEnd);
    const tourStart = new Date(formData.startDate);
    const tourEnd = formData.endDate ? new Date(formData.endDate) : null;

    if (tourStart <= regEnd) {
      toast.error('Tournament must start after registration ends');
      return;
    }

    if (tourEnd && tourEnd <= tourStart) {
      toast.error('Tournament end date must be after the start date');
      return;
    }

    if (step < 4) {
      setStep(step + 1);
      return;
    }

    setIsLoading(true);
    try {
      // Transform data for backend
      const backendData: CreateTournamentData = {
        name: formData.name,
        description: formData.description,
        game: formData.game,
        tournamentType:
          formatMapping[
            formData.tournamentType as keyof typeof formatMapping
          ] || 'single-elimination',
        registrationEnd: new Date(formData.registrationEnd).toISOString(),
        startDate: new Date(formData.startDate).toISOString(),
        endDate: formData.endDate ? new Date(formData.endDate).toISOString() : undefined,
        registrationType: formData.registrationType,
        maxTeams: formData.maxTeams,
        minPlayers: formData.minPlayers,
        substitutes: formData.substitutes,
        department: formData.department,
        requiresFacultyApproval: formData.requiresFacultyApproval,
      };

      await onSubmit(backendData);

      // Don't close modal here - let parent handle success/error
    } catch (error) {
      console.error('Error in modal:', error);
      // Error is handled by parent
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className='fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 overflow-y-auto'>
      <div className='neo-card w-full max-w-3xl bg-white dark:bg-gray-900 my-8 max-h-[90vh] overflow-y-auto'>
        {/* Header */}
        <div className='sticky top-0 bg-white dark:bg-gray-900 z-10 p-6 border-b-4 border-black'>
          <div className='flex items-center justify-between mb-6'>
            <div className='flex items-center gap-3'>
              <div className='p-2 bg-primary/10 border-2 border-black'>
                <Trophy className='h-6 w-6 text-primary' />
              </div>
              <div>
                <h2 className='text-2xl font-black uppercase'>
                  CREATE TOURNAMENT
                </h2>
                <p className='text-sm text-muted-foreground'>
                  Step {step} of 4 •{' '}
                  {['Basic Info', 'Details', 'Schedule', 'Review'][step - 1]}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className='p-2 hover:bg-gray-100 dark:hover:bg-gray-800 neo-border'
              disabled={isLoading}>
              <X size={20} />
            </button>
          </div>

          {/* Progress Steps */}
          <div className='flex items-center justify-between'>
            {[1, 2, 3, 4].map(num => (
              <div key={num} className='flex-1 flex items-center'>
                <div
                  className={`
                  h-8 w-8 rounded-full flex items-center justify-center font-black text-sm
                  ${
                    step >= num
                      ? 'bg-primary text-white border-2 border-black'
                      : 'bg-gray-200 dark:bg-gray-800'
                  }
                  ${step === num ? 'ring-4 ring-primary/20 scale-110' : ''}
                `}>
                  {num}
                </div>
                {num < 4 && (
                  <div
                    className={`flex-1 h-1 mx-2 ${
                      step > num ? 'bg-primary' : 'bg-gray-200 dark:bg-gray-800'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className='p-6'>
          {/* Step 1: Basic Info */}
          {step === 1 && (
            <div className='space-y-6'>
              <div>
                <label className='block text-sm font-black uppercase mb-2 flex items-center gap-2'>
                  <Trophy className='h-4 w-4' />
                  TOURNAMENT NAME *
                </label>
                <input
                  type='text'
                  placeholder='e.g., CS:GO Championship 2024'
                  className='neo-border w-full px-4 py-3 text-lg font-bold'
                  value={formData.name}
                  onChange={e =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                />
              </div>

              <div className='grid md:grid-cols-2 gap-4'>
                <div>
                  <label className='block text-sm font-black uppercase mb-2 flex items-center gap-2'>
                    <Gamepad2 className='h-4 w-4' />
                    GAME / SPORT *
                  </label>
                  <Select
                    value={formData.game}
                    onValueChange={value =>
                      setFormData({ ...formData, game: value })
                    }>
                    <SelectTrigger className='neo-border'>
                      <SelectValue placeholder='Select game' />
                    </SelectTrigger>
                    <SelectContent className='neo-border max-h-60'>
                      <SelectGroup>
                        <SelectLabel>Sports</SelectLabel>
                        {GAMES.filter(g => g.category === 'sports').map(g => (
                          <SelectItem key={g.label} value={g.label}>{g.label}</SelectItem>
                        ))}
                      </SelectGroup>
                      <SelectGroup>
                        <SelectLabel>Esports</SelectLabel>
                        {GAMES.filter(g => g.category === 'esports').map(g => (
                          <SelectItem key={g.label} value={g.label}>{g.label}</SelectItem>
                        ))}
                      </SelectGroup>
                      <SelectGroup>
                        <SelectItem value='Other'>Other</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className='block text-sm font-black uppercase mb-2 flex items-center gap-2'>
                    <Users className='h-4 w-4' />
                    MAX TEAMS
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

              <div>
                <label className='block text-sm font-black uppercase mb-2'>
                  BRACKET FORMAT *
                </label>
                <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
                  {formats.map(format => (
                    <button
                      key={format.value}
                      type='button'
                      className={`
                        p-4 neo-border text-left transition-all
                        ${
                          formData.tournamentType ===
                          formatMapping[
                            format.value as keyof typeof formatMapping
                          ]
                            ? 'bg-primary text-primary-foreground border-4 border-black'
                            : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                        }
                      `}
                      onClick={() =>
                        setFormData({
                          ...formData,
                          tournamentType:
                            formatMapping[
                              format.value as keyof typeof formatMapping
                            ],
                        })
                      }>
                      <div className='font-black text-lg mb-1'>
                        {format.label}
                      </div>
                      <div className='text-sm opacity-90'>
                        {format.description}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className='block text-sm font-black uppercase mb-2'>
                  DESCRIPTION
                </label>
                <Textarea
                  placeholder='Describe your tournament, special rules, prizes, etc...'
                  className='neo-border min-h-[100px]'
                  value={formData.description}
                  onChange={e =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                />
              </div>
            </div>
          )}

          {/* Step 2: Details */}
          {step === 2 && (
            <div className='space-y-6'>
              <div className='grid grid-cols-4 gap-4'>
                <div className='col-span-2'>
                  <label className='block text-sm font-black uppercase mb-2'>
                    REGISTRATION TYPE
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
                  <label className='block text-sm font-black uppercase mb-2'>
                    STARTERS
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
                  <label className='block text-sm font-black uppercase mb-2'>
                    SUBSTITUTES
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
                <label className='block text-sm font-black uppercase mb-2'>
                  DEPARTMENT
                </label>
                <Select
                  value={formData.department}
                  onValueChange={value =>
                    setFormData({ ...formData, department: value })
                  }>
                  <SelectTrigger className='neo-border'>
                    <SelectValue placeholder='Select department' />
                  </SelectTrigger>
                  <SelectContent className='neo-border'>
                    <SelectItem value='All'>All Departments</SelectItem>
                    <SelectItem value='CSE'>Computer Science (CSE)</SelectItem>
                    <SelectItem value='ECE'>Electronics (ECE)</SelectItem>
                    <SelectItem value='ME'>Mechanical (ME)</SelectItem>
                    <SelectItem value='CE'>Civil (CE)</SelectItem>
                    <SelectItem value='EEE'>Electrical (EEE)</SelectItem>
                    <SelectItem value='IT'>
                      Information Technology (IT)
                    </SelectItem>
                    <SelectItem value='Other'>Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className='space-y-4'>
                <h3 className='font-bold text-lg uppercase border-b-2 border-black pb-2'>
                  TOURNAMENT SETTINGS
                </h3>

                <div className='space-y-3'>
                  <div className='flex items-center justify-between p-3 neo-border'>
                    <div>
                      <div className='font-bold'>Requires Faculty Approval</div>
                      <div className='text-sm text-muted-foreground'>
                        Tournament needs faculty approval before registration
                        opens
                      </div>
                    </div>
                    <Switch
                      checked={formData.requiresFacultyApproval}
                      onCheckedChange={checked =>
                        setFormData({
                          ...formData,
                          requiresFacultyApproval: checked,
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Schedule */}
          {step === 3 && (
            <div className='space-y-6'>
              <div className='p-4 bg-yellow-50 dark:bg-yellow-900/20 neo-border'>
                <div className='flex items-start gap-3'>
                  <AlertCircle className='h-5 w-5 text-yellow-600 dark:text-yellow-500 mt-0.5' />
                  <div className='text-sm'>
                    <div className='font-bold uppercase mb-1'>
                      IMPORTANT DATES
                    </div>
                    <div>Tournament must start after registration ends.</div>
                  </div>
                </div>
              </div>

              <div className='grid md:grid-cols-2 gap-6'>
                <div className='space-y-4'>
                  <h3 className='font-bold text-lg uppercase flex items-center gap-2'>
                    <Clock className='h-5 w-5 text-blue-600' />
                    REGISTRATION ENDS
                  </h3>

                  <div>
                    <label className='block text-sm font-bold uppercase mb-2'>
                      REGISTRATION CLOSES
                    </label>
                    <input
                      type='datetime-local'
                      className='neo-border w-full px-4 py-3'
                      value={formData.registrationEnd || ''}
                      onChange={e =>
                        setFormData({ ...formData, registrationEnd: e.target.value })
                      }
                      required
                    />
                    <p className='text-sm text-gray-600 mt-2'>
                      Teams cannot register after this date
                    </p>
                  </div>
                </div>

                <div className='space-y-4'>
                  <h3 className='font-bold text-lg uppercase flex items-center gap-2'>
                    <Calendar className='h-5 w-5 text-green-600' />
                    TOURNAMENT DATES
                  </h3>

                  <div>
                    <label className='block text-sm font-bold uppercase mb-2'>
                      START DATE
                    </label>
                    <input
                      type='datetime-local'
                      className='neo-border w-full px-4 py-3'
                      value={formData.startDate || ''}
                      onChange={e =>
                        setFormData({ ...formData, startDate: e.target.value })
                      }
                      required
                    />
                    <p className='text-sm text-gray-600 mt-2'>
                      First matches begin on this date
                    </p>
                  </div>

                  <div>
                    <label className='block text-sm font-bold uppercase mb-2'>
                      END DATE
                    </label>
                    <input
                      type='datetime-local'
                      className='neo-border w-full px-4 py-3'
                      value={formData.endDate || ''}
                      onChange={e =>
                        setFormData({ ...formData, endDate: e.target.value })
                      }
                    />
                    <p className='text-sm text-gray-600 mt-2'>
                      Expected completion date (optional)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Review */}
          {step === 4 && (
            <div className='space-y-6'>
              <div className='p-4 bg-green-50 dark:bg-green-900/20 neo-border'>
                <div className='flex items-start gap-3'>
                  <CheckCircle className='h-5 w-5 text-green-600 dark:text-green-500 mt-0.5' />
                  <div>
                    <h4 className='font-bold text-lg uppercase mb-1'>
                      READY TO LAUNCH
                    </h4>
                    <p>Review your tournament details below</p>
                  </div>
                </div>
              </div>

              <div className='space-y-4'>
                <div className='grid md:grid-cols-2 gap-4'>
                  <div className='p-4 neo-border'>
                    <div className='text-xs font-black uppercase text-muted-foreground mb-1'>
                      TOURNAMENT
                    </div>
                    <div className='text-xl font-black'>{formData.name}</div>
                  </div>

                  <div className='p-4 neo-border'>
                    <div className='text-xs font-black uppercase text-muted-foreground mb-1'>
                      GAME
                    </div>
                    <div className='text-xl font-black'>
                      {formData.game || 'Not selected'}
                    </div>
                  </div>
                </div>

                <div className='grid md:grid-cols-3 gap-4'>
                  <div className='p-4 neo-border'>
                    <div className='text-xs font-black uppercase text-muted-foreground mb-1'>
                      FORMAT
                    </div>
                    <div className='text-lg font-bold'>
                      {formData.tournamentType.replace('-', ' ').toUpperCase()}
                    </div>
                  </div>

                  <div className='p-4 neo-border'>
                    <div className='text-xs font-black uppercase text-muted-foreground mb-1'>
                      TEAMS
                    </div>
                    <div className='text-lg font-bold'>
                      {formData.maxTeams} max · {formData.minPlayers} starters
                      {formData.substitutes > 0 ? ` +${formData.substitutes} subs` : ''}
                    </div>
                  </div>

                  <div className='p-4 neo-border'>
                    <div className='text-xs font-black uppercase text-muted-foreground mb-1'>
                      TYPE
                    </div>
                    <div className='text-lg font-bold'>
                      {formData.registrationType.toUpperCase()}
                    </div>
                  </div>
                </div>

                <div className='grid md:grid-cols-2 gap-4'>
                  <div className='p-4 neo-border'>
                    <div className='text-xs font-black uppercase text-muted-foreground mb-1'>
                      DEPARTMENT
                    </div>
                    <div className='text-lg font-bold'>
                      {formData.department}
                    </div>
                  </div>

                  <div className='p-4 neo-border'>
                    <div className='text-xs font-black uppercase text-muted-foreground mb-1'>
                      FACULTY APPROVAL
                    </div>
                    <div className='text-lg font-bold'>
                      {formData.requiresFacultyApproval
                        ? 'REQUIRED'
                        : 'NOT REQUIRED'}
                    </div>
                  </div>
                </div>

                <div className='p-4 neo-border'>
                  <div className='text-xs font-black uppercase text-muted-foreground mb-1'>
                    SCHEDULE
                  </div>
                  <div className='space-y-2'>
                    <div className='flex justify-between items-center'>
                      <span className='font-semibold'>
                        Registration Closes:
                      </span>
                      <span>
                        {new Date(formData.registrationEnd).toLocaleString()}
                      </span>
                    </div>
                    <div className='flex justify-between items-center'>
                      <span className='font-semibold'>Tournament Starts:</span>
                      <span>
                        {new Date(formData.startDate).toLocaleString()}
                      </span>
                    </div>
                    {formData.endDate && (
                      <div className='flex justify-between items-center'>
                        <span className='font-semibold'>Tournament Ends:</span>
                        <span>
                          {new Date(formData.endDate).toLocaleString()}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className='flex justify-between pt-8 mt-6 border-t border-gray-200 dark:border-gray-700'>
            <Button
              type='button'
              variant='outline'
              className='neo-border font-black'
              onClick={() => (step > 1 ? setStep(step - 1) : onClose())}
              disabled={isLoading}>
              {step > 1 ? '← BACK' : 'CANCEL'}
            </Button>

            <Button
              type='submit'
              className='font-black px-8'
              disabled={isLoading}>
              {isLoading ? (
                <div className='flex items-center gap-2'>
                  <div className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                  {step === 4 ? 'CREATING...' : 'CONTINUE'}
                </div>
              ) : step === 4 ? (
                <>
                  <Trophy className='mr-2 h-5 w-5' />
                  CREATE TOURNAMENT
                </>
              ) : (
                <>CONTINUE →</>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
