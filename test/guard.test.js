// The 1.x behaviour that 2.0 keeps. These tests pass before and after v2-v3, with the same expected values.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import md5 from 'md5'
import buildURL from 'axios/lib/helpers/buildURL'
import settle from 'axios/lib/core/settle'
import { createFakePreviolet } from '../testing/index.js'
import PrevioletSDK from '../src/index.js'

const ana = 'ana@example.test'
const fake = createFakePreviolet({ users: [{ email: ana, password: 'pw-test' }] })

// 1.x sends requests through axios: this adapter hands them to the fake. v2 deletes it and passes `fetch: fake.fetch`.
function viaAxios(fetchImpl) {
  return async config => {
    const headers = {}
    for (const [key, value] of Object.entries(config.headers || {})) {
      if (value !== undefined && value !== null && value !== false) headers[key] = String(value)
    }
    const response = await fetchImpl(buildURL(config.url, config.params, config.paramsSerializer), {
      method: config.method.toUpperCase(), headers, body: config.data,
    })
    const answer = { data: await response.text(), status: response.status, statusText: response.statusText, headers: {}, config, request: {} }
    return new Promise((resolve, reject) => settle(resolve, reject, answer))
  }
}

async function make(SDK, options = {}) {
  const sdk = new SDK({ instance: 'cfake', baseUrl: fake.baseUrl, xhrAdapter: viaAxios(fake.fetch), ...options })
  await sdk.resourcesToLoad
  return sdk
}

const last = () => fake.requests.at(-1)

beforeEach(() => fake.reset())

describe('database and functions', () => {
  let sdk, token, rows

  beforeEach(async () => {
    token = fake.signIn(ana)
    sdk = await make(PrevioletSDK, { tokenOverride: token })
    rows = fake.seed('note', [{ t: 1, x: 1 }, { t: 2, x: 2 }])
    fake.requests.length = 0
  })

  it('lists with limit and sort', async () => {
    const result = await sdk.db().select('note').get({ _limit: 5, _sort: '_created.desc' })
    expect(last().method).toBe('GET')
    expect(last().url).toBe(`${fake.baseUrl}/note?_limit=5&_sort=_created.desc`)
    expect(result.map(row => row._id)).toEqual([rows[0]._id, rows[1]._id])
  })

  it('reads one row and counts', async () => {
    const one = await sdk.db().select('note').getOne({ x: 1 })
    expect(last().search).toBe('?x=1&_limit=1')
    expect(one._id).toBe(rows[0]._id)
    const count = await sdk.db().select('note').getCount({ x: 1 })
    expect(last().method).toBe('GET')
    expect(last().url).toBe(`${fake.baseUrl}/note/count?x=1`)
    expect(count).toBe(1)
  })

  it('adds, updates and deletes with JSON bodies', async () => {
    const added = await sdk.db().select('note').add({ t: 1 })
    expect(last()).toMatchObject({ method: 'POST', path: '/note', body: { t: 1 } })
    expect(added.t).toBe(1)
    const updated = await sdk.db().select('note').update(added._id, { t: 2 })
    expect(last()).toMatchObject({ method: 'PUT', path: `/note/${added._id}`, body: { t: 2 } })
    expect(updated.update).toBe(1)
    const deleted = await sdk.db().select('note').delete(added._id)
    expect(last()).toMatchObject({ method: 'DELETE', path: `/note/${added._id}` })
    expect(deleted).toEqual({ delete: 1 })
  })

  it('sends a list as key[]=value', async () => {
    await sdk.db().select('note').get({ symbol_in: ['A1', 'B 2'] })
    expect(last().search).toBe('?symbol_in[]=A1&symbol_in[]=B+2')
  })

  it('sends a field projection as _fields[name]', async () => {
    await sdk.db().select('note').get({}, { name: 1 })
    expect(last().search).toBe('?_fields%5Bname%5D=1')
  })

  it('runs a function', async () => {
    fake.fail({ path: '/__/function/f1', body: { result: { ran: true } } })
    const result = await sdk.functions().run('f1', { a: 1 })
    expect(last()).toMatchObject({ method: 'POST', url: `${fake.baseUrl}/__/function/f1`, body: { a: 1 } })
    expect(result).toEqual({ ran: true })
  })

  it('sends the token and an Identification header on every request', async () => {
    await sdk.db().select('note').get()
    await sdk.db().select('note').getCount()
    await sdk.db().select('note').add({ t: 3 })
    expect(fake.requests.length).toBe(3)
    for (const request of fake.requests) {
      expect(request.headers.authorization === token).toBe(true)
      expect(request.headers.identification).toBeTruthy()
    }
  })
})

describe('sign in, browser-like', () => {
  const origin = 'https://app.example.test'
  const tokenKey = md5(origin).slice(0, 8) + '.previolet-sdk.token'
  let store, SDK

  beforeEach(async () => {
    store = new Map()
    globalThis.window = {
      btoa: globalThis.btoa,
      atob: globalThis.atob,
      location: { origin, href: origin + '/' },
      localStorage: {
        setItem: (key, value) => store.set(key, String(value)),
        getItem: key => (store.has(key) ? store.get(key) : null),
        removeItem: key => store.delete(key),
      },
    }
    // The SDK picks its window when it is loaded.
    vi.resetModules()
    SDK = (await import('../src/index.js')).default
  })

  afterEach(() => {
    delete globalThis.window
    vi.resetModules()
  })

  it('logs in, keeps the token in localStorage, and logs out', async () => {
    const sdk = await make(SDK)
    const states = []
    await sdk.auth().onAuthStateChanged(user => states.push(user))
    await sdk.auth().loginWithUsernameAndPassword(ana, 'pw-test')
    expect(last()).toMatchObject({ method: 'POST', path: '/__/auth' })
    expect(sdk.auth().isAuthenticated()).toBe(true)
    expect(store.get(tokenKey) === sdk.token).toBe(true)
    expect(states.length).toBe(2)
    expect(states[0]).toBe(false)
    expect(states[1].email).toBe(ana)

    fake.fail({ method: 'DELETE', path: '/__/token', body: { result: true } })
    await sdk.auth().logout()
    expect(last()).toMatchObject({ method: 'DELETE', path: '/__/token' })
    expect(sdk.auth().isAuthenticated()).toBe(false)
    expect(store.has(tokenKey)).toBe(false)
    expect(states.at(-1)).toBe(false)
  })

  it('signs in with a PIN', async () => {
    const sdk = await make(SDK)
    expect(await sdk.auth().sendLoginPin(ana)).toEqual({ emailSent: true })
    await sdk.auth().loginWithUsernameAndPin(ana, fake.lastPin(ana))
    expect(sdk.auth().isAuthenticated()).toBe(true)
    expect(sdk.auth().getCurrentUser().email).toBe(ana)
  })

  it('rejects a wrong password with error_code 332', async () => {
    const sdk = await make(SDK)
    await expect(sdk.auth().loginWithUsernameAndPassword(ana, 'wrong')).rejects.toMatchObject({ error_code: 332 })
    expect(sdk.auth().isAuthenticated()).toBe(false)
  })
})
