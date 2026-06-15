import { MemoryRouter } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import SkillEvidence from '../src/pages/skills/SkillEvidence.jsx'

const getMySkillsMock = vi.fn()
const addSkillMock = vi.fn()
const deleteSkillMock = vi.fn()
const updateSkillMock = vi.fn()
const uploadFileMock = vi.fn()

vi.mock('../src/services/skillService.js', () => ({
  addSkill: (...args) => addSkillMock(...args),
  deleteSkill: (...args) => deleteSkillMock(...args),
  getMySkills: (...args) => getMySkillsMock(...args),
  updateSkill: (...args) => updateSkillMock(...args),
}))

vi.mock('../src/services/uploadService.js', () => ({
  uploadFile: (...args) => uploadFileMock(...args),
}))

describe('Skill evidence page', () => {
  beforeEach(() => {
    getMySkillsMock.mockResolvedValue({
      data: [
        {
          id: 'skill-1',
          skillName: 'React.js',
          proficiencyLevel: 'Advanced',
          evidenceType: 'Project',
          description: 'Portfolio project',
          fileUrl: '',
          verificationStatus: 'verified',
        },
        {
          id: 'skill-2',
          skillName: 'Node.js',
          proficiencyLevel: 'Intermediate',
          evidenceType: 'Certificate',
          description: 'Course certificate',
          fileUrl: '',
          verificationStatus: 'pending',
        },
      ],
      pagination: { page: 1, limit: 8, total: 2, pages: 1, hasNext: false, hasPrev: false },
    })
    addSkillMock.mockResolvedValue({ data: {} })
    deleteSkillMock.mockResolvedValue({ data: {} })
    updateSkillMock.mockResolvedValue({ data: {} })
    uploadFileMock.mockResolvedValue({ data: { url: 'https://example.com/file.pdf' } })
  })

  test('loads data using URL params and disables edit on verified evidence', async () => {
    render(
      <MemoryRouter initialEntries={['/skills?status=verified&page=1&limit=8']}>
        <SkillEvidence />
      </MemoryRouter>,
    )

    expect(await screen.findByText('React.js')).toBeInTheDocument()
    expect(getMySkillsMock).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, limit: 8, status: 'verified' }),
    )

    const editButtons = screen.getAllByRole('button', { name: /edit/i })
    expect(editButtons[0]).toBeDisabled()
  })
})
