import mongoose from 'mongoose'

const { Schema, model } = mongoose

const systemSettingSchema = new Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    scoringWeights: {
      type: Schema.Types.Mixed,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  },
)

export default model('SystemSetting', systemSettingSchema)
