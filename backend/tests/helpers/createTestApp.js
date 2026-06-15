import { jest } from '@jest/globals'

export async function createTestApp(mockFactories = []) {
  jest.resetModules()

  for (const [modulePath, factory] of mockFactories) {
    await jest.unstable_mockModule(modulePath, factory)
  }

  const { default: app } = await import('../../src/app.js')
  return app
}

