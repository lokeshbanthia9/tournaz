// /client/src/components/layout/AdminLayout.tsx
import { type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Users, BarChart3, Shield, Settings, Home, LogOut, Trophy } from 'lucide-react';
import { Button } from '../ui/button';
import useAuthStore from '../../store/authStore';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

interface AdminLayoutProps {
  children: ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const { logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Logged out from admin panel');
    navigate('/');
  };

  const navItems = [
    { to: '/admin/dashboard', icon: BarChart3, label: 'Dashboard' },
    { to: '/admin/users', icon: Users, label: 'User Management' },
    { to: '/admin/tournaments', icon: Trophy, label: 'Tournaments' },
    { to: '/admin/roles', icon: Shield, label: 'Role Audit' },
    { to: '/admin/settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <div className='min-h-screen bg-background'>
      {/* Admin Header */}
      <header className='border-b border-foreground/10 bg-card'>
        <div className='container mx-auto px-6 py-4'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-4'>
              <div className='flex items-center gap-2'>
                <Shield className='h-6 w-6 text-primary' />
                <h1 className='text-xl font-black'>
                  ADMIN <span className='text-primary'>PANEL</span>
                </h1>
              </div>
              <div className='hidden md:flex items-center gap-1 text-sm'>
                <span className='text-muted-foreground'>
                  Platform Control Center
                </span>
              </div>
            </div>

            <div className='flex items-center gap-4'>
              <Button
                variant='ghost'
                size='sm'
                onClick={() => navigate('/')}
                className='flex items-center gap-2'>
                <Home size={16} />
                <span className='hidden sm:inline'>Back to Site</span>
              </Button>

              <Button
                variant='outline'
                size='sm'
                onClick={handleLogout}
                className='flex items-center gap-2'>
                <LogOut size={16} />
                <span className='hidden sm:inline'>Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className='flex'>
        {/* Sidebar Navigation */}
        <aside className='hidden lg:block w-64 border-r border-foreground/10 bg-card min-h-[calc(100vh-73px)]'>
          <nav className='p-4 space-y-1'>
            {navItems.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground font-semibold'
                      : 'hover:bg-muted text-foreground'
                  }`
                }>
                <item.icon className='h-4 w-4' />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* Mobile Navigation */}
        <div className='lg:hidden fixed bottom-0 left-0 right-0 border-t border-foreground/10 bg-card z-50'>
          <nav className='flex justify-around p-2'>
            {navItems.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center p-2 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground'
                  }`
                }>
                <item.icon className='h-5 w-5' />
                <span className='text-xs mt-1'>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Main Content */}
        <main className='flex-1 lg:ml-64 pb-16 lg:pb-0'>
          <div className='container mx-auto px-4 py-6'>{children}</div>
        </main>
      </div>
    </div>
  );
}
