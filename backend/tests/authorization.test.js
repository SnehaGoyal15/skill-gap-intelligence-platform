import request from 'supertest'
import jwt from 'jsonwebtoken'
import { beforeAll, describe, expect, jest, test } from '@jest/globals'
import { createTestApp } from './helpers/createTestApp.js'

const mockUserModel = {
  findById: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
}

const mockSkillModel = {
  findById: jest.fn(),
}

const mockAuditLogger = {
  recordAuditEvent: jest.fn().mockResolvedValue(undefined),
}

const mockNotificationService = {
  createNotification: jest.fn().mockResolvedValue(null),
}

let app
const jwtSecret = process.env.JWT_SECRET || 'test-secret'

function signToken(id, role) {
  return jwt.sign({ id, role }, jwtSecret)
}

beforeAll(async () => {
  app = await createTestApp([
    ['../../src/models/User.js', () => ({ default: mockUserModel })],
    ['../../src/models/SkillEvidence.js', () => ({ default: mockSkillModel })],
    ['../../src/utils/auditLogger.js', () => mockAuditLogger],
    ['../../src/services/notificationService.js', () => mockNotificationService],
  ])
})

describe('Authorization', () => {
  test('TC-07: Student cannot access admin routes', async () => {
    mockUserModel.findById.mockResolvedValue({
      _id: 'student-1',
      role: 'Student',
      status: 'Active',
    })

    const response = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${signToken('student-1', 'Student')}`)

    expect(response.status).toBe(403)
    expect(response.body.message).toMatch(/permission/i)
  })

  test("TC-08: Student cannot edit another student's skill", async () => {
    mockUserModel.findById.mockResolvedValue({
      _id: 'student-1',
      role: 'Student',
      status: 'Active',
    })

    mockSkillModel.findById.mockResolvedValue({
      _id: 'skill-1',
      userId: 'student-2',
      verificationStatus: 'pending',
      toObject: () => ({ verificationStatus: 'pending' }),
      save: jest.fn(),
    })

    const response = await request(app)
      .put('/api/v1/skills/skill-1')
      .set('Authorization', `Bearer ${signToken('student-1', 'Student')}`)
      .send({ skillName: 'React.js' })

    expect(response.status).toBe(403)
    expect(response.body.message).toMatch(/not allowed/i)
  })

  test('TC-09: Mentor can verify skills', async () => {
    mockUserModel.findById.mockResolvedValue({
      _id: 'mentor-1',
      role: 'Mentor',
      status: 'Active',
    })

    const save = jest.fn().mockResolvedValue(undefined)
    mockSkillModel.findById.mockResolvedValue({
      _id: 'skill-1',
      userId: 'student-2',
      skillName: 'React.js',
      proficiencyLevel: 'Intermediate',
      evidenceType: 'Project',
      description: '',
      fileUrl: '',
      verificationStatus: 'pending',
      verifiedBy: null,
      verifiedAt: null,
      verificationComment: '',
      toObject: () => ({ verificationStatus: 'pending', verificationComment: '' }),
      save,
    })

    const response = await request(app)
      .patch('/api/v1/skills/skill-1/verify')
      .set('Authorization', `Bearer ${signToken('mentor-1', 'Mentor')}`)
      .send({ verificationStatus: 'verified', verificationComment: 'Looks good' })

    expect(response.status).toBe(200)
    expect(response.body.data.verificationStatus).toBe('verified')
    expect(save).toHaveBeenCalled()
  })

  test('TC-10: Admin can delete any user', async () => {
    mockUserModel.findById.mockResolvedValue({
      _id: 'admin-1',
      role: 'Admin',
      status: 'Active',
    })

    const save = jest.fn().mockResolvedValue(undefined)
    mockUserModel.findOne.mockResolvedValue(null)
    mockUserModel.create.mockResolvedValue(null)
    mockUserModel.findById.mockImplementation((id) => {
      if (id === 'delete-me') {
        return Promise.resolve({
          _id: 'delete-me',
          status: 'Active',
          role: 'Student',
          email: 'delete@example.com',
          otp: null,
          otpExpiresAt: null,
          isEmailVerified: true,
          toObject: () => ({ status: 'Active', role: 'Student', email: 'delete@example.com' }),
          save,
        })
      }

      return Promise.resolve({
        _id: 'admin-1',
        role: 'Admin',
        status: 'Active',
      })
    })

    const response = await request(app)
      .delete('/api/v1/admin/users/delete-me')
      .set('Authorization', `Bearer ${signToken('admin-1', 'Admin')}`)

    expect(response.status).toBe(200)
    expect(response.body.message).toMatch(/deleted/i)
    expect(save).toHaveBeenCalled()
  })
})
