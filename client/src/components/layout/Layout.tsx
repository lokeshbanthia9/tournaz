import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [isSidebarMobileOpen, setIsSidebarMobileOpen] = useState(false);

  return (
    <div className='min-h-screen bg-background flex'>
      {/* Sidebar - Now part of flex layout on desktop */}
      <Sidebar
        isMobileOpen={isSidebarMobileOpen}
        onMobileClose={() => setIsSidebarMobileOpen(false)}
      />

      {/* Main content area */}
      <div className='flex-1 flex flex-col min-w-0'>
        <Navbar
          onMenuToggle={() => setIsSidebarMobileOpen(!isSidebarMobileOpen)}
        />
        <main className='flex-1 '>
          <div className='p-6'>{children}</div>
        </main>
      </div>
    </div>
  );
}
