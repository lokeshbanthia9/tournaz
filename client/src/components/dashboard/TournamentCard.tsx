import { Link } from 'react-router-dom';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '../ui/card';
import { Button } from '../ui/button';
import { Trophy, Shield, Calendar, Users } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { Tournament } from '../../types';

interface TournamentCardProps {
  tournament: Tournament;
  userTeam?: string;
  showActions?: boolean;
}

export function TournamentCard({
  tournament,
  userTeam,
  showActions = true,
}: TournamentCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ongoing':
        return 'bg-green-500';
      case 'registration_open':
        return 'bg-yellow-500';
      case 'upcoming':
      case 'pending_approval':
        return 'bg-blue-500';
      case 'completed':
        return 'bg-purple-500';
      case 'cancelled':
      case 'rejected':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'ongoing':
        return 'LIVE';
      case 'registration_open':
        return 'REGISTER NOW';
      case 'registration_closed':
        return 'REGISTRATION CLOSED';
      case 'pending_approval':
        return 'PENDING APPROVAL';
      case 'completed':
        return 'COMPLETED';
      default:
        return status.toUpperCase().replace('_', ' ');
    }
  };

  const getActionText = (status: string) => {
    switch (status) {
      case 'ongoing':
        return 'ENTER ARENA →';
      case 'registration_open':
        return 'REGISTER NOW →';
      default:
        return 'VIEW DETAILS →';
    }
  };

  const isActionable =
    tournament.status === 'ongoing' ||
    tournament.status === 'registration_open';

  const progress = tournament.approvedTeamCount
    ? Math.round((tournament.approvedTeamCount / tournament.maxTeams) * 100)
    : 0;

  return (
    <Card
      className={cn(
        'overflow-hidden h-full flex flex-col',
        'hover:shadow-lg transition-all duration-300',
        'border-2 border-foreground'
      )}>
      {/* Card Header with Status Badge */}
      <CardHeader
        className={cn(
          'pb-3 relative',
          tournament.status === 'ongoing'
            ? 'bg-green-50 dark:bg-green-900/20'
            : tournament.status === 'registration_open'
            ? 'bg-yellow-50 dark:bg-yellow-900/20'
            : 'bg-card'
        )}>
        <div className='flex items-start justify-between'>
          <div className='flex items-center gap-3'>
            <div
              className={cn(
                'p-2 rounded-lg',
                tournament.status === 'ongoing'
                  ? 'bg-green-100 dark:bg-green-800'
                  : tournament.status === 'registration_open'
                  ? 'bg-yellow-100 dark:bg-yellow-800'
                  : 'bg-muted'
              )}>
              <Trophy
                size={20}
                className={
                  tournament.status === 'ongoing'
                    ? 'text-green-600 dark:text-green-400'
                    : tournament.status === 'registration_open'
                    ? 'text-yellow-600 dark:text-yellow-400'
                    : 'text-muted-foreground'
                }
              />
            </div>
            <div className='flex-1'>
              <CardTitle className='text-lg font-black line-clamp-1'>
                {tournament.name}
              </CardTitle>
              <CardDescription className='font-semibold'>
                {tournament.game}
              </CardDescription>
            </div>
          </div>
          <div
            className={cn(
              'px-2 py-1 text-xs font-black rounded-md uppercase',
              getStatusColor(tournament.status),
              'text-white'
            )}>
            {getStatusText(tournament.status)}
          </div>
        </div>
      </CardHeader>

      <CardContent className='flex-1 flex flex-col'>
        {/* Tournament Info */}
        <div className='grid grid-cols-2 gap-4 mb-4'>
          <div className='space-y-1'>
            <div className='flex items-center gap-2 text-sm'>
              <Users size={14} className='text-muted-foreground' />
              <span className='text-muted-foreground'>Teams</span>
            </div>
            <p className='text-xl font-black'>
              {tournament.approvedTeamCount || 0}/{tournament.maxTeams}
            </p>
          </div>

          <div className='space-y-1'>
            <div className='flex items-center gap-2 text-sm'>
              <Calendar size={14} className='text-muted-foreground' />
              <span className='text-muted-foreground'>Starts</span>
            </div>
            <p className='text-lg font-bold'>
              {new Date(tournament.startDate).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              })}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className='mb-4'>
          <div className='flex justify-between text-sm mb-1'>
            <span className='font-semibold'>Registration Progress</span>
            <span className='font-bold'>{progress}%</span>
          </div>
          <div className='w-full h-2 bg-muted rounded-full overflow-hidden'>
            <div
              className={cn(
                'h-full rounded-full',
                tournament.status === 'ongoing'
                  ? 'bg-green-500'
                  : tournament.status === 'registration_open'
                  ? 'bg-yellow-500'
                  : 'bg-blue-500'
              )}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Team Info (if user has a team registered) */}
        {userTeam && (
          <div className='mb-4 p-3 bg-muted rounded-lg'>
            <div className='flex items-center gap-2'>
              <Shield size={16} className='text-primary' />
              <div>
                <p className='text-xs font-semibold text-muted-foreground'>
                  Your Team
                </p>
                <p className='font-bold'>{userTeam}</p>
              </div>
            </div>
          </div>
        )}

        {/* Tournament Type & Size */}
        <div className='mt-auto pt-4 border-t'>
          <div className='flex justify-between text-sm'>
            <span className='font-medium'>Type</span>
            <span className='font-bold capitalize'>
              {tournament.tournamentType.replace('-', ' ')}
            </span>
          </div>
          <div className='flex justify-between text-sm mt-1'>
            <span className='font-medium'>Team Size</span>
            <span className='font-bold'>
              {tournament.minPlayers}v{tournament.minPlayers}{tournament.substitutes > 0 ? `+${tournament.substitutes}` : ''}
            </span>
          </div>
        </div>

        {/* Action Button */}
        {showActions && isActionable && (
          <Button
            className={cn(
              'w-full mt-4 font-bold',
              'h-10',
              tournament.status === 'ongoing'
                ? 'bg-green-600 hover:bg-green-700'
                : 'bg-primary hover:bg-primary/90'
            )}
            asChild>
            <Link to={`/tournaments/${tournament._id}`}>
              {getActionText(tournament.status)}
            </Link>
          </Button>
        )}

        {/* View Details Button for non-actionable tournaments */}
        {showActions && !isActionable && (
          <Button
            variant='outline'
            className='w-full mt-4 font-bold h-10'
            asChild>
            <Link to={`/tournaments/${tournament._id}`}>View Details →</Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
