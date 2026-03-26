import { Link } from 'react-router-dom';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  Trophy,
  Users,
  Calendar,
  Search,
  Plus,
  Award,
  List,
  Shield,
} from 'lucide-react';

interface QuickActionsProps {
  userRole: string;
  onBecomeOrganizer?: () => void;
  onReviewApplications?: () => void;
  pendingApplications?: number;
  applicationStatus?: any;
}

export function QuickActions({
  userRole,
  onBecomeOrganizer,
  onReviewApplications,
  pendingApplications = 0,
  applicationStatus,
}: QuickActionsProps) {
  const getIcon = (iconName: string) => {
    const icons: Record<string, any> = {
      Trophy,
      Users,
      Calendar,
      Search,
      Plus,
      Award,
      List,
      Shield,
    };
    return icons[iconName] || Trophy;
  };

  return (
    <div className='grid grid-cols-2 md:grid-cols-4 gap-3 mb-8'>
      {/* Student-specific */}
      {userRole === 'student' && onBecomeOrganizer && (
        <Button
          onClick={onBecomeOrganizer}
          className='neo-border px-4 py-3 font-black text-sm bg-amber-500 hover:bg-amber-600 text-white'
          disabled={applicationStatus?.application?.status === 'pending'}>
          <Trophy size={16} className='mr-2' />
          {applicationStatus?.application?.status === 'pending'
            ? 'APPLICATION PENDING'
            : 'BECOME ORGANIZER'}
        </Button>
      )}

      {/* Faculty-specific */}
      {userRole === 'faculty' && onReviewApplications && (
        <>
          <Button
            onClick={onReviewApplications}
            className='neo-border px-4 py-3 font-black text-sm bg-purple-500 hover:bg-purple-600 text-white'>
            <Award size={16} className='mr-2' />
            REVIEW APPS
            {pendingApplications > 0 && (
              <Badge className='ml-2 bg-red-500'>{pendingApplications}</Badge>
            )}
          </Button>
          <Button
            onClick={onReviewApplications}
            className='neo-border px-4 py-3 font-black text-sm bg-purple-500 hover:bg-purple-600 text-white'>
            <Award size={16} className='mr-2' />
            APPROVALS
            {pendingApplications > 0 && (
              <Badge className='ml-2 bg-red-500'>{pendingApplications}</Badge>
            )}
          </Button>
        </>
      )}

      {/* Common actions for all roles */}
      <Button asChild className='neo-border px-4 py-3 font-black text-sm'>
        <Link to='/tournaments'>
          <Trophy size={16} className='mr-2' />
          TOURNAMENTS
        </Link>
      </Button>

      <Button asChild className='neo-border px-4 py-3 font-black text-sm'>
        <Link to='/teams'>
          <Users size={16} className='mr-2' />
          TEAMS
        </Link>
      </Button>

      {/* Organizer-specific */}
      {userRole === 'organizer' && (
        <>
          <Button asChild className='neo-border px-4 py-3 font-black text-sm'>
            <Link to='/tournaments/my'>
              <List size={16} className='mr-2' />
              MY TOURNAMENTS
            </Link>
          </Button>
          <Button asChild className='neo-border px-4 py-3 font-black text-sm'>
            <Link to='/tournaments/create'>
              <Plus size={16} className='mr-2' />
              CREATE
            </Link>
          </Button>
        </>
      )}

      {/* Admin-specific */}
      {userRole === 'admin' && (
        <Button asChild className='neo-border px-4 py-3 font-black text-sm'>
          <Link to='/admin'>
            <Shield size={16} className='mr-2' />
            ADMIN
          </Link>
        </Button>
      )}
    </div>
  );
}
