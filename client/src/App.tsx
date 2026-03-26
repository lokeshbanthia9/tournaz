import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { Layout } from './components/layout/Layout';
import { HeroSection } from './components/hero/HeroSection';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminRegisterPage } from './pages/AdminRegisterPage';
import { DashboardPage } from './pages/dashboard/index';
import { TournamentsPage } from './pages/TournamentsPage';
import { TournamentDetailsPage } from './pages/TournamentDetailsPage';
import { TournamentEditPage } from './pages/TournamentEditPage';
import { FacultyApprovalPage } from './pages/FacultyApprovalPage';
import { TeamsPage } from './pages/TeamsPage';
import { Toaster } from 'sonner';
import { TeamDetailPage } from './pages/TeamDetailPage';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AdminRoute } from './components/auth/AdminRoute';
import { FacultyRoute } from './components/auth/FacultyRoute';
import { AdminLayout } from './components/layout/AdminLayout';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { UserManagementPage } from './pages/admin/UserManagementPage';
import { AdminTournamentsPage } from './pages/admin/AdminTournamentsPage';
import { MyTournamentsPage } from './pages/MyTournamentsPage';
import { TournamentRegisterPage } from './pages/TournamentRegisterPage';
import { TournamentManagementPage } from './pages/TournamentManagementPage';
import { SchedulePage } from './pages/SchedulePage';
import { SettingsPage } from './pages/SettingsPage';
import { MockPage } from './pages/MockPage';
import { TournamentSimPage } from './pages/TournamentSimPage';

// Additional auth-related pages
const ForgotPasswordPage = () => (
  <div className='min-h-screen bg-background flex items-center justify-center p-6'>
    <div className='max-w-md w-full'>
      <div className='text-center mb-8'>
        <h1 className='text-4xl font-black mb-2'>RESET PASSWORD</h1>
        <p className='text-muted-foreground'>
          Enter your email to reset your password
        </p>
      </div>
      <div className='neo-card p-8'>
        <form className='space-y-4'>
          <div>
            <label className='block text-sm font-bold mb-2'>EMAIL</label>
            <input
              type='email'
              className='w-full px-4 py-3 bg-background neo-border'
              placeholder='student@college.edu'
            />
          </div>
          <button
            type='submit'
            className='w-full py-3 bg-primary text-primary-foreground neo-border font-bold'>
            SEND RESET LINK
          </button>
        </form>
      </div>
    </div>
  </div>
);

const TermsPage = () => (
  <div className='p-8 max-w-4xl mx-auto'>
    <h1 className='text-4xl font-black mb-6'>Terms of Service</h1>
    <div className='space-y-4'>
      <p>Terms content goes here...</p>
    </div>
  </div>
);

const PrivacyPage = () => (
  <div className='p-8 max-w-4xl mx-auto'>
    <h1 className='text-4xl font-black mb-6'>Privacy Policy</h1>
    <div className='space-y-4'>
      <p>Privacy policy content goes here...</p>
    </div>
  </div>
);

