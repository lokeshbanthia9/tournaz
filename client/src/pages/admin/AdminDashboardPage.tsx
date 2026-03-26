// /client/src/pages/admin/AdminDashboardPage.tsx
import { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import {
  Users,
  Trophy,
  Shield,
  TrendingUp,
  TrendingDown,
  UserCheck,
  Building,
  GraduationCap,
  RefreshCw,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import adminService from '../../services/admin.service';
import { type SystemStatistics } from '../../services/admin.service';
import { toast } from 'sonner';

export function AdminDashboardPage() {
  const [stats, setStats] = useState<SystemStatistics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    try {
      setLoading(true);
      const data = await adminService.getSystemStatistics();
      setStats(data);
    } catch (error) {
      toast.error('Failed to load statistics');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className='flex items-center justify-center min-h-[400px]'>
        <div className='text-center'>
          <RefreshCw className='h-8 w-8 animate-spin mx-auto text-primary' />
          <p className='mt-2 text-muted-foreground'>Loading statistics...</p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className='text-center py-8'>
        <p className='text-muted-foreground'>No statistics available</p>
        <Button onClick={loadStatistics} className='mt-2'>
          Retry
        </Button>
      </div>
    );
  }

  const totalCards = [
    {
      title: 'Total Users',
      value: stats.totals.users.toLocaleString(),
      icon: Users,
      color: 'bg-blue-500',
      change: '+12%',
      trending: 'up' as const,
    },
    {
      title: 'Active Users',
      value: stats.totals.activeUsers.toLocaleString(),
      icon: UserCheck,
      color: 'bg-green-500',
      change: '+8%',
      trending: 'up' as const,
    },
    {
      title: 'Verified Organizers',
      value: stats.totals.verifiedOrganizers.toLocaleString(),
      icon: Shield,
      color: 'bg-purple-500',
      change: '+3',
      trending: 'up' as const,
    },
  ];

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div>
        <h1 className='text-3xl font-black'>Admin Dashboard</h1>
        <p className='text-muted-foreground'>
          Platform overview and statistics
        </p>
      </div>

      {/* Total Stats Cards */}
      <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
        {totalCards.map((card, index) => (
          <Card key={index}>
            <CardContent className='p-6'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm font-medium text-muted-foreground'>
                    {card.title}
                  </p>
                  <p className='text-3xl font-bold mt-2'>{card.value}</p>
                  <div className='flex items-center gap-1 mt-2'>
                    {card.trending === 'up' ? (
                      <TrendingUp className='h-4 w-4 text-green-500' />
                    ) : (
                      <TrendingDown className='h-4 w-4 text-red-500' />
                    )}
                    <span
                      className={cn(
                        'text-sm font-medium',
                        card.trending === 'up'
                          ? 'text-green-600'
                          : 'text-red-600'
                      )}>
                      {card.change}
                    </span>
                  </div>
                </div>
                <div className={cn('p-3 rounded-lg', card.color)}>
                  <card.icon className='h-6 w-6 text-white' />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Distribution Charts */}
      <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
        {/* Role Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Role Distribution</CardTitle>
            <CardDescription>Breakdown of user roles</CardDescription>
          </CardHeader>
          <CardContent>
            <div className='space-y-3'>
              {stats.roleDistribution.map(role => (
                <div
                  key={role._id}
                  className='flex items-center justify-between'>
                  <div className='flex items-center gap-2'>
                    <div className='h-3 w-3 rounded-full bg-primary' />
                    <span className='font-medium capitalize'>
                      {role._id.replace('_', ' ')}
                    </span>
                  </div>
                  <div className='flex items-center gap-3'>
                    <span className='font-bold'>{role.count}</span>
                    <span className='text-sm text-muted-foreground'>
                      {((role.count / stats.totals.users) * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Department Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Department Distribution</CardTitle>
            <CardDescription>Users by department</CardDescription>
          </CardHeader>
          <CardContent>
            <div className='space-y-3'>
              {stats.departmentDistribution.map(dept => (
                <div
                  key={dept._id}
                  className='flex items-center justify-between'>
                  <div className='flex items-center gap-2'>
                    <Building className='h-4 w-4 text-muted-foreground' />
                    <span className='font-medium'>{dept._id}</span>
                  </div>
                  <div className='flex items-center gap-3'>
                    <span className='font-bold'>{dept.count}</span>
                    <span className='text-sm text-muted-foreground'>
                      {((dept.count / stats.totals.users) * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Year Distribution */}
        <Card className='lg:col-span-2'>
          <CardHeader>
            <CardTitle>Year of Study Distribution</CardTitle>
            <CardDescription>Users by academic year</CardDescription>
          </CardHeader>
          <CardContent>
            <div className='grid grid-cols-2 md:grid-cols-5 gap-4'>
              {stats.yearDistribution.map(year => (
                <div
                  key={year._id}
                  className='text-center p-4 border rounded-lg'>
                  <GraduationCap className='h-8 w-8 mx-auto text-primary mb-2' />
                  <div className='text-2xl font-bold'>{year.count}</div>
                  <div className='text-sm text-muted-foreground'>
                    Year {year._id}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common admin tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className='grid grid-cols-2 md:grid-cols-4 gap-4'>
            <Button className='h-auto py-4 flex flex-col items-center gap-2'>
              <Users className='h-6 w-6' />
              <span>Manage Users</span>
            </Button>
            <Button
              variant='outline'
              className='h-auto py-4 flex flex-col items-center gap-2'>
              <Shield className='h-6 w-6' />
              <span>Role Audit</span>
            </Button>
            <Button
              variant='outline'
              className='h-auto py-4 flex flex-col items-center gap-2'>
              <Trophy className='h-6 w-6' />
              <span>Tournaments</span>
            </Button>
            <Button
              variant='outline'
              className='h-auto py-4 flex flex-col items-center gap-2'>
              <RefreshCw className='h-6 w-6' />
              <span>Refresh Data</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
