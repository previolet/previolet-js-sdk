// One state per instance (S6), stateless with tokenOverride (S7), unchanged browser storage (S15), bucket and trace (S11).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import md5 from 'md5'
import { createFakePreviolet } from '../testing/index.js'
import PrevioletSDK, { isAuthExpired, PrevioletError } from '../src/index.js'

const a = 'a@example.test'
const b = 'b@example.test'
const fake = createFakePreviolet({
  users: [{ email: a, password: 'pw-a' }, { email: b, password: 'pw-b' }],
  rules: { contributor: { read: ['note', 'user'], write: ['note'], own: { note: 'context._id', user: '_id' } } },
})

async function make(SDK, options = {}) {
  const sdk = new SDK({ instance: 'cfake', baseUrl: fake.baseUrl, fetch: fake.fetch, ...options })
  await sdk.resourcesToLoad
  return sdk
}

async function failure(promise) {
  try {
    await promise
  } catch (e) {
    return e
  }
  throw new Error('expected the call to fail')
}

const logoutRequests = () => fake.requests.filter(request => request.method === 'DELETE' && request.path === '/__/token')

beforeEach(() => {
  fake.reset()
  fake.seed('note', [{ text: 'from a' }], { owner: a })
  fake.seed('note', [{ text: 'from b' }], { owner: b })
})

describe('in Node, each instance has its own state', () => {
  it('two users each read only their own rows, and a fresh instance is refused', async () => {
    const sdkA = await make(PrevioletSDK)
    const sdkB = await make(PrevioletSDK)
    await sdkA.auth().loginWithUsernameAndPassword(a, 'pw-a')
    await sdkB.auth().loginWithUsernameAndPassword(b, 'pw-b')

    expect((await sdkA.db().select('note').get()).map(row => row.text)).toEqual(['from a'])
    expect((await sdkB.db().select('note').get()).map(row => row.text)).toEqual(['from b'])
    expect(sdkA.auth().getCurrentUser().email).toBe(a)
    expect(sdkB.auth().getCurrentUser().email).toBe(b)

    const fresh = await make(PrevioletSDK)
    expect(fresh.auth().isAuthenticated()).toBe(false)
    const e = await failure(fresh.db().select('note').get())
    expect(e).toBeInstanceOf(PrevioletError)
    expect(isAuthExpired(e)).toBe(true)
    expect(fake.requests.at(-1).headers.authorization).toBeUndefined()
  })
})

describe('tokenOverride', () => {
  const spyStorage = () => ({ setItem: vi.fn(), getItem: vi.fn(async () => null), removeItem: vi.fn() })

  it('writes nothing to storage, sends no auth-state calls, and does not log out on 1010', async () => {
    const storage = spyStorage()
    const sdk = await make(PrevioletSDK, { tokenOverride: fake.signIn(a), localStorageObject: storage })
    const states = []
    await sdk.auth().onAuthStateChanged(user => states.push(user))

    expect((await sdk.db().select('note').get()).map(row => row.text)).toEqual(['from a'])
    await sdk.db().select('note').add({ text: 'new' })

    const result = await sdk.auth().loginWithUsernameAndPassword(b, 'pw-b')
    expect(typeof result.token).toBe('string')
    expect(result.auth.email).toBe(b)
    expect(sdk.token).toBe(false)
    expect(sdk.auth().getCurrentUser()).toBe(null)

    fake.fail({ path: '/note', errorCode: 1010 })
    const e = await failure(sdk.db().select('note').get())
    expect(isAuthExpired(e)).toBe(true)
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(logoutRequests()).toEqual([])
    expect(fake.requests.at(-1).path).toBe('/note')

    expect(storage.setItem).not.toHaveBeenCalled()
    expect(storage.removeItem).not.toHaveBeenCalled()
    expect(storage.getItem).not.toHaveBeenCalled()
    // Only the answer to the registration itself.
    expect(states).toEqual([false])
  })

  it('signs in with a PIN on the same instance and returns the result', async () => {
    const sdk = await make(PrevioletSDK, { tokenOverride: fake.signIn(a) })
    expect(await sdk.auth().sendLoginPin(b)).toEqual({ emailSent: true })
    const result = await sdk.auth().loginWithUsernameAndPin(b, fake.lastPin(b))
    expect(result.auth.email).toBe(b)
    expect(sdk.token).toBe(false)
  })
})

