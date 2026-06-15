function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

function normalizeSortOrder(order = 'desc') {
  return String(order ?? 'desc').toLowerCase() === 'asc' ? 1 : -1
}

function escapeRegex(value) {
  return String(value ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function applyFilters(query, filterObject = {}) {
  if (!query || !filterObject || typeof filterObject !== 'object') {
    return query
  }

  Object.entries(filterObject).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return
    }

    if (Array.isArray(value)) {
      if (value.length > 0) {
        query.where(key).in(value)
      }
      return
    }

    if (typeof value === 'object' && !Array.isArray(value)) {
      query.where(key).equals(value)
      return
    }

    query.where(key).equals(value)
  })

  return query
}

export function applySearch(query, searchFields = [], searchTerm = '') {
  if (!query || !Array.isArray(searchFields) || searchFields.length === 0) {
    return query
  }

  const normalizedTerm = String(searchTerm ?? '').trim()
  if (!normalizedTerm) {
    return query
  }

  const escaped = escapeRegex(normalizedTerm)
  query.or(searchFields.map((field) => ({ [field]: { $regex: escaped, $options: 'i' } })))
  return query
}

export async function paginate(query, page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc') {
  const safePage = parsePositiveInt(page, 1)
  const safeLimit = Math.min(parsePositiveInt(limit, 10), 100)
  const sortDirection = normalizeSortOrder(sortOrder)
  const normalizedSortBy = String(sortBy ?? 'createdAt').trim() || 'createdAt'

  if (query?.sort) {
    query.sort({ [normalizedSortBy]: sortDirection })
  }

  const countQuery = query?.model?.countDocuments(query.getQuery ? query.getQuery() : {}) ?? null
  const total = countQuery ? await countQuery : 0

  const docs = await query.skip((safePage - 1) * safeLimit).limit(safeLimit).lean()

  return {
    docs,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.max(1, Math.ceil(total / safeLimit)),
      hasNext: safePage * safeLimit < total,
      hasPrev: safePage > 1,
    },
  }
}

export function buildPaginationMeta(page = 1, limit = 10, total = 0) {
  const safePage = parsePositiveInt(page, 1)
  const safeLimit = Math.min(parsePositiveInt(limit, 10), 100)
  const safeTotal = Math.max(0, Number(total) || 0)
  const pages = Math.max(1, Math.ceil(safeTotal / safeLimit))

  return {
    page: safePage,
    limit: safeLimit,
    total: safeTotal,
    pages,
    hasNext: safePage < pages,
    hasPrev: safePage > 1,
  }
}

export function normalizePaginationParams(query = {}) {
  const rawSort = String(query.sortBy ?? query.sort ?? 'createdAt').trim() || 'createdAt'
  const isDescending = rawSort.startsWith('-')
  const sortBy = rawSort.startsWith('-') ? rawSort.slice(1) : rawSort
  return {
    page: parsePositiveInt(query.page, 1),
    limit: Math.min(parsePositiveInt(query.limit, 10), 100),
    sortBy,
    sortOrder: isDescending ? 'desc' : String(query.order ?? query.sortOrder ?? 'desc').trim() || 'desc',
  }
}
