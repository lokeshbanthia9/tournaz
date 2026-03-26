import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  User,
  Shield,
  Bell,
  Lock,
  GraduationCap,
  Building,
  Phone,
  Users,
  Eye,
  EyeOff,
  Save,
  CheckCircle,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import { toast } from 'sonner';
import useAuthStore from '../store/authStore';
import authService from '../services/auth.service';

// ── Departments list (same as RegisterForm) ────────────────────────────────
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

// ── Zod schemas ─────────────────────────────────────────────────────────────
const profileSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters').regex(/^[A-Za-z\s]+$/, 'Name can only contain letters'),
  phoneNumber: z.string().regex(/^[0-9]{10}$/, 'Phone number must be exactly 10 digits').or(z.literal('')),
  department: z.string().min(1, 'Please select a department'),
  graduationYear: z.string().optional(),
  facultyDepartment: z.string().optional(),
  clubAssociation: z.string().optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Must contain at least one special character'),
  confirmPassword: z.string(),
}).refine(d => d.newPassword === d.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type ProfileFormValues = z.infer<typeof profileSchema>;
type PasswordFormValues = z.infer<typeof passwordSchema>;

// ── Section header ──────────────────────────────────────────────────────────
function SectionHeader({ icon: Icon, title, subtitle }: { icon: React.ElementType; title: string; subtitle?: string }) {
  return (
    <div className='flex items-center gap-3 mb-6'>
      <div className='p-2 bg-primary/10 neo-border'>
        <Icon className='h-5 w-5 text-primary' />
      </div>
      <div>
        <h2 className='text-lg font-black uppercase tracking-wider'>{title}</h2>
        {subtitle && <p className='text-xs text-muted-foreground'>{subtitle}</p>}
      </div>
    </div>
  );
}

// ── Read-only field ──────────────────────────────────────────────────────────
function ReadOnlyField({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className='space-y-1'>
      <label className='text-xs font-black uppercase tracking-wider text-muted-foreground'>{label}</label>
      <div className='neo-border px-4 py-3 font-mono font-bold bg-muted/30 text-sm flex items-center gap-2'>
        <span className='flex-1'>{value || '—'}</span>
        <span className='text-xs text-muted-foreground font-sans font-normal'>immutable</span>
      </div>
      {note && <p className='text-xs text-muted-foreground'>{note}</p>}
    </div>
  );
}

export function SettingsPage() {
  const { user, setUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'preferences'>('profile');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [soloAvailable, setSoloAvailable] = useState(user?.isAvailableForSoloMatch ?? false);

  const isFaculty = user?.primaryRole === 'faculty';
  const isStudent = user?.primaryRole === 'student' || user?.primaryRole === 'team_captain';

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName ?? '',
      phoneNumber: user?.phoneNumber ?? '',
      department: user?.department ?? '',
      graduationYear: user?.graduationYear ? String(user.graduationYear) : '',
      facultyDepartment: user?.facultyDepartment ?? '',
      clubAssociation: user?.clubAssociation ?? '',
    },
  });

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  async function onProfileSubmit(values: ProfileFormValues) {
    try {
      const payload: Record<string, any> = {
        fullName: values.fullName,
        phoneNumber: values.phoneNumber,
        department: values.department,
        clubAssociation: values.clubAssociation,
      };
      if (isStudent && values.graduationYear) {
        payload.graduationYear = parseInt(values.graduationYear, 10);
      }
      if (isFaculty) {
        payload.facultyDepartment = values.facultyDepartment;
      }

      const res = await authService.updateProfile(payload);
      setUser(res.data.user);
      toast.success('Profile updated successfully');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update profile');
    }
  }

  async function onPasswordSubmit(values: PasswordFormValues) {
    try {
      await authService.changePassword(values.currentPassword, values.newPassword);
      toast.success('Password changed successfully');
      passwordForm.reset();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to change password');
    }
  }

  async function onSoloToggle(checked: boolean) {
    setSoloAvailable(checked);
    try {
      const res = await authService.updateProfile({ isAvailableForSoloMatch: checked });
      setUser(res.data.user);
      toast.success(checked ? 'You are now available for solo matches' : 'Solo match availability turned off');
    } catch {
      setSoloAvailable(!checked);
      toast.error('Failed to update preference');
    }
  }

  const tabs = [
    { id: 'profile' as const, label: 'Profile', icon: User },
    { id: 'security' as const, label: 'Security', icon: Lock },
    { id: 'preferences' as const, label: 'Preferences', icon: Bell },
  ];

  return (
    <div className='max-w-3xl mx-auto p-6 space-y-6'>
      {/* Header */}
      <div className='neo-card p-6'>
        <div className='flex items-center gap-4'>
          <div className='w-16 h-16 neo-border bg-primary/10 flex items-center justify-center text-2xl font-black'>
            {user?.fullName?.charAt(0).toUpperCase() ?? '?'}
          </div>
          <div>
            <h1 className='text-2xl font-black'>{user?.fullName}</h1>
            <p className='text-muted-foreground font-mono'>{user?.collegeId}</p>
            <p className='text-sm font-semibold capitalize'>{user?.primaryRole?.replace('_', ' ')}</p>
          </div>
        </div>
      </div>

      {/* Tab navigation */}
      <div className='flex gap-1 neo-border p-1 bg-muted/30'>
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 font-bold text-sm transition-all
              ${activeTab === id ? 'bg-primary text-primary-foreground neo-border' : 'hover:bg-muted'}`}
          >
            <Icon className='h-4 w-4' />
            {label}
          </button>
        ))}
      </div>

      {/* Profile tab */}
      {activeTab === 'profile' && (
        <div className='neo-card p-6'>
          <SectionHeader icon={User} title='Profile Information' subtitle='Update your personal details' />

          {/* Immutable fields */}
          <div className='space-y-4 mb-8'>
            <h3 className='text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-2'>
              <Shield className='h-3 w-3' /> Account Identifiers
            </h3>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <ReadOnlyField
                label={isFaculty ? 'Employee ID' : 'Student ID'}
                value={user?.collegeId ?? ''}
                note='Used across the platform to identify you. Cannot be changed.'
              />
              <ReadOnlyField
                label='College Email'
                value={user?.email ?? ''}
                note='Your registered VIT Bhopal email.'
              />
            </div>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <ReadOnlyField
                label='Role'
                value={user?.primaryRole?.replace('_', ' ') ?? ''}
              />
              <ReadOnlyField
                label='Member Since'
                value={user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}
              />
            </div>
          </div>

          {/* Editable fields */}
          <Form {...profileForm}>
            <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className='space-y-4'>
              <h3 className='text-xs font-black uppercase tracking-wider text-muted-foreground'>Editable Details</h3>

              <FormField control={profileForm.control} name='fullName' render={({ field }) => (
                <FormItem>
                  <FormLabel className='font-bold'>FULL NAME</FormLabel>
                  <FormControl>
                    <Input {...field} className='neo-border' placeholder='Your full name' />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <FormField control={profileForm.control} name='phoneNumber' render={({ field }) => (
                  <FormItem>
                    <FormLabel className='font-bold flex items-center gap-2'>
                      <Phone className='h-3 w-3' /> PHONE NUMBER
                    </FormLabel>
                    <FormControl>
                      <Input {...field} className='neo-border' placeholder='9876543210' type='tel' />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={profileForm.control} name='department' render={({ field }) => (
                  <FormItem>
                    <FormLabel className='font-bold flex items-center gap-2'>
                      <Building className='h-3 w-3' /> DEPARTMENT
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className='neo-border'>
                          <SelectValue placeholder='Select department' />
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

              {isStudent && (
                <FormField control={profileForm.control} name='graduationYear' render={({ field }) => (
                  <FormItem>
                    <FormLabel className='font-bold flex items-center gap-2'>
                      <GraduationCap className='h-3 w-3' /> GRADUATION YEAR
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className='neo-border'>
                          <SelectValue placeholder='Select graduation year' />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className='neo-border'>
                        {graduationYears.map(y => (
                          <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              )}

              {isFaculty && (
                <FormField control={profileForm.control} name='facultyDepartment' render={({ field }) => (
                  <FormItem>
                    <FormLabel className='font-bold flex items-center gap-2'>
                      <Building className='h-3 w-3' /> FACULTY DEPARTMENT
                    </FormLabel>
                    <FormControl>
                      <Input {...field} className='neo-border' placeholder='Your department' />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              )}

              <FormField control={profileForm.control} name='clubAssociation' render={({ field }) => (
                <FormItem>
                  <FormLabel className='font-bold flex items-center gap-2'>
                    <Users className='h-3 w-3' /> CLUB ASSOCIATION <span className='font-normal text-muted-foreground'>(optional)</span>
                  </FormLabel>
                  <FormControl>
                    <Input {...field} className='neo-border' placeholder='e.g. Gaming Club, Sports Committee' />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <Button type='submit' className='w-full neo-border font-black' disabled={profileForm.formState.isSubmitting}>
                {profileForm.formState.isSubmitting ? (
                  <div className='flex items-center gap-2'>
                    <div className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                    SAVING...
                  </div>
                ) : (
                  <>
                    <Save className='mr-2 h-4 w-4' />
                    SAVE PROFILE
                  </>
                )}
              </Button>
            </form>
          </Form>
        </div>
      )}

      {/* Security tab */}
      {activeTab === 'security' && (
        <div className='neo-card p-6'>
          <SectionHeader icon={Lock} title='Account Security' subtitle='Change your login password' />

          <Form {...passwordForm}>
            <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className='space-y-4'>
              <FormField control={passwordForm.control} name='currentPassword' render={({ field }) => (
                <FormItem>
                  <FormLabel className='font-bold'>CURRENT PASSWORD</FormLabel>
                  <FormControl>
                    <div className='relative'>
                      <Input
                        {...field}
                        type={showCurrent ? 'text' : 'password'}
                        className='neo-border pr-10'
                        placeholder='••••••••'
                      />
                      <button
                        type='button'
                        className='absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground'
                        onClick={() => setShowCurrent(v => !v)}
                      >
                        {showCurrent ? <EyeOff className='h-4 w-4' /> : <Eye className='h-4 w-4' />}
                      </button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={passwordForm.control} name='newPassword' render={({ field }) => (
                <FormItem>
                  <FormLabel className='font-bold'>NEW PASSWORD</FormLabel>
                  <FormControl>
                    <div className='relative'>
                      <Input
                        {...field}
                        type={showNew ? 'text' : 'password'}
                        className='neo-border pr-10'
                        placeholder='••••••••'
                      />
                      <button
                        type='button'
                        className='absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground'
                        onClick={() => setShowNew(v => !v)}
                      >
                        {showNew ? <EyeOff className='h-4 w-4' /> : <Eye className='h-4 w-4' />}
                      </button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={passwordForm.control} name='confirmPassword' render={({ field }) => (
                <FormItem>
                  <FormLabel className='font-bold'>CONFIRM NEW PASSWORD</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type={showNew ? 'text' : 'password'}
                      className='neo-border'
                      placeholder='••••••••'
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <div className='p-4 neo-border bg-amber-50 dark:bg-amber-950/20 text-sm space-y-1'>
                <p className='font-bold text-amber-700 dark:text-amber-400'>Password requirements:</p>
                <ul className='text-amber-600 dark:text-amber-500 space-y-0.5 text-xs list-disc list-inside'>
                  <li>At least 8 characters</li>
                  <li>One uppercase and one lowercase letter</li>
                  <li>One number and one special character</li>
                </ul>
              </div>

              <Button type='submit' className='w-full neo-border font-black' disabled={passwordForm.formState.isSubmitting}>
                {passwordForm.formState.isSubmitting ? (
                  <div className='flex items-center gap-2'>
                    <div className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                    UPDATING...
                  </div>
                ) : (
                  <>
                    <CheckCircle className='mr-2 h-4 w-4' />
                    CHANGE PASSWORD
                  </>
                )}
              </Button>
            </form>
          </Form>
        </div>
      )}

      {/* Preferences tab */}
      {activeTab === 'preferences' && (
        <div className='neo-card p-6'>
          <SectionHeader icon={Bell} title='Preferences' subtitle='Control your availability and notifications' />

          <div className='space-y-4'>
            <div className='flex items-center justify-between p-4 neo-border'>
              <div className='space-y-1'>
                <p className='font-bold'>Available for Solo Matches</p>
                <p className='text-sm text-muted-foreground'>
                  Allow organisers to include you in solo-player tournaments without a team.
                </p>
              </div>
              <Switch
                checked={soloAvailable}
                onCheckedChange={onSoloToggle}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
