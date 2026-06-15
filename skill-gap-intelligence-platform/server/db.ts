import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'Student' | 'Mentor' | 'Placement Officer' | 'Admin';
  isEmailVerified: boolean;
  otp?: string;
  otpExpiresAt?: string;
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
  fileUrl: string; // PDF or image base64 or url
  fileName: string;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  verifiedBy?: string; // userId of mentor
  verifiedAt?: string;
  comment?: string;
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
  currentSkillsMatched: { skillName: string; studentLevel: string; requiredLevel: string; status: 'Met' | 'Below' }[];
  missingSkills: { skillName: string; requiredLevel: string }[];
  matchScore: number;
  recommendations: string[];
  timestamp: string;
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  deadline: string;
  tasks: { id: string; name: string; completed: boolean }[];
  completed: boolean;
}

export interface Roadmap {
  id: string;
  userId: string;
  gapAnalysisId: string;
  milestones: Milestone[];
  overallProgress: number; // percentage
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

export interface Config {
  id: string;
  key: string;
  value: string;
  updatedBy?: string;
}

export interface AIRequestLog {
  id: string;
  modelName: string;
  timestamp: string;
  confidence: number;
  wasFallbackUsed: boolean;
}

interface DatabaseSchema {
  users: User[];
  studentProfiles: StudentProfile[];
  skillEvidences: SkillEvidence[];
  careerRoles: CareerRole[];
  gapAnalyses: GapAnalysis[];
  roadmaps: Roadmap[];
  auditLogs: AuditLog[];
  configs: Config[];
  aiRequestLogs: AIRequestLog[];
}

const DB_FILE = path.join(process.cwd(), 'data', 'db.json');

// Ensure database directory exists
function ensureDbDir() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// Default Seed Data
const defaultDb: DatabaseSchema = {
  users: [
    {
      id: "admin-1",
      name: "SGIP Admin",
      email: "admin@sgip.com",
      // bcrypt hash for "admin123"
      passwordHash: "$2a$10$64GZ3pE28L7iOnb9a89j7.kGg9fCOx08M.iH4pAOm7681fI.64aCq",
      role: "Admin",
      isEmailVerified: true,
      status: "active"
    },
    {
      id: "mentor-1",
      name: "Dr. Alice Morgan",
      email: "mentor@sgip.com",
      // bcrypt hash for "mentor123"
      passwordHash: "$2a$10$WqZ7dJ4jK5fIeH2oO4o.6u7Wz7e7yMqyF8fIeP8xP6rQ3f3uE2gM2",
      role: "Mentor",
      isEmailVerified: true,
      status: "active"
    },
    {
      id: "student-1",
      name: "John Doe",
      email: "student@sgip.com",
      // bcrypt hash for "student123"
      passwordHash: "$2a$10$G0x/N2.tH7pE4y5uR7gD.Ou1R87dY6fT4m6/K9g1fIeP8gQ6fIeP2",
      role: "Student",
      isEmailVerified: true,
      status: "active"
    },
    {
      id: "placement-1",
      name: "Prof. Robert Smith",
      email: "placement@sgip.com",
      // bcrypt hash for "placement123"
      passwordHash: "$2a$10$I6fZ7dH8iKpIeJ2oO5o.4u8Wz8e8yNqyF9fIeQ9xQ7rR4f4uF3hN3",
      role: "Placement Officer",
      isEmailVerified: true,
      status: "active"
    }
  ],
  studentProfiles: [
    {
      id: "profile-1",
      userId: "student-1",
      enrollmentId: "ENR2026001",
      department: "Computer Science & Engineering",
      semester: "6th",
      skills: [
        { name: "React", proficiency: "Intermediate" },
        { name: "TypeScript", proficiency: "Beginner" }
      ],
      bio: "Aspiring Full Stack Developer looking to master web technologies and score an amazing internship.",
      status: "approved"
    }
  ],
  skillEvidences: [
    {
      id: "evidence-1",
      userId: "student-1",
      skillName: "React",
      proficiencyLevel: "Intermediate",
      evidenceType: "Project",
      description: "Developed a personal portfolio and a weather dashboard utilizing React hooks and state management.",
      fileUrl: "data:application/pdf;base64,JVBERi0xLjQKICAgIDEgMCBvYmoKICAgIDw8IC9UeXBlIC9DYXRhbG9nCiAgICAgICAvUGFnZXMgMiAwIFI... (Sample React Project Evidence File)",
      fileName: "react_weather_dashboard.pdf",
      verificationStatus: "verified",
      verifiedBy: "mentor-1",
      verifiedAt: "2026-06-14T10:00:00Z",
      comment: "Excellent work on the React hooks implementation! Solid project evidence."
    },
    {
      id: "evidence-2",
      userId: "student-1",
      skillName: "TypeScript",
      proficiencyLevel: "Beginner",
      evidenceType: "Certificate",
      description: "Completed freeCodeCamp TypeScript Fundamentals course.",
      fileUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      fileName: "typescript_certificate.png",
      verificationStatus: "pending"
    }
  ],
  careerRoles: [
    {
      id: "role-1",
      title: "Frontend React Developer",
      department: "Computer Science & Engineering",
      requiredSkills: [
        { skillName: "React", minLevel: "Intermediate" },
        { skillName: "TypeScript", minLevel: "Intermediate" },
        { skillName: "CSS & Tailwind", minLevel: "Intermediate" }
      ],
      description: "Build interactive, highly descriptive, and fully optimized user interfaces in React and TS."
    },
    {
      id: "role-2",
      title: "Fullstack Node Developer",
      department: "Computer Science & Engineering",
      requiredSkills: [
        { skillName: "React", minLevel: "Intermediate" },
        { skillName: "NodeJS & Express", minLevel: "Intermediate" },
        { skillName: "MongoDB", minLevel: "Intermediate" },
        { skillName: "TypeScript", minLevel: "Beginner" }
      ],
      description: "Build robust backends and integrate with responsive client interfaces."
    },
    {
      id: "role-3",
      title: "Data Analyst",
      department: "Information Technology",
      requiredSkills: [
        { skillName: "Python", minLevel: "Intermediate" },
        { skillName: "SQL Database", minLevel: "Intermediate" },
        { skillName: "Data Visualization", minLevel: "Intermediate" }
      ],
      description: "Gather, analyze, process, and present rich, interactive datasets using modern visual tools."
    }
  ],
  gapAnalyses: [],
  roadmaps: [],
  auditLogs: [
    {
      id: "log-1",
      userId: "admin-1",
      userName: "SGIP Admin",
      userEmail: "admin@sgip.com",
      action: "SYSTEM_INITIALIZED",
      entityType: "System",
      entityId: "system",
      changes: "Database bootstrapped with initial users and roles.",
      ipAddress: "127.0.0.1",
      userAgent: "Server Init",
      timestamp: "2026-06-15T00:00:00Z"
    }
  ],
  configs: [
    { id: "cfg-1", key: "SKILL_MATCH_WEIGHT", value: "70" },
    { id: "cfg-2", key: "LEVEL_MATCH_WEIGHT", value: "30" }
  ],
  aiRequestLogs: []
};

export class Db {
  private static data: DatabaseSchema | null = null;

