import User from '../models/User.js'
import SkillEvidence from '../models/SkillEvidence.js'
import GapAnalysis from '../models/GapAnalysis.js'
import Roadmap from '../models/Roadmap.js'
import StudentProfile from '../models/StudentProfile.js'
import AuditLog from '../models/AuditLog.js'

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_BACK = 6

function normalizeRole(role) {
  return String(role ?? '').trim().toLowerCase()
}

function formatMonthKey(date) {
  const month = MONTH_LABELS[date.getMonth()]
  return `${month} ${date.getFullYear()}`
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function monthWindow(monthsBack = MONTHS_BACK) {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth() - (monthsBack - 1), 1)

  const months = []
  for (let index = 0; index < monthsBack; index += 1) {
    const date = new Date(start.getFullYear(), start.getMonth() + index, 1)
    months.push({
      key: formatMonthKey(date),
      start: date,
      end: new Date(date.getFullYear(), date.getMonth() + 1, 1),
    })
  }

  return months
}

function countByMonth(items, dateAccessor, months = monthWindow()) {
  return months.map((month) => {
    const count = items.filter((item) => {
      const value = dateAccessor(item)
      if (!value) {
        return false
      }

      const date = new Date(value)
      return date >= month.start && date < month.end
    }).length

    return {
      label: month.key,
      value: count,
    }
  })
}

function calculateEvidenceCoverage(skills = []) {
  if (!skills.length) {
    return 0
  }

  const covered = skills.filter((skill) => String(skill.fileUrl ?? '').trim().length > 0).length
  return Math.round((covered / skills.length) * 100)
}

function humanizeAction(action, entityType) {
  const mapping = {
    SKILL_CREATED: 'Skill added',
    SKILL_UPDATED: 'Skill updated',
    SKILL_DELETED: 'Skill deleted',
    SKILL_VERIFICATION_DECISION: 'Verification reviewed',
    GAP_ANALYSIS_RUN: 'Analysis run',
    GAP_ANALYSIS_SAVED: 'Analysis saved',
    ROADMAP_GENERATED: 'Roadmap generated',
    ROADMAP_UPDATED: 'Roadmap updated',
    ROADMAP_MILESTONE_UPDATED: 'Milestone updated',
    ROADMAP_TASK_UPDATED: 'Task updated',
    REPORT_EXPORTED: 'Report exported',
    PROFILE_CREATED: 'Profile created',
    PROFILE_UPDATED: 'Profile updated',
    PROFILE_SUBMITTED: 'Profile submitted',
    PROFILE_REVIEWED: 'Profile reviewed',
    USER_ROLE_CHANGED: 'User role changed',
    USER_DELETED: 'User deleted',
    FILE_DELETED: 'File deleted',
  }

  return mapping[action] ?? `${action.replace(/_/g, ' ').toLowerCase()}${entityType ? ` (${entityType})` : ''}`
}

function buildRecentActivityEntries(entries = []) {
  return entries.map((entry) => ({
    id: entry._id,
    label: humanizeAction(entry.action, entry.entityType),
    timestamp: entry.timestamp ?? entry.createdAt,
    details: entry.changes ?? null,
  }))
}

async function getLatestAnalysis(userId) {
  return GapAnalysis.findOne({ userId }).sort({ createdAt: -1 }).lean()
}

async function getRecentAnalyses(userId, limit = 3) {
  return GapAnalysis.find({ userId }).sort({ createdAt: -1 }).limit(limit).lean()
}

async function getStudentActivity(userId, limit = 5) {
  return AuditLog.find({
    userId,
    action: {
      $in: [
        'SKILL_CREATED',
        'SKILL_UPDATED',
        'GAP_ANALYSIS_RUN',
        'GAP_ANALYSIS_SAVED',
        'ROADMAP_GENERATED',
        'ROADMAP_UPDATED',
        'ROADMAP_MILESTONE_UPDATED',
        'ROADMAP_TASK_UPDATED',
        'PROFILE_CREATED',
        'PROFILE_UPDATED',
        'PROFILE_SUBMITTED',
      ],
    },
  })
    .sort({ timestamp: -1, createdAt: -1 })
    .limit(limit)
    .lean()
}

