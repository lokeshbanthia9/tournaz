import { Link } from 'react-router-dom';
import { LoginForm } from '../components/auth/LoginForm';
import { Button } from '../components/ui/button';
import { Trophy, ArrowLeft } from 'lucide-react';
import { cn } from '../lib/utils';

export function LoginPage() {
  return (
    <div className='min-h-screen bg-background flex flex-col'>
      {/* Header */}
      <header className='p-6 border-b-3 border-foreground'>
        <div className='max-w-7xl mx-auto w-full flex items-center justify-between'>
          <Link to='/' className='flex items-center gap-3 group'>
            <div
              className={cn(
                'neo-border p-2 group-hover:bg-primary group-hover:text-primary-foreground',
                'transition-all duration-200'
              )}>
              <Trophy size={24} />
            </div>
            <div>
              <h1 className='text-2xl font-black'>TOURNAZ</h1>
              <p className='text-sm font-semibold text-muted-foreground'>
                College Battleground
              </p>
            </div>
          </Link>

          <Button variant='outline' asChild>
            <Link to='/'>
              <ArrowLeft className='mr-2 h-4 w-4' />
              Back to Home
            </Link>
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className='flex-1 flex items-center justify-center p-6'>
        <div className='w-full max-w-md '>
          <LoginForm />
        </div>
      </main>

      {/* Footer */}
      {/* <footer className='p-6 border-t-3 border-foreground text-center text-sm text-muted-foreground'>
        <p>
          By signing in, you agree to our{' '}
          <Link to='/terms' className='font-bold text-primary hover:underline'>
            Terms
          </Link>{' '}
          and{' '}
          <Link
            to='/privacy'
            className='font-bold text-primary hover:underline'>
            Privacy Policy
          </Link>
        </p>
      </footer> */}
    </div>
  );
}
