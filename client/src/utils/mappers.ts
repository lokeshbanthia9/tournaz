import {
  type RegisterFormData,
  type RegisterBackendData,
  type Department,
} from '../types';

// Map frontend department names to backend enum values
export const mapDepartment = (frontendDept: string): Department => {
  const deptMapping: Record<string, Department> = {
    'Computer Science & Engineering': 'CSE',
    'Information Technology': 'IT',
    'Electronics & Communication': 'ECE',
    'Mechanical Engineering': 'ME',
    'Civil Engineering': 'CE',
    'Electrical Engineering': 'EEE',
    Biotechnology: 'Other',
    'Chemical Engineering': 'Other',
    Mathematics: 'Other',
    Physics: 'Other',
    Chemistry: 'Other',
    'Business Administration': 'Other',
    Economics: 'Other',
    Psychology: 'Other',
    'English Literature': 'Other',
    Other: 'Other',
  };

  return deptMapping[frontendDept] || 'Other';
};

// Prepare registration data for backend
export const prepareRegistrationData = (
  formData: RegisterFormData
): RegisterBackendData => {
  const role = formData.role === 'faculty' ? 'faculty' : 'student';
  const isFaculty = role === 'faculty';

  return {
    email: formData.email,
    password: formData.password,
    collegeId: formData.studentId.toUpperCase(),
    fullName: `${formData.firstName} ${formData.lastName}`.trim(),
    department: mapDepartment(formData.department),
    graduationYear: isFaculty ? undefined : parseInt(formData.graduationYear, 10),
    phoneNumber: formData.phone,
    primaryRole: role,
    role,
    facultyDepartment: isFaculty ? (formData.facultyDepartment || formData.department) : undefined,
    isProfileComplete: true,
  };
};

// Helper to format user display name
export const formatUserName = (user: {
  fullName: string;
  collegeId: string;
}): string => {
  return `${user.fullName} (${user.collegeId})`;
};

// Helper to check if user has specific role
export const hasRole = (
  user: { primaryRole: string; secondaryRoles?: string[] },
  role: string
): boolean => {
  return (
    user.primaryRole === role || (user.secondaryRoles || []).includes(role)
  );
};
