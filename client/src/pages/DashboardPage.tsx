// import { useState, useEffect } from 'react';
// import { Link } from 'react-router-dom';
// import { Button } from '../components/ui/button';
// import { Card, CardContent } from '../components/ui/card';
// import {
//   Trophy,
//   Users,
//   Zap,
//   Flame,
//   Swords,
//   Calendar,
//   Plus,
//   Target,
//   ArrowRight,
//   TrendingUp,
//   Shield,
//   Gamepad2,
//   Crown,
//   Search,
//   Award,
//   PlusCircle,
//   List,
//   Clock,
//   CheckCircle,
//   Mail, // Added
//   XCircle, // Added
//   RefreshCw, // Added
//   Loader2, // Added
// } from 'lucide-react';
// import { cn } from '../lib/utils';
// import useAuthStore from '../store/authStore';
// import dashboardService from '../services/dashboard.service';
// import { type DashboardData, type OrganizerApplication } from '../types';
// import { StatCard } from '../components/dashboard/StatCard';
// import { TournamentCard } from '../components/dashboard/TournamentCard';
// import { ApplicationModal } from '../components/organizer/ApplicationModal';
// import { organizerService } from '../services/organizer.service';
// import { facultyService } from '../services/faculty.service'; // Added
// import { Badge } from '../components/ui/badge';
// import { toast } from 'sonner';

// export function DashboardPage() {
//   const { user } = useAuthStore();
//   const [dashboardData, setDashboardData] = useState<DashboardData | null>(
//     null
//   );
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);

//   const [showApplicationModal, setShowApplicationModal] = useState(false);
//   const [applicationStatus, setApplicationStatus] = useState<any>(null);
//   const [loadingStatus, setLoadingStatus] = useState(false);
//   const [processingApplication, setProcessingApplication] = useState<
//     string | null
//   >(null); // Added

//   useEffect(() => {
//     fetchDashboardData();
//   }, []);

//   useEffect(() => {
//     if (user?.primaryRole === 'student') {
//       checkApplicationStatus();
//     }
//   }, [user]);

//   const checkApplicationStatus = async () => {
//     if (user?.primaryRole === 'student' || user?.primaryRole === 'organizer') {
//       setLoadingStatus(true);
//       try {
//         const response = await organizerService.getMyApplicationStatus();
//         setApplicationStatus(response.data);

//         // If approved and still showing as student in UI, refresh user data
//         if (
//           response.data.application?.status === 'approved' &&
//           user?.primaryRole === 'student'
//         ) {
//           // Force refresh of auth/user data
//           useAuthStore.getState().loadUser();
//         }
//       } catch (error) {
//         console.error('Failed to fetch application status:', error);
//       } finally {
//         setLoadingStatus(false);
//       }
//     }
//   };

//   // Added: Handle approve application (Faculty)
//   // Update handleApproveApplication
//   const handleApproveApplication = async (userId: string) => {
//     try {
//       setProcessingApplication(userId);
//       const response = await facultyService.verifyOrganizer(userId, 'approved');

//       toast.success('Application approved successfully');

//       // The new token is for the STUDENT, not faculty
//       // Faculty doesn't need to update their token
//       fetchDashboardData(); // Just refresh dashboard
//     } catch (error: any) {
//       toast.error(error.message || 'Failed to approve application');
//     } finally {
//       setProcessingApplication(null);
//     }
//   };

//   // Added: Handle reject application (Faculty)
//   const handleRejectApplication = async (userId: string) => {
//     const feedback = prompt('Enter rejection reason (minimum 10 characters):');

//     if (!feedback || feedback.trim().length < 10) {
//       toast.error('Rejection reason must be at least 10 characters');
//       return;
//     }

//     try {
//       setProcessingApplication(userId);
//       await facultyService.verifyOrganizer(userId, 'rejected', feedback);
//       toast.success('Application rejected');
//       fetchDashboardData(); // Refresh dashboard
//     } catch (error: any) {
//       toast.error(error.message || 'Failed to reject application');
//     } finally {
//       setProcessingApplication(null);
//     }
//   };