describe('static PIN sign-in, for servers', () => {
  it('sends a PIN and signs in with it', async () => {
    const common = { instance: 'cfake', baseUrl: fake.baseUrl, fetch: fake.fetch }
    expect(await PrevioletSDK.sendLoginPin({ ...common, email: b })).toEqual({ emailSent: true })
    expect(fake.requests.at(-1)).toMatchObject({ method: 'POST', path: '/__/auth', body: { name: b, expire: 864000 } })
    const signedIn = await PrevioletSDK.loginWithPin({ ...common, email: b, pin: fake.lastPin(b), expireSeconds: 3600 })
    expect(Object.keys(signedIn).sort()).toEqual(['email', 'expire', 'token', 'userId'])
    expect(signedIn).toMatchObject({ email: b, expire: 3600 })
    expect(signedIn.userId).toBe(fake.rows('user').find(user => user.email === b)._id)

    const sdk = await make(PrevioletSDK, { tokenOverride: signedIn.token })
    expect((await sdk.db().select('note').get()).map(row => row.text)).toEqual(['from b'])
  })

  it('fills the placeholders of baseUrl', async () => {
    const seen = []
    const recording = async url => { seen.push(url); return new Response(JSON.stringify({ result: { emailSent: true } })) }
    await PrevioletSDK.sendLoginPin({ instance: 'c1', region: 'eu.east2', email: b, fetch: recording })
    expect(seen).toEqual(['https://c1.eu.east2.previolet.com/v1/__/auth'])
  })

  it('rejects a wrong PIN with error_code 332', async () => {
    const e = await failure(PrevioletSDK.loginWithPin({ instance: 'cfake', baseUrl: fake.baseUrl, fetch: fake.fetch, email: b, pin: '0' }))
    expect(e).toMatchObject({ kind: 'refused', error_code: 332 })
  })
})

describe('browser-like', () => {
  const origin = 'https://app.example.test'
  const prefix = md5(origin).slice(0, 8) + '.previolet-sdk.'
  let store, SDK, reloaded

  beforeEach(async () => {
    store = new Map()
    globalThis.window = {
      location: { origin, href: origin + '/page' },
      localStorage: {
        setItem: (key, value) => store.set(key, String(value)),
        getItem: key => (store.has(key) ? store.get(key) : null),
        removeItem: key => store.delete(key),
      },
    }
    vi.resetModules()
    reloaded = await import('../src/index.js')
    SDK = reloaded.default
  })

  afterEach(() => {
    delete globalThis.window
    vi.resetModules()
  })

  it('keeps the 1.1.7 storage keys and encodings', async () => {
    const sdk = await make(SDK)
    await sdk.auth().loginWithUsernameAndPassword(a, 'pw-a')
    expect([...store.keys()].sort()).toEqual([prefix + 'bid', prefix + 'token', prefix + 'user'])
    expect(store.get(prefix + 'token') === sdk.token).toBe(true)
    expect(JSON.parse(atob(store.get(prefix + 'user'))).email).toBe(a)

    // A page loaded again keeps its signed-in user.
    const again = await make(SDK)
    expect(again.auth().isAuthenticated()).toBe(true)
    expect(again.auth().getCurrentUser().email).toBe(a)
  })

  it('still logs out on 1010', async () => {
    const sdk = await make(SDK)
    const states = []
    await sdk.auth().onAuthStateChanged(user => states.push(user))
    await sdk.auth().loginWithUsernameAndPassword(a, 'pw-a')
    fake.fail({ path: '/note', errorCode: 1010 })
    const e = await failure(sdk.db().select('note').get())
    // The module was loaded again for the window stub, so its own isAuthExpired is used.
    expect(reloaded.isAuthExpired(e)).toBe(true)
    await vi.waitFor(() => expect(logoutRequests().length).toBe(1))
    expect(sdk.auth().isAuthenticated()).toBe(false)
    expect(store.has(prefix + 'token')).toBe(false)
    expect(states.at(-1)).toBe(false)
  })

  it('sets window.PrevioletSDK', () => {
    expect(globalThis.window.PrevioletSDK).toBe(SDK)
  })
})

describe('bucket and trace', () => {
  it('send a request instead of throwing', async () => {
    const sdk = await make(PrevioletSDK, { tokenOverride: fake.signIn(a) })
    fake.fail({ path: '/', body: { result: true }, times: 2 })
    await sdk.bucket().select(1).add({ event: 'open' })
    expect(fake.requests.at(-1)).toMatchObject({ method: 'GET', url: 'https://fake.previolet.test/?event=open' })
    await sdk.trace().add({ step: 1 })
    expect(fake.requests.at(-1)).toMatchObject({ method: 'GET', path: '/' })
    expect(fake.requests.at(-1).search.startsWith('?p=%7B%22step%22:1%7D')).toBe(true)
  })
})

it('does not set PrevioletSDK on any global outside a browser', () => {
  expect(globalThis.PrevioletSDK).toBeUndefined()
})
