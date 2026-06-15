import { clone, delay, readStoredValue, writeStoredValue } from './mockStore.js'

const STORAGE_KEYS = {
  pending: 'sgip_pending_verifications',
  reviewed: 'sgip_reviewed_history',
  stats: 'sgip_review_stats',
}

function seedPending() {
  return readStoredValue(STORAGE_KEYS.pending, [])
}

function seedReviewed() {
  return readStoredValue(STORAGE_KEYS.reviewed, [])
}

function seedStats() {
  return readStoredValue(STORAGE_KEYS.stats, {
    pendingCount: 0,
    approvedToday: 0,
    rejectedToday: 0,
  })
}

function persistPending(value) {
  writeStoredValue(STORAGE_KEYS.pending, value)
}

function persistReviewed(value) {
  writeStoredValue(STORAGE_KEYS.reviewed, value)
}

function persistStats(value) {
  writeStoredValue(STORAGE_KEYS.stats, value)
}

export async function getPendingVerifications() {
  return delay({
    success: true,
    data: clone(seedPending()),
  })
}

export async function getReviewedHistory() {
  return delay({
    success: true,
    data: clone(seedReviewed()),
  })
}

export async function approveSkill(id, comment = '') {
  const pending = seedPending()
  const reviewed = seedReviewed()
  const item = pending.find((entry) => entry.id === id)

  if (!item) {
    throw new Error('Skill verification not found.')
  }

  const nextPending = pending.filter((entry) => entry.id !== id)
  const reviewedItem = {
    ...item,
    status: 'Approved',
    comment,
    reviewedAt: new Date().toISOString(),
  }
  const nextReviewed = [reviewedItem, ...reviewed]

  persistPending(nextPending)
  persistReviewed(nextReviewed)

  const stats = seedStats()
  persistStats({
    ...stats,
    pendingCount: nextPending.length,
    approvedToday: (stats.approvedToday ?? 0) + 1,
  })

  return delay({
    success: true,
    data: clone(reviewedItem),
  })
}

export async function rejectSkill(id, comment = '') {
  const pending = seedPending()
  const reviewed = seedReviewed()
  const item = pending.find((entry) => entry.id === id)

  if (!item) {
    throw new Error('Skill verification not found.')
  }

  const nextPending = pending.filter((entry) => entry.id !== id)
  const reviewedItem = {
    ...item,
    status: 'Rejected',
    comment,
    reviewedAt: new Date().toISOString(),
  }
  const nextReviewed = [reviewedItem, ...reviewed]

  persistPending(nextPending)
  persistReviewed(nextReviewed)

  const stats = seedStats()
  persistStats({
    ...stats,
    pendingCount: nextPending.length,
    rejectedToday: (stats.rejectedToday ?? 0) + 1,
  })

  return delay({
    success: true,
    data: clone(reviewedItem),
  })
}

export async function getReviewStats() {
  const pending = seedPending()
  const stats = seedStats()

  return delay({
    success: true,
    data: {
      pendingCount: pending.length,
      approvedToday: stats.approvedToday ?? 0,
      rejectedToday: stats.rejectedToday ?? 0,
      totalReviewed: seedReviewed().length,
    },
  })
}
