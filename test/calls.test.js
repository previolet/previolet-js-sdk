// One test per public call: what it sends and what it returns, recorded by running the v2 (2.0.0) code.
// These are the guard for w3, which changes structure only. `// BUG` marks behaviour that w2 fixes.
import { describe, expect, it } from 'vitest'
import PrevioletSDK from '../src/index.js'

const base = 'https://api.example.test/v1'

// A fetch that records each request and answers with the given bodies in turn (the last one repeats).
function recorder(...answers) {
  const requests = []
  const fetch = async (url, init = {}) => {
    const address = new URL(url)
    let body = init.body
    if (typeof body === 'string') body = JSON.parse(body)
    requests.push({ method: init.method, path: address.pathname.slice('/v1'.length), search: address.search, body })
    const answer = answers[Math.min(requests.length - 1, answers.length - 1)]
    return new Response(JSON.stringify(answer))
  }
  return { fetch, requests }
}

async function make(answers, options = {}) {
  const { fetch, requests } = recorder(...answers)
  const sdk = new PrevioletSDK({ instance: 'ctest', baseUrl: base, fetch, tokenOverride: 'tk-test', ...options })
  await sdk.resourcesToLoad
  return { sdk, requests, last: () => requests.at(-1) }
}

describe('db()', () => {
  it('serverInfo', async () => {
    const { sdk, last } = await make([{ result: { objects: ['a'] } }])
    expect(await sdk.db().serverInfo()).toEqual({ objects: ['a'] })
    expect(last()).toEqual({ method: 'GET', path: '/__/server', search: '', body: undefined })
  })

  it('getAll', async () => {
    const { sdk, last } = await make([{ result: { objects: ['a'] } }])
    expect(await sdk.db().getAll()).toEqual(['a'])
    expect(last()).toEqual({ method: 'GET', path: '/__/index', search: '', body: undefined })
  })

  it('getRaw with a field projection', async () => {
    const { sdk, last } = await make([{ result: [{ _id: '1' }] }])
    expect(await sdk.db().select('note').getRaw({ x: 1 }, { name: 1 })).toEqual({ result: [{ _id: '1' }] })
    expect(last()).toEqual({ method: 'GET', path: '/note', search: '?_fields%5Bname%5D=1&x=1', body: undefined })
  })

  const structure = [
    ['getFields', '/note/structure/fields'],
    ['getStructure', '/note/structure'],
    ['getFilters', '/note/structure/filters'],
    ['getViews', '/note/structure/views'],
  ]
  for (const [method, path] of structure) {
    it(method, async () => {
      const { sdk, last } = await make([{ result: ['f'] }, {}])
      expect(await sdk.db().select('note')[method]({ x: 1 })).toEqual(['f'])
      expect(last()).toEqual({ method: 'GET', path, search: '?x=1', body: undefined })
      expect(await sdk.db().select('note')[method]({ x: 1 })).toEqual([])
    })
  }

  it('getDistinct', async () => {
    const { sdk, last } = await make([{ result: ['a'] }])
    expect(await sdk.db().select('note').getDistinct('kind', { x: 1 })).toEqual(['a'])
    // BUG: fixed in w2 (B7): params are not sent.
    expect(last()).toEqual({ method: 'GET', path: '/note/kind/distinct', search: '', body: undefined })
  })

  it('updateByFieldValue', async () => {
    const { sdk, last } = await make([{ result: { ok: 1 } }, {}])
    expect(await sdk.db().select('note').updateByFieldValue('code', 'A 1', { t: 1 })).toEqual({ ok: 1 })
    expect(last()).toEqual({ method: 'PUT', path: '/note/code/A%201', search: '', body: { t: 1 } })
    expect(await sdk.db().select('note').updateByFieldValue('code', 'A 1', { t: 1 })).toEqual({})
  })

  it('deleteByFieldValue', async () => {
    const { sdk, last } = await make([{ result: { ok: 1 } }, {}])
    expect(await sdk.db().select('note').deleteByFieldValue('code', 'A 1')).toEqual({ ok: 1 })
    expect(last()).toEqual({ method: 'DELETE', path: '/note/code/A%201', search: '', body: undefined })
    expect(await sdk.db().select('note').deleteByFieldValue('code', 'A 1')).toEqual({})
  })

  it('update on user with no signed-in user', async () => {
    const { sdk, last } = await make([{ result: { update: 1, data: { _id: 'u1' } } }])
    // BUG: fixed in w2 (B5): reading currentUser._id throws after a successful update.
    await expect(sdk.db().select('user').update('u1', { t: 1 })).rejects.toThrow(TypeError)
    expect(last()).toEqual({ method: 'PUT', path: '/user/u1', search: '', body: { t: 1 } })
  })

  it('getOne', async () => {
    const { sdk, last } = await make([{ result: [{ _id: '1' }] }])
    const params = { x: 1 }
    expect(await sdk.db().select('note').getOne(params)).toEqual({ _id: '1' })
    expect(last()).toEqual({ method: 'GET', path: '/note', search: '?x=1&_limit=1', body: undefined })
    // BUG: fixed in w2 (B4): the caller's params get _limit.
    expect(params).toEqual({ x: 1, _limit: 1 })
  })
})

