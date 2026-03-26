import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, ArrowLeft, Trophy } from 'lucide-react';
import { Button } from '../components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../components/ui/form';
import { Input } from '../components/ui/input';
import { toast } from 'sonner';
import { cn } from '../lib/utils';
import useAuthStore from '../store/authStore';

const formSchema = z.object({
  email: z
    .string()
    .email({ message: 'Please enter a valid email address' })
    .refine(e => e.toLowerCase().endsWith('@vitbhopal.ac.in'), {
      message: 'Must use a @vitbhopal.ac.in email',
    }),
  password: z.string().min(1, { message: 'Password is required' }),
});

type FormValues = z.infer<typeof formSchema>;

export function AdminLoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const { adminLogin, isLoading, error, clearError } = useAuthStore();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values: FormValues) {
    clearError();
    try {
      await adminLogin(values.email, values.password);
      toast.success('Admin login successful');
      navigate('/admin/dashboard');
    } catch (err: any) {
      toast.error(err.message || 'Login failed');
    }
  }

  return (
    <div className='min-h-screen bg-background flex flex-col'>
      <header className='p-6 border-b-3 border-foreground'>
        <div className='max-w-7xl mx-auto w-full flex items-center justify-between'>
          <Link to='/' className='flex items-center gap-3 group'>
            <div className={cn('neo-border p-2 group-hover:bg-primary group-hover:text-primary-foreground', 'transition-all duration-200')}>
              <Trophy size={24} />
            </div>
            <div>
              <h1 className='text-2xl font-black'>TOURNAZ</h1>
              <p className='text-sm font-semibold text-muted-foreground'>Admin Portal</p>
            </div>
          </Link>
          <Button variant='outline' asChild>
            <Link to='/login'>
              <ArrowLeft className='mr-2 h-4 w-4' />
              Regular Login
            </Link>
          </Button>
        </div>
      </header>

      <main className='flex-1 flex items-center justify-center p-6'>
        <Card className='w-full max-w-md neo-card'>
          <CardHeader className='text-center'>
            <div className='flex justify-center mb-4'>
              <div className='p-4 bg-red-100 dark:bg-red-900/20 rounded-full border-2 border-red-300'>
                <ShieldCheck className='h-8 w-8 text-red-600' />
              </div>
            </div>
            <CardTitle className='text-3xl font-black'>ADMIN LOGIN</CardTitle>
            <CardDescription className='font-semibold'>
              Restricted access — admin accounts only
            </CardDescription>
          </CardHeader>

          <CardContent>
            {error && (
              <div className='mb-4 p-4 bg-red-50 border border-red-200 rounded-lg dark:bg-red-900/20 dark:border-red-800'>
                <p className='text-red-700 dark:text-red-400 font-medium text-sm'>{error}</p>
              </div>
            )}

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
                <FormField control={form.control} name='email' render={({ field }) => (
                  <FormItem>
                    <FormLabel className='font-bold'>ADMIN EMAIL</FormLabel>
                    <FormControl>
                      <Input
                        placeholder='admin@vitbhopal.ac.in'
                        type='email'
                        {...field}
                        disabled={isLoading}
                        className='neo-border'
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name='password' render={({ field }) => (
                  <FormItem>
                    <FormLabel className='font-bold'>PASSWORD</FormLabel>
                    <FormControl>
                      <div className='relative'>
                        <Input
                          placeholder='••••••••'
                          type={showPassword ? 'text' : 'password'}
                          {...field}
                          disabled={isLoading}
                          className='neo-border pr-10'
                        />
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          className='absolute right-0 top-0 h-full px-3 hover:bg-transparent'
                          onClick={() => setShowPassword(!showPassword)}
                          disabled={isLoading}
                        >
                          {showPassword ? <EyeOff className='h-4 w-4' /> : <Eye className='h-4 w-4' />}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <Button type='submit' className='w-full h-12 text-lg font-black bg-red-600 hover:bg-red-700 neo-border' disabled={isLoading}>
                  {isLoading ? (
                    <div className='flex items-center gap-2'>
                      <div className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                      SIGNING IN...
                    </div>
                  ) : (
                    <>
                      <ShieldCheck className='mr-2 h-5 w-5' />
                      ADMIN SIGN IN
                    </>
                  )}
                </Button>
              </form>
            </Form>

            <div className='mt-6 pt-4 border-t border-gray-200 dark:border-gray-700 text-center space-y-2'>
              <p className='text-xs text-muted-foreground'>
                Need to create an admin account?{' '}
                <Link to='/admin/register' className='font-bold text-red-600 underline hover:no-underline'>
                  Admin Register
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
