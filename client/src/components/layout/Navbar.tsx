import { useTheme } from '../../contexts/ThemeContext';
import { Moon, Sun, Menu, LogIn, UserPlus, LogOut, User } from 'lucide-react';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

interface NavbarProps {
  onMenuToggle: () => void;
}

export function Navbar({ onMenuToggle }: NavbarProps) {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  // Get auth state from Zustand
  const { user, isAuthenticated, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/');
  };

  return (
    <div className='h-16 border-b-3 border-foreground bg-background sticky top-0 z-30'>
      <div className='flex items-center justify-between h-full px-6'>
        {/* Left side - Mobile menu button */}
        <Button
          variant='ghost'
          size='icon'
          onClick={onMenuToggle}
          className='lg:hidden neo-border p-2 hover:bg-foreground/8 transition-colors duration-150'>
          <Menu size={20} />
        </Button>

        {/* Center - Empty on desktop (logo is in sidebar), Page title can go here */}
        <div className='flex-1 lg:flex-none lg:ml-4'>
          {/* Add current page title */}
          {/* <h2 className='text-xl font-bold'>Dashboard</h2> */}
        </div>

        {/* Right side - User menu/Theme toggle/Auth buttons */}
        <div className='flex items-center gap-4'>
          {/* Theme Toggle */}
          <Button
            variant='ghost'
            size='icon'
            onClick={toggleTheme}
            className={cn(
              'neo-border',
              'hover:bg-foreground/8',
              'transition-colors duration-150'
            )}
            aria-label='Toggle theme'>
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </Button>

          {/* Conditional rendering based on auth state */}
          {isAuthenticated && user ? (
            // User is logged in: show user menu
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant='ghost'
                  className={cn(
                    'flex items-center gap-2 neo-border py-5',
                    'hover:bg-foreground/8',
                    'transition-colors duration-150'
                  )}>
                  <div className='h-8 w-8 bg-primary rounded-full flex items-center justify-center'>
                    <User className='h-5 w-5 text-primary-foreground' />
                  </div>
                  <div className='hidden md:block text-left'>
                    <p className='font-semibold text-sm leading-tight'>
                      {user.fullName.split(' ')[0]} {/* First name only */}
                    </p>
                    <p className='text-xs text-muted-foreground leading-tight'>
                      {user.primaryRole}
                    </p>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end' className='w-56'>
                <DropdownMenuLabel>
                  <div className='flex flex-col space-y-1'>
                    <p className='font-bold'>{user.fullName}</p>
                    <p className='text-sm text-muted-foreground'>
                      {user.collegeId}
                    </p>
                    <p className='text-xs text-muted-foreground'>
                      {user.department}{user.graduationYear ? ` • Batch of ${user.graduationYear}` : ''}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className='text-red-600'>
                  <LogOut className='mr-2 h-4 w-4' />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            // User is NOT logged in: show auth buttons
            <div className='flex items-center gap-2'>
              {/* Login Button: Always visible */}
              <Button
                variant='ghost'
                onClick={() => navigate('/login')}
                className={cn(
                  'neo-border',
                  'hover:bg-foreground/8',
                  'transition-colors duration-150 font-semibold'
                )}>
                <LogIn size={16} />
                <span className='hidden sm:inline ml-2'>Login</span>
              </Button>

              {/* Register Button: Hidden on mobile, visible on desktop */}
              <Button
                onClick={() => navigate('/register')}
                className={cn(
                  'hidden md:flex items-center gap-2',
                  'bg-primary text-primary-foreground neo-border',
                  'hover:neo-border-hover font-semibold',
                  'transition-all duration-200'
                )}>
                <UserPlus size={16} />
                Register
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