  static load(): DatabaseSchema {
    if (this.data) return this.data;
    ensureDbDir();
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(defaultDb, null, 2), 'utf-8');
      this.data = JSON.parse(JSON.stringify(defaultDb));
    } else {
      try {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(fileContent);
      } catch (err) {
        console.error("Failed to read database file, resetting to default.", err);
        fs.writeFileSync(DB_FILE, JSON.stringify(defaultDb, null, 2), 'utf-8');
        this.data = JSON.parse(JSON.stringify(defaultDb));
      }
    }
    return this.data!;
  }

  static save() {
    if (!this.data) return;
    ensureDbDir();
    fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
  }

  // Generic Helpers
  static getUsers(): User[] { return this.load().users; }
  static getStudentProfiles(): StudentProfile[] { return this.load().studentProfiles; }
  static getSkillEvidences(): SkillEvidence[] { return this.load().skillEvidences; }
  static getCareerRoles(): CareerRole[] { return this.load().careerRoles; }
  static getGapAnalyses(): GapAnalysis[] { return this.load().gapAnalyses; }
  static getRoadmaps(): Roadmap[] { return this.load().roadmaps; }
  static getAuditLogs(): AuditLog[] { return this.load().auditLogs; }
  static getConfigs(): Config[] { return this.load().configs; }
  static getAiRequestLogs(): AIRequestLog[] { return this.load().aiRequestLogs; }

  static addUser(user: User) { this.load().users.push(user); this.save(); }
  static addStudentProfile(profile: StudentProfile) { this.load().studentProfiles.push(profile); this.save(); }
  static addSkillEvidence(evidence: SkillEvidence) { this.load().skillEvidences.push(evidence); this.save(); }
  static addCareerRole(role: CareerRole) { this.load().careerRoles.push(role); this.save(); }
  static addGapAnalysis(analysis: GapAnalysis) { this.load().gapAnalyses.push(analysis); this.save(); }
  static addRoadmap(roadmap: Roadmap) { this.load().roadmaps.push(roadmap); this.save(); }
  static addAuditLog(log: AuditLog) { this.load().auditLogs.unshift(log); this.save(); } // reverse chronological
  static addAiRequestLog(log: AIRequestLog) { this.load().aiRequestLogs.push(log); this.save(); }

  static updateUser(id: string, updates: Partial<User>) {
    const user = this.load().users.find(u => u.id === id);
    if (user) {
      Object.assign(user, updates);
      this.save();
    }
  }

  static updateStudentProfile(id: string, updates: Partial<StudentProfile>) {
    const profile = this.load().studentProfiles.find(p => p.id === id);
    if (profile) {
      Object.assign(profile, updates);
      this.save();
    }
  }

  static updateSkillEvidence(id: string, updates: Partial<SkillEvidence>) {
    const evidence = this.load().skillEvidences.find(e => e.id === id);
    if (evidence) {
      Object.assign(evidence, updates);
      this.save();
    }
  }

  static updateCareerRole(id: string, updates: Partial<CareerRole>) {
    const role = this.load().careerRoles.find(r => r.id === id);
    if (role) {
      Object.assign(role, updates);
      this.save();
    }
  }

  static deleteCareerRole(id: string) {
    const db = this.load();
    db.careerRoles = db.careerRoles.filter(r => r.id !== id);
    this.save();
  }

  static updateRoadmap(id: string, updates: Partial<Roadmap>) {
    const roadmap = this.load().roadmaps.find(r => r.id === id);
    if (roadmap) {
      Object.assign(roadmap, updates);
      this.save();
    }
  }

  static updateConfig(key: string, value: string, updatedBy?: string) {
    const db = this.load();
    let config = db.configs.find(c => c.key === key);
    if (config) {
      config.value = value;
      config.updatedBy = updatedBy;
    } else {
      db.configs.push({ id: `cfg-${crypto.randomUUID()}`, key, value, updatedBy });
    }
    this.save();
  }

  static getScoringWeights() {
    const db = this.load();
    const skillMatch = db.configs.find(c => c.key === "SKILL_MATCH_WEIGHT")?.value || "70";
    const levelMatch = db.configs.find(c => c.key === "LEVEL_MATCH_WEIGHT")?.value || "30";
    return {
      skillMatchWeight: parseFloat(skillMatch) / 100,
      levelMatchWeight: parseFloat(levelMatch) / 100
    };
  }
}