//   // Add this handler for application success
//   const handleApplicationSuccess = () => {
//     checkApplicationStatus();
//     fetchDashboardData(); // Refresh dashboard data
//   };

//   const fetchDashboardData = async () => {
//     try {
//       setLoading(true);
//       setError(null);
//       const data = await dashboardService.getDashboardData();
//       setDashboardData(data);
//     } catch (err: any) {
//       console.error('Failed to fetch dashboard data:', err);
//       setError(err.message || 'Failed to load dashboard');
//       toast.error('Failed to load dashboard data');
//     } finally {
//       setLoading(false);
//     }
//   };

//   if (loading) {
//     return (
//       <div className='p-6 flex items-center justify-center min-h-[60vh]'>
//         <div className='text-center'>
//           <div className='h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto'></div>
//           <p className='mt-4 text-muted-foreground'>
//             Loading your dashboard...
//           </p>
//         </div>
//       </div>
//     );
//   }

//   if (error) {
//     return (
//       <div className='p-6'>
//         <div className='bg-red-50 border border-red-200 rounded-lg p-4 mb-6'>
//           <p className='text-red-700 font-medium'>{error}</p>
//           <Button onClick={fetchDashboardData} className='mt-2'>
//             Retry
//           </Button>
//         </div>
//       </div>
//     );
//   }

//   if (!dashboardData || !user) {
//     return null;
//   }

//   const {
//     stats,
//     activeTournaments,
//     myTeams,
//     availableTournaments,
//     organizerApplications = [], // Added with default
//   } = dashboardData;

//   const quickActions = dashboardService.getQuickActions(user.primaryRole);

//   // Map stats to stat cards
//   const statCards = [
//     {
//       label: 'TOURNAMENTS',
//       value: stats.tournamentsJoined,
//       icon: Trophy,
//       color: 'bg-amber-500',
//       change: '+0',
//     },
//     {
//       label: 'TEAMS',
//       value: stats.teamsCount,
//       icon: Users,
//       color: 'bg-blue-500',
//       change: '+0',
//     },
//     {
//       label: 'WIN RATE',
//       value: `${stats.winRate}%`,
//       icon: Zap,
//       color: 'bg-emerald-500',
//       change: stats.winRate > 50 ? '+5' : '-2',
//     },
//     {
//       label: 'RATING',
//       value: stats.rating || 1500,
//       icon: Flame,
//       color: 'bg-rose-500',
//       change: '+0',
//     },
//   ];

//   return (
//     <div className='p-6'>
//       {/* ========== HERO HEADER ========== */}
//       <div className='mb-10'>
//         <div className='flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8'>
//           <div>
//             <h1 className='text-4xl font-black mb-2'>
//               WELCOME,{' '}
//               <span className='text-primary'>
//                 {user.fullName.split(' ')[0]}
//               </span>
//               !
//             </h1>
//             <p className='text-lg text-muted-foreground uppercase tracking-wide'>
//               {user.primaryRole.toUpperCase()} DASHBOARD
//             </p>
//           </div>

//           {/* QUICK ACTION BUTTONS */}
//           <div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
//             {quickActions.map((action, index) => {
//               const Icon = getIconComponent(action.icon);

//               // Handle organizer application differently
//               if (action.label === 'Become Organizer') {
//                 return (
//                   <Button
//                     key={index}
//                     onClick={() => setShowApplicationModal(true)}
//                     className='neo-border px-4 py-3 font-black text-sm bg-amber-500 hover:bg-amber-600 text-white'
//                     disabled={
//                       applicationStatus?.application?.status === 'pending'
//                     }>
//                     <Icon size={16} className='mr-2' />
//                     {applicationStatus?.application?.status === 'pending'
//                       ? 'APPLICATION PENDING'
//                       : 'BECOME ORGANIZER'}
//                   </Button>
//                 );
//               }

