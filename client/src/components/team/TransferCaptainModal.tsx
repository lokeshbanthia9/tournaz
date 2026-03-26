// client/src/components/team/TransferCaptainModal.tsx
import { useState } from 'react';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { X, Crown, User } from 'lucide-react';

interface Player {
  user: any; // Can be string ID or populated user object
  isActive: boolean;
}

interface TransferCaptainModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTransfer: (newCaptainId: string) => Promise<void>;
  teamPlayers: Player[];
  currentCaptainId: string;
  isProcessing: boolean;
}

export function TransferCaptainModal({
  isOpen,
  onClose,
  onTransfer,
  teamPlayers,
  currentCaptainId,
  isProcessing,
}: TransferCaptainModalProps) {
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>('');

  if (!isOpen) return null;

  // Filter active players and exclude current captain
  const availablePlayers = teamPlayers.filter(player => {
    const playerId =
      typeof player.user === 'object' ? player.user._id : player.user;
    return player.isActive && playerId !== currentCaptainId;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlayerId) return;

    try {
      await onTransfer(selectedPlayerId);
    } catch (err) {
      // Error handled by parent
    }
  };

  return (
    <div className='fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50'>
      <div className='neo-card w-full max-w-md bg-white dark:bg-gray-900 p-6'>
        <div className='flex items-center justify-between mb-6'>
          <div className='flex items-center gap-3'>
            <Crown className='text-amber-600' size={24} />
            <h3 className='text-2xl font-black'>TRANSFER CAPTAINCY</h3>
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
              <Label className='font-bold mb-3 block'>SELECT NEW CAPTAIN</Label>

              {availablePlayers.length === 0 ? (
                <div className='p-4 text-center neo-border'>
                  <User
                    className='mx-auto mb-2 text-muted-foreground'
                    size={24}
                  />
                  <p className='text-muted-foreground'>
                    No other players in the team
                  </p>
                </div>
              ) : (
                <div className='space-y-2 max-h-60 overflow-y-auto'>
                  {availablePlayers.map((player, index) => {
                    const playerId =
                      typeof player.user === 'object'
                        ? player.user._id
                        : player.user;
                    const playerName =
                      typeof player.user === 'object'
                        ? player.user.fullName
                        : `Player ${index + 1}`;
                    const playerCollegeId =
                      typeof player.user === 'object'
                        ? player.user.collegeId
                        : '';

                    return (
                      <div
                        key={playerId}
                        className={`neo-border p-3 cursor-pointer transition-all ${
                          selectedPlayerId === playerId
                            ? 'bg-primary/10 border-primary'
                            : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                        onClick={() => setSelectedPlayerId(playerId)}>
                        <div className='flex items-center gap-3'>
                          <div className='w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center'>
                            <User size={14} />
                          </div>
                          <div className='flex-1'>
                            <p className='font-bold'>{playerName}</p>
                            {playerCollegeId && (
                              <p className='text-xs text-muted-foreground'>
                                {playerCollegeId}
                              </p>
                            )}
                          </div>
                          {selectedPlayerId === playerId && (
                            <Crown className='text-amber-600' size={16} />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className='p-4 bg-amber-50 dark:bg-amber-900/20 neo-border'>
              <p className='text-sm'>
                <span className='font-bold'>Note:</span> Once you transfer
                captaincy, you will become a regular team member.
              </p>
            </div>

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
                className='flex-1 bg-amber-600 hover:bg-amber-700'
                disabled={
                  isProcessing ||
                  !selectedPlayerId ||
                  availablePlayers.length === 0
                }>
                {isProcessing ? 'TRANSFERRING...' : 'TRANSFER CAPTAINCY'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
