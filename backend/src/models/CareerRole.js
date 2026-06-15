import mongoose from 'mongoose'

const { Schema, model } = mongoose

const careerRoleSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    requiredSkills: [
      {
        skillName: {
          type: String,
          required: true,
          trim: true,
        },
        minLevel: {
          type: String,
          enum: ['Beginner', 'Intermediate', 'Advanced'],
          required: true,
        },
        _id: false,
      },
    ],
    description: {
      type: String,
      trim: true,
    },
    experienceYears: {
      type: Number,
      min: 0,
    },
  },
  {
    timestamps: true,
  },
)

export default model('CareerRole', careerRoleSchema)