//               // Handle faculty review applications button
//               if (action.label === 'Organizer Apps') {
//                 return (
//                   <Button
//                     key={index}
//                     onClick={() => {
//                       // Scroll to applications section
//                       document
//                         .getElementById('applications-section')
//                         ?.scrollIntoView({ behavior: 'smooth' });
//                     }}
//                     className='neo-border px-4 py-3 font-black text-sm bg-purple-500 hover:bg-purple-600 text-white'>
//                     <Icon size={16} className='mr-2' />
//                     REVIEW APPS
//                     {organizerApplications.length > 0 && (
//                       <Badge className='ml-2 bg-red-500'>
//                         {organizerApplications.length}
//                       </Badge>
//                     )}
//                   </Button>
//                 );
//               }

//               return (
//                 <Button
//                   key={index}
//                   asChild
//                   className='neo-border px-4 py-3 font-black text-sm'>
//                   <Link to={action.path}>
//                     <Icon size={16} className='mr-2' />
//                     {action.label.split(' ')[0]}
//                   </Link>
//                 </Button>
//               );
//             })}
//           </div>
//         </div>

//         {/* ========== USER STATS ========== */}
//         <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10'>
//           {statCards.map((stat, index) => (
//             <StatCard key={index} {...stat} />
//           ))}
//         </div>
//       </div>

//       {/* ========== FACULTY: PENDING ORGANIZER APPLICATIONS ========== */}
//       {user.primaryRole === 'faculty' && organizerApplications.length > 0 && (
//         <div id='applications-section' className='mb-10'>
//           <div className='flex items-center justify-between mb-8'>
//             <h2 className='text-2xl font-black uppercase tracking-wider'>
//               <span className='inline-block w-3 h-3 bg-purple-500 mr-3'></span>
//               PENDING ORGANIZER APPLICATIONS
//             </h2>
//             <Badge className='bg-purple-500 text-white px-3 py-1'>
//               {organizerApplications.length} PENDING
//             </Badge>
//           </div>

//           <div className='grid lg:grid-cols-2 gap-6'>
//             {organizerApplications
//               .slice(0, 4)
//               .map((application: OrganizerApplication) => (
//                 <Card
//                   key={application._id}
//                   className='border-l-4 border-l-purple-500'>
//                   <CardContent className='p-6'>
//                     <div className='flex justify-between items-start mb-4'>
//                       <div>
//                         <h3 className='text-xl font-bold'>
//                           {application.fullName}
//                         </h3>
//                         <div className='flex items-center gap-3 mt-2'>
//                           <Badge variant='secondary'>
//                             {application.department} • Year{' '}
//                             {application.yearOfStudy}
//                           </Badge>
//                           <Badge variant='outline'>
//                             {application.collegeId}
//                           </Badge>
//                         </div>
//                       </div>
//                       <Badge className='bg-amber-500'>
//                         <Clock className='h-3 w-3 mr-1' />
//                         PENDING
//                       </Badge>
//                     </div>

//                     <div className='space-y-4'>
//                       <div className='flex items-center gap-3 text-sm'>
//                         <Mail className='h-4 w-4 text-muted-foreground' />
//                         <span>{application.email}</span>
//                       </div>

//                       <div>
//                         <h4 className='font-semibold mb-2'>
//                           Application Reason:
//                         </h4>
//                         <p className='text-sm text-muted-foreground bg-gray-50 dark:bg-gray-800 p-3 rounded'>
//                           {application.organizerApplication.reason}
//                         </p>
//                       </div>

//                       <div className='flex items-center gap-2 text-sm text-muted-foreground'>
//                         <Calendar className='h-4 w-4' />
//                         Applied on{' '}
//                         {new Date(
//                           application.organizerApplication.appliedAt
//                         ).toLocaleDateString()}
//                       </div>
//                     </div>

