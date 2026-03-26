import { useState, useEffect } from 'react';
import useAuthStore from '../../store/authStore';
import dashboardService from '../../services/dashboard.service';
import { organizerService } from '../../services/organizer.service';
import * as tournamentService from '../../services/tournament.service';
import { ApplicationModal } from '../../components/organizer/ApplicationModal';
import { StudentDashboard } from './StudentDashboard';
import { FacultyDashboard } from './FacultyDashboard';
import { OrganizerDashboard } from './OrganizerDashboard';
import { type DashboardData } from '../../types';
import { toast } from 'sonner';

export function DashboardPage() {
  const { user } = useAuthStore();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showApplicationModal, setShowApplicationModal] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState<any>(null);
  const [myTournaments, setMyTournaments] = useState<any[]>([]);

  useEffect(() => {
    fetchDashboardData();

    // Fetch organizer's tournaments if they're an organizer
    if (user?.primaryRole === 'organizer') {
      fetchOrganizerTournaments();
    }
  }, []);

  useEffect(() => {
    // Check application status for students
    if (user?.primaryRole === 'student') {
      checkApplicationStatus();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await dashboardService.getDashboardData();
      setDashboardData(data);
    } catch (err: any) {
      console.error('Failed to fetch dashboard data:', err);
      setError(err.message || 'Failed to load dashboard');
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  // Now using the correct tournament service
  const fetchOrganizerTournaments = async () => {
    if (!user) return;

    try {
      const response = await tournamentService.getMyTournaments(); // ✅ Correct!
      if (response.success && response.data) {
        setMyTournaments(response.data.tournaments || []);
      } else {
        console.warn('No tournaments data in response:', response);
      }
    } catch (error) {
      console.error('Failed to fetch organizer tournaments:', error);
      setMyTournaments([]); // Set empty array on error
    }
  };

  const checkApplicationStatus = async () => {
    if (user?.primaryRole === 'student') {
      try {
        const response = await organizerService.getMyApplicationStatus();
        setApplicationStatus(response.data);
      } catch (error) {
        console.error('Failed to fetch application status:', error);
      }
    }
  };

  const handleApplicationSuccess = () => {
    checkApplicationStatus();
    fetchDashboardData();
  };

  // Show loading/error in the router itself for better UX
  if (loading && !dashboardData) {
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

  if (error && !dashboardData) {
    return (
      <div className='p-6'>
        <div className='bg-red-50 border border-red-200 rounded-lg p-4 mb-6'>
          <p className='text-red-700 font-medium'>{error}</p>
          <button
            onClick={fetchDashboardData}
            className='mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700'>
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!user || !dashboardData) {
    return (
      <div className='p-6'>
        <div className='text-center py-10'>
          <h3 className='text-xl font-bold mb-2'>No Dashboard Data</h3>
          <p className='text-gray-600 mb-4'>Unable to load dashboard data.</p>
          <button
            onClick={fetchDashboardData}
            className='px-4 py-2 bg-primary text-white rounded hover:bg-primary/90'>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Render based on user role
  switch (user.primaryRole) {
    case 'student':
      return (
        <>
          <StudentDashboard
            user={user}
            dashboardData={dashboardData}
            applicationStatus={applicationStatus}
            onBecomeOrganizer={() => setShowApplicationModal(true)}
          />
          <ApplicationModal
            open={showApplicationModal}
            onOpenChange={setShowApplicationModal}
            onSuccess={handleApplicationSuccess}
          />
        </>
      );

    case 'organizer':
      return (
        <OrganizerDashboard
          user={user}
          dashboardData={dashboardData}
          myTournaments={myTournaments}
        />
      );

    case 'faculty':
      return (
        <FacultyDashboard
          user={user}
          dashboardData={dashboardData}
          onRefresh={fetchDashboardData}
        />
      );

    case 'admin':
      return <OrganizerDashboard user={user} dashboardData={dashboardData} />;

    default:
      return <StudentDashboard user={user} dashboardData={dashboardData} />;
  }
}