async function buildStudentDashboard(userId) {
  const [latestAnalysis, recentAnalyses, skills, pendingSkills, activity, profile, roadmap] = await Promise.all([
    getLatestAnalysis(userId),
    getRecentAnalyses(userId, 3),
    SkillEvidence.find({ userId }).lean(),
    SkillEvidence.countDocuments({ userId, verificationStatus: 'pending' }),
    getStudentActivity(userId, 5),
    StudentProfile.findOne({ userId }).lean(),
    Roadmap.findOne({ userId }).sort({ createdAt: -1 }).lean(),
  ])

  return {
    roleReadinessScore: latestAnalysis?.matchScore ?? 0,
    recentGapAnalyses: recentAnalyses.map((analysis) => ({
      id: analysis._id,
      title: analysis.roleTitle || 'Gap analysis',
      summary: `${analysis.currentSkillsMatched?.length ?? 0} matched / ${analysis.missingSkills?.length ?? 0} missing`,
      score: analysis.matchScore ?? 0,
      createdAt: analysis.calculatedAt ?? analysis.createdAt,
    })),
    pendingSkillVerificationsCount: pendingSkills,
    recentActivity: buildRecentActivityEntries(activity),
    evidenceCoveragePercentage: calculateEvidenceCoverage(skills),
    roadmapProgress: roadmap?.overallProgress ?? 0,
    profileStatus: profile?.status ?? 'draft',
    activeRoadmap: roadmap
      ? {
          id: roadmap._id,
          title: roadmap.milestones?.[0]?.title ?? 'Roadmap',
          progress: roadmap.overallProgress ?? 0,
        }
      : null,
  }
}

async function buildMentorDashboard(userId) {
  const [pendingVerifications, reviewedSkills, profiles] = await Promise.all([
    SkillEvidence.find({ verificationStatus: 'pending' }).populate('userId', 'name email role').sort({ createdAt: -1 }).lean(),
    SkillEvidence.find({ verifiedBy: { $ne: null } })
      .populate('userId', 'name email role')
      .populate('verifiedBy', 'name email role')
      .sort({ verifiedAt: -1, createdAt: -1 })
      .limit(5)
      .lean(),
    StudentProfile.find({ status: { $in: ['submitted', 'under_review'] } }).select('userId').lean(),
  ])

  const pendingCount = pendingVerifications.length
  const reviewedCount = await SkillEvidence.countDocuments({
    verificationStatus: { $in: ['verified', 'rejected'] },
  })
  const totalCount = await SkillEvidence.countDocuments({})
  const verificationCompletionRate = totalCount ? Math.round((reviewedCount / totalCount) * 100) : 0
  const assignedStudents = new Set([
    ...pendingVerifications.map((item) => String(item.userId?._id ?? item.userId)),
    ...profiles.map((profile) => String(profile.userId)),
  ])

  return {
    pendingSkillVerificationsCount: pendingCount,
    pendingSkillVerifications: pendingVerifications.slice(0, 10).map((item) => ({
      id: item._id,
      studentName: item.userId?.name ?? item.userId?.fullName ?? 'Student',
      studentEmail: item.userId?.email ?? '',
      skillName: item.skillName,
      proficiencyLevel: item.proficiencyLevel,
      fileUrl: item.fileUrl,
      submittedAt: item.createdAt,
      verificationStatus: item.verificationStatus,
    })),
    assignedStudentsCount: assignedStudents.size,
    recentReviews: reviewedSkills.map((item) => ({
      id: item._id,
      title: `${item.userId?.name ?? 'Student'} - ${item.skillName}`,
      summary: `${String(item.verificationStatus).toUpperCase()}${item.verificationComment ? `: ${item.verificationComment}` : ''}`,
      reviewedAt: item.verifiedAt ?? item.updatedAt ?? item.createdAt,
      studentName: item.userId?.name ?? 'Student',
      skillName: item.skillName,
      status: item.verificationStatus,
    })),
    verificationCompletionRate,
  }
}

