import { MemoryRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import Login from '../src/pages/Login.jsx'

const loginMock = vi.fn().mockResolvedValue(undefined)

vi.mock('../src/hooks/useAuth.js', () => ({
  useAuth: () => ({
    login: loginMock,
    isAuthenticated: false,
    loading: false,
  }),
}))

describe('Login page', () => {
  beforeEach(() => {
    loginMock.mockClear()
  })

  test('submits valid credentials', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText(/email/i), 'student@sgip.local')
    await user.type(screen.getByLabelText(/password/i), 'Password123!')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(loginMock).toHaveBeenCalledWith('student@sgip.local', 'Password123!')
  })

  test('supports keyboard navigation', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    )

    await user.tab()
    expect(screen.getByLabelText(/email/i)).toHaveFocus()
    await user.tab()
    expect(screen.getByLabelText(/password/i)).toHaveFocus()
  })
})

