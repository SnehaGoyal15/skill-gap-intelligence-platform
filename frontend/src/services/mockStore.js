export function isBrowser() {
  return typeof window !== 'undefined'
}

export function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

export function createId(prefix = 'mock') {
  if (isBrowser() && typeof window.crypto?.randomUUID === 'function') {
    return `${prefix}-${window.crypto.randomUUID()}`
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function delay(result, ms = 300) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(result), ms)
  })
}

export function readStoredValue(key, fallback) {
  if (!isBrowser()) {
    return clone(fallback)
  }

  const storedValue = window.localStorage.getItem(key)

  if (!storedValue) {
    window.localStorage.setItem(key, JSON.stringify(fallback))
    return clone(fallback)
  }

  try {
    const parsedValue = JSON.parse(storedValue)
    if (parsedValue === null || parsedValue === undefined) {
      window.localStorage.setItem(key, JSON.stringify(fallback))
      return clone(fallback)
    }

    return parsedValue
  } catch {
    window.localStorage.setItem(key, JSON.stringify(fallback))
    return clone(fallback)
  }
}

export function writeStoredValue(key, value) {
  if (!isBrowser()) {
    return
  }

  window.localStorage.setItem(key, JSON.stringify(value))
}

export function removeStoredValue(key) {
  if (!isBrowser()) {
    return
  }

  window.localStorage.removeItem(key)
}