function App() {
  return (
    <ThemeProvider>
      <Router>
        <Routes>
          {/* Public routes with main layout */}
          <Route
            path='/'
            element={
              <Layout>
                <HeroSection />
              </Layout>
            }
          />

          {/* Auth routes (they have their own layout) */}
          <Route path='/login' element={<LoginPage />} />
          <Route path='/register' element={<RegisterPage />} />
          <Route path='/forgot-password' element={<ForgotPasswordPage />} />
          <Route path='/admin/login' element={<AdminLoginPage />} />
          <Route path='/admin/register' element={<AdminRegisterPage />} />

          {/* Legal pages with layout */}
          <Route
            path='/terms'
            element={
              <Layout>
                <TermsPage />
              </Layout>
            }
          />

          <Route
            path='/privacy'
            element={
              <Layout>
                <PrivacyPage />
              </Layout>
            }
          />

          {/* Protected routes (with layout) */}
          <Route
            path='/dashboard'
            element={
              <ProtectedRoute>
                <Layout>
                  <DashboardPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Tournament Routes */}
          <Route
            path='/tournaments'
            element={
              <ProtectedRoute>
                <Layout>
                  <TournamentsPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path='/sim'
            element={
              <Layout>
                <TournamentSimPage />
              </Layout>
            }
          />

          <Route
            path='/tournaments/my'
            element={
              <ProtectedRoute>
                <Layout>
                  <MyTournamentsPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path='/tournaments/:id'
            element={
              <ProtectedRoute>
                <Layout>
                  <TournamentDetailsPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path='/tournaments/:id/register'
            element={
              <ProtectedRoute>
                <Layout>
                  <TournamentRegisterPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path='/tournaments/:id/registrations'
            element={<TournamentManagementPage />}
          />

          <Route
            path='/tournaments/:id/edit'
            element={
              <ProtectedRoute>
                <Layout>
                  <TournamentEditPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Teams routes */}
          <Route
            path='/teams'
            element={
              <ProtectedRoute>
                <Layout>
                  <TeamsPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path='/teams/:id'
            element={
              <ProtectedRoute>
                <Layout>
                  <TeamDetailPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Faculty-only routes */}
          <Route
            path='/faculty/approvals'
            element={
              <FacultyRoute>
                <Layout>
                  <FacultyApprovalPage />
                </Layout>
              </FacultyRoute>
            }
          />

          <Route
            path='/schedule'
            element={
              <ProtectedRoute>
                <Layout>
                  <SchedulePage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path='/settings'
            element={
              <ProtectedRoute>
                <Layout>
                  <SettingsPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Admin routes use AdminLayout instead of Layout */}
          <Route
            path='/admin'
            element={
              <AdminRoute>
                <AdminLayout>
                  <AdminDashboardPage />
                </AdminLayout>
              </AdminRoute>
            }
          />

          <Route
            path='/admin/dashboard'
            element={
              <AdminRoute>
                <AdminLayout>
                  <AdminDashboardPage />
                </AdminLayout>
              </AdminRoute>
            }
          />

          <Route
            path='/admin/users'
            element={
              <AdminRoute>
                <AdminLayout>
                  <UserManagementPage />
                </AdminLayout>
              </AdminRoute>
            }
          />

          <Route
            path='/admin/tournaments'
            element={
              <AdminRoute>
                <AdminLayout>
                  <AdminTournamentsPage />
                </AdminLayout>
              </AdminRoute>
            }
          />

          <Route path='/mock' element={<Layout><MockPage /></Layout>} />

          {/* Add a catch-all route for debugging */}
          <Route
            path='*'
            element={
              <Layout>
                <div className='p-8'>
                  <h1 className='text-4xl font-black mb-4'>
                    404 - Page Not Found
                  </h1>
                  <p>Current path: {window.location.pathname}</p>
                  <div className='mt-4 space-y-2'>
                    <p className='font-semibold'>Available routes:</p>
                    <ul className='list-disc list-inside'>
                      <li>/ - Home</li>
                      <li>/login - Login</li>
                      <li>/register - Register</li>
                      <li>/dashboard - Dashboard</li>
                      <li>/tournaments - Tournaments</li>
                      <li>/tournaments/:id - Tournament Details</li>
                      <li>/tournaments/:id/edit - Edit Tournament</li>
                      <li>/faculty/approvals - Faculty Approvals</li>
                      <li>/teams - Teams</li>
                      <li>/schedule - Schedule</li>
                      <li>/settings - Settings</li>
                      <li>/admin - Admin Dashboard</li>
                      <li>/admin/users - User Management</li>
                    </ul>
                  </div>
                </div>
              </Layout>
            }
          />
        </Routes>
        <Toaster
          position='top-right'
          expand={false}
          richColors
          closeButton
          duration={4000}
        />
      </Router>
    </ThemeProvider>
  );
}

export default App;
