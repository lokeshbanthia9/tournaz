import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { Button } from '../ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../ui/form';
import { Input } from '../ui/input';
import { Checkbox } from '../ui/checkbox';
import { toast } from 'sonner';

// Import Zustand store and types
import useAuthStore from '../../store/authStore';
import { type LoginCredentials } from '../../types/index';

const formSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address' }),
  password: z
    .string()
    .min(8, { message: 'Password must be at least 8 characters' }),
  rememberMe: z.boolean(),
});

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Get auth state and actions from Zustand
  const { login, isLoading, error, clearError } = useAuthStore();

  // Get redirect path if user was redirected from protected route
  const from = (location.state as any)?.from?.pathname || '/dashboard';

  const form = useForm<LoginCredentials & { rememberMe: boolean }>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  });

  async function onSubmit(values: LoginCredentials & { rememberMe: boolean }) {
    // Clear any previous errors
    clearError();

    console.log('Login attempt:', values);

    try {
      // Call login action from Zustand store
      await login(values.email, values.password);

      // Show success message
      toast.success('Login successful! Welcome back.');

      // Redirect to dashboard or previous page
      console.log('Redirecting to:', from);
      navigate(from, { replace: true });
    } catch (error: any) {
      // Error is already set in Zustand store
      // Show toast notification
      toast.error(error.message || 'Login failed. Please try again.');
      console.error('Login error:', error);
    }
  }

  return (
    <Card className='w-full max-w-md mx-auto'>
      <CardHeader className='text-center'>
        <CardTitle className='text-3xl'>WELCOME BACK</CardTitle>
        <CardDescription>
          Enter your credentials to access your account
        </CardDescription>
      </CardHeader>

      <CardContent>
        {/* Display error from Zustand store */}
        {error && (
          <div className='mb-6 p-4 bg-red-50 border border-red-200 rounded-lg dark:bg-red-900/20 dark:border-red-800'>
            <div className='flex items-center'>
              <LogIn className='h-5 w-5 text-red-600 mr-2' />
              <p className='text-red-700 dark:text-red-400 font-medium'>
                {error}
              </p>
            </div>
            <p className='text-red-600 dark:text-red-500 text-sm mt-1'>
              Please check your credentials and try again.
            </p>
          </div>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
            <FormField
              control={form.control}
              name='email'
              render={({ field }) => (
                <FormItem>
                  <FormLabel className='font-bold'>EMAIL</FormLabel>
                  <FormControl>
                    <Input
                      placeholder='student@college.edu'
                      type='email'
                      {...field}
                      disabled={isLoading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='password'
              render={({ field }) => (
                <FormItem>
                  <FormLabel className='font-bold'>PASSWORD</FormLabel>
                  <FormControl>
                    <div className='relative'>
                      <Input
                        placeholder='••••••••'
                        type={showPassword ? 'text' : 'password'}
                        {...field}
                        disabled={isLoading}
                      />
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        className='absolute right-0 top-0 h-full px-3'
                        onClick={() => setShowPassword(!showPassword)}
                        disabled={isLoading}>
                        {showPassword ? (
                          <EyeOff className='h-4 w-4' />
                        ) : (
                          <Eye className='h-4 w-4' />
                        )}
                      </Button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className='flex items-center justify-between'>
              <FormField
                control={form.control}
                name='rememberMe'
                render={({ field }) => (
                  <FormItem className='flex items-center space-x-2'>
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormLabel className='font-semibold cursor-pointer'>
                      Remember me
                    </FormLabel>
                  </FormItem>
                )}
              />

              <Link
                to='/forgot-password'
                className='text-sm font-bold text-primary hover:underline'>
                Forgot password?
              </Link>
            </div>

            <Button
              type='submit'
              className='w-full h-12 text-lg'
              disabled={isLoading}>
              {isLoading ? (
                <div className='flex items-center justify-center gap-2'>
                  <div className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                  SIGNING IN...
                </div>
              ) : (
                <>
                  <LogIn className='mr-2 h-5 w-5' />
                  SIGN IN
                </>
              )}
            </Button>
          </form>
        </Form>

        {/* Optional: Keep social buttons for show but disabled */}
        <div className='relative my-6'>
          <div className='absolute inset-0 flex items-center'>
            <div className='w-full border-t border-foreground'></div>
          </div>
          <div className='relative flex justify-center text-sm'>
            <span className='bg-background px-4 font-bold'>
              OR CONTINUE WITH
            </span>
          </div>
        </div>

        <div className='grid grid-cols-2 gap-3'>
          <Button
            variant='outline'
            type='button'
            className='h-12'
            disabled={true}
            onClick={() => toast.info('Social login not implemented yet')}>
            <svg className='mr-2 h-5 w-5' viewBox='0 0 24 24'>
              {/* Google SVG */}
            </svg>
            Google
          </Button>

          <Button
            variant='outline'
            type='button'
            className='h-12'
            disabled={true}
            onClick={() => toast.info('Social login not implemented yet')}>
            <svg
              className='mr-2 h-5 w-5'
              fill='currentColor'
              viewBox='0 0 24 24'>
              {/* GitHub SVG */}
            </svg>
            GitHub
          </Button>
        </div>
      </CardContent>
      <CardFooter className='flex justify-center'>
        <p className='text-sm'>
          Don't have an account?{' '}
          <Link
            to='/register'
            className='font-bold text-primary underline hover:no-underline'>
            CREATE ONE
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
