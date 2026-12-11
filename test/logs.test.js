// No secrets in logs, in any mode (S8).
import { inspect } from 'node:util'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakePreviolet } from '../testing/index.js'
import PrevioletSDK from '../src/index.js'

const a = 'a@example.test'
const password = 'pw-secret-for-logs'
const pin = 'pin-secret-7391'
const fake = createFakePreviolet({ users: [{ email: a, password }], pin: () => pin })

let spies
beforeEach(() => {
  fake.reset()
  fake.seed('note', [{ t: 1 }])
  spies = ['log', 'error', 'warn'].map(name => vi.spyOn(console, name).mockImplementation(() => {}))
})
afterEach(() => vi.restoreAllMocks())

const printed = () => spies
  .flatMap(spy => spy.mock.calls.flat())
  .map(value => (typeof value === 'string' ? value : inspect(value, { depth: 6 })))
  .join('\n')

async function settle(promise) {
  try {
    await promise
  } catch {
    // Failures are expected here; only the logs matter.
  }
}

for (const debug of [true, false]) {
  describe(`debug ${debug}`, () => {
    it('a login, requests, failures and a timeout print no token, password or PIN', async () => {
      const secrets = [password, pin]
      const sdk = new PrevioletSDK({ instance: 'cfake', baseUrl: fake.baseUrl, fetch: fake.fetch, debug })
      await sdk.resourcesToLoad

      await sdk.auth().loginWithUsernameAndPassword(a, password)
      secrets.push(sdk.token)
      await sdk.db().select('note').get({ _limit: 1 })
      await sdk.db().select('note').add({ t: 2 })

      fake.fail({ networkError: true })
      await settle(sdk.db().select('note').get())
      fake.fail({ path: '/note', errorCode: 332 })
      await settle(sdk.db().select('note').get())
      fake.fail({ status: 500 })
      await settle(sdk.db().select('note').get())
      fake.fail({ delayMs: 300 })
      sdk.updateOptions({ timeoutMs: 50 })
      await settle(sdk.db().select('note').get())
      sdk.updateOptions({ timeoutMs: 30000 })
      await settle(sdk.auth().loginWithUsernameAndPassword(a, 'wrong-' + password))
      await sdk.auth().sendLoginPin(a)
      await sdk.auth().loginWithUsernameAndPin(a, fake.lastPin(a))
      secrets.push(sdk.token)

      // A refused token logs the user out.
      fake.fail({ path: '/note', errorCode: 1010 })
      await settle(sdk.db().select('note').get())
      await new Promise(resolve => setTimeout(resolve, 20))

      const override = fake.signIn(a)
      secrets.push(override)
      const server = new PrevioletSDK({ instance: 'cfake', baseUrl: fake.baseUrl, fetch: fake.fetch, debug, tokenOverride: override })
      await server.resourcesToLoad
      await server.db().select('note').get()
      fake.fail({ path: '/note', errorCode: 1010 })
      await settle(server.db().select('note').get())
      await PrevioletSDK.sendLoginPin({ instance: 'cfake', baseUrl: fake.baseUrl, fetch: fake.fetch, email: a })
      const signedIn = await PrevioletSDK.loginWithPin({ instance: 'cfake', baseUrl: fake.baseUrl, fetch: fake.fetch, email: a, pin })
      secrets.push(signedIn.token)

      const text = printed()
      if (debug) expect(text.length).toBeGreaterThan(0)
      for (const secret of secrets) {
        expect(typeof secret === 'string' && secret.length > 8).toBe(true)
        expect(text.includes(secret)).toBe(false)
      }
    })
  })
}
