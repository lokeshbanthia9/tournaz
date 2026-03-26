import { Badge } from '../ui/badge';
import { Clock, CheckCircle, XCircle } from 'lucide-react';

interface ApplicationStatusBannerProps {
  applicationStatus: any;
  onSuccess?: () => void;
}

export function ApplicationStatusBanner({
  applicationStatus,
}: ApplicationStatusBannerProps) {
  if (!applicationStatus?.application?.status) return null;

  const { status } = applicationStatus.application;

  return (
    <div
      className={`mb-8 rounded-lg p-4 border ${
        status === 'pending'
          ? 'bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800'
          : status === 'approved'
          ? 'bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800'
          : 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800'
      }`}>
      <div className='flex items-center gap-3'>
        {status === 'pending' ? (
          <Clock className='h-5 w-5 text-amber-600 dark:text-amber-400' />
        ) : status === 'approved' ? (
          <CheckCircle className='h-5 w-5 text-green-600 dark:text-green-400' />
        ) : (
          <XCircle className='h-5 w-5 text-red-600 dark:text-red-400' />
        )}
        <div className='flex-1'>
          <h3 className='font-semibold'>
            {status === 'pending'
              ? 'Organizer Application Under Review'
              : status === 'approved'
              ? 'Application Approved! You are now an Organizer'
              : 'Application Rejected'}
          </h3>
          <p className='text-sm mt-1'>
            {status === 'pending' ? (
              <>
                Applied on{' '}
                {new Date(
                  applicationStatus.application.appliedAt
                ).toLocaleDateString()}{' '}
                • Waiting for faculty approval. You'll be notified when a
                decision is made.
              </>
            ) : status === 'approved' ? (
              <>
                Congratulations! Your application was approved on{' '}
                {new Date(
                  applicationStatus.application.reviewedAt
                ).toLocaleDateString()}
                . You now have organizer privileges.
              </>
            ) : (
              <>
                Your application was reviewed on{' '}
                {new Date(
                  applicationStatus.application.reviewedAt
                ).toLocaleDateString()}
                .
              </>
            )}
          </p>

          {/* Show feedback if rejected */}
          {status === 'rejected' && applicationStatus.application.feedback && (
            <div className='mt-2 p-2 bg-white dark:bg-gray-800 rounded border'>
              <p className='text-sm font-medium'>Faculty Feedback:</p>
              <p className='text-sm text-muted-foreground mt-1'>
                {applicationStatus.application.feedback}
              </p>
            </div>
          )}

          {/* Show reason if pending or approved */}
          {(status === 'pending' || status === 'approved') &&
            applicationStatus.application.reason && (
              <p className='text-xs mt-2'>
                <span className='font-medium'>Your reason:</span>{' '}
                {applicationStatus.application.reason}
              </p>
            )}
        </div>
        <Badge
          variant='outline'
          className={`ml-auto ${
            status === 'pending'
              ? 'bg-amber-100 text-amber-800 border-amber-300'
              : status === 'approved'
              ? 'bg-green-100 text-green-800 border-green-300'
              : 'bg-red-100 text-red-800 border-red-300'
          }`}>
          {status.toUpperCase()}
        </Badge>
      </div>
    </div>
  );
}
