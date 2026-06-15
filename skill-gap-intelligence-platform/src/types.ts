export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Student' | 'Mentor' | 'Placement Officer' | 'Admin';
  isEmailVerified: boolean;
  status: 'active' | 'suspended';
}

export interface StudentProfile {
  id: string;
  userId: string;
  enrollmentId: string;
  department: string;
  semester: string;
  skills: { name: string; proficiency: 'Beginner' | 'Intermediate' | 'Advanced' }[];
  bio: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
}

export interface SkillEvidence {
  id: string;
  userId: string;
  skillName: string;
  proficiencyLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  evidenceType: 'Certificate' | 'Project' | 'Internship';
  description: string;
  fileUrl: string;
  fileName: string;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  verifiedBy?: string;
  verifiedAt?: string;
  comment?: string;
  studentName?: string;
  studentEmail?: string;
}

export interface CareerRole {
  id: string;
  title: string;
  department: string;
  requiredSkills: { skillName: string; minLevel: 'Beginner' | 'Intermediate' | 'Advanced' }[];
  description: string;
}

export interface GapAnalysis {
  id: string;
  userId: string;
  roleId: string;
  roleTitle?: string;
  currentSkillsMatched: { skillName: string; studentLevel: string; requiredLevel: string; status: 'Met' | 'Below' }[];
  missingSkills: { skillName: string; requiredLevel: string }[];
  matchScore: number;
  recommendations: string[];
  timestamp: string;
}

export interface Task {
  id: string;
  name: string;
  completed: boolean;
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  deadline: string;
  tasks: Task[];
  completed: boolean;
}

export interface Roadmap {
  id: string;
  userId: string;
  gapAnalysisId: string;
  milestones: Milestone[];
  overallProgress: number;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  changes: string;
  ipAddress: string;
  userAgent: string;
  timestamp: string;
}

export interface ConfigWeights {
  skillMatchPercent: number;
  levelMatchPercent: number;
}
