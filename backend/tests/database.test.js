import { describe, expect, test } from '@jest/globals'
import CareerRole from '../src/models/CareerRole.js'
import GapAnalysis from '../src/models/GapAnalysis.js'

describe('Database metadata', () => {
  test('TC-20: Index usage (explain queries)', () => {
    const indexes = CareerRole.schema.indexes()
    const indexKeys = indexes.map(([fields]) => Object.keys(fields).join(','))

    expect(indexKeys).toContain('department')
    expect(indexKeys).toContain('title')
  })

  test('TC-21: Backup restoration (simulate)', () => {
    const backup = {
      _id: 'analysis-1',
      userId: 'user-1',
      roleId: 'role-1',
      roleTitle: 'Frontend Developer',
      department: 'Engineering',
      matchScore: 82,
      recommendations: ['Keep practicing React'],
    }

    const restored = GapAnalysis.hydrate(backup)

    expect(restored.roleTitle).toBe('Frontend Developer')
    expect(restored.matchScore).toBe(82)
  })
})

