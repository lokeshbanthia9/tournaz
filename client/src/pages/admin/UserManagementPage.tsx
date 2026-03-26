// /client/src/pages/admin/UserManagementPage.tsx
import { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Mail,
  GraduationCap,
  Shield,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Check,
  AlertCircle,
} from 'lucide-react';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import { Badge } from '../../components/ui/badge';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '../../components/ui/avatar';
import { cn } from '../../lib/utils';
import adminService from '../../services/admin.service';
import type { User as UserType, UserRole } from '../../types';
import { toast } from 'sonner';

export function UserManagementPage() {
  const [users, setUsers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 1,
  });
  const [updatingRole, setUpdatingRole] = useState<string | null>(null);

  const departments = ['All', 'CSE', 'ECE', 'ME', 'CE', 'EEE', 'IT', 'Other'];

  useEffect(() => {
    loadUsers();
  }, [pagination.page, roleFilter, departmentFilter]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const filters = {
        search: search || undefined,
        role: roleFilter !== 'all' ? roleFilter : undefined,
        department: departmentFilter !== 'all' ? departmentFilter : undefined,
        page: pagination.page,
        limit: pagination.limit,
      };

      const data = await adminService.getUsers(filters);
      setUsers(data.users);
      setPagination(data.pagination);
    } catch (error) {
      toast.error('Failed to load users');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    try {
      setUpdatingRole(userId);
      const updatedUser = await adminService.updateUserRole(userId, newRole);

      // Update local state
      setUsers(users.map(user => (user._id === userId ? updatedUser : user)));

      toast.success(`Role updated to ${newRole}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update role');
    } finally {
      setUpdatingRole(null);
    }
  };

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 }));
    loadUsers();
  };

  const getRoleColor = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      case 'faculty':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
      case 'organizer':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      case 'team_captain':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  const getStatusBadge = (user: UserType) => {
    if (!user.isActive) {
      return <Badge variant='destructive'>Inactive</Badge>;
    }
    if (user.primaryRole === 'organizer' && user.isVerifiedOrganizer) {
      return (
        <Badge
          variant='default'
          className='bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'>
          <Check className='h-3 w-3 mr-1' /> Verified
        </Badge>
      );
    }
    return null;
  };

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div>
        <h1 className='text-3xl font-black'>User Management</h1>
        <p className='text-muted-foreground'>
          Manage user roles and permissions
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className='p-6'>
          <div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
            <div className='md:col-span-2'>
              <div className='relative'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground' />
                <Input
                  placeholder='Search by name, email, or college ID...'
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
                  className='pl-10'
                />
              </div>
            </div>

            <div>
              <Select
                value={roleFilter}
                onValueChange={(value: any) => setRoleFilter(value)}>
                <SelectTrigger>
                  <Filter className='h-4 w-4 mr-2' />
                  <SelectValue placeholder='Filter by role' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All Roles</SelectItem>
                  <SelectItem value='student'>Student</SelectItem>
                  <SelectItem value='team_captain'>Team Captain</SelectItem>
                  <SelectItem value='organizer'>Organizer</SelectItem>
                  <SelectItem value='faculty'>Faculty</SelectItem>
                  <SelectItem value='admin'>Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Select
                value={departmentFilter}
                onValueChange={setDepartmentFilter}>
                <SelectTrigger>
                  <SelectValue placeholder='Department' />
                </SelectTrigger>
                <SelectContent>
                  {departments.map(dept => (
                    <SelectItem key={dept} value={dept.toLowerCase()}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className='flex justify-between items-center mt-4'>
            <Button onClick={handleSearch} className='w-full md:w-auto'>
              Apply Filters
            </Button>

            <div className='text-sm text-muted-foreground'>
              {pagination.total} users found
            </div>
          </div>
        </CardContent>
      </Card>

      {/* User List */}
      {loading ? (
        <div className='flex justify-center py-12'>
          <Loader2 className='h-8 w-8 animate-spin text-primary' />
        </div>
      ) : users.length === 0 ? (
        <Card>
          <CardContent className='py-12 text-center'>
            <AlertCircle className='h-12 w-12 text-muted-foreground mx-auto mb-4' />
            <h3 className='text-lg font-semibold mb-2'>No users found</h3>
            <p className='text-muted-foreground'>
              Try adjusting your search filters
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className='grid gap-4'>
            {users.map(user => (
              <Card key={user._id} className='overflow-hidden'>
                <CardContent className='p-6'>
                  <div className='flex flex-col md:flex-row md:items-center justify-between gap-4'>
                    {/* User Info */}
                    <div className='flex items-start gap-4'>
                      <Avatar className='h-12 w-12 border-2'>
                        <AvatarImage src={user.profilePicture} />
                        <AvatarFallback className='bg-primary/10 text-primary font-bold'>
                          {user.fullName.charAt(0)}
                        </AvatarFallback>
                      </Avatar>

                      <div className='space-y-1'>
                        <div className='flex items-center gap-2'>
                          <h3 className='font-bold text-lg'>{user.fullName}</h3>
                          {getStatusBadge(user)}
                        </div>

                        <div className='flex flex-wrap items-center gap-3 text-sm text-muted-foreground'>
                          <div className='flex items-center gap-1'>
                            <Mail size={14} />
                            {user.email}
                          </div>

                          <div className='flex items-center gap-1'>
                            <GraduationCap size={14} />
                            {user.collegeId}
                          </div>

                          <div className='flex items-center gap-1'>
                            <Shield size={14} />
                            <Badge
                              variant='outline'
                              className={cn(
                                'text-xs font-bold',
                                getRoleColor(user.primaryRole)
                              )}>
                              {user.primaryRole.toUpperCase()}
                            </Badge>
                          </div>

                          {user.department && (
                            <Badge variant='secondary' className='text-xs'>
                              {user.department}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Role Management */}
                    <div className='flex items-center gap-3'>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant='outline'
                            className='min-w-[140px] justify-between'
                            disabled={updatingRole === user._id}>
                            {updatingRole === user._id ? (
                              <>
                                <Loader2 className='h-4 w-4 animate-spin mr-2' />
                                Updating...
                              </>
                            ) : (
                              <>
                                {user.primaryRole.replace('_', ' ')}
                                <ChevronLeft className='h-4 w-4 ml-2 rotate-90' />
                              </>
                            )}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end' className='w-56'>
                          <DropdownMenuItem
                            onClick={() =>
                              handleRoleChange(user._id, 'student')
                            }>
                            Student
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              handleRoleChange(user._id, 'team_captain')
                            }>
                            Team Captain
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              handleRoleChange(user._id, 'organizer')
                            }>
                            Organizer
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              handleRoleChange(user._id, 'faculty')
                            }>
                            Faculty
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleRoleChange(user._id, 'admin')}
                            className='text-red-600 focus:text-red-600'>
                            Admin
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className='flex items-center justify-between'>
              <Button
                variant='outline'
                onClick={() =>
                  setPagination(prev => ({ ...prev, page: prev.page - 1 }))
                }
                disabled={pagination.page === 1}>
                <ChevronLeft className='h-4 w-4 mr-2' />
                Previous
              </Button>

              <div className='text-sm text-muted-foreground'>
                Page {pagination.page} of {pagination.pages}
              </div>

              <Button
                variant='outline'
                onClick={() =>
                  setPagination(prev => ({ ...prev, page: prev.page + 1 }))
                }
                disabled={pagination.page === pagination.pages}>
                Next
                <ChevronRight className='h-4 w-4 ml-2' />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
