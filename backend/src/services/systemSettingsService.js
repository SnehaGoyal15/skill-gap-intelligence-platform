import SystemSetting from '../models/SystemSetting.js'

const DEFAULT_SCORING_WEIGHTS = {
  profileCompleteness: 15,
  coreEligibility: 30,
  evidenceQuality: 25,
  compatibility: 20,
  trustRecency: 10,
}

function normalizeWeights(input = {}) {
  return {
    profileCompleteness: Number(input.profileCompleteness ?? DEFAULT_SCORING_WEIGHTS.profileCompleteness),
    coreEligibility: Number(input.coreEligibility ?? DEFAULT_SCORING_WEIGHTS.coreEligibility),
    evidenceQuality: Number(input.evidenceQuality ?? DEFAULT_SCORING_WEIGHTS.evidenceQuality),
    compatibility: Number(input.compatibility ?? DEFAULT_SCORING_WEIGHTS.compatibility),
    trustRecency: Number(input.trustRecency ?? DEFAULT_SCORING_WEIGHTS.trustRecency),
  }
}

export async function getScoringWeights() {
  const setting = await SystemSetting.findOne({ key: 'scoringWeights' }).lean()
  return normalizeWeights(setting?.scoringWeights ?? DEFAULT_SCORING_WEIGHTS)
}

export async function getSystemSettings() {
  const scoringWeights = await getScoringWeights()

  return {
    key: 'system',
    scoringWeights,
  }
}

export async function updateScoringWeights(scoringWeights, updatedBy = null) {
  const normalized = normalizeWeights(scoringWeights)

  const setting = await SystemSetting.findOneAndUpdate(
    { key: 'scoringWeights' },
    {
      key: 'scoringWeights',
      scoringWeights: normalized,
      updatedBy,
    },
    { new: true, upsert: true, runValidators: true },
  )

  return {
    key: setting.key,
    scoringWeights: normalizeWeights(setting.scoringWeights),
    updatedBy: setting.updatedBy,
    updatedAt: setting.updatedAt,
  }
}

export { DEFAULT_SCORING_WEIGHTS, normalizeWeights }

