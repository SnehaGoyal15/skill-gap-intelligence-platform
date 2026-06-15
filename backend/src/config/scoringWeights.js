const scoringWeights = {
  profileCompleteness: 15,
  coreEligibility: 30,
  evidenceQuality: 25,
  compatibility: 20,
  trustRecency: 10,
}

export const scoringThresholds = {
  recentDays: 30,
  warmDays: 90,
  staleDays: 180,
}

export const levelImportance = {
  Beginner: 1,
  Intermediate: 1.5,
  Advanced: 2,
}

export const evidenceScores = {
  verified: 100,
  pending: 65,
  rejected: 25,
  none: 0,
}

export default scoringWeights
