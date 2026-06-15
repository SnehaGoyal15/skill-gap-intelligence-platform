import { format } from 'date-fns'

export function formatDate(value) {
  if (!value) {
    return '--'
  }

  return format(new Date(value), 'dd MMM yyyy, hh:mm a')
}

export function truncateText(text, maxLength = 80) {
  const value = String(text ?? '')
  if (value.length <= maxLength) {
    return value
  }

  return `${value.slice(0, Math.max(0, maxLength - 1)).trim()}…`
}

export function debounce(callback, delay = 300) {
  let timeoutId

  return (...args) => {
    window.clearTimeout(timeoutId)
    timeoutId = window.setTimeout(() => callback(...args), delay)
  }
}
