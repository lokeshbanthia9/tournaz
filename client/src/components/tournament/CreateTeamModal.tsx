// client/src/components/tournament/CreateTeamModal.tsx
import { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { X, Users, Hash, FileText, Globe, Lock } from 'lucide-react';

interface CreateTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateTeam: (teamData: any) => Promise<void>;
  tournamentTeamSize: number;
}

export function CreateTeamModal({
  isOpen,
  onClose,
  onCreateTeam,
  tournamentTeamSize,
}: CreateTeamModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    tag: '',
    description: '',
    settings: {
      joinRequest: true,
      public: true,
    },
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setIsSubmitting(true);
    try {
      await onCreateTeam(formData);
      // Reset form on success
      setFormData({
        name: '',
        tag: '',
        description: '',
        settings: {
          joinRequest: true,
          public: true,
        },
      });
    } catch (error) {
      console.error('Error creating team:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: string, value: any) => {
    if (field.startsWith('settings.')) {
      const settingField = field.split('.')[1];
      setFormData(prev => ({
        ...prev,
        settings: {
          ...prev.settings,
          [settingField]: value,
        },
      }));
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
  };

  return (
    <div className='fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50'>
      <div className='neo-card w-full max-w-md bg-white dark:bg-gray-900 p-6'>
        <div className='flex items-center justify-between mb-6'>
          <h3 className='text-2xl font-black'>CREATE TEAM</h3>
          <Button
            variant='ghost'
            size='sm'
            onClick={onClose}
            className='h-8 w-8 p-0'>
            <X size={20} />
          </Button>
        </div>
        <div className='max-h-[50vh] overflow-y-auto pr-2'>
          <form onSubmit={handleSubmit} className='space-y-4'>
            {/* Team Name */}
            <div>
              <Label
                htmlFor='name'
                className='font-bold flex items-center gap-2 mb-2'>
                <Users size={16} />
                TEAM NAME *
              </Label>
              <Input
                id='name'
                value={formData.name}
                onChange={e => handleChange('name', e.target.value)}
                placeholder={`e.g., ${
                  tournamentTeamSize > 1 ? 'The Champions' : 'Solo Warrior'
                }`}
                className='neo-border'
                required
              />
              <p className='text-xs text-muted-foreground mt-1'>
                Must be unique. This will be your team's display name.
              </p>
            </div>

            {/* Team Tag */}
            <div>
              <Label
                htmlFor='tag'
                className='font-bold flex items-center gap-2 mb-2'>
                <Hash size={16} />
                TEAM TAG
              </Label>
              <Input
                id='tag'
                value={formData.tag}
                onChange={e =>
                  handleChange('tag', e.target.value.toUpperCase())
                }
                placeholder='e.g., TC, WR, GL'
                className='neo-border uppercase'
                maxLength={5}
              />
              <p className='text-xs text-muted-foreground mt-1'>
                Short 2-5 character tag (optional)
              </p>
            </div>

            {/* Description */}
            <div>
              <Label
                htmlFor='description'
                className='font-bold flex items-center gap-2 mb-2'>
                <FileText size={16} />
                DESCRIPTION
              </Label>
              <Textarea
                id='description'
                value={formData.description}
                onChange={e => handleChange('description', e.target.value)}
                placeholder='Describe your team, playstyle, or goals...'
                className='neo-border min-h-[100px]'
                maxLength={500}
              />
              <p className='text-xs text-muted-foreground mt-1'>
                {formData.description.length}/500 characters
              </p>
            </div>

            {/* Team Settings */}
            <div className='space-y-3'>
              <h4 className='font-bold text-lg'>TEAM SETTINGS</h4>

              {/* Public/Private */}
              <div className='flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  {formData.settings.public ? (
                    <Globe className='text-green-600' size={18} />
                  ) : (
                    <Lock className='text-red-600' size={18} />
                  )}
                  <div>
                    <Label className='font-bold'>PUBLIC TEAM</Label>
                    <p className='text-xs text-muted-foreground'>
                      {formData.settings.public
                        ? 'Anyone can find and view your team'
                        : 'Only invited players can join'}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={formData.settings.public}
                  onCheckedChange={checked =>
                    handleChange('settings.public', checked)
                  }
                />
              </div>

              {/* Join Requests */}
              <div className='flex items-center justify-between'>
                <div>
                  <Label className='font-bold'>ALLOW JOIN REQUESTS</Label>
                  <p className='text-xs text-muted-foreground'>
                    Players can request to join your team
                  </p>
                </div>
                <Switch
                  checked={formData.settings.joinRequest}
                  onCheckedChange={checked =>
                    handleChange('settings.joinRequest', checked)
                  }
                />
              </div>
            </div>

            {/* Requirements Info */}
            <div className='neo-border p-4 bg-blue-50 dark:bg-blue-900/20'>
              <h4 className='font-bold mb-2'>
                REQUIREMENTS FOR THIS TOURNAMENT:
              </h4>
              <ul className='text-sm space-y-1'>
                <li>• Team size: {tournamentTeamSize} players</li>
                <li>• You will be the team captain</li>
                <li>• You can add players after creating the team</li>
              </ul>
            </div>
            {/* Action Buttons */}
            <div className='flex gap-3 pt-4'>
              <Button
                type='button'
                variant='outline'
                onClick={onClose}
                className='flex-1'>
                CANCEL
              </Button>
              <Button
                type='submit'
                disabled={!formData.name.trim() || isSubmitting}
                className='flex-1'>
                {isSubmitting ? 'CREATING...' : 'CREATE TEAM'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
