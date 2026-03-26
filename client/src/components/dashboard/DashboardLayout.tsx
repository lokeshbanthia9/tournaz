import { type ReactNode } from 'react';
import { type User } from '../../types';

interface DashboardLayoutProps {
  user: User;
  children: ReactNode;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function DashboardLayout({
  user,
  children,
  loading = false,
  error = null,
  onRetry,
}: DashboardLayoutProps) {
  if (loading) {
    return (
      <div className='p-6 flex items-center justify-center min-h-[60vh]'>
        <div className='text-center'>
          <div className='h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto'></div>
          <p className='mt-4 text-muted-foreground'>
            Loading your dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className='p-6'>
        <div className='bg-red-50 border border-red-200 rounded-lg p-4 mb-6'>
          <p className='text-red-700 font-medium'>{error}</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className='mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700'>
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className='p-6'>
      {/* Header */}
      <div className='mb-10'>
        <div className='flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8'>
          <div>
            <h1 className='text-4xl font-black mb-2'>
              WELCOME,{' '}
              <span className='text-primary'>
                {user.fullName.split(' ')[0]}
              </span>
              !
            </h1>
            <p className='text-lg text-muted-foreground uppercase tracking-wide'>
              {user.primaryRole.toUpperCase()} DASHBOARD
            </p>
          </div>
        </div>
      </div>

      {children}
    </div>
  );
}
