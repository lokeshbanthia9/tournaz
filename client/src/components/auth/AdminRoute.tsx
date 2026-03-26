// /client/src/components/auth/AdminRoute.tsx
import { Navigate, useLocation } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import { type ReactNode } from 'react';

interface AdminRouteProps {
  children: ReactNode;
}

export function AdminRoute({ children }: AdminRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className='min-h-screen flex items-center justify-center'>
        <div className='text-center'>
          <div className='h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto'></div>
          <p className='mt-4 text-muted-foreground'>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to='/login' state={{ from: location }} replace />;
  }

  if (user.primaryRole !== 'admin') {
    return <Navigate to='/' replace />;
  }

  return <>{children}</>;
}
