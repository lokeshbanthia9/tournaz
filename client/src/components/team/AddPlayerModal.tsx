// client/src/components/team/AddPlayerModal.tsx
import { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { X, UserPlus, AlertCircle } from 'lucide-react';

interface AddPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddPlayer: (collegeId: string) => Promise<void>;
  isProcessing: boolean;
}

export function AddPlayerModal({
  isOpen,
  onClose,
  onAddPlayer,
  isProcessing,
}: AddPlayerModalProps) {
  const [collegeId, setCollegeId] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!collegeId.trim()) {
      setError('Please enter a College ID');
      return;
    }

    try {
      await onAddPlayer(collegeId);
      setCollegeId('');
    } catch (err) {
      // Error handled by parent
    }
  };

  return (
    <div className='fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50'>
      <div className='neo-card w-full max-w-md bg-white dark:bg-gray-900 p-6'>
        <div className='flex items-center justify-between mb-6'>
          <div className='flex items-center gap-3'>
            <UserPlus className='text-primary' size={24} />
            <h3 className='text-2xl font-black'>ADD PLAYER</h3>
          </div>
          <Button
            variant='ghost'
            size='sm'
            onClick={onClose}
            className='h-8 w-8 p-0'
            disabled={isProcessing}>
            <X size={20} />
          </Button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className='space-y-4'>
            <div>
              <Label htmlFor='collegeId' className='font-bold mb-2 block'>
                COLLEGE ID *
              </Label>
              <Input
                id='collegeId'
                value={collegeId}
                onChange={e => setCollegeId(e.target.value)}
                placeholder='e.g., CSE2023001'
                className='neo-border'
                disabled={isProcessing}
              />
              <p className='text-xs text-muted-foreground mt-1'>
                Enter the College ID of the player you want to add
              </p>
            </div>

            {error && (
              <div className='p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded flex items-center gap-2'>
                <AlertCircle className='text-red-600' size={16} />
                <span className='text-sm text-red-600 dark:text-red-400'>
                  {error}
                </span>
              </div>
            )}

            <div className='flex gap-3 pt-4'>
              <Button
                type='button'
                variant='outline'
                onClick={onClose}
                className='flex-1'
                disabled={isProcessing}>
                CANCEL
              </Button>
              <Button
                type='submit'
                className='flex-1'
                disabled={isProcessing || !collegeId.trim()}>
                {isProcessing ? 'ADDING...' : 'ADD PLAYER'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
