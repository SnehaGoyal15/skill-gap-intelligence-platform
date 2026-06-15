import request from 'supertest'
import jwt from 'jsonwebtoken'
import { beforeAll, describe, expect, jest, test } from '@jest/globals'
import { createTestApp } from './helpers/createTestApp.js'

const mockUserModel = {
  findById: jest.fn(),
}

const mockAuditLogger = {
  recordAuditEvent: jest.fn().mockResolvedValue(undefined),
}

const mockUploadStream = jest.fn((_options, callback) => ({
  end: () =>
    callback(null, {
      public_id: 'sgip/sample',
      secure_url: 'https://res.cloudinary.com/demo/sample.pdf',
      resource_type: 'raw',
      format: 'pdf',
      bytes: 128,
    }),
}))

const mockCloudinary = {
  uploader: {
    upload_stream: mockUploadStream,
    destroy: jest.fn().mockResolvedValue({ result: 'ok' }),
  },
}

let app
const jwtSecret = process.env.JWT_SECRET || 'test-secret'

function signToken(id) {
  return jwt.sign({ id, role: 'Student' }, jwtSecret)
}

beforeAll(async () => {
  app = await createTestApp([
    ['../../src/models/User.js', () => ({ default: mockUserModel })],
    ['../../src/config/cloudinary.js', () => ({ default: mockCloudinary })],
    ['../../src/utils/auditLogger.js', () => mockAuditLogger],
  ])
})

describe('File upload', () => {
  test('TC-15: Upload PDF → 200 + fileUrl', async () => {
    mockUserModel.findById.mockResolvedValue({
      _id: 'student-1',
      role: 'Student',
      status: 'Active',
    })

    const response = await request(app)
      .post('/api/v1/upload/file')
      .set('Authorization', `Bearer ${signToken('student-1')}`)
      .attach('file', Buffer.from('%PDF-1.4 sample'), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      })

    expect(response.status).toBe(201)
    expect(response.body.data.url).toContain('cloudinary')
  })

  test('TC-16: Upload exe file → 400 rejected', async () => {
    mockUserModel.findById.mockResolvedValue({
      _id: 'student-1',
      role: 'Student',
      status: 'Active',
    })

    const response = await request(app)
      .post('/api/v1/upload/file')
      .set('Authorization', `Bearer ${signToken('student-1')}`)
      .attach('file', Buffer.from('MZ fake exe'), {
        filename: 'malware.exe',
        contentType: 'application/x-msdownload',
      })

    expect(response.status).toBe(400)
    expect(response.body.message).toMatch(/unsupported/i)
  })

  test('TC-17: File too large (>5MB) → 400', async () => {
    mockUserModel.findById.mockResolvedValue({
      _id: 'student-1',
      role: 'Student',
      status: 'Active',
    })

    const response = await request(app)
      .post('/api/v1/upload/file')
      .set('Authorization', `Bearer ${signToken('student-1')}`)
      .attach('file', Buffer.alloc(5 * 1024 * 1024 + 1, 'a'), {
        filename: 'large.pdf',
        contentType: 'application/pdf',
      })

    expect(response.status).toBe(400)
    expect(response.body.message).toMatch(/too large/i)
  })
})
