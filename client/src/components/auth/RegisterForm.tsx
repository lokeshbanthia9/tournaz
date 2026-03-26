import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  UserPlus,
  School,
  Mail,
  Shield,
  GraduationCap,
  Building,
  Calendar,
  UserCheck,
  BookOpen,
} from 'lucide-react';
import { Button } from '../ui/button';
import {
  Card,
  CardContent,
  CardDescription,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { toast } from 'sonner';

import useAuthStore from '../../store/authStore';
import { type RegisterFormData } from '../../types';

const formSchema = z
  .object({
    role: z.enum(['student', 'faculty']).default('student'),

    firstName: z
      .string()
      .min(2, { message: 'First name must be at least 2 characters' })
      .regex(/^[A-Za-z\s]+$/, { message: 'Name can only contain letters' }),

    lastName: z
      .string()
      .min(2, { message: 'Last name must be at least 2 characters' })
      .regex(/^[A-Za-z\s]+$/, { message: 'Name can only contain letters' }),

    email: z
      .string()
      .email({ message: 'Please enter a valid email address' })
      .refine(email => email.toLowerCase().endsWith('@vitbhopal.ac.in'), {
        message: 'Must use VIT Bhopal email address (@vitbhopal.ac.in)',
      }),

    studentId: z
      .string()
      .regex(/^[A-Z0-9]{3,12}$/, {
        message: 'College ID must be 3–12 uppercase letters/numbers',
      })
      .transform(val => val.toUpperCase()),

    department: z.string().min(1, { message: 'Please select your department' }),

    graduationYear: z.string().optional(),

    facultyDepartment: z.string().optional(),

    phone: z
      .string()
      .regex(/^[0-9]{10}$/, { message: 'Phone number must be exactly 10 digits' }),

    password: z
      .string()
      .min(8, { message: 'Password must be at least 8 characters' })
      .regex(/[A-Z]/, { message: 'Password must contain at least one uppercase letter' })
      .regex(/[a-z]/, { message: 'Password must contain at least one lowercase letter' })
      .regex(/[0-9]/, { message: 'Password must contain at least one number' })
      .regex(/[^A-Za-z0-9]/, { message: 'Password must contain at least one special character' }),

    confirmPassword: z.string(),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  })
  .refine(data => data.role === 'faculty' || (data.graduationYear && data.graduationYear.length > 0), {
    message: 'Please select your graduation year',
    path: ['graduationYear'],
  });

const departments = [
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electrical Engineering',
  'Biotechnology',
  'Chemical Engineering',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Business Administration',
  'Other',
];

const currentYear = new Date().getFullYear();
const graduationYears = Array.from({ length: 9 }, (_, i) => currentYear - 1 + i);

export function RegisterForm() {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const { register: registerUser, isLoading, error, clearError } = useAuthStore();

  const form = useForm<RegisterFormData & { role: 'student' | 'faculty' }>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      role: 'student',
      firstName: '',
      lastName: '',
      email: '',
      studentId: '',
      department: '',
      graduationYear: '',
      facultyDepartment: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  const selectedRole = form.watch('role');
  const isFaculty = selectedRole === 'faculty';

  async function onSubmit(values: RegisterFormData & { role: 'student' | 'faculty' }) {
    clearError();
    try {
      await registerUser({ ...values, role: values.role });
      toast.success(`Registration successful! Welcome to TOURNAZ.`);
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.message || 'Registration failed. Please try again.');
    }
  }

  return (
    <div className='min-h-screen flex items-center justify-center p-4 bg-linear-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800'>
      <Card className='w-full max-w-5xl neo-card'>
        <CardHeader className='text-center pb-4'>
          <div className='mb-6'>
            <CardTitle className='text-3xl font-black tracking-tighter mb-2'>
              JOIN <span className='text-primary'>TOURNAZ</span>
            </CardTitle>
            <CardDescription className='text-lg font-semibold'>
              Register with your VIT Bhopal college credentials
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          {error && (
            <div className='mb-6 p-4 bg-red-50 border border-red-200 rounded-lg dark:bg-red-900/20 dark:border-red-800'>
              <div className='flex items-center'>
                <Shield className='h-5 w-5 text-red-600 mr-2' />
                <p className='text-red-700 dark:text-red-400 font-medium'>{error}</p>
              </div>
            </div>
          )}

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>

              {/* Role Toggle */}
              <div className='space-y-2'>
                <p className='text-sm font-bold uppercase tracking-wider'>I am registering as</p>
                <div className='grid grid-cols-2 gap-3'>
                  {(['student', 'faculty'] as const).map(r => (
                    <button
                      key={r}
                      type='button'
                      onClick={() => {
                        form.setValue('role', r);
                        if (r === 'faculty') form.setValue('graduationYear', '');
                      }}
                      className={`p-4 rounded-lg border-2 font-bold text-sm uppercase flex items-center justify-center gap-2 transition-all
                        ${selectedRole === r
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-gray-300 dark:border-gray-600 hover:border-primary'
                        }`}
                    >
                      {r === 'student' ? <GraduationCap className='h-4 w-4' /> : <BookOpen className='h-4 w-4' />}
                      {r === 'student' ? 'Student' : 'Faculty'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Personal Information */}
              <div className='space-y-4'>
                <div className='flex items-center gap-2 mb-2'>
                  <UserCheck className='h-5 w-5 text-primary' />
                  <h3 className='text-lg font-bold uppercase tracking-wider'>Personal Information</h3>
                </div>

                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                  <FormField control={form.control} name='firstName' render={({ field }) => (
                    <FormItem>
                      <FormLabel className='font-bold'>FIRST NAME</FormLabel>
                      <FormControl>
                        <Input placeholder='First Name' {...field} className='neo-border' />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name='lastName' render={({ field }) => (
                    <FormItem>
                      <FormLabel className='font-bold'>LAST NAME</FormLabel>
                      <FormControl>
                        <Input placeholder='Last Name' {...field} className='neo-border' />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                  <FormField control={form.control} name='studentId' render={({ field }) => (
                    <FormItem>
                      <FormLabel className='font-bold flex items-center gap-2'>
                        <GraduationCap className='h-4 w-4' />
                        {isFaculty ? 'EMPLOYEE ID' : 'STUDENT ID'}
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder={isFaculty ? 'FAC00123' : 'CS2023001'}
                          {...field}
                          className='neo-border uppercase'
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name='phone' render={({ field }) => (
                    <FormItem>
                      <FormLabel className='font-bold'>PHONE NUMBER</FormLabel>
                      <FormControl>
                        <Input placeholder='9876543210' type='tel' {...field} className='neo-border' />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              </div>

              {/* College Information */}
              <div className='space-y-4'>
                <div className='flex items-center gap-2 mb-2'>
                  <School className='h-5 w-5 text-primary' />
                  <h3 className='text-lg font-bold uppercase tracking-wider'>College Information</h3>
                </div>

                <FormField control={form.control} name='email' render={({ field }) => (
                  <FormItem>
                    <FormLabel className='font-bold flex items-center gap-2'>
                      <Mail className='h-4 w-4' />
                      COLLEGE EMAIL
                    </FormLabel>
                    <FormControl>
                      <div className='relative'>
                        <Input
                          placeholder={isFaculty ? 'prof.name@vitbhopal.ac.in' : 'student@vitbhopal.ac.in'}
                          type='email'
                          {...field}
                          className='neo-border pl-10'
                        />
                        <Mail className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
                      </div>
                    </FormControl>
                    <FormMessage />
                    <p className='text-xs text-muted-foreground mt-1'>Must be a valid @vitbhopal.ac.in email</p>
                  </FormItem>
                )} />

                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                  <FormField control={form.control} name='department' render={({ field }) => (
                    <FormItem>
                      <FormLabel className='font-bold flex items-center gap-2'>
                        <Building className='h-4 w-4' />
                        DEPARTMENT
                      </FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className='neo-border'>
                            <SelectValue placeholder='Select department' />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className='neo-border'>
                          {departments.map(dept => (
                            <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />

                  {!isFaculty && (
                    <FormField control={form.control} name='graduationYear' render={({ field }) => (
                      <FormItem>
                        <FormLabel className='font-bold flex items-center gap-2'>
                          <Calendar className='h-4 w-4' />
                          GRADUATION YEAR
                        </FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className='neo-border'>
                              <SelectValue placeholder='Select graduation year' />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className='neo-border'>
                            {graduationYears.map(year => (
                              <SelectItem key={year} value={String(year)}>{year}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  )}
                </div>
              </div>

              {/* Account Security */}
              <div className='space-y-4'>
                <div className='flex items-center gap-2 mb-2'>
                  <Shield className='h-5 w-5 text-primary' />
                  <h3 className='text-lg font-bold uppercase tracking-wider'>Account Security</h3>
                </div>

                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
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
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              </div>

              <Button type='submit' className='w-full h-12 text-lg font-black neo-border' disabled={isLoading}>
                {isLoading ? (
                  <div className='flex items-center gap-2'>
                    <div className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                    CREATING ACCOUNT...
                  </div>
                ) : (
                  <>
                    <UserPlus className='mr-2 h-5 w-5' />
                    CREATE {isFaculty ? 'FACULTY' : 'STUDENT'} ACCOUNT
                  </>
                )}
              </Button>
            </form>
          </Form>

          <div className='mt-8 pt-6 border-t border-gray-200 dark:border-gray-700'>
            <p className='text-center text-sm text-muted-foreground'>
              Already have an account?{' '}
              <Link to='/login' className='font-bold text-primary underline hover:no-underline'>
                SIGN IN HERE
              </Link>
            </p>
            <p className='text-center text-xs text-muted-foreground mt-2'>
              All accounts must use a valid @vitbhopal.ac.in email address.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
