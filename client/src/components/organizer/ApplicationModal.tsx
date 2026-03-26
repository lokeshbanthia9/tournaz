import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Crown, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { organizerService } from '../../services/organizer.service';

interface ApplicationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ApplicationModal({
  open,
  onOpenChange,
  onSuccess,
}: ApplicationModalProps) {
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [charCount, setCharCount] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (reason.trim().length < 50) {
      toast.error('Please provide a detailed reason (at least 50 characters)');
      return;
    }

    setIsSubmitting(true);
    try {
      await organizerService.applyForOrganizer({ reason });

      toast.success('Application submitted!', {
        description: 'Your application will be reviewed by faculty.',
        icon: <CheckCircle className='h-5 w-5 text-green-500' />,
      });

      setReason('');
      onOpenChange(false);
      if (onSuccess) onSuccess();
    } catch (error: any) {
      toast.error('Application failed', {
        description: error.message,
        icon: <XCircle className='h-5 w-5 text-red-500' />,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReasonChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setReason(value);
    setCharCount(value.length);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-[500px]'>
        <DialogHeader>
          <div className='flex items-center gap-3'>
            <div className='p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg'>
              <Crown className='h-6 w-6 text-amber-600 dark:text-amber-400' />
            </div>
            <div>
              <DialogTitle className='text-2xl'>
                Become an Organizer
              </DialogTitle>
              <DialogDescription>
                Apply to organize tournaments on campus
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className='space-y-4 py-4'>
            <div className='space-y-3'>
              <div className='flex items-center justify-between'>
                <Label htmlFor='reason' className='text-base font-semibold'>
                  Why do you want to be an organizer?
                </Label>
                <span
                  className={`text-sm ${
                    charCount < 50 ? 'text-red-500' : 'text-green-500'
                  } font-medium`}>
                  {charCount}/50 characters
                </span>
              </div>
              <Textarea
                id='reason'
                placeholder='Tell us about your experience, motivation, and how you plan to contribute to the tournament community. Minimum 50 characters.'
                value={reason}
                onChange={handleReasonChange}
                rows={6}
                className='resize-none'
                disabled={isSubmitting}
              />
              <p className='text-sm text-muted-foreground'>
                This will be reviewed by faculty members. Include any relevant
                experience, club affiliations, or previous organizing work.
              </p>
            </div>

            <div className='bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg'>
              <div className='flex items-start gap-3'>
                <CheckCircle className='h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5' />
                <div>
                  <h4 className='font-semibold text-blue-800 dark:text-blue-300'>
                    What happens next?
                  </h4>
                  <ul className='text-sm text-blue-700 dark:text-blue-400 mt-1 space-y-1'>
                    <li>• Your application will be reviewed by faculty</li>
                    <li>
                      • You'll receive a notification when a decision is made
                    </li>
                    <li>
                      • Once approved, you can create and manage tournaments
                    </li>
                    <li>
                      • You'll have access to organizer tools and analytics
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              type='submit'
              disabled={isSubmitting || reason.trim().length < 50}
              className='bg-amber-600 hover:bg-amber-700'>
              {isSubmitting ? (
                <>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  Submitting...
                </>
              ) : (
                <>
                  <Crown className='mr-2 h-4 w-4' />
                  Submit Application
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
