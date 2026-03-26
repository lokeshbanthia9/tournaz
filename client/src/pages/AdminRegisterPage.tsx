import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, ArrowLeft, Trophy, KeyRound } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { toast } from 'sonner';
import { cn } from '../lib/utils';
import authService from '../services/auth.service';
import { mapDepartment } from '../utils/mappers';
import useAuthStore from '../store/authStore';

const formSchema = z
  .object({
    fullName: z.string().min(2, { message: 'Full name must be at least 2 characters' }),
    email: z
      .string()
      .email({ message: 'Please enter a valid email address' })
      .refine(e => e.toLowerCase().endsWith('@vitbhopal.ac.in'), {
        message: 'Must use a @vitbhopal.ac.in email',
      }),
    collegeId: z
      .string()
      .regex(/^[A-Z0-9]{3,12}$/, {
        message: 'College ID must be 3–12 uppercase letters/numbers',
      })
      .transform(val => val.toUpperCase()),
    department: z.string().min(1, { message: 'Please select a department' }),
    password: z
      .string()
      .min(8, { message: 'Password must be at least 8 characters' })
      .regex(/[A-Z]/, { message: 'Must contain at least one uppercase letter' })
      .regex(/[a-z]/, { message: 'Must contain at least one lowercase letter' })
      .regex(/[0-9]/, { message: 'Must contain at least one number' })
      .regex(/[^A-Za-z0-9]/, { message: 'Must contain at least one special character' }),
    confirmPassword: z.string(),
    adminSecret: z.string().min(1, { message: 'Admin secret is required' }),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

type FormValues = z.infer<typeof formSchema>;

const departments = [
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electrical Engineering',
  'Other',
];

export function AdminRegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { setUser, setToken } = useAuthStore();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: '',
      email: '',
      collegeId: '',
      department: '',
      password: '',
      confirmPassword: '',
      adminSecret: '',
    },
  });

  async function onSubmit(values: FormValues) {
    setIsLoading(true);
    try {
      const response = await authService.adminRegister({
        email: values.email,
        password: values.password,
        collegeId: values.collegeId,
        fullName: values.fullName,
        department: mapDepartment(values.department),
        adminSecret: values.adminSecret,
      });

      if (response.success) {
        setUser(response.data.user);
        setToken(response.data.token);
        toast.success('Admin account created successfully');
        navigate('/admin/dashboard');
      } else {
        toast.error((response as any).error || 'Registration failed');
      }
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message || 'Registration failed';
      toast.error(msg);
    } finally {
      setIsLoading(false);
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
            <Link to='/admin/login'>
              <ArrowLeft className='mr-2 h-4 w-4' />
              Admin Login
            </Link>
          </Button>
        </div>
      </header>

      <main className='flex-1 flex items-center justify-center p-6'>
        <Card className='w-full max-w-lg neo-card'>
          <CardHeader className='text-center'>
            <div className='flex justify-center mb-4'>
              <div className='p-4 bg-red-100 dark:bg-red-900/20 rounded-full border-2 border-red-300'>
                <ShieldCheck className='h-8 w-8 text-red-600' />
              </div>
            </div>
            <CardTitle className='text-3xl font-black'>CREATE ADMIN ACCOUNT</CardTitle>
            <CardDescription className='font-semibold'>
              Requires an admin secret key — restricted access
            </CardDescription>
          </CardHeader>

          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>

                <FormField control={form.control} name='fullName' render={({ field }) => (
                  <FormItem>
                    <FormLabel className='font-bold'>FULL NAME</FormLabel>
                    <FormControl>
                      <Input placeholder='Admin Name' {...field} className='neo-border' disabled={isLoading} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name='email' render={({ field }) => (
                  <FormItem>
                    <FormLabel className='font-bold'>COLLEGE EMAIL</FormLabel>
                    <FormControl>
                      <Input placeholder='admin@vitbhopal.ac.in' type='email' {...field} className='neo-border' disabled={isLoading} />
                    </FormControl>
                    <FormMessage />
                    <p className='text-xs text-muted-foreground'>Must be a @vitbhopal.ac.in email</p>
                  </FormItem>
                )} />

                <div className='grid grid-cols-2 gap-4'>
                  <FormField control={form.control} name='collegeId' render={({ field }) => (
                    <FormItem>
                      <FormLabel className='font-bold'>COLLEGE ID</FormLabel>
                      <FormControl>
                        <Input placeholder='ADM00001' {...field} className='neo-border uppercase' disabled={isLoading} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name='department' render={({ field }) => (
                    <FormItem>
                      <FormLabel className='font-bold'>DEPARTMENT</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className='neo-border'>
                            <SelectValue placeholder='Select' />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className='neo-border'>
                          {departments.map(d => (
                            <SelectItem key={d} value={d}>{d}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <div className='grid grid-cols-2 gap-4'>
                  <FormField control={form.control} name='password' render={({ field }) => (
                    <FormItem>
                      <FormLabel className='font-bold'>PASSWORD</FormLabel>
                      <FormControl>
                        <div className='relative'>
                          <Input
                            placeholder='••••••••'
                            type={showPassword ? 'text' : 'password'}
                            {...field}
                            className='neo-border pr-10'
                            disabled={isLoading}
                          />
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon'
                            className='absolute right-0 top-0 h-full px-3 hover:bg-transparent'
                            onClick={() => setShowPassword(!showPassword)}
                          >
                            {showPassword ? <EyeOff className='h-4 w-4' /> : <Eye className='h-4 w-4' />}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name='confirmPassword' render={({ field }) => (
                    <FormItem>
                      <FormLabel className='font-bold'>CONFIRM PASSWORD</FormLabel>
                      <FormControl>
                        <Input
                          placeholder='••••••••'
                          type={showPassword ? 'text' : 'password'}
                          {...field}
                          className='neo-border'
                          disabled={isLoading}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                {/* Admin Secret */}
                <div className='p-4 bg-red-50 dark:bg-red-900/10 border-2 border-red-200 dark:border-red-800 rounded-lg'>
                  <FormField control={form.control} name='adminSecret' render={({ field }) => (
                    <FormItem>
                      <FormLabel className='font-bold flex items-center gap-2 text-red-700 dark:text-red-400'>
                        <KeyRound className='h-4 w-4' />
                        ADMIN SECRET KEY
                      </FormLabel>
                      <FormControl>
                        <div className='relative'>
                          <Input
                            placeholder='Enter admin secret'
                            type={showSecret ? 'text' : 'password'}
                            {...field}
                            className='neo-border pr-10 border-red-300'
                            disabled={isLoading}
                          />
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon'
                            className='absolute right-0 top-0 h-full px-3 hover:bg-transparent'
                            onClick={() => setShowSecret(!showSecret)}
                          >
                            {showSecret ? <EyeOff className='h-4 w-4' /> : <Eye className='h-4 w-4' />}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                      <p className='text-xs text-red-600 dark:text-red-400 mt-1'>
                        Contact the system administrator to obtain the admin secret key.
                      </p>
                    </FormItem>
                  )} />
                </div>

                <Button
                  type='submit'
                  className='w-full h-12 text-lg font-black bg-red-600 hover:bg-red-700 neo-border'
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <div className='flex items-center gap-2'>
                      <div className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                      CREATING ACCOUNT...
                    </div>
                  ) : (
                    <>
                      <ShieldCheck className='mr-2 h-5 w-5' />
                      CREATE ADMIN ACCOUNT
                    </>
                  )}
                </Button>
              </form>
            </Form>

            <div className='mt-6 pt-4 border-t border-gray-200 dark:border-gray-700 text-center'>
              <p className='text-xs text-muted-foreground'>
                Already have an admin account?{' '}
                <Link to='/admin/login' className='font-bold text-red-600 underline hover:no-underline'>
                  Admin Login
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
