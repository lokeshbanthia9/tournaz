import { useNavigate, useLocation } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import { Trophy, Users, Calendar, Settings, Home, X, FlaskConical, Brackets } from 'lucide-react';

const menuItems = [
  { icon: Home, label: 'Dashboard', href: '/dashboard' },
  { icon: Trophy, label: 'Tournaments', href: '/tournaments' },
  { icon: Users, label: 'Teams', href: '/teams' },
  { icon: Calendar, label: 'Schedule', href: '/schedule' },
  { icon: Settings, label: 'Settings', href: '/settings' },
];

interface SidebarProps {
  isMobileOpen: boolean;
  onMobileClose: () => void;
}

export function Sidebar({ isMobileOpen, onMobileClose }: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleNavigation = (href: string) => {
    navigate(href);
    // Close sidebar on mobile after navigation
    if (window.innerWidth < 1024) {
      onMobileClose();
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className='fixed inset-0 bg-black/50 z-30 lg:hidden'
          onClick={onMobileClose}
        />
      )}

      {/* Sidebar */}
      <div
        className={cn(
          'w-64 bg-background fixed left-0 top-0 bottom-0 z-40',
          'transform transition-transform duration-300 ease-in-out',
          'flex flex-col', // Added flex column
          // Desktop: always visible with border
          'lg:sticky lg:translate-x-0 neo-border lg:border-r-3 lg:h-screen', // Changed to sticky on desktop
          // Mobile: conditional visibility with border
          isMobileOpen
            ? 'translate-x-0 neo-border border-r-3'
            : '-translate-x-full'
        )}>
        {/* Logo and Close Button */}
        <div className='p-6 border-b-3 border-foreground flex items-center justify-center relative shrink-0'>
          <button
            onClick={() => handleNavigation('/')}
            className='cursor-pointer'>
            <h1 className='text-3xl font-black tracking-[0.08em] m-0 transition-opacity duration-200 hover:opacity-60'>
              TOURNAZ
            </h1>
          </button>
          {/* Close button - only visible on mobile */}
          <Button
            variant='ghost'
            size='icon'
            onClick={onMobileClose}
            className='lg:hidden absolute right-4 neo-border p-1 hover:bg-foreground/8 transition-colors duration-150'>
            <X size={20} />
          </Button>
        </div>

        {/* Navigation - Scrollable */}
        <nav className='p-4 space-y-2 flex-1 overflow-y-auto'>
          {menuItems.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.href;

            return (
              <button
                key={item.href}
                onClick={() => handleNavigation(item.href)}
                className={cn(
                  'w-full flex items-center justify-start gap-3 px-4 py-3 text-lg font-semibold',
                  'neo-border transition-colors duration-150 cursor-pointer',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-background hover:bg-foreground/8 hover:translate-x-1'
                )}>
                <Icon size={20} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Dev tools — pinned at bottom */}
        <div className='p-4 border-t-3 border-foreground shrink-0 flex gap-2'>
          <button
            onClick={() => handleNavigation('/mock')}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-bold',
              'neo-border transition-colors duration-150 cursor-pointer',
              location.pathname === '/mock'
                ? 'bg-primary text-primary-foreground'
                : 'bg-background hover:bg-foreground/8'
            )}>
            <Brackets size={13} />
            MOCK
          </button>
          <button
            onClick={() => handleNavigation('/sim')}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-bold',
              'neo-border transition-colors duration-150 cursor-pointer',
              location.pathname === '/sim'
                ? 'bg-primary text-primary-foreground'
                : 'bg-background hover:bg-foreground/8'
            )}>
            <FlaskConical size={13} />
            SIM
          </button>
        </div>
      </div>
    </>
  );
}
