// 2.0.1: one test per fix, B1-B10 (docs/sdk-2.0.1.plan.md, Step 2.1).
import { describe, expect, it } from 'vitest'
import PrevioletSDK from '../src/index.js'
import { generateRandomNumber } from '../src/utils.js'

const base = 'https://api.example.test/v1'

function recorder(...answers) {
  const requests = []
  const fetch = async (url, init = {}) => {
    const address = new URL(url)
    requests.push({
      method: init.method, path: address.pathname.slice('/v1'.length), search: address.search,
      body: typeof init.body === 'string' ? JSON.parse(init.body) : init.body,
    })
    return new Response(JSON.stringify(answers[Math.min(requests.length - 1, answers.length - 1)]))
  }
  return { fetch, requests }
}

async function make(answers, options = {}) {
  const { fetch, requests } = recorder(...answers)
  const sdk = new PrevioletSDK({ instance: 'ctest', baseUrl: base, fetch, tokenOverride: 'tk-test', ...options })
  await sdk.resourcesToLoad
  return { sdk, requests }
}

describe('2.0.1 fixes', () => {
  it('getRemoteConfig returns the merged config (B1)', async () => {
    const { sdk } = await make([{ b: 2, c: 3 }], { defaultConfig: { a: 1, b: 1 } })
    expect(await sdk.getRemoteConfig()).toEqual({ a: 1, b: 2, c: 3 })
  })

  it('remote config leaves the defaults unchanged (B2)', async () => {
    const { sdk } = await make([{ b: 2 }, 'not an object'], { defaultConfig: { a: 1, b: 1 } })
    const first = await sdk.remoteConfig().get()
    expect(first).toEqual({ a: 1, b: 2 })
    expect(sdk.options.defaultConfig).toEqual({ a: 1, b: 1 })
    const second = await sdk.remoteConfig().get()
    expect(second).toEqual({ a: 1, b: 1 })
    expect(second).not.toBe(sdk.options.defaultConfig)
  })

  it('registerWithIdentityProvider logs in after registering (B3)', async () => {
    const { sdk, requests } = await make([{ result: { ok: 1 } }, { result: { token: 'tk-x', auth: { _id: 'u1' } } }], { tokenOverride: false })
    await sdk.auth().registerWithIdentityProvider('google', 'x@example.test', 'at')
    expect(requests.map(request => request.path)).toEqual(['/__/auth/identity/google/register', '/__/auth/identity/google'])
    expect(sdk.auth().isAuthenticated()).toBe(true)
  })

  it('registerWithIdentityProvider with false does not log in (B3)', async () => {
    const { sdk, requests } = await make([{ result: { ok: 1 } }], { tokenOverride: false })
    expect(await sdk.auth().registerWithIdentityProvider('google', 'x@example.test', 'at', false)).toEqual({ result: { ok: 1 } })
    expect(requests.length).toBe(1)
    expect(sdk.auth().isAuthenticated()).toBe(false)
  })

  it('getOne leaves the caller\'s params unchanged (B4)', async () => {
    const { sdk, requests } = await make([{ result: [] }])
    const params = Object.freeze({ x: 1 })
    expect(await sdk.db().select('note').getOne(params)).toBe(false)
    expect(params).toEqual({ x: 1 })
    expect(requests[0].search).toBe('?x=1&_limit=1')
  })

  it('updating a user row works with no signed-in user (B5)', async () => {
    const { sdk } = await make([{ result: { update: 1, data: { _id: 'u1', t: 1 } } }])
    expect(sdk.auth().getCurrentUser()).toBe(null)
    expect(await sdk.db().select('user').update('u1', { t: 1 })).toEqual({ update: 1, data: { _id: 'u1', t: 1 } })
  })

  it('generateRandomNumber stays within from and to (B6)', () => {
    const seen = new Set()
    for (let draw = 0; draw < 10000; draw++) seen.add(generateRandomNumber(5, 7))
    expect([...seen].sort()).toEqual([5, 6, 7])
  })

  it('getDistinct sends its params (B7)', async () => {
    const { sdk, requests } = await make([{ result: ['a'] }])
    await sdk.db().select('note').getDistinct('kind', { x: 1, y: 'a b' })
    expect(requests[0]).toMatchObject({ path: '/note/kind/distinct', search: '?x=1&y=a+b' })
  })

  it('notify sends the signed-in user as from (B8)', async () => {
    const user = { _id: 'u1', email: 'x@example.test' }
    const { sdk, requests } = await make([{ result: { token: 'tk-u', auth: user, data: {} } }, { result: [] }], { tokenOverride: false })
    await sdk.auth().loginWithUsernameAndPassword('x@example.test', 'pw-made-up')
    await sdk.db().select('note').messages().notify('r1', 'y@example.test', 'hi')
    expect(requests.at(-1).body.from).toEqual(user)
  })

  it('messages() without a collection rejects each call (B9)', async () => {
    const { sdk, requests } = await make([{ result: [] }])
    const messages = sdk.db().messages()
    for (const call of [() => messages.add('r1', 'x'), () => messages.notify('r1', 'y@example.test', 'x'), () => messages.get('r1'), () => messages.delete('m1')]) {
      const promise = call()
      expect(promise).toBeInstanceOf(Promise)
      await expect(promise).rejects.toThrow(new Error('Please select a database'))
    }
    expect(requests.length).toBe(0)
  })

  it('fieldExists, addField and getDistinctCount are gone (B10)', async () => {
    const { sdk } = await make([{}])
    for (const name of ['fieldExists', 'addField', 'getDistinctCount']) expect(sdk.db()[name]).toBeUndefined()
  })
})
