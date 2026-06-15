import request from 'supertest'
import bcrypt from 'bcryptjs'
import { beforeAll, describe, expect, jest, test } from '@jest/globals'
import { createTestApp } from './helpers/createTestApp.js'

const mockUserModel = {
  findOne: jest.fn(),
  create: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
}

const mockSendEmail = jest.fn().mockResolvedValue(undefined)
const mockGenerateOtp = jest.fn(() => '123456')
const mockGenerateToken = jest.fn(() => 'jwt-token')

let app

beforeAll(async () => {
  app = await createTestApp([
    ['../../src/models/User.js', () => ({ default: mockUserModel })],
    ['../../src/utils/sendEmail.js', () => ({ default: mockSendEmail })],
    ['../../src/utils/generateOtp.js', () => ({ default: mockGenerateOtp })],
    ['../../src/utils/generateToken.js', () => ({ default: mockGenerateToken })],
  ])
})

describe('Auth flow', () => {
  test('TC-01: Register with valid data → 201', async () => {
    mockUserModel.findOne.mockResolvedValue(null)
    mockUserModel.create.mockResolvedValue({
      _id: 'user-1',
      name: 'Test User',
      email: 'test@example.com',
      role: 'Student',
      isEmailVerified: false,
      status: 'Active',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    })

    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'Test User',
      email: 'test@example.com',
      password: 'Password123!',
    })

    expect(response.status).toBe(201)
    expect(response.body.success).toBe(true)
    expect(mockSendEmail).toHaveBeenCalledTimes(1)
  })

  test('TC-02: Register with existing email → 400', async () => {
    mockUserModel.findOne.mockResolvedValue({ _id: 'existing-user' })

    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'Existing User',
      email: 'test@example.com',
      password: 'Password123!',
    })

    expect(response.status).toBe(409)
    expect(response.body.message).toMatch(/already exists/i)
  })

  test('TC-03: Login with valid credentials → OTP sent', async () => {
    const hashedPassword = await bcrypt.hash('Password123!', 10)
    mockUserModel.findOne.mockResolvedValue({
      _id: 'user-1',
      name: 'Test User',
      email: 'test@example.com',
      password: hashedPassword,
      isEmailVerified: true,
      status: 'Active',
      save: jest.fn().mockResolvedValue(undefined),
    })

    const response = await request(app).post('/api/v1/auth/login').send({
      email: 'test@example.com',
      password: 'Password123!',
    })

    expect(response.status).toBe(200)
    expect(response.body.message).toMatch(/otp sent/i)
    expect(mockSendEmail).toHaveBeenCalled()
  })

  test('TC-04: Verify OTP with valid code → 200 + JWT', async () => {
    const hashedOtp = await bcrypt.hash('123456', 10)
    const save = jest.fn().mockResolvedValue(undefined)
    mockUserModel.findOne.mockResolvedValue({
      _id: 'user-1',
      name: 'Test User',
      email: 'test@example.com',
      otp: hashedOtp,
      otpExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
      role: 'Student',
      isEmailVerified: false,
      status: 'Active',
      save,
    })

    const response = await request(app).post('/api/v1/auth/verify-register-otp').send({
      email: 'test@example.com',
      otp: '123456',
    })

    expect(response.status).toBe(200)
    expect(response.body.token).toBe('jwt-token')
    expect(response.body.user.email).toBe('test@example.com')
  })

  test('TC-05: Verify OTP with expired code → 400', async () => {
    const hashedOtp = await bcrypt.hash('123456', 10)
    mockUserModel.findOne.mockResolvedValue({
      _id: 'user-1',
      name: 'Test User',
      email: 'test@example.com',
      otp: hashedOtp,
      otpExpiresAt: new Date(Date.now() - 60 * 1000),
      role: 'Student',
      isEmailVerified: false,
      status: 'Active',
      save: jest.fn().mockResolvedValue(undefined),
    })

    const response = await request(app).post('/api/v1/auth/verify-register-otp').send({
      email: 'test@example.com',
      otp: '123456',
    })

    expect(response.status).toBe(400)
    expect(response.body.message).toMatch(/expired/i)
  })

  test('TC-06: Get profile with invalid token → 401', async () => {
    const response = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer invalid-token')

    expect(response.status).toBe(401)
    expect(response.body.message).toMatch(/not authorized/i)
  })
})