describe('db().messages()', () => {
  it('add, notify, get and delete', async () => {
    const { sdk, last } = await make([{ result: [] }])
    const messages = sdk.db().select('note').messages()

    expect(await messages.add('r1', 'hello')).toEqual([])
    expect(last()).toEqual({ method: 'POST', path: '/__/message-stream', search: '', body: { database: 'note', record_id: 'r1', message: 'hello' } })

    expect(await messages.notify('r1', 'x@example.test', 'hi')).toEqual([])
    // BUG: fixed in w2 (B8): `from` is missing.
    expect(last()).toEqual({
      method: 'POST', path: '/__/message-stream/note/r1/notify', search: '',
      body: { database: 'note', record_id: 'r1', message: { content: ['hi'] }, to: { email: 'x@example.test' }, type: 'mention' },
    })

    expect(await messages.get('r1', { _limit: 2 })).toEqual([])
    expect(last()).toEqual({ method: 'GET', path: '/__/message-stream/note/r1', search: '?_limit=2', body: undefined })

    expect(await messages.delete('m1')).toEqual([])
    expect(last()).toEqual({ method: 'DELETE', path: '/__/message-stream/m1', search: '', body: undefined })
  })

  it('with no collection selected', async () => {
    const { sdk, requests } = await make([{ result: [] }])
    // BUG: fixed in w2 (B9): a rejected promise instead of the four methods.
    const messages = sdk.db().messages()
    expect(messages).toBeInstanceOf(Promise)
    await expect(messages).rejects.toThrow('Please select a database')
    expect(requests.length).toBe(0)
  })
})

describe('functions(), storage(), remoteConfig()', () => {
  it('functions().getAll', async () => {
    const { sdk, last } = await make([{ result: [] }])
    expect(await sdk.functions().getAll()).toEqual([])
    expect(last()).toEqual({ method: 'GET', path: '/__/function', search: '', body: undefined })
  })

  it('storage() upload, uploadBase64 and getAll', async () => {
    const { sdk, requests } = await make([{ result: { url: 'u' } }])
    const file = { file_name: 'a.txt', file_base64: 'YQ==' }
    expect(await sdk.storage().upload(file)).toEqual({ url: 'u' })
    expect(await sdk.storage().uploadBase64('a.txt', 'YQ==')).toEqual({ url: 'u' })
    expect(await sdk.storage().getAll()).toEqual({ url: 'u' })
    expect(requests).toEqual([
      { method: 'POST', path: '/__/storage', search: '', body: file },
      { method: 'POST', path: '/__/storage', search: '', body: file },
      { method: 'GET', path: '/__/storage', search: '', body: undefined },
    ])
  })

  it('remoteConfig().get', async () => {
    const { sdk, last } = await make([{ b: 2 }], { defaultConfig: { a: 1, b: 1 } })
    expect(await sdk.remoteConfig().get()).toEqual({ a: 1, b: 2 })
    expect(last()).toEqual({ method: 'GET', path: '/__/remote-config', search: '', body: undefined })
    // BUG: fixed in w2 (B2): the defaults are changed.
    expect(sdk.options.defaultConfig).toEqual({ a: 1, b: 2 })
  })

  it('getRemoteConfig', async () => {
    const { sdk, requests } = await make([{ b: 2 }], { defaultConfig: { a: 1, b: 1 } })
    // BUG: fixed in w2 (B1): functions().getRemoteConfig does not exist.
    expect(() => sdk.getRemoteConfig()).toThrow(TypeError)
    expect(requests.length).toBe(0)
  })
})

describe('auth()', () => {
  it('forgotPassword and forgotPasswordConfirmation', async () => {
    const { sdk, requests } = await make([{ result: true }])
    expect(await sdk.auth().forgotPassword('x@example.test', { origin: 'https://o.test' })).toBe(true)
    expect(await sdk.auth().forgotPasswordConfirmation('p', 'p', 'h')).toBe(true)
    expect(requests).toEqual([
      { method: 'POST', path: '/__/auth/reset', search: '', body: { name: 'x@example.test', origin: 'https://o.test', skip_email: false } },
      { method: 'POST', path: '/__/auth/reset/confirm', search: '', body: { challenge: 'p', confirm_challenge: 'p', hash: 'h' } },
    ])
  })

  it('loginWithIdentityProvider', async () => {
    const { sdk, last } = await make([{ result: { token: 'tk-x', auth: { _id: 'u1' } } }], { tokenOverride: false })
    expect(await sdk.auth().loginWithIdentityProvider('google', 'at')).toEqual({ token: 'tk-x', auth: { _id: 'u1' } })
    expect(last()).toEqual({ method: 'POST', path: '/__/auth/identity/google', search: '?access_token=at', body: undefined })
    expect(sdk.token).toBe('tk-x')
    expect(sdk.auth().getCurrentUser()).toEqual({ _id: 'u1' })
  })

  for (const triggerLogin of [undefined, false]) {
    it(`registerWithIdentityProvider, 4th argument ${triggerLogin}`, async () => {
      const { sdk, requests } = await make([{ result: { ok: 1 } }, { result: { token: 'tk-x', auth: { _id: 'u1' } } }], { tokenOverride: false })
      // BUG: fixed in w2 (B3): this.loginWithIdentityProvider does not exist, and `false` is ignored.
      await expect(sdk.auth().registerWithIdentityProvider('google', 'x@example.test', 'at', triggerLogin)).rejects.toThrow(TypeError)
      expect(requests).toEqual([
        { method: 'POST', path: '/__/auth/identity/google/register', search: '', body: { access_token: 'at', email: 'x@example.test', role: 'admin' } },
      ])
    })
  }

  it('loginAsGuest', async () => {
    const { sdk, last } = await make([{ result: { token: 'tk-g' } }], { tokenOverride: false })
    expect(await sdk.auth().loginAsGuest()).toBe(undefined)
    expect(last()).toEqual({ method: 'POST', path: '/__/auth/guest', search: '', body: { expire: 3600 } })
    expect(sdk.token).toBe('tk-g')
    expect(sdk.auth().getCurrentUser()).toEqual({ name: 'Guest', username: 'guest', guest: true })
  })
})
