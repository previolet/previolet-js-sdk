import { beforeEach, describe, expect, it } from 'vitest'
import { createFakePreviolet } from '../index.js'
import { startFakePreviolet } from '../node.js'

const ana = 'ana@example.test'
const dan = 'dan@example.test'
let clock = Date.UTC(2026, 0, 1)

const fake = createFakePreviolet({
  now: () => clock,
  users: [{ email: ana, password: 'pw-test' }, { email: dan }],
  collections: { plan: [{ name: 'plus' }] },
  rules: {
    contributor: {
      read: ['report', 'report_file', 'user', 'plan'],
      write: ['report', 'report_file'],
      own: { report: 'context._id', report_file: 'context._id', user: '_id' },
    },
  },
  links: { report_file: { reportId: 'report' } },
})

async function call(path, { as = ana, token, method = 'GET', body } = {}) {
  const auth = token ?? (as ? fake.signIn(as) : undefined)
  const response = await fake.fetch(fake.baseUrl + path, {
    method,
    headers: auth ? { Authorization: auth } : {},
    body: body ? JSON.stringify(body) : undefined,
  })
  return { status: response.status, ...(await response.json()) }
}

const signIn = (name, challenge) => call('/__/auth', { as: null, method: 'POST', body: { name, challenge } })

describe('previolet-fake', () => {
  let anaReports

  beforeEach(() => {
    clock = Date.UTC(2026, 0, 1)
    fake.reset()
    anaReports = fake.seed('report', [
      { reportName: 'Hală fundație', date: 3, catalog: 'Catalog Șchiopu' },
      { reportName: 'Depozit', date: 1, catalog: 'Catalog 1964' },
      { reportName: 'Anexă', date: 2 },
    ], { owner: ana })
    fake.seed('report', [{ reportName: 'Al lui Dan', date: 9 }], { owner: dan })
    fake.seed('report_file', [{ name: 'Corp', reportId: [anaReports[0]._id] }], { owner: ana })
  })

  const names = answer => answer.result.map(row => row.reportName)

  describe('sign in', () => {
    it('accepts a password and returns a token that works', async () => {
      const { result } = await signIn(ana, 'pw-test')
      expect(result.auth.email).toBe(ana)
      expect(result.auth.password).toBe(undefined)
      expect(result.expire).toBe(864000)
      expect((await call('/plan', { token: result.token })).result.length).toBe(1)
    })

    it('sends 4 digit PINs that work once, and keeps older ones valid', async () => {
      expect((await signIn(dan, '_sendEmailPin')).result).toEqual({ emailSent: true })
      const older = fake.lastPin(dan)
      await signIn(dan, '_sendEmailPin')
      const newer = fake.lastPin(dan)
      expect(older).toMatch(/^\d{4}$/)
      expect(older).not.toBe(newer)
      expect((await signIn(dan, `_pin:${older}`)).result.token).toBeTruthy()
      expect((await signIn(dan, `_pin:${newer}`)).result.token).toBeTruthy()
      expect((await signIn(dan, `_pin:${newer}`)).error_code).toBe(332)
    })

    it('answers HTTP 200 with error 332 for wrong details', async () => {
      for (const answer of [await signIn('nobody@example.test', '_sendEmailPin'), await signIn(ana, 'wrong')]) {
        expect(answer.status).toBe(200)
        expect(answer.error_code).toBe(332)
      }
    })

    it('rejects a missing, unknown or expired token', async () => {
      expect((await call('/plan', { as: null })).error_code).toBe(1)
      expect((await call('/plan', { token: 'nope' })).error_code).toBe(1010)
      const token = fake.signIn(ana, 60)
      clock += 61_000
      expect((await call('/plan', { token })).error_code).toBe(1010)
    })
  })

  describe('lists', () => {
    it('returns only the caller\'s rows', async () => {
      expect((await call('/report')).result.length).toBe(3)
      expect(names(await call('/report', { as: dan }))).toEqual(['Al lui Dan'])
      expect((await call('/report/count', { as: dan })).result).toBe(1)
    })

    it('limits to 10 rows unless told otherwise', async () => {
      fake.seed('plan', Array.from({ length: 14 }, (_, index) => ({ name: `p${index}` })))
      expect((await call('/plan')).result.length).toBe(10)
      expect((await call('/plan?_limit=100')).result.length).toBe(15)
    })

    it('sorts and pages', async () => {
      expect(names(await call('/report?_sort=date.desc&_limit=2'))).toEqual(['Hală fundație', 'Anexă'])
      expect(names(await call('/report?_sort=date.asc&_offset=2'))).toEqual(['Hală fundație'])
    })

    it('applies filters, including indexed lists', async () => {
      expect(names(await call('/report?date=1'))).toEqual(['Depozit'])
      expect(names(await call(`/report?_id=${anaReports[2]._id}`))).toEqual(['Anexă'])
      expect(names(await call('/report?catalog_not=Catalog%201964'))).toEqual(['Hală fundație', 'Anexă'])
      expect(names(await call('/report?date_in%5B0%5D=1&date_in%5B1%5D=2'))).toEqual(['Depozit', 'Anexă'])
      expect(names(await call('/report?date_at_min=2'))).toEqual(['Hală fundație', 'Anexă'])
      expect(names(await call(`/report?_q=${encodeURIComponent('fundație')}`))).toEqual(['Hală fundație'])
    })

    it('refuses a list sent as one text value', async () => {
      expect((await call('/report?date_in=1,2')).error_code).toBe(36)
    })

    it('silently ignores a filter on an unknown field', async () => {
      expect((await call('/report?reportNmae=Depozit')).result.length).toBe(3)
    })

    it('matches a link by id and fills it in', async () => {
      const { result } = await call(`/report_file?reportId=${anaReports[0]._id}`)
      expect(result[0].reportId[0].reportName).toBe('Hală fundație')
      expect(fake.rows('report_file')[0].reportId).toEqual([anaReports[0]._id])
    })

    it('masks passwords', async () => {
      expect((await call('/user')).result[0].password).toBe('*******')
    })
  })

  describe('writes', () => {
    it('creates a row owned by the caller, without _updated', async () => {
      const { result } = await call('/report', { method: 'POST', body: { reportName: 'Nou', context: { _id: 'x' } } })
      expect(result.context.email).toBe(ana)
      expect(result._updated).toBe(undefined)
      expect(result._id).toMatch(/^[0-9a-f]{24}$/)
    })

    it('sets _updated only when something changes, and ignores _id in the body', async () => {
      const [first, second] = anaReports
      const path = `/report/${first._id}`
      const same = await call(path, { method: 'PUT', body: { reportName: first.reportName } })
      expect(same.result.update).toBe(0)
      expect(same.result.data._updated).toBe(undefined)
      const changed = await call(path, { method: 'PUT', body: { reportName: 'Altul', _id: second._id } })
      expect(changed.result.update).toBe(1)
      expect(changed.result.data._id).toBe(first._id)
      expect(changed.result.data._updated).toBe(clock / 1000)
      expect(fake.rows('report')[1].reportName).toBe('Depozit')
    })

    it('refuses another user\'s record with HTTP 403 and error 80', async () => {
      const path = `/report/${anaReports[0]._id}`
      for (const options of [{}, { method: 'PUT', body: { reportName: 'x' } }, { method: 'DELETE' }]) {
        const answer = await call(path, { ...options, as: dan })
        expect(answer.status).toBe(403)
        expect(answer.error_code).toBe(80)
      }
      expect(fake.rows('report')[0].reportName).toBe('Hală fundație')
    })

    it('refuses collections the group has no access to', async () => {
      expect((await call('/plan', { method: 'POST', body: { name: 'x' } })).error_code).toBe(17)
      expect((await call('/missing')).error_code).toBe(18)
    })
  })

  describe('faults', () => {
    it('affects only the matching requests, the given number of times', async () => {
      fake.fail({ path: '/plan', errorCode: 1010, times: 2 })
      expect((await call('/report')).error_code).toBe(undefined)
      expect((await call('/plan')).error_code).toBe(1010)
      expect((await call('/plan')).error_code).toBe(1010)
      expect((await call('/plan')).error_code).toBe(undefined)
    })

    it('can be slow, and stops when aborted', async () => {
      fake.fail({ delayMs: 5000 })
      await expect(fake.fetch(`${fake.baseUrl}/plan`, { signal: AbortSignal.timeout(10) }))
        .rejects.toSatisfy(error => ['AbortError', 'TimeoutError'].includes(error.name))
    })

    it('can drop the connection', async () => {
      fake.fail({ networkError: true })
      await expect(call('/plan')).rejects.toThrow(TypeError)
    })

    it('redirects, and records a followed redirect', async () => {
      const url = `${fake.baseUrl}/plan`
      fake.fail({ redirectTo: 'https://elsewhere.test/x' })
      const response = await fake.fetch(url, { redirect: 'manual' })
      expect(response.status).toBe(302)
      expect(fake.requests.length).toBe(1)
      fake.fail({ redirectTo: 'https://elsewhere.test/x' })
      await fake.fetch(url, { headers: { Authorization: 'secret' } })
      expect(fake.requests.at(-1).url).toBe('https://elsewhere.test/x')
    })
  })

  it('serves the same API over HTTP', async () => {
    const server = await startFakePreviolet({ users: [{ email: ana }], collections: { plan: [{ name: 'plus' }] } })
    try {
      const token = server.fake.signIn(ana)
      const response = await fetch(`${server.url}/plan`, { headers: { Authorization: token } })
      expect((await response.json()).result[0].name).toBe('plus')
      const created = await fetch(`${server.url}/plan`, {
        method: 'POST', headers: { Authorization: token }, body: JSON.stringify({ name: 'wizz' }),
      })
      expect((await created.json()).result.name).toBe('wizz')
      server.fake.fail({ networkError: true })
      await expect(fetch(`${server.url}/plan`, { headers: { Authorization: token } })).rejects.toThrow()
    } finally {
      await server.close()
    }
  })
})
