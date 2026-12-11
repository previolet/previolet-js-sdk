// How the backend reads URL parameters (Api_Model_Store_Mongo::decorateFieldValues).

const SUFFIXES = ['_not_in', '_at_min', '_at_max', '_exists', '_not', '_in']
const CONTROL = new Set(['_limit', '_offset', '_sort', '_q', '_verbose'])

/** `a_in[0]=x&a_in[1]=y` becomes { a_in: ['x', 'y'] }. */
export function parseParams(searchParams) {
  const params = {}
  for (const [key, value] of searchParams) {
    const list = key.match(/^(.+)\[\d*\]$/)
    if (list) {
      if (!Array.isArray(params[list[1]])) params[list[1]] = []
      params[list[1]].push(value)
    } else {
      params[key] = value
    }
  }
  return params
}

/** Reads `a.b.c` from a row. */
export const read = (row, path) =>
  path.split('.').reduce((value, key) => (value === null || value === undefined ? undefined : value[key]), row)

// A link is stored as a list of ids, which matches when it holds the value.
const equals = (stored, wanted) => Array.isArray(stored)
  ? stored.some(item => equals(item, wanted))
  : stored !== undefined && stored !== null && String(stored) === String(wanted)

/**
 * Turns parameters into a row predicate. Conditions on fields the collection
 * does not have are ignored without a word, as the backend does.
 */
export function buildMatcher(params, fields) {
  const conditions = []
  for (const [key, value] of Object.entries(params)) {
    if (CONTROL.has(key)) continue
    let field = key
    let operator = 'eq'
    if (!fields.has(field.split('.')[0])) {
      const suffix = SUFFIXES.find(end => key.endsWith(end) && fields.has(key.slice(0, -end.length).split('.')[0]))
      if (!suffix) continue
      field = key.slice(0, -suffix.length)
      operator = suffix.slice(1)
    }
    if ((operator === 'in' || operator === 'not_in') && !Array.isArray(value)) {
      return { error: `"${key}" needs a list, sent as ${key}[0]=...` }
    }
    conditions.push({ field, operator, value })
  }

  const test = (row, { field, operator, value }) => {
    const stored = read(row, field)
    switch (operator) {
      case 'not': return !equals(stored, value)
      case 'in': return value.some(item => equals(stored, item))
      case 'not_in': return !value.some(item => equals(stored, item))
      case 'at_min': return Number(stored) >= Number(value)
      case 'at_max': return Number(stored) <= Number(value)
      case 'exists': return (stored !== undefined && stored !== null) === Boolean(Number(value))
      default: return equals(stored, value)
    }
  }

  const text = typeof params._q === 'string' ? params._q.toLowerCase() : ''
  const found = row => !text || Object.values(row).some(item => typeof item === 'string' && item.toLowerCase().includes(text))

  return { matches: row => found(row) && conditions.every(condition => test(row, condition)) }
}

/** `_sort=date.desc,name.asc`; without it rows keep their creation order. */
export function sortRows(rows, sort) {
  const keys = String(sort ?? '_order.asc').split(',').map(item => {
    const parts = item.split('.')
    const direction = parts.length > 1 ? parts.pop() : 'asc'
    return { field: parts.join('.'), sign: direction === 'desc' || direction === '-1' ? -1 : 1 }
  })
  return [...rows].sort((a, b) => {
    for (const { field, sign } of keys) {
      const left = read(a, field)
      const right = read(b, field)
      if (left === right) continue
      if (left === undefined) return -sign
      if (right === undefined) return sign
      return (left < right ? -1 : 1) * sign
    }
    return 0
  })
}
