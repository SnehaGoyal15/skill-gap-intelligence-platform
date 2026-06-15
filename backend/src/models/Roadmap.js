import mongoose from 'mongoose'

const { Schema, model } = mongoose

const taskSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    completed: {
      type: Boolean,
    },
  },
  {
    _id: true,
  },
)

const milestoneSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      trim: true,
    },
    skills: {
      type: [String],
    },
    tasks: {
      type: [taskSchema],
    },
    deadline: {
      type: Date,
      required: true,
    },
    completed: {
      type: Boolean,
    },
  },
  {
    _id: true,
  },
)

const roadmapSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    gapAnalysisId: {
      type: Schema.Types.ObjectId,
      ref: 'GapAnalysis',
      required: true,
    },
    milestones: {
      type: [milestoneSchema],
    },
    overallProgress: {
      type: Number,
      min: 0,
      max: 100,
    },
    startedAt: {
      type: Date,
    },
    completedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
)

export default model('Roadmap', roadmapSchema)
