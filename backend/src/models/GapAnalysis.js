import mongoose from 'mongoose'

const { Schema, model } = mongoose

const gapAnalysisSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    roleId: {
      type: Schema.Types.ObjectId,
      ref: 'CareerRole',
      required: true,
    },
    currentSkillsMatched: {
      type: [Schema.Types.Mixed],
    },
    missingSkills: {
      type: [Schema.Types.Mixed],
    },
    skillGaps: {
      type: [Schema.Types.Mixed],
    },
    componentScores: {
      type: [Schema.Types.Mixed],
    },
    matchScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    recommendations: {
      type: [String],
    },
    aiRecommendations: {
      type: [Schema.Types.Mixed],
    },
    aiMetadata: {
      type: Schema.Types.Mixed,
    },
    scoreWeights: {
      type: Schema.Types.Mixed,
    },
    profileSnapshot: {
      type: Schema.Types.Mixed,
    },
    roleTitle: {
      type: String,
      trim: true,
    },
    department: {
      type: String,
      trim: true,
    },
    calculatedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
)

export default model('GapAnalysis', gapAnalysisSchema)
