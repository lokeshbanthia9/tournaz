// ===================== USER TYPES =====================
export type UserRole =
  | 'student'
  | 'team_captain'
  | 'organizer'
  | 'faculty'
  | 'admin';
export type SecondaryRole = 'team_captain' | 'score_reporter' | 'co_organizer';
export type Department = 'CSE' | 'ECE' | 'ME' | 'CE' | 'EEE' | 'IT' | 'Other';

export interface TeamMembership {
  team: string | Team;
  role: 'captain' | 'co_captain' | 'player' | 'manager';
  joinedAt: Date;
}

export interface OrganizerApplication {
  appliedAt: Date | null;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | null;
  reason?: string;
  reviewedBy?: string | User;
  reviewedAt?: Date | null;
  feedback?: string;
}

export interface AdminNote {
  content: string;
  addedBy: string | User;
  addedAt: Date;
}

export interface User {
  _id: string;
  email: string;
  password?: string;
  collegeId: string;
  fullName: string;
  profilePicture?: string;
  department: Department;
  graduationYear?: number;
  phoneNumber?: string;
  primaryRole: UserRole;
  secondaryRoles?: SecondaryRole[];
  organizerApplication?: OrganizerApplication;
  clubAssociation?: string;
  facultyDepartment?: string;
  isVerifiedOrganizer?: boolean;
  approvedBy?: string | User;
  teams?: TeamMembership[];
  isAvailableForSoloMatch?: boolean;
  isEmailVerified?: boolean;
  emailVerificationToken?: string;
  emailVerificationExpires?: Date;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  isActive?: boolean;
  isProfileComplete?: boolean;
  lastLogin?: Date;
  loginCount?: number;
  totalMatchesPlayed?: number;
  matchesWon?: number;
  notes?: AdminNote[];
  warnings?: number;
  restrictedUntil?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// ===================== TOURNAMENT TYPES =====================
export type TournamentType =
  | 'single-elimination'
  | 'double-elimination'
  | 'round-robin'
  | 'swiss';
export type TournamentStatus =
  | 'draft'
  | 'pending_approval'
  | 'registration_open'
  | 'registration_closed'
  | 'ongoing'
  | 'completed'
  | 'cancelled'
  | 'rejected';
export type RegistrationType = 'team' | 'solo' | 'hybrid';
export type TeamRegistrationStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'withdrawn';

export interface TournamentPlayer {
  user: string | User;
  checkedIn: boolean;
}

export interface RegisteredTeam {
  _id: string;
  team: string | Team;
  captain: string | User;
  registeredAt: Date;
  status: TeamRegistrationStatus;
  seed?: number | null;
  players: TournamentPlayer[];
  rejectionReason?: string;
}

export interface SoloPlayer {
  player: string | User;
  registeredAt: Date;
  matched: boolean;
}

export interface TournamentRound {
  roundNumber: number;
  matches: string[]; // Match IDs
  completed: boolean;
}

export interface TournamentApprovalStatus {
  approved: boolean;
  approvedBy?: string | User;
  approvedAt?: Date;
  rejectionReason?: string;
}

export interface BracketParticipant {
  id: string;
  name: string;
  type: 'team' | 'solo';
}

export type WinType = 'normal' | 'forfeit' | 'walkover' | 'disqualification';

export interface BracketMatch {
  matchId: string;
  participants: (BracketParticipant | null)[];
  winner: BracketParticipant | null;
  nextMatchId: string | null;
  scores?: [number | null, number | null];
  winType?: WinType | null;
}

export interface BracketData {
  rounds: BracketMatch[][];
}

export interface DEBracketRound {
  name: string;
  matches: BracketMatch[];
}

export interface DEBracketData {
  type: 'double-elimination';
  winnersBracket: DEBracketRound[];
  losersBracket: DEBracketRound[];
  grandFinals: DEBracketRound[];
}

export interface Tournament {
  _id: string;
  name: string;
  description: string;
  game: string;
  tournamentType: TournamentType;
  registrationStart?: Date;
  registrationEnd: Date;
  startDate: Date;
  endDate?: Date;
  status: TournamentStatus;
  approvalStatus: TournamentApprovalStatus;
  organizer: string | User;
  requiresFacultyApproval: boolean;
  registrationType: RegistrationType;
  maxTeams: number;
  minPlayers: number;
  substitutes: number;
  registeredTeams: RegisteredTeam[];
  soloPlayers: SoloPlayer[];
  bracketGenerated: boolean;
  bracketStarted?: boolean;
  bracket?: BracketData | DEBracketData;
  rounds: TournamentRound[];
  winner?: {
    team: string | Team;
    declaredAt: Date;
  };
  department: string;
  yearRestriction?: {
    enabled: boolean;
    allowedYears: number[];
  };
  createdAt: Date;
  updatedAt: Date;