function countProfilesByDepartment(profiles) {
  const buckets = profiles.reduce((acc, profile) => {
    const department = String(profile.department ?? 'Unknown').trim() || 'Unknown'
    acc[department] = acc[department] ?? { total: 0, placed: 0 }
    acc[department].total += 1
    if (['approved', 'completed'].includes(String(profile.status ?? '').toLowerCase())) {
      acc[department].placed += 1
    }
    return acc
  }, {})

  return Object.entries(buckets).map(([department, counts]) => ({
    department,
    placementRate: counts.total ? Math.round((counts.placed / counts.total) * 100) : 0,
    placed: counts.placed,
    total: counts.total,
  }))
}

async function buildPlacementDashboard() {
  const [profiles, analyses, roadmaps] = await Promise.all([
    StudentProfile.find({}).lean(),
    GapAnalysis.find({}).sort({ createdAt: -1 }).lean(),
    Roadmap.find({}).lean(),
  ])

  const placedStudents = profiles.filter((profile) => ['approved', 'completed'].includes(String(profile.status ?? '').toLowerCase())).length
  const internshipCount = roadmaps.filter((roadmap) => Number(roadmap.overallProgress ?? 0) >= 75).length
  const offerCount = analyses.filter((analysis) => Number(analysis.matchScore ?? 0) >= 80).length
  const monthlyChart = countByMonth(
    profiles.filter((profile) => ['approved', 'completed'].includes(String(profile.status ?? '').toLowerCase())),
    (profile) => profile.reviewedAt ?? profile.completedAt ?? profile.updatedAt ?? profile.createdAt,
    monthWindow(),
  )

  return {
    placementStatistics: [
      {
        label: 'Placed students',
        value: placedStudents,
        description: 'Profiles approved or completed in the current dataset.',
      },
      {
        label: 'Internships',
        value: internshipCount,
        description: 'Roadmaps at 75% progress or above.',
      },
      {
        label: 'Offers',
        value: offerCount,
        description: 'Gap analyses at 80% match score or above.',
      },
    ],
    studentProgressChart: monthlyChart,
    departmentPlacementRates: countProfilesByDepartment(profiles),
    exportSummary: {
      totalProfiles: profiles.length,
      totalRoadmaps: roadmaps.length,
      totalAnalyses: analyses.length,
    },
  }
}

async function buildAdminDashboard() {
  const [users, skills, analyses, roadmaps, auditLogs] = await Promise.all([
    User.find({}).lean(),
    SkillEvidence.find({}).lean(),
    GapAnalysis.find({}).sort({ createdAt: -1 }).lean(),
    Roadmap.find({}).lean(),
    AuditLog.find({}).sort({ timestamp: -1, createdAt: -1 }).limit(200).lean(),
  ])

  const userGrowthChart = countByMonth(users, (user) => user.createdAt, monthWindow())
  const heatmap = Array.from({ length: 7 }, (_, dayIndex) => {
    const hours = Array.from({ length: 24 }, (_, hour) => {
      const count = auditLogs.filter((entry) => {
        const date = new Date(entry.timestamp ?? entry.createdAt)
        return date.getDay() === dayIndex && date.getHours() === hour
      }).length

      return { hour, count }
    })

    return {
      day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayIndex],
      hours,
    }
  })

  return {
    systemStats: [
      { label: 'Total users', value: users.length, description: 'All registered platform accounts.' },
      { label: 'Skills', value: skills.length, description: 'Skill evidence records submitted.' },
      { label: 'Analyses', value: analyses.length, description: 'Gap analyses created by students.' },
      { label: 'Roadmaps', value: roadmaps.length, description: 'Generated learning roadmaps.' },
    ],
    userGrowthChart,
    activityHeatmap: heatmap,
    quickAdminActions: [
      { label: 'Add User', action: 'open-users' },
      { label: 'Manage Skills', action: 'open-skills' },
      { label: 'Review Analyses', action: 'open-analyses' },
      { label: 'View Audit Log', action: 'open-audit' },
    ],
  }
}

export async function buildDashboardForRole(role, userId) {
  switch (normalizeRole(role)) {
    case 'mentor':
      return buildMentorDashboard(userId)
    case 'placementofficer':
    case 'placement_officer':
      return buildPlacementDashboard(userId)
    case 'admin':
      return buildAdminDashboard(userId)
    case 'student':
    default:
      return buildStudentDashboard(userId)
  }
}

export async function buildDashboardSummary(role, userId) {
  const data = await buildDashboardForRole(role, userId)
  return { role: normalizeRole(role), data }
}
