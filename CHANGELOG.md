# Changelog

## 2.0.1

The first 2.x release on npm: it includes everything listed under 2.0.0 below, which was not published on its own.

Bug fixes carried over from 1.x. Nothing changes for code that worked.

- `getRemoteConfig()` returns the merged remote config; it always threw a `TypeError`.
- `remoteConfig().get()` returns a new object and leaves `options.defaultConfig` unchanged; it copied the server's values into the defaults.
- `auth().registerWithIdentityProvider()` logs in after registering (it threw a `TypeError`), and `false` as the 4th argument now skips the login.
- `db().getOne(params)` leaves the caller's `params` unchanged; it added `_limit` to them.
- `db().select('user').update(...)` works with no signed-in user (every `tokenOverride` instance); it threw a `TypeError` after a successful update.
- `browserIdentification.rnd` is drawn between 100000 and 999999, as meant; stored values are kept.
- `db().getDistinct(field, params)` sends `params`; they were ignored.
- `db().messages().notify(...)` sends the signed-in user as `from`; it was always missing.
- `db().messages()` with no collection selected returns its four methods, each rejecting with "Please select a database"; it returned a rejected promise, so `messages().add(...)` threw a `TypeError`.
- The empty `db().fieldExists()`, `db().addField()` and `db().getDistinctCount()` are removed; they did nothing and returned `undefined`.
- Babel is removed from the build, which now needs Node 18 or later, like the SDK.
- webpack (and the `dev` script) is removed: serve `demo/` with any static server.
- `dist/` is built when packing instead of being committed.

## 2.0.0

A major release: projects on `^1.x` get it only when they choose to. See "Upgrading from 1.x" in the README.

- **fetch instead of axios.** Every request uses `fetch` (`globalThis.fetch`, or the new `fetch` option): current browsers and Node 18 or later, with no adapter. Removed: the options `xhrAdapter` and `requestAdapterName`, `src/fetchAdapter/`, `setAxiosDefaultAdapter` and the `overrideAxiosDefaultAdapter` global.
- **`PrevioletError`.** Every failure throws an `Error` with a `kind` (`refused`, `server`, `timeout`, `network`, `redirect`, `invalid_response`). The server's `error`, `error_code` and `exception_class` are copied onto it, so `e.error_code === 1010` keeps working. The message never contains the token or the server's text. `isAuthExpired(e)` and `AUTH_EXPIRED_CODES` are exported.
- **Tests and types.** A Vitest suite; the fake Previolet ships as `previolet/testing` (and `previolet/testing/node` over HTTP); hand-written TypeScript types (`index.d.ts`, `testing/index.d.ts`).
- **One state per instance.** Without `window.localStorage`, each instance has its own memory storage. In 1.x all instances in a Node process shared one, so a new instance acted as the last user who signed in. Browsers keep `localStorage` and the 1.x keys.
- **`tokenOverride` makes an instance stateless:** it stores nothing, does not log out or sign in as a guest on a token error, and sends no `onAuthStateChanged` calls. New static `PrevioletSDK.sendLoginPin()` and `PrevioletSDK.loginWithPin()` for servers.
- **No secrets in logs.** A failed request no longer prints the request (with its `Authorization` header). Debug logs print no token, password, PIN, challenge, headers, bodies or user record.
- **Query parameters** are encoded as in 1.x (arrays as `key[]=v`, objects as JSON, dates as ISO strings, null and undefined left out). Bodies are sent as JSON with `Content-Type: application/json`.
- **Timeouts and redirects.** Requests time out after `timeoutMs` (default 30000). Redirects are never followed.
- **`bucket()` and `trace()`** send their requests; in 1.x they always threw.
- **`window.PrevioletSDK`** is set only in a browser, and the environment-variable instance lookup checks that `process` exists.
- **Dependencies.** The build tools `@babel/core`, `@babel/plugin-proposal-object-rest-spread` and `@rollup/plugin-babel` are now dev dependencies. The only runtime dependency is `md5`.
