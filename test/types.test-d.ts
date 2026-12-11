// Compiled, never run: npx -p typescript@5 tsc --noEmit --strict test/types.test-d.ts (where `previolet` resolves).
// Without a tsconfig, tsc targets ES5; this file uses async functions.
/// <reference lib="es2018" />
import PrevioletSDK, { isAuthExpired, PrevioletError, AUTH_EXPIRED_CODES, type Row } from 'previolet'
import { createFakePreviolet } from 'previolet/testing'

const fake = createFakePreviolet({ users: [{ email: 'a@example.test' }] })
const fetch: typeof globalThis.fetch = fake.fetch

async function check(): Promise<void> {
  const sdk = new PrevioletSDK({ instance: 'x', tokenOverride: 't', fetch })
  const rows: Row[] = await sdk.db().select('a').get({ _limit: 1 })
  const id: string = rows[0]._id
  const count: number = await sdk.db().select('a').getCount()
  const pin: { emailSent: boolean } = await PrevioletSDK.sendLoginPin({ instance: 'x', email: 'a@example.test' })
  const signedIn = await PrevioletSDK.loginWithPin({ instance: 'x', email: 'a@example.test', pin: '1234' })
  const token: string = signedIn.token
  const codes: number[] = AUTH_EXPIRED_CODES
  void [id, count, pin, token, codes]

  try {
    await sdk.functions().run('f1', { a: 1 })
  } catch (e) {
    if (isAuthExpired(e)) {
      const code: number | undefined = e.error_code
      void code
    } else if (e instanceof PrevioletError) {
      const kind: 'refused' | 'server' | 'timeout' | 'network' | 'redirect' | 'invalid_response' = e.kind
      void kind
    }
  }
}

void check
