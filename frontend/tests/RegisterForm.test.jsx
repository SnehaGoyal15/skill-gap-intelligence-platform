import { MemoryRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import Register from '../src/pages/Register.jsx'

const registerMock = vi.fn().mockResolvedValue(undefined)

vi.mock('../src/hooks/useAuth.js', () => ({
  useAuth: () => ({
    register: registerMock,
    isAuthenticated: false,
    loading: false,
  }),
}))

describe('Register page', () => {
  beforeEach(() => {
    registerMock.mockClear()
  })

  test('submits a student registration', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText(/full name/i), 'Test Student')
    await user.type(screen.getByLabelText(/^email$/i), 'student@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!')
    await user.type(screen.getByLabelText(/confirm password/i), 'Password123!')
    await user.type(screen.getByLabelText(/enrollment id/i), 'SGIP-2026-001')
    await user.type(screen.getByLabelText(/department/i), 'Engineering')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(registerMock).toHaveBeenCalledWith(
      expect.objectContaining({
        fullName: 'Test Student',
        email: 'student@example.com',
        role: 'Student',
        enrollmentId: 'SGIP-2026-001',
        department: 'Engineering',
      }),
    )
  })
})

