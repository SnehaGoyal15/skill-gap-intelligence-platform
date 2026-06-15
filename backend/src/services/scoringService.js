import defaultScoringWeights, { evidenceScores, levelImportance, scoringThresholds } from '../config/scoringWeights.js'

const LEVEL_RANK = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
}

const PROFILE_FIELDS = ['enrollmentId', 'department', 'semester', 'bio']

function normalizeText(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[^a-z0-9]/g, '')
}

function normalizeLevel(level) {
  const value = String(level ?? '').trim()
  return LEVEL_RANK[value] ? value : 'Beginner'
}

function rankOf(level) {
  return LEVEL_RANK[normalizeLevel(level)] ?? 0
}

function round(value) {
  return Math.round(Number(value) || 0)
}

function roundToTwo(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

function daysBetween(dateValue) {
  if (!dateValue) {
    return null
  }

  const parsedDate = new Date(dateValue)
  if (Number.isNaN(parsedDate.getTime())) {
    return null
  }

  return Math.max(0, Math.floor((Date.now() - parsedDate.getTime()) / (1000 * 60 * 60 * 24)))
}

function getRecencyScore(dateValue) {
  const days = daysBetween(dateValue)

  if (days === null) {
    return 0
  }

  if (days <= scoringThresholds.recentDays) {
    return 100
  }

  if (days <= scoringThresholds.warmDays) {
    return 80
  }

  if (days <= scoringThresholds.staleDays) {
    return 55
  }

  return 30
}

function getPriority(requiredLevel, hasEvidence) {
  if (!hasEvidence) {
    return 'high'
  }

  if (requiredLevel === 'Advanced') {
    return 'high'
  }

  if (requiredLevel === 'Intermediate') {
    return 'medium'
  }

  return 'low'
}

function getEvidenceScore(status) {
  return evidenceScores[String(status ?? '').trim().toLowerCase()] ?? evidenceScores.none
}

function getStatusRank(status) {
  switch (String(status ?? '').trim().toLowerCase()) {
    case 'verified':
      return 3
    case 'pending':
      return 2
    case 'rejected':
      return 1
    default:
      return 0
  }
}

function pickBestEvidence(records = []) {
  return records
    .slice()
    .sort((left, right) => {
      const statusDelta = getStatusRank(right.verificationStatus) - getStatusRank(left.verificationStatus)
      if (statusDelta !== 0) {
        return statusDelta
      }

      const rankDelta = rankOf(right.proficiencyLevel) - rankOf(left.proficiencyLevel)
      if (rankDelta !== 0) {
        return rankDelta
      }

      const leftDate = new Date(left.verifiedAt ?? left.updatedAt ?? left.createdAt ?? 0).getTime()
      const rightDate = new Date(right.verifiedAt ?? right.updatedAt ?? right.createdAt ?? 0).getTime()
      return rightDate - leftDate
    })[0] ?? null
}

function normalizeRequirement(requirement) {
  if (!requirement) {
    return null
  }

  const skillName = String(requirement.skillName ?? requirement.name ?? '').trim()
  const minLevel = normalizeLevel(requirement.minLevel ?? requirement.minimumLevel ?? 'Beginner')

  if (!skillName) {
    return null
  }

  return {
    skillName,
    minLevel,
    required: requirement.required !== false,
  }
}

function normalizeWeights(weights = defaultScoringWeights) {
  return {
    profileCompleteness: Number(weights.profileCompleteness ?? defaultScoringWeights.profileCompleteness),
    coreEligibility: Number(weights.coreEligibility ?? defaultScoringWeights.coreEligibility),
    evidenceQuality: Number(weights.evidenceQuality ?? defaultScoringWeights.evidenceQuality),
    compatibility: Number(weights.compatibility ?? defaultScoringWeights.compatibility),
    trustRecency: Number(weights.trustRecency ?? defaultScoringWeights.trustRecency),
  }
}

function buildRecommendations({
  profileCompletenessScore,
  coreEligibilityScore,
  evidenceQualityScore,
  compatibilityScore,
  trustRecencyScore,
  missingSkills,
}) {
  const recommendations = []

  if (profileCompletenessScore < 100) {
    recommendations.push('Complete your student profile fields: enrollment ID, department, semester, and bio.')
  }

  if (coreEligibilityScore < 100) {
    recommendations.push(
      `Add evidence for the mandatory skills you are missing, starting with ${missingSkills[0]?.skill ?? 'the highest priority skill'}.`,
    )
  }

  if (evidenceQualityScore < 70) {
    recommendations.push('Replace pending or rejected evidence with verified artifacts where possible.')
  }

  if (compatibilityScore < 70) {
    recommendations.push('Target the minimum required proficiency level for each missing or under-level skill.')
  }

  if (trustRecencyScore < 70) {
    recommendations.push('Refresh older evidence so reviewers can see recent, trusted proof of progress.')
  }

  missingSkills.slice(0, 3).forEach((skill) => {
    recommendations.push(`Focus on ${skill.skill} next. Priority: ${skill.priority}.`)
  })

  if (!recommendations.length) {
    recommendations.push('Your profile is strong. Keep maintaining verified evidence and revisit the role as you grow.')
  }

  return recommendations
}

export function calculateMatchScore(userSkills = [], roleRequirements = [], profile = null, weights = defaultScoringWeights) {
  const scoringWeights = normalizeWeights(weights)
  const normalizedRequirements = roleRequirements.map(normalizeRequirement).filter(Boolean)
  const normalizedSkills = userSkills
    .filter((skill) => skill && String(skill.skillName ?? skill.name ?? '').trim())
    .map((skill) => ({
      ...skill,
      normalizedName: normalizeText(skill.skillName ?? skill.name ?? ''),
      proficiencyLevel: normalizeLevel(skill.proficiencyLevel),
      rank: rankOf(skill.proficiencyLevel),
    }))

  const profilePresence = PROFILE_FIELDS.map((field) => {
    const present = String(profile?.[field] ?? '').trim().length > 0
    return { field, present }
  })
  const profileCompletenessScore = round(
    (profilePresence.filter((entry) => entry.present).length / Math.max(PROFILE_FIELDS.length, 1)) * 100,
  )

  const totalImportance = normalizedRequirements.reduce(
    (sum, requirement) => sum + (levelImportance[requirement.minLevel] ?? 1),
    0,
  )

  const rows = normalizedRequirements.map((requirement) => {
    const matchedRecords = normalizedSkills.filter(
      (skill) => skill.normalizedName === normalizeText(requirement.skillName),
    )
    const bestEvidence = pickBestEvidence(matchedRecords)
    const yourLevel = bestEvidence?.proficiencyLevel ?? 'Beginner'
    const yourRank = rankOf(yourLevel)
    const requiredRank = rankOf(requirement.minLevel)
    const levelGap = Math.max(0, requiredRank - yourRank)
    const status = bestEvidence?.verificationStatus ?? 'none'
    const evidenceScore = getEvidenceScore(status)
    const compatibilityScore = bestEvidence ? (yourRank >= requiredRank ? 100 : yourRank === requiredRank - 1 ? 70 : 35) : 0
    const trustScore = bestEvidence
      ? roundToTwo((getStatusRank(status) / 3) * 60 + (getRecencyScore(bestEvidence.verifiedAt ?? bestEvidence.updatedAt ?? bestEvidence.createdAt) / 100) * 40)
      : 0
    const requirementWeight = totalImportance
      ? roundToTwo(((levelImportance[requirement.minLevel] ?? 1) / totalImportance) * 100)
      : roundToTwo(100 / Math.max(normalizedRequirements.length, 1))

    return {
      requirement,
      bestEvidence,
      yourLevel,
      requiredLevel: requirement.minLevel,
      levelGap,
      evidenceScore,
      compatibilityScore,
      trustScore,
      requirementWeight,
      evidenceAgeDays: bestEvidence ? daysBetween(bestEvidence.verifiedAt ?? bestEvidence.updatedAt ?? bestEvidence.createdAt) : null,
    }
  })

  const matchedRows = rows.filter((row) => Boolean(row.bestEvidence))

  const currentSkillsMatched = matchedRows.map((row) => ({
    skill: row.requirement.skillName,
    yourLevel: row.yourLevel,
    requiredLevel: row.requiredLevel,
    weight: row.requirementWeight,
    verificationStatus: row.bestEvidence.verificationStatus ?? 'none',
    evidenceAgeDays: row.evidenceAgeDays,
  }))

  const missingSkills = rows
    .filter((row) => !row.bestEvidence)
    .map((row) => ({
      skill: row.requirement.skillName,
      requiredLevel: row.requiredLevel,
      required: true,
      priority: getPriority(row.requiredLevel, false),
    }))

  const skillGaps = rows.map((row) => ({
    skill: row.requirement.skillName,
    requiredLevel: row.requiredLevel,
    yourLevel: row.yourLevel,
    required: true,
    matched: Boolean(row.bestEvidence),
    verificationStatus: row.bestEvidence?.verificationStatus ?? 'none',
    evidenceAgeDays: row.evidenceAgeDays,
    weight: row.requirementWeight,
    coreEligibilityScore: row.bestEvidence ? 100 : 0,
    evidenceQualityScore: row.evidenceScore,
    compatibilityScore: row.compatibilityScore,
    trustRecencyScore: row.trustScore,
    gap: row.bestEvidence
      ? row.levelGap <= 0
        ? 'No gap'
        : row.levelGap === 1
          ? 'Beginner'
          : row.levelGap === 2
            ? 'Intermediate'
            : 'Advanced'
      : 'Missing',
  }))

  const coreEligibilityScore = round(
    (rows.filter((row) => Boolean(row.bestEvidence)).length / Math.max(rows.length, 1)) * 100,
  )
  const evidenceQualityScore = round(
    rows.reduce((sum, row) => sum + row.evidenceScore, 0) / Math.max(rows.length, 1),
  )
  const compatibilityScore = round(
    rows.reduce((sum, row) => sum + row.compatibilityScore, 0) / Math.max(rows.length, 1),
  )
  const trustRecencyScore = round(
    rows.reduce((sum, row) => sum + row.trustScore, 0) / Math.max(rows.length, 1),
  )

  const weightedScore =
    profileCompletenessScore * (scoringWeights.profileCompleteness / 100) +
    coreEligibilityScore * (scoringWeights.coreEligibility / 100) +
    evidenceQualityScore * (scoringWeights.evidenceQuality / 100) +
    compatibilityScore * (scoringWeights.compatibility / 100) +
    trustRecencyScore * (scoringWeights.trustRecency / 100)

  const matchScore = Math.max(0, Math.min(100, round(weightedScore)))

  const componentScores = [
    {
      key: 'profileCompleteness',
      label: 'Profile completeness',
      weight: scoringWeights.profileCompleteness,
      score: profileCompletenessScore,
      weightedScore: roundToTwo(profileCompletenessScore * (scoringWeights.profileCompleteness / 100)),
      details: profilePresence,
    },
    {
      key: 'coreEligibility',
      label: 'Core eligibility',
      weight: scoringWeights.coreEligibility,
      score: coreEligibilityScore,
      weightedScore: roundToTwo(coreEligibilityScore * (scoringWeights.coreEligibility / 100)),
      details: rows.map((row) => ({
        skill: row.requirement.skillName,
        present: Boolean(row.bestEvidence),
      })),
    },
    {
      key: 'evidenceQuality',
      label: 'Evidence quality',
      weight: scoringWeights.evidenceQuality,
      score: evidenceQualityScore,
      weightedScore: roundToTwo(evidenceQualityScore * (scoringWeights.evidenceQuality / 100)),
      details: rows.map((row) => ({
        skill: row.requirement.skillName,
        score: row.evidenceScore,
        status: row.bestEvidence?.verificationStatus ?? 'none',
      })),
    },
    {
      key: 'compatibility',
      label: 'Compatibility',
      weight: scoringWeights.compatibility,
      score: compatibilityScore,
      weightedScore: roundToTwo(compatibilityScore * (scoringWeights.compatibility / 100)),
      details: rows.map((row) => ({
        skill: row.requirement.skillName,
        score: row.compatibilityScore,
        yourLevel: row.yourLevel,
        requiredLevel: row.requiredLevel,
      })),
    },
    {
      key: 'trustRecency',
      label: 'Trust and recency',
      weight: scoringWeights.trustRecency,
      score: trustRecencyScore,
      weightedScore: roundToTwo(trustRecencyScore * (scoringWeights.trustRecency / 100)),
      details: rows.map((row) => ({
        skill: row.requirement.skillName,
        score: row.trustScore,
        evidenceAgeDays: row.evidenceAgeDays,
        status: row.bestEvidence?.verificationStatus ?? 'none',
      })),
    },
  ]

  return {
    matchScore,
    componentScores,
    currentSkillsMatched,
    missingSkills,
    skillGaps,
    recommendations: buildRecommendations({
      profileCompletenessScore,
      coreEligibilityScore,
      evidenceQualityScore,
      compatibilityScore,
      trustRecencyScore,
      missingSkills,
    }),
    scoreWeights: scoringWeights,
    profileSnapshot: {
      enrollmentId: String(profile?.enrollmentId ?? '').trim(),
      department: String(profile?.department ?? '').trim(),
      semester: String(profile?.semester ?? '').trim(),
      bio: String(profile?.bio ?? '').trim(),
    },
    calculatedAt: new Date().toISOString(),
  }
}

export function getDefaultScoringWeights() {
  return { ...defaultScoringWeights }
}
