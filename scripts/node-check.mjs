// §2 of docs/sdk-2.0.plan.md: the built SDK against the fake over HTTP, in plain Node, with no adapter option.
import { createRequire } from 'node:module'
import { inspect } from 'node:util'
import { startFakePreviolet } from 'previolet/testing/node'

const require = createRequire(import.meta.url)
const PrevioletSDK = require('../dist/previolet-sdk.js').default
const { isAuthExpired } = require('../dist/previolet-sdk.js')

const a = 'a@example.test'
const b = 'b@example.test'
let clock = Date.now()
const server = await startFakePreviolet({
  now: () => clock,
  users: [{ email: a, password: 'pw-check-a' }, { email: b, password: 'pw-check-b' }],
  collections: { note: [{ t: 1 }, { t: 2 }] },
  rules: { contributor: { read: ['note', 'user'], write: ['note'], own: { user: '_id' } } },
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

  // Three instances in one process, in debug mode, with everything they print kept aside.
  const printed = []
  const original = { log: console.log, error: console.error, warn: console.warn }
  for (const name of Object.keys(original)) console[name] = (...args) => printed.push(args)
  let line
  const tokens = []
  try {
    const sdkA = sdk({ debug: true })
    const sdkB = sdk({ debug: true })
    await sdkA.auth().loginWithUsernameAndPassword(a, 'pw-check-a')
    await sdkB.auth().loginWithUsernameAndPassword(b, 'pw-check-b')
    tokens.push(sdkA.token, sdkB.token)
    const who = async instance => {
      try {
        return (await instance.db().select('user').get()).map(user => user.email).join(',')
      } catch (e) {
        return isAuthExpired(e) ? '(not signed in)' : `(${e.kind} ${e.error_code})`
      }
    }
    line = `instances: a=${await who(sdkA)} b=${await who(sdkB)} fresh=${await who(sdk({ debug: true }))}`
  } finally {
    Object.assign(console, original)
  }
  console.log(line)
  const text = printed.map(args => args.map(value => (typeof value === 'string' ? value : inspect(value, { depth: 6 }))).join(' ')).join('\n')
  console.log('logged token:', tokens.some(token => token && text.includes(token)) ? 'yes' : 'no')
} finally {
  await server.close()
}
