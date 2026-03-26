// client/src/components/tournament/RegisteredTeams.tsx
import { Users, Shield, CheckCircle, Clock, XCircle, Eye } from 'lucide-react';
import { Button } from '../ui/button';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';
import type { Tournament } from '../../types';

interface RegisteredTeamsProps {
  tournament: Tournament;
  canManage?: boolean;
}

export function RegisteredTeams({
  tournament,
  canManage,
}: RegisteredTeamsProps) {
  if (!tournament.registeredTeams || tournament.registeredTeams.length === 0) {
    return (
      <div className='neo-card p-6 text-center'>
        <Users className='h-12 w-12 mx-auto text-muted-foreground mb-4' />
        <h3 className='text-xl font-black mb-2'>NO TEAMS REGISTERED YET</h3>
        <p className='text-muted-foreground'>
          Be the first to register your team!
        </p>
      </div>
    );
  }

  const approvedTeams = tournament.registeredTeams.filter(
    t => t.status === 'approved'
  );
  const pendingTeams = tournament.registeredTeams.filter(
    t => t.status === 'pending'
  );

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className='text-green-600' size={16} />;
      case 'pending':
        return <Clock className='text-yellow-600' size={16} />;
      case 'rejected':
        return <XCircle className='text-red-600' size={16} />;
      default:
        return <Clock className='text-gray-500' size={16} />;
    }
  };

  return (
    <div className='neo-card p-6'>
      {/* Header */}
      <div className='flex items-center justify-between mb-6'>
        <div>
          <h2 className='text-2xl font-black mb-2 flex items-center gap-2'>
            <Users className='text-primary' />
            REGISTERED TEAMS
          </h2>
          <div className='flex items-center gap-4'>
            <span className='text-sm font-bold'>
              {approvedTeams.length} Approved • {pendingTeams.length} Pending
            </span>
            <span className='text-sm text-muted-foreground'>
              {tournament.approvedTeamCount || 0}/{tournament.maxTeams} slots
              filled
            </span>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className='mb-6'>
        <div className='flex justify-between items-center mb-2'>
          <span className='text-sm font-bold'>TOURNAMENT FILLED</span>
          <span className='text-sm font-black'>
            {Math.round(
              ((tournament.approvedTeamCount || 0) / tournament.maxTeams) * 100
            )}
            %
          </span>
        </div>
        <div className='w-full h-3 bg-gray-200 rounded-full overflow-hidden'>
          <div
            className='h-full bg-primary transition-all duration-500'
            style={{
              width: `${Math.min(
                100,
                ((tournament.approvedTeamCount || 0) / tournament.maxTeams) *
                  100
              )}%`,
            }}
          />
        </div>
      </div>

      {/* Teams List */}
      <div className='space-y-3'>
        {tournament.registeredTeams.map((team, index) => {
          const teamData = typeof team.team === 'object' ? team.team : null;
          const captainData =
            typeof team.captain === 'object' ? team.captain : null;

          return (
            <div
              key={team._id || index}
              className={cn(
                'neo-border p-4 flex items-center justify-between',
                team.status === 'approved' &&
                  'border-green-300 bg-green-50 dark:bg-green-900/20',
                team.status === 'pending' &&
                  'border-yellow-300 bg-yellow-50 dark:bg-yellow-900/20'
              )}>
              <div className='flex items-center gap-3'>
                <div className='w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center'>
                  <Users className='text-primary' />
                </div>
                <div>
                  <div className='flex items-center gap-2'>
                    <p className='font-bold'>
                      {teamData?.name || 'Unknown Team'}
                    </p>
                    {teamData?.tag && (
                      <span className='px-2 py-0.5 bg-black text-white text-xs font-bold rounded'>
                        [{teamData.tag}]
                      </span>
                    )}
                    <div className='flex items-center gap-1'>
                      {getStatusIcon(team.status)}
                      <span
                        className={cn(
                          'text-xs font-bold',
                          team.status === 'approved' && 'text-green-600',
                          team.status === 'pending' && 'text-yellow-600',
                          team.status === 'rejected' && 'text-red-600'
                        )}>
                        {team.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <p className='text-sm text-muted-foreground'>
                    Captain: {captainData?.fullName || 'Unknown'} • Players:{' '}
                    {team.players?.length || 0}/{tournament.minPlayers + (tournament.substitutes ?? 0)}
                  </p>
                </div>
              </div>

              <div className='flex gap-2'>
                {teamData && (
                  <Button
                    size='sm'
                    variant='outline'
                    className='neo-border'
                    asChild>
                    <Link to={`/teams/${teamData._id}`}>
                      <Eye size={14} />
                    </Link>
                  </Button>
                )}
                {canManage && team.status === 'pending' && (
                  <>
                    <Button
                      size='sm'
                      variant='outline'
                      className='text-green-600 border-green-600'>
                      Approve
                    </Button>
                    <Button
                      size='sm'
                      variant='outline'
                      className='text-red-600 border-red-600'>
                      Reject
                    </Button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Register Button for Users */}
      {!canManage && tournament.canRegister && !tournament.isFull && (
        <div className='mt-6 pt-6 border-t border-gray-200 dark:border-gray-700'>
          <Button className='w-full' asChild>
            <Link to={`/tournaments/${tournament._id}/register`}>
              REGISTER YOUR TEAM
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