//                     <div className='flex gap-3 mt-6 pt-6 border-t'>
//                       <Button
//                         onClick={() =>
//                           handleApproveApplication(application._id)
//                         }
//                         disabled={processingApplication === application._id}
//                         className='flex-1 bg-green-600 hover:bg-green-700'>
//                         {processingApplication === application._id ? (
//                           <Loader2 className='h-4 w-4 animate-spin mr-2' />
//                         ) : (
//                           <CheckCircle className='h-4 w-4 mr-2' />
//                         )}
//                         Approve
//                       </Button>
//                       <Button
//                         onClick={() => handleRejectApplication(application._id)}
//                         disabled={processingApplication === application._id}
//                         variant='destructive'
//                         className='flex-1'>
//                         {processingApplication === application._id ? (
//                           <Loader2 className='h-4 w-4 animate-spin mr-2' />
//                         ) : (
//                           <XCircle className='h-4 w-4 mr-2' />
//                         )}
//                         Reject
//                       </Button>
//                     </div>
//                   </CardContent>
//                 </Card>
//               ))}
//           </div>

//           {organizerApplications.length > 4 && (
//             <div className='mt-6 text-center'>
//               <Button variant='outline'>
//                 <Link to='/faculty/applications'>
//                   VIEW ALL APPLICATIONS ({organizerApplications.length})
//                 </Link>
//               </Button>
//             </div>
//           )}
//         </div>
//       )}

//       {/* ========== FACULTY: NO PENDING APPLICATIONS ========== */}
//       {user.primaryRole === 'faculty' && organizerApplications.length === 0 && (
//         <Card className='mb-10'>
//           <CardContent className='p-8 text-center'>
//             <CheckCircle className='h-12 w-12 text-green-500 mx-auto mb-4' />
//             <h3 className='text-xl font-bold mb-2'>No Pending Applications</h3>
//             <p className='text-muted-foreground mb-4'>
//               All organizer applications have been reviewed.
//             </p>
//             <Button variant='outline' onClick={fetchDashboardData}>
//               <RefreshCw className='h-4 w-4 mr-2' />
//               Refresh
//             </Button>
//           </CardContent>
//         </Card>
//       )}

//       {/* ========== ACTIVE TOURNAMENTS ========== */}
//       {activeTournaments.length > 0 && (
//         <div className='mb-10'>
//           <div className='flex items-center justify-between mb-8'>
//             <h2 className='text-2xl font-black uppercase tracking-wider'>
//               <span className='inline-block w-3 h-3 bg-primary mr-3'></span>
//               YOUR ACTIVE TOURNAMENTS
//             </h2>
//             <Button
//               variant='ghost'
//               asChild
//               className='font-black uppercase tracking-wider'>
//               <Link to='/tournaments'>
//                 VIEW ALL
//                 <ArrowRight size={16} className='ml-2' />
//               </Link>
//             </Button>
//           </div>

//           <div className='grid lg:grid-cols-3 gap-6'>
//             {activeTournaments.slice(0, 3).map(tournament => {
//               // Find user's team in this tournament
//               const userTeam = myTeams.find(team =>
//                 team.tournaments.some(t =>
//                   typeof t.tournament === 'object'
//                     ? t.tournament._id === tournament._id
//                     : t.tournament === tournament._id
//                 )
//               );

//               return (
//                 <TournamentCard
//                   key={tournament._id}
//                   tournament={tournament}
//                   userTeam={userTeam?.name}
//                 />
//               );
//             })}
//           </div>
//         </div>
//       )}

//       {/* ========== YOUR TEAMS ========== */}
//       {myTeams.length > 0 && (
//         <div className='mb-10'>
//           <div className='flex items-center justify-between mb-8'>
//             <h2 className='text-2xl font-black uppercase tracking-wider'>
//               <span className='inline-block w-3 h-3 bg-green-500 mr-3'></span>
//               YOUR TEAMS
//             </h2>
//             <Button
//               variant='ghost'
//               asChild
//               className='font-black uppercase tracking-wider'>
//               <Link to='/teams'>
//                 VIEW ALL
//                 <ArrowRight size={16} className='ml-2' />
//               </Link>
//             </Button>
//           </div>

