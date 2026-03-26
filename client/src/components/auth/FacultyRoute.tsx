import { Navigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';

interface FacultyRouteProps {
  children: React.ReactNode;
}

export function FacultyRoute({ children }: FacultyRouteProps) {
  const { user, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className='min-h-screen flex items-center justify-center'>
        <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-primary'></div>
      </div>
    );
  }

  // Check if user is faculty
  const isFaculty = user?.primaryRole === 'faculty';

  if (!user) {
    return <Navigate to='/login' replace />;
  }

  if (!isFaculty) {
    return <Navigate to='/dashboard' replace />;
  }

  return <>{children}</>;
}
