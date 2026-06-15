import { MemoryRouter } from 'react-router-dom'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import axe from 'axe-core'
import Login from '../src/pages/Login.jsx'
import Register from '../src/pages/Register.jsx'
import SkillEvidence from '../src/pages/skills/SkillEvidence.jsx'
import GapAnalysis from '../src/pages/analysis/GapAnalysis.jsx'

const loginAuthMock = vi.fn()
const skillGetMySkillsMock = vi.fn()
const gapGetAllRolesMock = vi.fn()
const gapGetMyAnalysesMock = vi.fn()

vi.mock('../src/hooks/useAuth.js', () => ({
  useAuth: () => loginAuthMock(),
}))

vi.mock('../src/services/skillService.js', () => ({
  addSkill: vi.fn(),
  deleteSkill: vi.fn(),
  getMySkills: (...args) => skillGetMySkillsMock(...args),
  updateSkill: vi.fn(),
}))

vi.mock('../src/services/uploadService.js', () => ({
  uploadFile: vi.fn(),
}))

vi.mock('../src/services/roleService.js', () => ({
  getAllRoles: (...args) => gapGetAllRolesMock(...args),
}))

vi.mock('../src/services/gapAnalysisService.js', () => ({
  getAllAnalyses: vi.fn(),
  getMyAnalyses: (...args) => gapGetMyAnalysesMock(...args),
  runAnalysis: vi.fn(),
  saveAnalysis: vi.fn(),
}))

async function runAxeCheck(ui, waitForContent = null) {
  const { container } = render(<MemoryRouter>{ui}</MemoryRouter>)
  if (waitForContent) {
    await waitForContent()
  }
  const results = await axe.run(container)
  expect(results.violations).toHaveLength(0)
  cleanup()
}

describe('Accessibility', () => {
  beforeEach(() => {
    loginAuthMock.mockReturnValue({
      login: vi.fn(),
      register: vi.fn(),
      isAuthenticated: false,
      loading: false,
    })

    skillGetMySkillsMock.mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 8, total: 0, pages: 1, hasNext: false, hasPrev: false },
    })

    gapGetAllRolesMock.mockResolvedValue({ data: [] })
    gapGetMyAnalysesMock.mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 5, total: 0, pages: 1, hasNext: false, hasPrev: false },
    })
  })

  afterEach(() => {
    cleanup()
  })

  test('Login page passes axe', async () => {
    await runAxeCheck(<Login />, async () => {
      await screen.findByText(/sign in to continue/i)
    })
  })

  test('Register page passes axe', async () => {
    await runAxeCheck(<Register />, async () => {
      await screen.findByText(/register for sgip/i)
    })
  })

  test('Skill evidence page passes axe', async () => {
    await runAxeCheck(<SkillEvidence />, async () => {
      await screen.findByText(/skill evidence manager/i)
    })
  })

  test('Gap analysis page passes axe', async () => {
    await runAxeCheck(<GapAnalysis />, async () => {
      await screen.findByText(/skill gap intelligence/i)
    })
  })
})