//           <div className='grid md:grid-cols-2 lg:grid-cols-3 gap-6'>
//             {myTeams.slice(0, 3).map(team => (
//               <Card key={team._id} className='neo-card overflow-hidden'>
//                 <CardContent className='p-6'>
//                   <div className='flex items-center justify-between mb-4'>
//                     <div className='flex items-center gap-3'>
//                       <div className='p-2 neo-border bg-primary/10'>
//                         <Shield size={20} className='text-primary' />
//                       </div>
//                       <div>
//                         <h3 className='text-xl font-black'>{team.name}</h3>
//                         {team.tag && (
//                           <p className='text-sm text-muted-foreground font-semibold'>
//                             [{team.tag}]
//                           </p>
//                         )}
//                       </div>
//                     </div>
//                     <div
//                       className={cn(
//                         'px-3 py-1 text-xs font-black neo-border uppercase',
//                         team.status === 'active'
//                           ? 'bg-green-500'
//                           : 'bg-gray-500',
//                         'text-white'
//                       )}>
//                       {team.status.toUpperCase()}
//                     </div>
//                   </div>

//                   <div className='space-y-3'>
//                     <div className='flex items-center justify-between'>
//                       <span className='text-sm font-semibold'>Players</span>
//                       <span className='font-black'>
//                         {team.playerCount || team.players.length}
//                       </span>
//                     </div>
//                     <div className='flex items-center justify-between'>
//                       <span className='text-sm font-semibold'>Tournaments</span>
//                       <span className='font-black'>
//                         {team.currentTournaments?.length || 0}
//                       </span>
//                     </div>
//                     <div className='flex items-center justify-between'>
//                       <span className='text-sm font-semibold'>Win Rate</span>
//                       <span className='font-black'>
//                         {team.stats.totalMatches > 0
//                           ? Math.round(
//                               (team.stats.wins / team.stats.totalMatches) * 100
//                             )
//                           : 0}
//                         %
//                       </span>
//                     </div>
//                   </div>

//                   <Button className='w-full mt-6' asChild>
//                     <Link to={`/teams/${team._id}`}>VIEW TEAM</Link>
//                   </Button>
//                 </CardContent>
//               </Card>
//             ))}
//           </div>
//         </div>
//       )}

//       {/* ========== AVAILABLE TOURNAMENTS ========== */}
//       {availableTournaments.length > 0 && (
//         <div>
//           <div className='flex items-center justify-between mb-8'>
//             <h2 className='text-2xl font-black uppercase tracking-wider'>
//               <span className='inline-block w-3 h-3 bg-blue-500 mr-3'></span>
//               TOURNAMENTS TO JOIN
//             </h2>
//             <Button
//               variant='ghost'
//               asChild
//               className='font-black uppercase tracking-wider'>
//               <Link to='/tournaments'>
//                 VIEW ALL
//                 <ArrowRight size={16} className='ml-2' />
//               </Link>
//             </Button>
//           </div>

//           <div className='grid lg:grid-cols-3 gap-6'>
//             {availableTournaments.slice(0, 3).map(tournament => (
//               <TournamentCard
//                 key={tournament._id}
//                 tournament={tournament}
//                 showActions={tournament.status === 'registration_open'}
//               />
//             ))}
//           </div>
//         </div>
//       )}

