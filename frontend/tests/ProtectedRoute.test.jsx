import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import ProtectedRoute from '../src/routes/ProtectedRoute.jsx'

const useAuthMock = vi.fn()

vi.mock('../src/hooks/useAuth.js', () => ({
  useAuth: () => useAuthMock(),
}))

describe('ProtectedRoute', () => {
  test('redirects unauthorized users to login', () => {
    useAuthMock.mockReturnValue({
      isAuthenticated: false,
      loading: false,
      user: null,
    })

    render(
      <MemoryRouter initialEntries={['/private']}>
        <Routes>
          <Route path="/login" element={<div>Login page</div>} />
          <Route
            path="/private"
            element={
              <ProtectedRoute>
                <div>Secret</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText(/login page/i)).toBeInTheDocument()
  })

  test('renders children for allowed users', () => {
    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      loading: false,
      user: { role: 'Admin' },
    })

    render(
      <MemoryRouter initialEntries={['/private']}>
        <Routes>
          <Route path="/private" element={<ProtectedRoute roles={['Admin']}><div>Secret</div></ProtectedRoute>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Secret')).toBeInTheDocument()
  })
})

