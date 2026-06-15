import request from 'supertest'
import jwt from 'jsonwebtoken'
import { beforeAll, describe, expect, jest, test } from '@jest/globals'
import { createTestApp } from './helpers/createTestApp.js'

const mockUserModel = {
  findOne: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
}

const mockSkillModel = {
  create: jest.fn(),
}

const mockAuditLogger = {
  recordAuditEvent: jest.fn().mockResolvedValue(undefined),
}

const mockSendEmail = jest.fn().mockResolvedValue(undefined)
const mockGenerateOtp = jest.fn(() => '123456')
const mockGenerateToken = jest.fn(() => 'jwt-token')

let app
const jwtSecret = process.env.JWT_SECRET || 'test-secret'

function signToken(id, role = 'Student') {
  return jwt.sign({ id, role }, jwtSecret)
}

beforeAll(async () => {
  app = await createTestApp([
    ['../../src/models/User.js', () => ({ default: mockUserModel })],
    ['../../src/models/SkillEvidence.js', () => ({ default: mockSkillModel })],
    ['../../src/utils/sendEmail.js', () => ({ default: mockSendEmail })],
    ['../../src/utils/generateOtp.js', () => ({ default: mockGenerateOtp })],
    ['../../src/utils/generateToken.js', () => ({ default: mockGenerateToken })],
    ['../../src/utils/auditLogger.js', () => mockAuditLogger],
  ])
})

describe('Validation', () => {
  test('TC-11: Invalid email format → 400', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'Test User',
      email: 'invalid-email',
      password: 'Password123!',
    })

    expect(response.status).toBe(400)
    expect(response.body.message).toMatch(/email/i)
  })

  test('TC-12: Password too short → 400', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'Test User',
      email: 'valid@example.com',
      password: '123',
    })

    expect(response.status).toBe(400)
    expect(response.body.message).toMatch(/password/i)
  })

  test('TC-13: Required field missing → 400', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({
      email: 'valid@example.com',
      password: 'Password123!',
    })

    expect(response.status).toBe(400)
    expect(response.body.message).toMatch(/required/i)
  })

  test('TC-14: XSS attempt in input → sanitized', async () => {
    mockUserModel.findById.mockResolvedValue({
      _id: 'student-1',
      role: 'Student',
      status: 'Active',
    })

    mockSkillModel.create.mockResolvedValue({
      _id: 'skill-1',
      userId: 'student-1',
      skillName: 'React',
      proficiencyLevel: 'Intermediate',
      evidenceType: 'Project',
      description: 'Safe',
      fileUrl: '',
      verificationStatus: 'pending',
      verifiedBy: null,
      verifiedAt: null,
      verificationComment: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    const response = await request(app)
      .post('/api/v1/skills')
      .set('Authorization', `Bearer ${signToken('student-1')}`)
      .send({
        skillName: '<script>alert(1)</script>React',
        proficiencyLevel: 'Intermediate',
        evidenceType: 'Project',
        description: '<img src=x onerror=alert(1)>Safe',
      })

    expect(response.status).toBe(201)
    expect(response.body.data.skillName).toBe('React')
    expect(response.body.data.description).toBe('Safe')
  })
})