//       {/* Application Status Banner */}
//       {applicationStatus?.application?.status && (
//         <div
//           className={`mt-6 mb-8 rounded-lg p-4 border ${
//             applicationStatus.application.status === 'pending'
//               ? 'bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800'
//               : applicationStatus.application.status === 'approved'
//               ? 'bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800'
//               : 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800'
//           }`}>
//           <div className='flex items-center gap-3'>
//             {applicationStatus.application.status === 'pending' ? (
//               <Clock className='h-5 w-5 text-amber-600 dark:text-amber-400' />
//             ) : applicationStatus.application.status === 'approved' ? (
//               <CheckCircle className='h-5 w-5 text-green-600 dark:text-green-400' />
//             ) : (
//               <XCircle className='h-5 w-5 text-red-600 dark:text-red-400' />
//             )}
//             <div className='flex-1'>
//               <h3 className='font-semibold'>
//                 {applicationStatus.application.status === 'pending'
//                   ? 'Organizer Application Under Review'
//                   : applicationStatus.application.status === 'approved'
//                   ? '🎉 Application Approved! You are now an Organizer'
//                   : 'Application Rejected'}
//               </h3>
//               <p className='text-sm mt-1'>
//                 {applicationStatus.application.status === 'pending' ? (
//                   <>
//                     Applied on{' '}
//                     {new Date(
//                       applicationStatus.application.appliedAt
//                     ).toLocaleDateString()}{' '}
//                     • Waiting for faculty approval. You'll be notified when a
//                     decision is made.
//                   </>
//                 ) : applicationStatus.application.status === 'approved' ? (
//                   <>
//                     Congratulations! Your application was approved on{' '}
//                     {new Date(
//                       applicationStatus.application.reviewedAt
//                     ).toLocaleDateString()}
//                     . You now have organizer privileges.
//                   </>
//                 ) : (
//                   <>
//                     Your application was reviewed on{' '}
//                     {new Date(
//                       applicationStatus.application.reviewedAt
//                     ).toLocaleDateString()}
//                     .
//                   </>
//                 )}
//               </p>

//               {/* Show feedback if rejected */}
//               {applicationStatus.application.status === 'rejected' &&
//                 applicationStatus.application.feedback && (
//                   <div className='mt-2 p-2 bg-white dark:bg-gray-800 rounded border'>
//                     <p className='text-sm font-medium'>Faculty Feedback:</p>
//                     <p className='text-sm text-muted-foreground mt-1'>
//                       {applicationStatus.application.feedback}
//                     </p>
//                   </div>
//                 )}

//               {/* Show reason if pending or approved */}
//               {(applicationStatus.application.status === 'pending' ||
//                 applicationStatus.application.status === 'approved') &&
//                 applicationStatus.application.reason && (
//                   <p className='text-xs mt-2'>
//                     <span className='font-medium'>Your reason:</span>{' '}
//                     {applicationStatus.application.reason}
//                   </p>
//                 )}
//             </div>
//             <Badge
//               variant='outline'
//               className={`ml-auto ${
//                 applicationStatus.application.status === 'pending'
//                   ? 'bg-amber-100 text-amber-800 border-amber-300'
//                   : applicationStatus.application.status === 'approved'
//                   ? 'bg-green-100 text-green-800 border-green-300'
//                   : 'bg-red-100 text-red-800 border-red-300'
//               }`}>
//               {applicationStatus.application.status.toUpperCase()}
//             </Badge>
//           </div>
//         </div>
//       )}
//       {/* Application Modal */}
//       <ApplicationModal
//         open={showApplicationModal}
//         onOpenChange={setShowApplicationModal}
//         onSuccess={handleApplicationSuccess}
//       />
//     </div>
//   );
// }

// // Helper function to get icon component
// function getIconComponent(iconName: string) {
//   const icons: Record<string, any> = {
//     Trophy,
//     Users,
//     Calendar,
//     Search,
//     Plus,
//     Award,
//     PlusCircle,
//     List,
//     CheckCircle,
//     Swords,
//     Shield,
//     Gamepad2,
//     Crown,
//     Zap,
//     Flame,
//     Target,
//     TrendingUp,
//     ArrowRight,
//     Mail, // Added
//     XCircle, // Added
//     RefreshCw, // Added
//     Loader2, // Added
//   };
//   return icons[iconName] || Trophy;
// }
