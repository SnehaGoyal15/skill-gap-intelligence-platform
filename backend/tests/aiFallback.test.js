import { beforeEach, describe, expect, jest, test } from '@jest/globals'

async function loadAiService() {
  return import('../src/services/aiService.js')
}

describe('AI fallback', () => {
  beforeEach(() => {
    jest.resetModules()
    process.env.AI_PROVIDER = 'openai'
    process.env.OPENAI_API_KEY = 'test-key'
    process.env.AI_TIMEOUT_MS = '1'
  })

  test('TC-18: AI timeout → fallback to deterministic', async () => {
    global.fetch = jest.fn(
      (_url, options) =>
        new Promise((_resolve, reject) => {
          options.signal.addEventListener('abort', () => {
            reject(new Error('AbortError'))
          })
        }),
    )

    const { resumeSkillExtraction } = await loadAiService()
    const result = await resumeSkillExtraction('Experienced in React and Node.js.', {
      user: { _id: 'user-1', status: 'Active' },
    })

    expect(result.aiMetadata.fallbackUsed).toBe(true)
    expect(Array.isArray(result.skills)).toBe(true)
    expect(result.skills.length).toBeGreaterThan(0)
  })

  test('TC-19: AI invalid JSON → retry or fallback', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: 'this is not json',
            },
          },
        ],
      }),
    })

    const { roadmapRecommendation } = await loadAiService()
    const result = await roadmapRecommendation([{ skillName: 'React.js', requiredLevel: 'Advanced' }], {
      interests: 'frontend development',
      user: { _id: 'user-1', status: 'Active' },
    })

    expect(result.aiMetadata.fallbackUsed).toBe(true)
    expect(Array.isArray(result.recommendations)).toBe(true)
  })
})

