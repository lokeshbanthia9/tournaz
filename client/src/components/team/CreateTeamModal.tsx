import { useState } from 'react';
import { X, Users, Hash, Gamepad2, Shield, CheckCircle } from 'lucide-react';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { toast } from 'sonner';
import { GAMES } from '../../lib/games';

interface CreateTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (teamData: CreateTeamData) => Promise<void>;
}

export interface CreateTeamData {
  name: string;
  tag: string;
  game: string;
  description: string;
  settings: {
    public: boolean;
    joinRequest: boolean;
  };
}

export function CreateTeamModal({ isOpen, onClose, onSubmit }: CreateTeamModalProps) {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState<CreateTeamData>({
    name: '',
    tag: '',
    game: '',
    description: '',
    settings: { public: false, joinRequest: false },
  });

  const handleClose = () => {
    setStep(1);
    setFormData({ name: '', tag: '', game: '', description: '', settings: { public: false, joinRequest: false } });
    onClose();
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) { toast.error('Team name is required'); return; }
    if (!formData.game) { toast.error('Please select a game'); return; }
    if (formData.tag && (formData.tag.length < 2 || formData.tag.length > 5)) {
      toast.error('Team tag must be 2–5 characters');
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await onSubmit(formData);
      handleClose();
    } catch {
      // error handled by parent
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className='fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50'>
      <div className='neo-card w-full max-w-lg bg-white dark:bg-gray-900 max-h-[90vh] overflow-y-auto'>
        {/* Header */}
        <div className='sticky top-0 bg-white dark:bg-gray-900 z-10 p-6 border-b-4 border-black'>
          <div className='flex items-center justify-between mb-4'>
            <div className='flex items-center gap-3'>
              <div className='p-2 bg-primary/10 neo-border'>
                <Users className='h-5 w-5 text-primary' />
              </div>
              <div>
                <h2 className='text-xl font-black uppercase'>CREATE NEW TEAM</h2>
                <p className='text-xs text-muted-foreground'>
                  Step {step} of 2 · {step === 1 ? 'Basic Info' : 'Settings'}
                </p>
              </div>
            </div>
            <button onClick={handleClose} className='p-2 neo-border hover:bg-gray-100 dark:hover:bg-gray-800' disabled={isLoading}>
              <X size={18} />
            </button>
          </div>

          {/* Progress */}
          <div className='flex gap-2'>
            {[1, 2].map(n => (
              <div key={n} className={`flex-1 h-2 neo-border ${step >= n ? 'bg-primary' : 'bg-gray-200 dark:bg-gray-700'}`} />
            ))}
          </div>
        </div>

        {/* Step 1: Basic Info */}
        {step === 1 && (
          <form onSubmit={handleNext} className='p-6 space-y-5'>
            <div>
              <label className='block text-xs font-black uppercase mb-2 flex items-center gap-1'>
                <Users size={12} /> TEAM NAME *
              </label>
              <input
                type='text'
                placeholder='e.g., Pixel Warriors'
                className='neo-border w-full px-4 py-3 font-bold bg-background'
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div className='grid grid-cols-2 gap-4'>
              <div>
                <label className='block text-xs font-black uppercase mb-2 flex items-center gap-1'>
                  <Hash size={12} /> TEAM TAG
                </label>
                <input
                  type='text'
                  placeholder='e.g., PXW'
                  className='neo-border w-full px-4 py-3 font-bold uppercase bg-background'
                  value={formData.tag}
                  onChange={e => setFormData({ ...formData, tag: e.target.value.toUpperCase() })}
                  maxLength={5}
                />
                <p className='text-xs text-muted-foreground mt-1'>2–5 chars · shown as [{formData.tag || 'TAG'}]</p>
              </div>

              <div>
                <label className='block text-xs font-black uppercase mb-2 flex items-center gap-1'>
                  <Gamepad2 size={12} /> GAME *
                </label>
                <select
                  required
                  value={formData.game}
                  onChange={e => setFormData({ ...formData, game: e.target.value })}
                  className='neo-border w-full px-4 py-3 font-bold bg-background'>
                  <option value=''>Select a game...</option>
                  <optgroup label='── SPORTS ──'>
                    {GAMES.filter(g => g.category === 'sports').map(g => (
                      <option key={g.label} value={g.label}>{g.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label='── ESPORTS ──'>
                    {GAMES.filter(g => g.category === 'esports').map(g => (
                      <option key={g.label} value={g.label}>{g.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label='── OTHER ──'>
                    {GAMES.filter(g => g.category === 'other').map(g => (
                      <option key={g.label} value={g.label}>{g.label}</option>
                    ))}
                  </optgroup>
                </select>
              </div>
            </div>

            <div>
              <label className='block text-xs font-black uppercase mb-2'>DESCRIPTION</label>
              <Textarea
                placeholder='Describe your team, playstyle, goals...'
                className='neo-border min-h-[80px] bg-background'
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div className='flex justify-between pt-2'>
              <Button type='button' variant='outline' className='neo-border font-black' onClick={handleClose}>
                CANCEL
              </Button>
              <Button type='submit' className='font-black px-8'>
                CONTINUE →
              </Button>
            </div>
          </form>
        )}

        {/* Step 2: Settings + Review */}
        {step === 2 && (
          <form onSubmit={handleSubmit} className='p-6 space-y-5'>
            {/* Preview */}
            <div className='neo-border p-4 bg-gray-50 dark:bg-gray-800'>
              <div className='flex items-center gap-3'>
                <div className='w-12 h-12 flex items-center justify-center bg-primary text-primary-foreground font-black text-sm neo-border'>
                  {formData.tag || formData.name.substring(0, 3).toUpperCase()}
                </div>
                <div>
                  <p className='font-black text-lg'>{formData.name}</p>
                  <p className='text-sm text-muted-foreground'>{formData.game}</p>
                </div>
              </div>
            </div>

            {/* Public toggle */}
            <div className='neo-border p-4'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='font-black flex items-center gap-2'><Shield size={14} /> PUBLIC TEAM</p>
                  <p className='text-xs text-muted-foreground mt-0.5'>Anyone can find this team in search</p>
                </div>
                <button
                  type='button'
                  onClick={() => setFormData({ ...formData, settings: { ...formData.settings, public: !formData.settings.public } })}
                  className={`w-12 h-6 neo-border relative flex items-center transition-colors ${formData.settings.public ? 'bg-green-500' : 'bg-gray-300'}`}>
                  <span className={`absolute w-5 h-5 bg-white neo-border transition-transform ${formData.settings.public ? 'translate-x-6' : 'translate-x-0.5'}`} />
                </button>
              </div>
            </div>

            {/* Join request toggle (only available if public) */}
            <div className={`neo-border p-4 ${!formData.settings.public ? 'opacity-50' : ''}`}>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='font-black flex items-center gap-2'><CheckCircle size={14} /> ACCEPT JOIN REQUESTS</p>
                  <p className='text-xs text-muted-foreground mt-0.5'>Students can request to join this team</p>
                </div>
                <button
                  type='button'
                  disabled={!formData.settings.public}
                  onClick={() => setFormData({ ...formData, settings: { ...formData.settings, joinRequest: !formData.settings.joinRequest } })}
                  className={`w-12 h-6 neo-border relative flex items-center transition-colors ${formData.settings.joinRequest && formData.settings.public ? 'bg-green-500' : 'bg-gray-300'}`}>
                  <span className={`absolute w-5 h-5 bg-white neo-border transition-transform ${formData.settings.joinRequest && formData.settings.public ? 'translate-x-6' : 'translate-x-0.5'}`} />
                </button>
              </div>
            </div>

            <div className='p-3 bg-blue-50 dark:bg-blue-900/20 neo-border text-xs text-muted-foreground'>
              <strong>As captain you can:</strong> invite players by college ID, manage join requests, transfer captaincy, and select members when registering for tournaments.
            </div>

            <div className='flex justify-between pt-2'>
              <Button type='button' variant='outline' className='neo-border font-black' onClick={() => setStep(1)} disabled={isLoading}>
                ← BACK
              </Button>
              <Button type='submit' className='font-black px-8' disabled={isLoading}>
                {isLoading ? 'CREATING...' : 'CREATE TEAM'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
