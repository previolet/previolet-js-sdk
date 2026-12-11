import { beforeEach, describe, expect, it } from 'vitest'
import { createFakePreviolet } from '../testing/index.js'
import { request, serializeQuery, isAuthExpired, PrevioletError } from '../src/http.js'

const ana = 'ana@example.test'
const fake = createFakePreviolet({ users: [{ email: ana, password: 'pw-test' }] })
const base = fake.baseUrl

let token
beforeEach(() => {
  fake.reset()
  fake.seed('note', [])
  token = fake.signIn(ana)
})

const call = options => request({ fetchImpl: fake.fetch, token, ...options })

async function failure(promise) {
  try {
    await promise
  } catch (e) {
    return e
  }
  throw new Error('expected the request to fail')
}

describe('request against the fake', () => {
  it('posts, lists and counts', async () => {
    const created = await call({ url: `${base}/note`, method: 'POST', body: { t: 1 } })
    expect(created.result).toMatchObject({ t: 1 })
    expect(created.result._id).toBeTruthy()
    const list = await call({ url: `${base}/note`, query: { _limit: 5, _sort: '_created.desc' } })
    expect(Array.isArray(list.result)).toBe(true)
    expect(list.result.length).toBe(1)
    expect((await call({ url: `${base}/note/count` })).result).toBe(1)
  })

  it('signs in with a JSON string body', async () => {
    const { result } = await request({
      fetchImpl: fake.fetch, url: `${base}/__/auth`, method: 'POST',
      body: JSON.stringify({ name: ana, challenge: 'pw-test' }),
    })
    expect(Object.keys(result)).toEqual(expect.arrayContaining(['token', 'auth', 'instance', 'expire', 'data']))
    expect(fake.requests.at(-1).headers['content-type']).toBe('application/json')
  })

  const cases = [
    ['wrong password', () => request({ fetchImpl: fake.fetch, url: `${base}/__/auth`, method: 'POST', body: { name: ana, challenge: 'wrong' } }),
      { kind: 'refused', error_code: 332, status: 200 }, false],
    ['unknown token', () => call({ url: `${base}/note`, token: 'not-a-token' }), { kind: 'refused', error_code: 1010, status: 200 }, true],
    ['no token', () => call({ url: `${base}/note`, token: undefined }), { kind: 'refused', error_code: 1, status: 200 }, true],
  ]
  for (const [name, run, expected, expired] of cases) {
    it(`${name}: ${expected.kind} ${expected.error_code}, isAuthExpired ${expired}`, async () => {
      const e = await failure(run())
      expect(e).toBeInstanceOf(PrevioletError)
      expect(e).toBeInstanceOf(Error)
      expect(e).toMatchObject(expected)
      expect(e.error).toBeTruthy()
      expect(e.exception_class).toBe('FakePrevioletException')
      expect(isAuthExpired(e)).toBe(expired)
    })
  }

  const faults = [
    ['a redirect', { redirectTo: 'https://elsewhere.test/x' }, { kind: 'redirect', status: 302 }],
    ['HTTP 500', { status: 500 }, { kind: 'server', status: 500 }],
    ['HTML with HTTP 502', { raw: '<html>', status: 502 }, { kind: 'server', status: 502 }],
    ['HTML with HTTP 200', { raw: '<html>', status: 200 }, { kind: 'invalid_response', status: 200 }],
    ['a dropped connection', { networkError: true }, { kind: 'network' }],
  ]
  for (const [name, fault, expected] of faults) {
    it(`${name} is ${expected.kind}`, async () => {
      fake.fail(fault)
      const e = await failure(call({ url: `${base}/note` }))
      expect(e).toBeInstanceOf(PrevioletError)
      expect(e).toMatchObject(expected)
      expect(isAuthExpired(e)).toBe(false)
    })
  }

  it('does not follow a redirect', async () => {
    fake.fail({ redirectTo: 'https://elsewhere.test/x' })
    await failure(call({ url: `${base}/note` }))
    expect(fake.requests.length).toBe(1)
  })

  it('times out', async () => {
    fake.fail({ delayMs: 300 })
    const e = await failure(call({ url: `${base}/note`, timeoutMs: 50 }))
    expect(e).toMatchObject({ kind: 'timeout' })
  })

  it('never puts the token in an error', async () => {
    const runs = [
      () => call({ url: `${base}/missing` }),
      () => { fake.fail({ status: 500 }); return call({ url: `${base}/note` }) },
      () => { fake.fail({ raw: '<html>' }); return call({ url: `${base}/note` }) },
      () => { fake.fail({ networkError: true }); return call({ url: `${base}/note` }) },
      () => { fake.fail({ redirectTo: 'https://elsewhere.test/x' }); return call({ url: `${base}/note` }) },
      () => { fake.fail({ delayMs: 300 }); return call({ url: `${base}/note`, timeoutMs: 50 }) },
      () => { fake.fail({ errorCode: 1010 }); return call({ url: `${base}/note` }) },
    ]
    for (const run of runs) {
      const e = await failure(run())
      const text = [e.message, e.stack, String(e), JSON.stringify(e)].join('\n')
      expect(text.includes(token)).toBe(false)
    }
  })

  it('keeps the server text out of the message', async () => {
    const e = await failure(call({ url: `${base}/note`, token: 'not-a-token' }))
    expect(e.message.includes(e.error)).toBe(false)
  })

  it('sends FormData without setting a Content-Type', async () => {
    const seen = []
    const recording = (url, init) => { seen.push(init); return fake.fetch(url, init) }
    const form = new FormData()
    form.append('file_name', 'a.txt')
    fake.fail({ path: '/__/storage', body: { result: true } })
    await request({ fetchImpl: recording, url: `${base}/__/storage`, method: 'POST', token, body: form })
    expect(seen[0].body).toBe(form)
    expect(Object.keys(seen[0].headers).map(key => key.toLowerCase())).not.toContain('content-type')
  })
})

describe('serializeQuery, equal to 1.x (buildURL of version 0.21)', () => {
  const cases = [
    [{ _limit: 10, _offset: 20, _sort: '_created.desc' }, '_limit=10&_offset=20&_sort=_created.desc'],
    [{ _q: 'Hala Nord, 2024 – ă/î$:', catalog_not: 'Catalog 1964' }, '_q=Hala+Nord,+2024+%E2%80%93+%C4%83%2F%C3%AE$:&catalog_not=Catalog+1964'],
    [{ symbol_in: ['A1', 'B 2'], user: 'abc', empty: '', n: null, u: undefined }, 'symbol_in[]=A1&symbol_in[]=B+2&user=abc&empty='],
    [{ 'item.symbol': 'x', flag: true, zero: 0 }, 'item.symbol=x&flag=true&zero=0'],
    [{ when: new Date('2026-12-11T10:00:00Z'), obj: { a: 1, b: [1, 2] } }, 'when=2026-12-11T10:00:00.000Z&obj=%7B%22a%22:1,%22b%22:[1,2]%7D'],
  ]
  for (const [params, query] of cases) {
    it(query, () => expect(serializeQuery(params)).toBe(query))
  }

  it('adds the query to an address that already has one', async () => {
    await call({ url: `${base}/note?_fields%5Bname%5D=1`, query: { _limit: 2 } })
    expect(fake.requests.at(-1).search).toBe('?_fields%5Bname%5D=1&_limit=2')
  })
})