  // Virtual properties (computed on backend)
  isRegistrationOpen?: boolean;
  canRegister?: boolean;
  approvedTeamCount?: number;
  soloCount?: number;
  totalParticipants?: number;
  isFull?: boolean;
  needsApproval?: boolean;
}

// ===================== TEAM TYPES =====================
export interface TeamPlayer {
  user: string | User;
  joinedAt: Date;
  isActive: boolean;
}

export interface TeamTournament {
  tournament: string | Tournament;
  registeredAt: Date;
  status: 'registered' | 'approved' | 'disqualified' | 'withdrawn';
  finalPosition?: number;
}

export interface TeamStats {
  wins: number;
  losses: number;
  draws: number;
  totalMatches: number;
}

export interface TeamSettings {
  joinRequest: boolean;
  public: boolean;
}

export interface JoinRequest {
  _id: string;
  user: string | User;
  requestedAt: Date;
  status: 'pending' | 'approved' | 'rejected';
  message?: string;
}

export interface TeamInvitation {
  _id: string;
  user: string | User;
  invitedAt: Date;
  invitedBy: string | User;
  status: 'pending' | 'accepted' | 'declined';
}

export interface MyInvitation {
  teamId: string;
  teamName: string;
  teamTag?: string;
  game: string;
  captain: string | User;
  invitedAt: Date;
  invitedBy: string | User;
  playerCount: number;
}

export interface Team {
  _id: string;
  teamType: 'regular' | 'bulk';
  name: string;
  tag?: string;
  game: string;
  description?: string;
  status: 'active' | 'inactive' | 'disbanded';
  captain: string | User;
  players: TeamPlayer[];
  tournaments: TeamTournament[];
  joinRequests?: JoinRequest[];
  invitations?: TeamInvitation[];
  stats: TeamStats;
  avatar?: string;
  settings: TeamSettings;
  college?: string;
  department: string;
  createdAt: Date;
  updatedAt: Date;

  // Virtual properties
  activePlayers?: TeamPlayer[];
  playerCount?: number;
  currentTournaments?: TeamTournament[];
}

// ===================== DASHBOARD & STATS TYPES =====================
export interface DashboardStats {
  tournamentsJoined: number;
  tournamentsWon: number;
  teamsCount: number;
  matchesPlayed: number;
  winRate: number;
  rating?: number;
}

export interface DashboardData {
  stats: DashboardStats;
  user: User;
  activeTournaments: Tournament[];
  myTeams: Team[];
  availableTournaments: Tournament[];
  pendingApprovals?: Tournament[]; // For faculty
  organizerApplications?: OrganizerApplication[]; // For faculty
  myTournaments?: Tournament[]; // For organizers
}

export interface OrganizerApplication {
  _id: string;
  fullName: string;
  email: string;
  collegeId: string;
  department: string;
  graduationYear?: number;
  organizerApplication: {
    appliedAt: string;
    status: 'pending' | 'approved' | 'rejected';
    reason: string;
    reviewedBy?: string;
    reviewedAt?: string;
    feedback?: string;
  };
}

// ===================== API RESPONSE TYPES =====================
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  errors?: Record<string, string[]>;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  data: {
    token: string;
    user: User;
  };
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ===================== FORM & INPUT TYPES =====================
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterFormData {
  firstName: string;
  lastName: string;
  email: string;
  studentId: string;
  department: string;
  graduationYear: string;
  phone: string;
  password: string;
  confirmPassword: string;
  role?: 'student' | 'faculty';
  facultyDepartment?: string;
}

export interface RegisterBackendData {
  email: string;
  password: string;
  collegeId: string;
  fullName: string;
  department: Department;
  graduationYear?: number;
  phoneNumber: string;
  primaryRole: UserRole;
  isProfileComplete: boolean;
  role?: 'student' | 'faculty';
  facultyDepartment?: string;
}

// ===================== TOURNAMENT REGISTRATION TYPES =====================
export interface TournamentRegistration {
  tournamentId: string;
  teamId?: string;
  isSolo: boolean;
  status: TeamRegistrationStatus;
  registeredAt: Date;
}

// ===================== ORGANIZER APPLICATION TYPES =====================
export interface OrganizerApplicationFormData {
  reason: string;
  experience?: string;
  proposedTournaments?: string;
}

// ===================== FACULTY APPROVAL TYPES =====================
export interface TournamentApprovalAction {
  tournamentId: string;
  approve: boolean;
  rejectionReason?: string;
}

export interface OrganizerVerificationAction {
  userId: string;
  verify: boolean;
  feedback?: string;
}
