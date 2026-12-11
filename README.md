# Previolet

[Previolet][home] provides the interface, infrastructure and tools you need to build, manage and grow your application. Featuring a realtime database, powerful authentication and cloud functions, teams also use Previolet to organize their work.

This SDK is intended for end-user client access for Web, mobile Web (e.g. React Native, VueJs, Angular), Node.js (18 or later) desktop, servers or IoT devices.

## Get the code

### NPM bundler

The Previolet JavaScript npm package contains code that can be run in the browser after combining the modules you use with a package bundler.

Install the Previolet npm module:

```
$ npm init
$ npm install --save previolet
```

In your code, you can initialize the SDK using:

```js
var PrevioletSDK = require('previolet').default
var sdk = new PrevioletSDK({
  instance: 'cXXXXXXXX',
  region: 'eu.west1',           // Application region (optional)
  tokenFallback: 'tk-XXXXXXXX', // Persistent token (optional)
  appVersion: '1.0.0',          // Your custom app version (optional)
})
```

### Script include

Include Previolet in your web application via a `<script>` tag:

```html
<body>
  <script src="https://cdn.jsdelivr.net/npm/previolet/dist/previolet-sdk.min.js"></script>

  <script>
    // Initialize Previolet
    var sdk = new PrevioletSDK({ ... })
  </script>
</body>
```

## Upgrading from 1.x

Version 2.0.0 is a major release. What changes for callers:

- **Requests use `fetch`** (`globalThis.fetch`, or the `fetch` option), so it runs in current browsers and in Node 18 or later with no adapter. The options `xhrAdapter` and `requestAdapterName` are removed: delete them (for example `xhrAdapter: axios.defaults.adapter`). axios is no longer a dependency.
- **Every failure throws a `PrevioletError`**, an `Error` with a `kind`: `refused`, `server`, `timeout`, `network`, `redirect` or `invalid_response`. When Previolet refused the request, the server's `error`, `error_code` and `exception_class` are copied onto it, so checks such as `e.error_code === 1010` keep working. Its `message` never contains the token or the server's text; the text stays in `e.error`.
- **`isAuthExpired(e)`** tells whether the token is missing, expired or not for this instance (error codes 1, 7, 8, 1010, or HTTP 401).
- **`timeoutMs`** (default 30000) limits every request. Redirects are never followed.
- **Without `window.localStorage`** (Node), each instance keeps its own state in memory. In 1.x all instances in a process shared one token. Browsers keep `localStorage` with the same keys, so signed-in users stay signed in.
- **Nothing secret is logged**, in debug mode or not.

```js
import PrevioletSDK, { PrevioletError, isAuthExpired } from 'previolet'

try {
  await sdk.db().select('report').get({ _limit: 10 })
} catch (e) {
  if (isAuthExpired(e)) { /* sign in again */ }
  else if (e instanceof PrevioletError && e.kind === 'timeout') { /* try later */ }
  else throw e
}
```

## On a server

Use one instance per user and request, with the user's token in `tokenOverride`. Such an instance is stateless: it stores nothing, never logs out or signs in as a guest on a token error, and sends no `onAuthStateChanged` calls. Your server keeps the tokens.

```js
const sdk = new PrevioletSDK({ instance: 'cXXXXXXXX', region: 'eu.west1', tokenOverride: userToken })
const reports = await sdk.db().select('report').get({ _limit: 10 })
```

Before a user has a token, sign them in with an e-mailed PIN:

```js
await PrevioletSDK.sendLoginPin({ instance: 'cXXXXXXXX', region: 'eu.west1', email })
const { token, userId, expire } = await PrevioletSDK.loginWithPin({ instance: 'cXXXXXXXX', region: 'eu.west1', email, pin })
```

Both take `baseUrl`, `expireSeconds`, `fetch` and `timeoutMs` too.

The addresses made by `functions().getFunctionIdUrl()`, `storage().getUploadUrl()` and `storage().includeToken()` contain the token. They are meant for browser downloads and uploads: never log them.

## Testing with the fake

The package includes an in-memory fake of the Previolet API for tests, `previolet/testing`. Pass its `fetch` to the SDK:

```js
import { createFakePreviolet } from 'previolet/testing'

const fake = createFakePreviolet({ users: [{ email: 'ana@example.test' }] })
const sdk = new PrevioletSDK({ instance: 'cfake', baseUrl: fake.baseUrl, fetch: fake.fetch, tokenOverride: fake.signIn('ana@example.test') })
```

See [testing/README.md](testing/README.md) for what it imitates.

## Building and the demo

`npm run build` writes `dist/` and `demo/previolet-sdk.js`; they are not committed, and `npm pack` and `npm publish` build them first. To try the demo, run `npm run build`, then serve `demo/` with any static server, for example `python3 -m http.server -d demo 9010`.

[home]: https://previolet.com
