// An in-memory stand-in for the Previolet REST API. It uses only web standard
// APIs, so it runs in Node, in Workers and in a browser. See README.md.
import { buildMatcher, parseParams, read, sortRows } from './query.js'

export const ErrorCode = Object.freeze({
  NO_TOKEN: 1,
  INVALID_REQUEST: 17,
  INVALID_MODEL: 18,
  INVALID_FIELD_TYPE: 36,
  CANNOT_UPDATE_FIELD: 37,
  ERROR_GETTING_ITEM: 80,
  INVALID_NAME_OR_CHALLENGE: 332,
  INVALID_TOKEN: 1010,
})

class ApiError extends Error {
  constructor(code, message, status = 200) {
    super(message)
    this.code = code
    this.status = status
  }
}

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } })

const failure = (code, message, status = 200) =>
  json({ error: message, error_code: code, exception_class: 'FakePrevioletException' }, status)

const refused = () => new ApiError(ErrorCode.ERROR_GETTING_ITEM, 'Error getting existing data or resource is forbidden', 403)

const clone = value => structuredClone(value)

const aborted = () => new DOMException('The operation was aborted.', 'AbortError')

function wait(milliseconds, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason ?? aborted())
    const onAbort = () => { clearTimeout(timer); reject(signal.reason ?? aborted()) }
    const timer = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve() }, milliseconds)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export function createFakePreviolet(options = {}) {
  const {
    baseUrl = 'https://fake.previolet.test/v1',
    instance = 'cfake',
    now = () => Date.now(),
    rules,
    links = {},
    fields = {},
  } = options
  const base = new URL(baseUrl)
  const basePath = base.pathname.replace(/\/$/, '')

  let collections, tokens, pins, faults, counter

  const fake = { baseUrl: base.origin + basePath, requests: [] }

  const id = () => (++counter).toString(16).padStart(24, '0')
  const seconds = () => Math.floor(now() / 1000)

  const table = name => {
    if (!collections.has(name)) throw new ApiError(ErrorCode.INVALID_MODEL, `Model does not exist (${name})`)
    return collections.get(name)
  }
  const createTable = name => {
    if (!collections.has(name)) collections.set(name, [])
    return collections.get(name)
  }
  const userByEmail = email =>
    createTable('user').find(user => user.email.toLowerCase() === String(email).toLowerCase())

  function insert(name, data, owner) {
    const { _id = id(), ...rest } = clone(data)
    const row = { _id, ...rest, _created: seconds(), _order: ++counter }
    if (owner && !('context' in row)) row.context = { _id: owner._id, email: owner.email, group: owner.group }
    createTable(name).push(row)
    return row
  }

  // ---- access ---------------------------------------------------------------

  // Without rules every signed-in user may do everything.
  function access(user, name, write) {
    if (!rules) return { filter: () => true }
    const rule = rules[user.group]
    const list = write ? rule?.write : rule?.read
    if (!rule || !(list === '*' || list?.includes(name))) {
      throw new ApiError(ErrorCode.INVALID_REQUEST, 'The endpoint doesn\'t exist or the token has no access to it')
    }
    const field = rule.own?.[name]
    if (!field) return { filter: () => true }
    return {
      filter: row => {
        const value = read(row, field)
        return Array.isArray(value) ? value.includes(user._id) : value === user._id
      },
    }
  }

  // ---- output ---------------------------------------------------------------

  // Linked records are returned in full; passwords are masked.
  function output(name, row, depth = 0) {
    const result = clone(row)
    if (name === 'user' && result.password) result.password = '*******'
    for (const [field, target] of Object.entries(links[name] ?? {})) {
      if (depth > 1 || !Array.isArray(result[field])) continue
      result[field] = result[field]
        .map(linked => createTable(target).find(item => item._id === linked))
        .filter(Boolean)
        .map(item => output(target, item, depth + 1))
    }
    return result
  }

  const knownFields = name => new Set(['_id', '_created', '_updated', ...(fields[name] ?? []),
    ...table(name).flatMap(row => Object.keys(row))])

  // ---- sign in --------------------------------------------------------------

  function issue(user, expire = 864000) {
    const token = `fake-token-${id()}`
    tokens.set(token, { userId: user._id, expiresAt: seconds() + Number(expire) })
    return token
  }

  function signInRequest({ name, challenge, expire = 864000 } = {}) {
    const wrong = () => new ApiError(ErrorCode.INVALID_NAME_OR_CHALLENGE, 'Invalid name or challenge')
    const user = name && userByEmail(name)
    if (!user || typeof challenge !== 'string') throw wrong()
    if (challenge === '_sendEmailPin') {
      const pin = options.pin?.() ?? String(1000 + (++counter % 9000))
      // Earlier PINs stay valid, as on the real backend.
      pins.set(user._id, [...(pins.get(user._id) ?? []), pin])
      return { emailSent: true }
    }
    if (challenge.startsWith('_pin:')) {
      const pin = challenge.slice(5)
      const valid = pins.get(user._id) ?? []
      if (!valid.includes(pin)) throw wrong()
      pins.set(user._id, valid.filter(item => item !== pin))
    } else if (!user.password || challenge !== user.password) {
      throw wrong()
    }
    const { password, ...auth } = clone(user)
    return { token: issue(user, expire), auth, instance, expire: Number(expire), data: {} }
  }

  function userFor(token) {
    if (!token) throw new ApiError(ErrorCode.NO_TOKEN, 'Please provide a token')
    const session = tokens.get(token)
    const user = session && session.expiresAt > seconds()
      && createTable('user').find(item => item._id === session.userId)
    if (!user) throw new ApiError(ErrorCode.INVALID_TOKEN, 'Invalid token, it might have expired')
    return user
  }

  // ---- routes ---------------------------------------------------------------

  function route(method, path, params, token, body) {
    if (method === 'POST' && path === '/__/auth') return signInRequest(body)
    const user = userFor(token)
    const [name, second, ...rest] = path.slice(1).split('/')
    if (!name || name === '__' || rest.length) {
      throw new ApiError(ErrorCode.INVALID_REQUEST, 'The endpoint doesn\'t exist')
    }
    const write = method !== 'GET'
    const rows = table(name)
    const allowed = access(user, name, write)
    const visible = () => rows.filter(allowed.filter)
    const search = () => {
      const matcher = buildMatcher(params, knownFields(name))
      if (matcher.error) throw new ApiError(ErrorCode.INVALID_FIELD_TYPE, matcher.error)
      return visible().filter(matcher.matches)
    }
    const one = () => {
      const row = visible().find(item => item._id === second)
      if (!row) throw refused()
      return row
    }

    if (method === 'GET' && !second) {
      const offset = Number(params._offset ?? 0)
      const limit = Number(params._limit ?? 10)
      return sortRows(search(), params._sort).slice(offset, offset + limit).map(row => output(name, row))
    }
    if (method === 'GET' && second === 'count') return search().length
    if (method === 'GET') return output(name, one())
    if (method === 'POST' && !second) {
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new ApiError(ErrorCode.INVALID_FIELD_TYPE, 'A record must be an object')
      }
      const { _id, context, ...data } = body
      return output(name, insert(name, data, user))
    }
    if (method === 'PUT' && second) {
      const row = one()
      const { _id, ...changes } = body ?? {}
      if (changes._created !== undefined && changes._created !== row._created) {
        throw new ApiError(ErrorCode.CANNOT_UPDATE_FIELD, 'Cannot update _created field')
      }
      const changed = Object.entries(changes)
        .some(([key, value]) => JSON.stringify(row[key]) !== JSON.stringify(value))
      if (changed) Object.assign(row, clone(changes), { _updated: seconds() })
      return { update: changed ? 1 : 0, data: output(name, row) }
    }
    if (method === 'DELETE' && second) {
      rows.splice(rows.indexOf(one()), 1)
      return { delete: 1 }
    }
    throw new ApiError(ErrorCode.INVALID_REQUEST, 'The endpoint doesn\'t exist')
  }

  // ---- fetch ----------------------------------------------------------------

  const takeFault = (method, path) => {
    const fault = faults.find(item => (!item.method || item.method === method)
      && (!item.path || (item.path instanceof RegExp ? item.path.test(path) : item.path === path)))
    if (fault && --fault.times <= 0) faults.splice(faults.indexOf(fault), 1)
    return fault
  }

  /** The same signature as the standard fetch. */
  fake.fetch = async (input, init = {}) => {
    const request = new Request(input, init)
    const url = new URL(request.url)
    const method = request.method
    const path = url.pathname.startsWith(basePath) ? url.pathname.slice(basePath.length) : url.pathname
    const text = method === 'GET' || method === 'HEAD' ? '' : await request.text()
    let body
    try { body = text ? JSON.parse(text) : undefined } catch { body = text }
    fake.requests.push({
      method, url: request.url, path, search: url.search,
      headers: Object.fromEntries(request.headers), body: body === undefined ? undefined : clone(body),
    })
    const signal = init.signal ?? undefined
    if (signal?.aborted) throw signal.reason ?? aborted()

    if (url.origin !== base.origin) return failure(ErrorCode.INVALID_REQUEST, 'Unknown host', 404)
    const fault = takeFault(method, path)
    if (fault?.delayMs) await wait(fault.delayMs, signal)
    if (fault?.networkError) throw new TypeError('fetch failed')
    if (fault?.redirectTo) {
      const redirect = init.redirect ?? 'follow'
      if (redirect === 'error') throw new TypeError('fetch failed: unexpected redirect')
      if (redirect === 'manual') return new Response(null, { status: 302, headers: { Location: fault.redirectTo } })
      return fake.fetch(new URL(fault.redirectTo, url), { method, headers: request.headers, signal })
    }
    if (fault && ('raw' in fault)) return new Response(fault.raw, { status: fault.status ?? 200 })
    if (fault?.errorCode !== undefined) return failure(fault.errorCode, 'Injected error', fault.status ?? 200)
    if (fault?.status !== undefined) return json(fault.body ?? {}, fault.status)
    if (fault?.body !== undefined) return json(fault.body)

    try {
      const result = route(method, path, parseParams(url.searchParams), request.headers.get('Authorization'), body)
      return json({ result })
    } catch (error) {
      if (error instanceof ApiError) return failure(error.code, error.message, error.status)
      throw error
    }
  }

  // ---- control from tests ---------------------------------------------------

  /** Makes the next matching request(s) misbehave. */
  fake.fail = fault => { faults.push({ times: 1, ...fault }) }

  fake.addUser = user => clone(insert('user', { group: 'contributor', ...user }))

  /** Adds rows directly; `owner` is a user row or email and sets `context`. */
  fake.seed = (name, rows, { owner } = {}) => {
    const user = typeof owner === 'string' ? userByEmail(owner) : owner
    if (owner && !user) throw new Error(`Unknown owner: ${owner}`)
    createTable(name)
    return rows.map(row => clone(insert(name, row, user)))
  }

  /** The stored rows, without links filled in. */
  fake.rows = name => clone(collections.get(name) ?? [])

  /** A token for a user, without going through a PIN. */
  fake.signIn = (email, expire) => {
    const user = userByEmail(email)
    if (!user) throw new Error(`Unknown user: ${email}`)
    return issue(user, expire)
  }

  fake.lastPin = email => pins.get(userByEmail(email)?._id)?.at(-1)

  /** Back to the state given in the options. */
  fake.reset = () => {
    collections = new Map()
    tokens = new Map()
    pins = new Map()
    faults = []
    counter = 0
    fake.requests.length = 0
    createTable('user')
    for (const user of options.users ?? []) fake.addUser(user)
    for (const [name, rows] of Object.entries(options.collections ?? {})) fake.seed(name, rows)
  }

  fake.reset()
  return fake
}
