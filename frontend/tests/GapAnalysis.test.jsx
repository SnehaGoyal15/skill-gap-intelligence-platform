import { MemoryRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import GapAnalysis from '../src/pages/analysis/GapAnalysis.jsx'

const getAllRolesMock = vi.fn()
const getMyAnalysesMock = vi.fn()
const runAnalysisMock = vi.fn()
const saveAnalysisMock = vi.fn()

vi.mock('../src/services/roleService.js', () => ({
  getAllRoles: (...args) => getAllRolesMock(...args),
}))

vi.mock('../src/services/gapAnalysisService.js', () => ({
  getAllAnalyses: vi.fn(),
  getMyAnalyses: (...args) => getMyAnalysesMock(...args),
  runAnalysis: (...args) => runAnalysisMock(...args),
  saveAnalysis: (...args) => saveAnalysisMock(...args),
}))

describe('Gap analysis page', () => {
  beforeEach(() => {
    getAllRolesMock.mockResolvedValue({
      data: [
        {
          id: 'role-1',
          title: 'Frontend Developer',
          department: 'Engineering',
          requiredSkills: [{ skillName: 'React.js', minLevel: 'Intermediate' }],
        },
      ],
    })

    getMyAnalysesMock.mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 5, total: 0, pages: 1, hasNext: false, hasPrev: false },
    })

    runAnalysisMock.mockResolvedValue({
      data: {
        roleId: 'role-1',
        roleTitle: 'Frontend Developer',
        department: 'Engineering',
        matchScore: 78,
        currentSkillsMatched: [{ skill: 'React.js', yourLevel: 'Intermediate', requiredLevel: 'Intermediate', weight: 100 }],
        missingSkills: [],
        skillGaps: [],
        componentScores: [],
        recommendations: ['Keep practicing React'],
        aiRecommendations: [{ title: 'Build a React dashboard', type: 'project', description: 'Practice UI composition' }],
        aiMetadata: { model: 'gpt-4o-mini', provider: 'openai', requestVersion: '2026-06-13.v1', confidence: 80, fallbackUsed: false },
      },
    })

    saveAnalysisMock.mockResolvedValue({ data: {} })
  })

  test('shows AI recommendations after analysis run', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <GapAnalysis />
      </MemoryRouter>,
    )

    await screen.findByText('Frontend Developer - Engineering')
    await user.selectOptions(screen.getByLabelText(/role selector/i), 'role-1')
    await user.click(screen.getByRole('button', { name: /run analysis/i }))

    expect(await screen.findByText(/ai recommendations/i)).toBeInTheDocument()
    expect(await screen.findByText(/build a react dashboard/i)).toBeInTheDocument()
  })
})

