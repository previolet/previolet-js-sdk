// §2 of docs/sdk-2.0.plan.md: the built SDK against the fake over HTTP, in plain Node, with no adapter option.
import { createRequire } from 'node:module'
import { startFakePreviolet } from '../testing/node.js'

const require = createRequire(import.meta.url)
const PrevioletSDK = require('../dist/previolet-sdk.js').default
const { isAuthExpired } = require('../dist/previolet-sdk.js')

const a = 'a@example.test'
let clock = Date.now()
const server = await startFakePreviolet({
  now: () => clock,
  users: [{ email: a, password: 'pw-check' }],
  collections: { note: [{ t: 1 }, { t: 2 }] },
})
const { fake, url } = server
const sdk = options => new PrevioletSDK({ instance: 'cfake', baseUrl: url, ...options })

try {
  const rows = await sdk({ tokenOverride: fake.signIn(a) }).db().select('note').get({ _limit: 5 })
  console.log('request:', rows.length === 2 ? 'ok' : `unexpected ${rows.length} rows`)

  try {
    await sdk().auth().loginWithUsernameAndPassword(a, 'wrong')
    console.log('wrong password: accepted')
  } catch (e) {
    console.log('wrong password:', e.kind, e.error_code)
  }

  const shortLived = fake.signIn(a, 60)
  clock += 61_000
  try {
    await sdk({ tokenOverride: shortLived }).db().select('note').get()
    console.log('expired: accepted')
  } catch (e) {
    console.log('expired: isAuthExpired', isAuthExpired(e))
  }
} finally {
  await server.close()
}
