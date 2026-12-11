# Previolet JavaScript SDK 2.0.0: safe on servers, fetch instead of axios

Version 2.0.0 of the `previolet` npm package fixes four problems:

- it cannot send requests in Node without a workaround;
- in Node, every SDK instance shares one stored token;
- failed requests print the token to the console;
- `bucket()` and `trace()` always fail.

It replaces axios with the built-in `fetch`, throws a real `PrevioletError`, ships TypeScript types, and gets a test
suite. The fake Previolet becomes part of the package as `previolet/testing`. It ends with 2.0.0 published to npm, and
with `master` matching it again.

For an AI coding assistant or a developer working in `/Users/vioreldram/Work/previolet-js-sdk`. There is no
`CLAUDE.md`. The first user of 2.0.0 is company-mcp's Kost service
(`/Users/vioreldram/Work/company-mcp/docs/kost-mvp.plan.md`, K14).

| Phase | Status |
|---|---|
| v0 Preconditions and branch | Done |
| v1 Test suite, the fake, guard tests | Done |
| v2 Requests with fetch, PrevioletError | Done |
| v3 One state per instance, no secrets in logs | Done |
| v4 Types, package, README, build | Done |
| v5 Check against staging (with the user) | Not started |
| v6 Release (with the user) | Not started |

## §0 How to work

- **Work on branch `v2`**, made in v0 from `async-variant`.
- **One phase, one commit.** The message is a short imperative sentence, as in this repository's history, starting with the phase: `v2: Send requests with fetch`. Do not push before v6.
- **After every phase:** `npm test && npm run build`. Commit the rebuilt `dist/` and `demo/previolet-sdk.js` with the phase, as this repository does.
- **The record.** At the end of each phase, in that phase's own commit:
  - set its row in the Status table;
  - fill its row in Appendix A, with every difference from this plan.

  A check you did not run is written as "not run".
- **Done means done.** A phase is done only when every item in its "Done when" column is done.
- **Never put a token, password, PIN or key** in code, tests, docs, commits or logs. Tests use the fake only.
- **Do not change other projects.** The one exception is the temporary install of v5 step 3, which is undone in the same step.
- **Publishing to npm, pushing, and moving `master` are v6 steps, done by the user or with the user present.**

## §1 Decisions

The user's own choices are marked **(user)**.

| # | Decision |
|---|---|
| S1 | **(user)** The version is 2.0.0, a major release. Projects on `^1.x` (20 found under `/Users/vioreldram/Work`) do not get it until they choose to. There are no shims for removed options. |
| S2 | **(user)** axios is removed. Every request uses `fetch` (`globalThis.fetch`, or the `fetch` option). This works in current browsers and in Node 18 or later. The options `xhrAdapter` and `requestAdapterName` are removed, along with `src/fetchAdapter/` and `setAxiosDefaultAdapter`. Callers that pass `xhrAdapter: axios.defaults.adapter` (for example `aaylex/process/*.js` and `kost-plus/validate-costs.js`) just delete the option. |
| S3 | **(user)** Every failure throws a `PrevioletError` (an `Error`) with a `kind`. The server's `error`, `error_code` and `exception_class` are copied onto it, so 1.x checks such as `e.error_code === 1010` keep working. `isAuthExpired(e)` is exported. Its message never contains the token or the server's error text; the text stays in `e.error`. |
| S4 | **(user)** A Vitest suite is added. `kost-plus/packages/previolet-fake` moves into `testing/` and is published as `previolet/testing`. Hand-written TypeScript types are added (`index.d.ts`, `testing/index.d.ts`). |
| S5 | **(user)** `v2` starts from `async-variant`, which already contains all of `master` and is what 1.1.7 was published from. At release, `master` is fast-forwarded to `v2`. |
| S6 | **One state per instance.** In 1.x, without `window.localStorage`, every instance in the process shares one fake storage (`src/globals.js`). A second instance that never logged in acts as the last user who did; this was checked on 2026-12-11 with 1.1.7 against the fake. In 2.0, `$window` no longer fakes storage, and each instance without `localStorage` gets its own `MemoryStorage`. Browsers keep `localStorage` as in 1.x, with the same keys. |
| S7 | **A token given in `tokenOverride` makes the instance stateless.** It writes nothing to storage. On a token error it neither logs out nor logs in as a guest. It sends no `onAuthStateChanged` calls. This is how a server uses one instance per user. A browser instance without `tokenOverride` behaves as in 1.x, including logging out on errors 1, 7, 8 and 1010. |
| S8 | **No secrets in logs, in any mode.** `performRequest`'s `console.log(err)` is removed (it printed the `Authorization` header; checked on 2026-12-11). Debug logs print no token, password, PIN or challenge; they write `[hidden]` instead. Debug logs no longer print request headers, bodies or the user record. |
| S9 | **Query parameters are encoded exactly as axios 0.21 did:** arrays as `key[]=v`, objects as JSON, dates as ISO strings, null and undefined left out. Checked on 2026-12-11: the encoder in Step 2.1 gives the same string as axios 0.21.4's `buildURL` on 5 shapes, including Romanian text and `_in` arrays. Bodies are sent as JSON with `Content-Type: application/json`. 1.x sent JSON text under axios's form content type. Staging gave the same answer to both for a wrong login, but that did not prove which one it read, so this is **unverified** until v5 logs in for real. |
| S10 | **Requests time out** after 30 s by default (the `timeoutMs` option). Redirects are never followed (`redirect: 'manual'`), because following one would send the token elsewhere. |
| S11 | `bucket().…` and `trace().…` call an undefined `$axios` in 1.x and always throw. In 2.0 they go through `request()` like every other call. |
| S12 | `$window.PrevioletSDK = PrevioletSDK` runs only in a real browser. The `process.env` lookup in the constructor is guarded with `typeof process !== 'undefined'`; in 1.x it reads `process.env` before checking that `process` exists. |
| S13 | `@babel/core`, `@babel/plugin-proposal-object-rest-spread` and `@rollup/plugin-babel` move from `dependencies` to `devDependencies`: they are build tools. 2.0's only runtime dependency is `md5`. |
| S14 | Guard tests: v1 writes tests of the 1.x behaviour that 2.0 keeps (paths, methods, query encoding, login and logout in a browser-like setting, function calls). They must pass before and after v2–v3. No test is deleted. |
| S15 | No stored data changes. Browser storage keys and encodings stay as in 1.x, so a page updated from 1.1.7 to 2.0.0 keeps its signed-in user. |

## Not in this plan

- Moving any project to 2.0.0. Each project upgrades in its own work; company-mcp is the first.
- Rewriting the SDK in TypeScript, or changing the build tool (Rollup 2 stays).
- The token in URLs made by `functions().getFunctionIdUrl()`, `storage().getUploadUrl()` and `storage().includeToken()`. These are for browser downloads and uploads, and stay as they are; the README warns not to log such URLs.
- `registerWithIdentityProvider` sending `role: 'admin'` from the client. This is a server-side question, reported to the user and left unchanged.
- `npm audit` findings in build tools.

---

## §2 Check it by hand

From v2 on, in `previolet-js-sdk`:

| # | From | Do | Expect |
|---|---|---|---|
| 1 | v2 | `node scripts/node-check.mjs` | Prints `request: ok` (a list through the fake over HTTP, with no adapter option), `wrong password: refused 332`, `expired: isAuthExpired true`. |
| 2 | v3 | same | Also prints `instances: a=a@example.test b=b@example.test fresh=(not signed in)` and `logged token: no`. |
| 3 | v4 | `npm pack`, then in a scratch folder `npm init -y && npm install <path>/previolet-2.0.0.tgz` and `node -e "const P=require('previolet').default; console.log(typeof P, typeof require('previolet/testing').createFakePreviolet)"` | `function function`. The package contains `dist/`, `testing/`, `index.d.ts`, `README.md` and `LICENSE`, and no `src/` or tests (`tar tzf`). |
| 4 | v5 | See Step 5.1 | Staging answers as listed there. |

`scripts/node-check.mjs` is written in v2 and extended in v3. It starts the fake over HTTP
(`previolet/testing/node`'s `startFakePreviolet`) and uses the built `dist/previolet-sdk.js`.

---

## §3 Target code

### Step 1.1: test setup (`package.json`, `vitest.config.js`)

Add the devDependency `vitest` (`^3.2.0`) and the script `"test": "vitest run"`. `vitest.config.js` includes
`test/**/*.test.js` and `testing/test/**/*.test.js`, with `environment: 'node'`. Tests import from `src/`, so they test
the source, not the build.

### Step 1.2: the fake (`testing/`)

Copy `kost-plus/packages/previolet-fake`'s `src/index.js`, `src/node.js`, `src/query.js`, `index.d.ts`, `node.d.ts`,
`README.md` and `test/fake.test.js` into `testing/` as `testing/index.js`, `testing/node.js`, `testing/query.js`,
`testing/index.d.ts`, `testing/node.d.ts`, `testing/README.md` and `testing/test/fake.test.js`. Fix the relative
imports. Change `fake.test.js` from `node:test` to Vitest (`describe`, `it`, `expect`), keeping every case. Nothing in
the fake's behaviour changes. In the README, replace the install section with `import { createFakePreviolet } from
'previolet/testing'`.

### Step 1.3: guard tests (`test/guard.test.js`)

Each test builds an SDK with a `fetch` that records requests and answers like the fake (`fake.fetch`). In v1, while
axios is still in use, the same tests run through a small axios adapter in the test file that calls `fake.fetch`. In v2
that adapter is deleted and `fetch: fake.fetch` is passed instead. The expected values do not change.

| Test | Expects |
|---|---|
| `db().select('note').get({ _limit: 5, _sort: '_created.desc' })` | `GET <base>/note?_limit=5&_sort=_created.desc`, returns the rows |
| `getOne({ x: 1 })`, `getCount({ x: 1 })` | `?x=1&_limit=1`; `GET <base>/note/count?x=1` returns the number |
| `add({ t: 1 })`, `update(id, { t: 2 })`, `delete(id)` | `POST /note`, `PUT /note/<id>`, `DELETE /note/<id>` with JSON bodies |
| `get({ symbol_in: ['A1', 'B 2'] })` | `symbol_in[]=A1&symbol_in[]=B+2` |
| `get({}, { name: 1 })` (field projection) | `?_fields%5Bname%5D=1` (as `urlSerializeObject` builds it) |
| `functions().run('f1', { a: 1 })` | `POST <base>/__/function/f1` with body `{"a":1}`, returns `result` |
| browser-like login | With a `window` stub that has `localStorage`: `auth().loginWithUsernameAndPassword(email, pw)` stores the token under `<md5(origin)[0..8]>.previolet-sdk.token`, `onAuthStateChanged` gets the user, `logout()` clears it and sends `DELETE /__/token` |
| PIN | `sendLoginPin(email)` returns `{ emailSent: true }`; `loginWithUsernameAndPin(email, fake.lastPin(email))` signs in |
| wrong password | the call rejects, and the rejection's `error_code` is `332` |
| token header | every request has `Authorization: <token>` and an `Identification` header |

### Step 2.1: requests (`src/http.js`)

The whole file, as run against the fake on 2026-12-11 (results in §5):

```js
// Every request the SDK makes goes through `request`. It never logs, and its errors never carry the token.

/** Error codes meaning the token cannot be used any more: NO_TOKEN, TOKEN_DOESNT_MATCH_INSTANCE, TOKEN_EXPIRED, INVALID_TOKEN. */
export const AUTH_EXPIRED_CODES = [1, 7, 8, 1010]

export class PrevioletError extends Error {
  constructor(kind, message, details = {}) {
    super(message)
    this.name = 'PrevioletError'
    /** 'refused' | 'server' | 'timeout' | 'network' | 'redirect' | 'invalid_response' */
    this.kind = kind
    this.status = details.status
    // Kept from the server's answer, so 1.x checks such as `e.error_code === 1010` still work.
    this.error = details.error
    this.error_code = details.error_code
    this.exception_class = details.exception_class
  }
}

/** True when the token behind the request is missing, expired or not for this instance. */
export function isAuthExpired(error) {
  return error instanceof PrevioletError
    && (error.status === 401 || AUTH_EXPIRED_CODES.includes(Number(error.error_code)))
}

// The same encoding as axios 0.21's buildURL, which 1.x used: arrays as key[]=v, objects as JSON,
// dates as ISO strings, null and undefined left out.
function encode(value) {
  return encodeURIComponent(value).replace(/%3A/gi, ':').replace(/%24/g, '$').replace(/%2C/gi, ',')
    .replace(/%20/g, '+').replace(/%5B/gi, '[').replace(/%5D/gi, ']')
}

export function serializeQuery(params) {
  const parts = []
  for (const [key, value] of Object.entries(params || {})) {
    if (value === null || value === undefined) continue
    const name = Array.isArray(value) ? key + '[]' : key
    for (let item of Array.isArray(value) ? value : [value]) {
      if (item instanceof Date) item = item.toISOString()
      else if (item !== null && typeof item === 'object') item = JSON.stringify(item)
      parts.push(encode(name) + '=' + encode(item))
    }
  }
  return parts.join('&')
}

const isRawBody = body => (typeof FormData !== 'undefined' && body instanceof FormData)
  || (typeof Blob !== 'undefined' && body instanceof Blob)
  || body instanceof ArrayBuffer || ArrayBuffer.isView(body)
  || (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams)

/**
 * Sends one request and returns the parsed JSON answer ({ result, ... }).
 * Throws PrevioletError; an answer with `error` (Previolet answers errors with HTTP 200) is thrown as 'refused'.
 */
export async function request({ url, method = 'GET', token, identification, query, body, timeoutMs = 30000, fetchImpl }) {
  const doFetch = fetchImpl || globalThis.fetch
  const qs = serializeQuery(query)
  const target = qs ? url + (url.includes('?') ? '&' : '?') + qs : url
  const headers = {}
  if (token) headers.Authorization = token
  if (identification) headers.Identification = identification
  let payload
  if (body !== undefined && body !== null && body !== false) {
    if (isRawBody(body)) payload = body
    else {
      payload = typeof body === 'string' ? body : JSON.stringify(body)
      headers['Content-Type'] = 'application/json'
    }
  }

  let response
  try {
    response = await doFetch(target, {
      method, headers, body: payload,
      // Following a redirect would send the token to another address.
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch (e) {
    if (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) {
      throw new PrevioletError('timeout', `Previolet did not answer within ${timeoutMs} ms`)
    }
    throw new PrevioletError('network', 'Previolet could not be reached')
  }

  const { status } = response
  if (response.type === 'opaqueredirect' || (status >= 300 && status < 400)) {
    throw new PrevioletError('redirect', 'Previolet answered with a redirect, which is not followed', { status })
  }
  let data
  try {
    data = await response.json()
  } catch {
    throw new PrevioletError(status >= 500 ? 'server' : 'invalid_response', `Previolet sent an answer that is not JSON (HTTP ${status})`, { status })
  }
  if (data && typeof data === 'object' && data.error) {
    throw new PrevioletError('refused', `Previolet refused the request (error_code ${data.error_code})`, {
      status, error: data.error, error_code: data.error_code, exception_class: data.exception_class,
    })
  }
  if (status >= 500) throw new PrevioletError('server', `Previolet failed (HTTP ${status})`, { status })
  if (status === 401) throw new PrevioletError('refused', 'Previolet refused the token (HTTP 401)', { status })
  if (status >= 400) throw new PrevioletError('refused', `Previolet refused the request (HTTP ${status})`, { status })
  return data
}
```

### Step 2.2: route every call through `request` (`src/apis/base.js`, `src/index.js`, `src/utils.js`, `src/options.js`)

- **`Base.__call(url, options)`** builds the address with `getBaseUrl(this.sdk.options) + url` and calls `request`
  with these fields:
  - `token`: `this.__getTokenToUse()`;
  - `identification`: `btoa(JSON.stringify(...))`, using `globalThis.btoa`;
  - `query`: `options.params`;
  - `body`: `options.data`;
  - `method`, `timeoutMs` and `fetchImpl`: from `this.sdk.options.timeoutMs` and `this.sdk.options.fetch`.

  The return value is the parsed answer, as `performRequest` gave it, so every API file keeps its `.then(ret => …)`.
- **`Base.__call_log(bucket, options)`** builds the address with `getBaseBucketUrl(...).replace('/v1', '/')`, as
  today, and calls `request` with no token. This fixes S11.
- **`PrevioletSDK.__call(url, options, instance)`** does the same with `this.getDefaultHeaders()` dropped. It was only
  ever an empty object.
- **The answer with `error`.** `request` now throws it as `PrevioletError` before `__checkError` sees it. So the error
  chain runs from a `catch` in `__call`: on a `PrevioletError` with `kind === 'refused'`, `__call` calls
  `__checkError(context, e)`, which rethrows. `__checkError` keeps its logout rule (S7 limits it to instances without
  `tokenOverride`) and its error-chain callbacks, which now receive the `PrevioletError`.
- **Removed:**
  - `performRequest`, `setAxiosDefaultAdapter` and the `overrideAxiosDefaultAdapter` global hook from `src/utils.js`;
  - `src/fetchAdapter/`;
  - the `requestAdapterName` and `xhrAdapter` blocks in the constructor;
  - `axios` from `dependencies`.
- **`src/options.js`:**
  - add `timeoutMs: 30000` and `fetch: null`;
  - remove `xhrAdapter` and `requestAdapterName`.
- **`src/index.js`** exports `PrevioletError` and `isAuthExpired` next to the default export.

### Step 3.1: storage per instance (`src/globals.js`, `src/storage.js`, `src/storage/memory-storage.js`)

- **`src/globals.js`:**
  - `fakeWindow` keeps `location`, `setInterval` and `open`;
  - it loses `localStorage`, `sessionStorage`, `btoa` and `atob`;
  - `$window` is the real `window` only when `typeof window !== 'undefined'`.
- **`src/storage/memory-storage.js`:** a class with an instance `Map` and async `setItem`, `getItem` and `removeItem`.
  `getItem` returns `null` for a missing key, as `localStorage` does.
- **`StorageFactory(options)`**, in this order:
  1. `options.localStorageObject` if it is set;
  2. else, when `options.tokenOverride` is set, a new `MemoryStorage` (S7);
  3. else, when `$window.localStorage` works (the existing try block), `LocalStorage` or `AsyncLocalStorage` as today;
  4. else a new `MemoryStorage`.

  The 1.x fall-through that wrapped the fake `localStorage` is removed.
- **`storageEncode` and `storageDecode`** use `globalThis.btoa` and `globalThis.atob`, so browser keys and values stay
  byte-for-byte the same (S15).

### Step 3.2: stateless with `tokenOverride` (`src/index.js`)

When `options.tokenOverride` is set:

- the `token` setter does not call `storageApi.setItem`;
- `__loadAuthenticationDataFromResponse` is never called;
- `__checkError` neither logs out nor calls `loginAsGuest`;
- `__propagateUserState` does nothing;
- `fetchStoredResources` skips storage, setting `initialSetupCompleted = true` and `browserIdentification` to the
  baseline.

`auth().loginWithUsernameAndPassword`, `sendLoginPin` and `loginWithUsernameAndPin` still work on such an instance and
return the server's `result`. The returned token is not kept: a server keeps tokens itself.

Add `static async loginWithPin({ instance, region, baseUrl, email, pin, expireSeconds, fetch, timeoutMs })` and
`static async sendLoginPin({ instance, region, baseUrl, email, expireSeconds, fetch, timeoutMs })`. `baseUrl` works as the
option of the same name (placeholders `{{instance}}`, `{{region}}`, `{{version}}`; an address without them is used as is). They call `request` directly
and return `{ token, userId, email, expire }` and `{ emailSent }`. These are for servers, which have no instance yet
when a user signs in.

### Step 3.3: no secrets in logs (`src/index.js`, `src/apis/*.js`)

- Delete `console.log(err)` from the old `performRequest` (gone with it in Step 2.2).
- Delete `console.log('Error decoding data', e)`'s second argument; keep the message.
- **Every `debug` log that prints a token, password, PIN, challenge, request headers, request options, a response or
  the user record** is changed to print the event only. For example, `'Logging In with username and password', name,
  challenge` becomes `'Logging in'`. The full list, from `grep -n "console.log" src -r`:
  - in `index.js`: "Logging In with username and password", "Logging In with identity provider", "Saving token",
    "Saving user details", "Updated SDK Options", "Using environment variable as instance";
  - in `base.js`: "Using stored token", "Token is now the fallback option", "Token is now the override option",
    "Using Identification", "> Request";
  - in `index.js` `__call`: "> Request".
- **The constructor's non-debug `console.log`** for the environment instance is removed. It printed whenever the
  placeholder was used.

### Step 4.1: types and package (`index.d.ts`, `package.json`, `README.md`, `CHANGELOG.md`)

- **`index.d.ts`** declares:
  - the default export class `PrevioletSDK`, with the options of `src/options.js` and `fetch` and `timeoutMs`;
  - `auth()`, with every method in `src/index.js`;
  - `db()`, with `select`, `get`, `getOne`, `getCount`, `add`, `update`, `updateByFieldValue`, `delete`,
    `deleteByFieldValue`, `getDistinct`, `getFields`, `getStructure`, `getFilters` and `getViews`;
  - `functions()`, with `run`, `getAll` and `getFunctionIdUrl`;
  - `storage()`, with `upload`, `uploadBase64`, `getAll`, `getUploadUrl` and `includeToken`;
  - `remoteConfig()`, `bucket()`, `trace()`, `app()`, `user()` and `version()`;
  - the static `loginWithPin` and `sendLoginPin`;
  - `PrevioletError`, `isAuthExpired` and `AUTH_EXPIRED_CODES`.

  Rows are `Record<string, any> & { _id: string }`.
- **`package.json`:**
  - `"version": "2.0.0"`, `"engines": { "node": ">=18" }`, `"types": "index.d.ts"`;
  - `"files": ["dist", "testing", "index.d.ts"]`, with `testing/test` excluded through `.npmignore`;
  - the `"exports"` map:
    - `"."` → `{ "types": "./index.d.ts", "import": "./dist/previolet-sdk.es2015.js", "require": "./dist/previolet-sdk.js" }`;
    - `"./testing"` → `{ "types": "./testing/index.d.ts", "default": "./testing/index.js" }`;
    - `"./testing/node"` → `{ "types": "./testing/node.d.ts", "default": "./testing/node.js" }`;
    - `"./dist/*": "./dist/*"`, so deep imports of the built files keep working;
  - the dependency moves of S13.
- **`README.md`:**
  - add "Upgrading from 1.x": the removed options, `PrevioletError`, `fetch` and `timeoutMs`, Node 18;
  - add "On a server": one instance per user with `tokenOverride`, the static PIN calls, and never logging URLs from
    `getFunctionIdUrl`, `getUploadUrl` and `includeToken`;
  - add "Testing with the fake": a link to `testing/README.md`.
- **`CHANGELOG.md`:** a 2.0.0 entry listing S2–S13.
- **The ES module build (`dist/previolet-sdk.es2015.js`)** must import nothing from Node built-ins. Check it with
  `grep -n "from 'node:\|require(" dist/previolet-sdk.es2015.js`, which must find nothing.

### Step 5.1: check against staging (with the user)

The user gives a staging contributor test account of Kost Plus (instance `c32240017`, region `eu.east2`) through
environment variables `PREVIOLET_CHECK_EMAIL` and `PREVIOLET_CHECK_PASSWORD`. They are never written to a file.

1. **`node scripts/staging-check.mjs`** (read-only) does the following and prints one line per step, with no token or
   address:
   - logs in with the password through `auth().loginWithUsernameAndPassword` on an instance without `tokenOverride`;
   - reads `user` with `_limit: 2` and checks that exactly one row comes back;
   - reads `report` with `{ _limit: 2, _sort: '_created.desc', catalog_not: 'Catalog 1964' }` and `report/count`;
   - makes a second instance with `tokenOverride` and the same token, and reads `user`;
   - makes a third instance with no token, and checks it is refused with `isAuthExpired` true;
   - logs out.

   This settles S9: a login that works proves the JSON body is read.
2. **PIN:** `PrevioletSDK.sendLoginPin(...)`. The user reads the code from the e-mail and types it into the script's
   prompt (`readline`, not echoed to logs). Then `PrevioletSDK.loginWithPin(...)` gives a token, which reads `user`.
3. **The Kost app in a browser, with the user.**
   1. In `kost-plus`, run `npm install /Users/vioreldram/Work/previolet-js-sdk/previolet-2.0.0.tgz` and `npm run dev`.
   2. Log in, open a report and a fișă, save a fișă with no change, and log out.
   3. Run `git -C /Users/vioreldram/Work/kost-plus checkout package.json package-lock.json && npm install` to undo the
      install.

   Kost's `src/stores/auth.ts` checks `error_code` 1010; S3 keeps that working.

Any difference is written in Appendix A, and v6 waits until it is fixed.

### Step 6.1: release (with the user)

1. `npm test && npm run build`; the tree is clean.
2. **The user** fast-forwards `master` to `v2` (`git checkout master && git merge --ff-only v2`) and tags `v2.0.0`.
3. **The user** runs `npm publish` (it is `latest`) and `git push origin master v2 --tags`.
4. `npm view previolet@2.0.0 version` prints `2.0.0`, and §2 step 3 passes when installed from the registry instead of
   the tarball.

---

## §4 Phases

| Phase | Steps | Done when |
|---|---|---|
| v0 | — | `previolet-js-sdk` is on `async-variant` with a clean tree. Branch `v2` is made from it; `npm run build` gives the same `dist/` as committed (`git status` clean after the build). The starting commit is recorded. This plan is committed on `v2`. If the tree is not clean, or another session works in this repository, stop and ask. Status and Appendix A updated in the phase's commit. |
| v1 | 1.1–1.3 | `npm test` passes on the 1.x code: the fake's own tests and the guard tests. Status and Appendix A updated in the phase's commit. |
| v2 | 2.1–2.2 | Guard tests pass unchanged. `http.test.js` passes (§5). `grep -rn "axios" src package.json` finds nothing. §2 step 1 walked. Status and Appendix A updated in the phase's commit. |
| v3 | 3.1–3.3 | `state.test.js` and `logs.test.js` pass, and the guard tests still pass. §2 steps 1–2 walked. Status and Appendix A updated in the phase's commit. |
| v4 | 4.1 | `npm test && npm run build`. A `types.test-d.ts` compiles with `npx -p typescript@5 tsc --noEmit --strict test/types.test-d.ts`. §2 steps 1–3 walked. Status and Appendix A updated in the phase's commit. |
| v5 | 5.1 | **With the user.** The three parts of Step 5.1 are done, and their results are written in Appendix A, with no token or address. Status and Appendix A updated in the phase's commit. |
| v6 | 6.1 | **With the user.** Published; `master` and the tag pushed; registry check passed. Status and Appendix A updated in the phase's commit. |

---

## §5 Tests

None needs a network: every test uses the fake (`testing/`), through its `fetch` or over local HTTP.

| Test file | Covers |
|---|---|
| `testing/test/fake.test.js` | The fake's own cases, unchanged (moved from `node:test`). |
| `test/guard.test.js` | The 1.x behaviour 2.0 keeps (Step 1.3); passes before and after v2–v3. |
| `test/http.test.js` | `request` and `serializeQuery`, with the cases of the table below. Also: the axios-equality cases of S9, as fixed strings (below); a token never appears in any error message; a `FormData` body is sent without a `Content-Type`; a `timeoutMs` of 50 against `fake.fail({ delayMs: 300 })` is `timeout`. |
| `test/state.test.js` | **two instances signed in as two users each read only their own rows, and a third instance that never signed in is refused** (the 1.x bug); a `tokenOverride` instance writes nothing to `localStorageObject` (a spy) and does not log out on 1010 (no `DELETE /__/token`); a browser-like instance still logs out on 1010; storage keys in a browser-like setting equal 1.1.7's (`<md5(origin)[0..8]>.previolet-sdk.token`); `bucket(1).…` and `trace().…` send a request instead of throwing. |
| `test/logs.test.js` | With `console.log`, `console.error` and `console.warn` spied: in debug mode and not, a login, a failed request, a refused request and a timeout never print the token, the password or the PIN. |
| `test/types.test-d.ts` | Compiles: `new PrevioletSDK({ instance: 'x', tokenOverride: 't', fetch })`, `sdk.db().select('a').get({ _limit: 1 })`, `catch (e) { if (isAuthExpired(e)) … }`, and `import { createFakePreviolet } from 'previolet/testing'`. |

Results of `request` against the fake, from running Step 2.1's code on 2026-12-11. If yours differ, the bug is in your
code:

| Case | Result |
|---|---|
| `POST /note` with `{ t: 1 }` | OK, `{ result: { _id, t: 1, … } }` |
| `GET /note` with `{ _limit: 5, _sort: '_created.desc' }` | OK, `{ result: [ … ] }` |
| `GET /note/count` | OK, `{ result: 1 }` |
| `POST /__/auth` with a JSON string body | OK, `result` has `token`, `auth`, `instance`, `expire`, `data` |
| wrong password | `refused`, `error_code` 332, HTTP 200, `isAuthExpired` false |
| unknown token | `refused`, 1010, HTTP 200, `isAuthExpired` true |
| no token | `refused`, 1, HTTP 200, `isAuthExpired` true |
| `fake.fail({ redirectTo })` | `redirect`, HTTP 302 |
| `fake.fail({ status: 500 })` | `server`, HTTP 500 |
| `fake.fail({ raw: '<html>', status: 502 })` | `server`, HTTP 502 |
| `fake.fail({ raw: '<html>', status: 200 })` | `invalid_response`, HTTP 200 |
| `fake.fail({ networkError: true })` | `network` |
| `delayMs: 300`, `timeoutMs: 50` | `timeout` |

Query strings that must equal axios 0.21.4's `buildURL` (checked on 2026-12-11):

| Params | Query |
|---|---|
| `{ _limit: 10, _offset: 20, _sort: '_created.desc' }` | `_limit=10&_offset=20&_sort=_created.desc` |
| `{ _q: 'Hala Nord, 2024 – ă/î$:', catalog_not: 'Catalog 1964' }` | `_q=Hala+Nord,+2024+%E2%80%93+%C4%83%2F%C3%AE$:&catalog_not=Catalog+1964` |
| `{ symbol_in: ['A1', 'B 2'], user: 'abc', empty: '', n: null, u: undefined }` | `symbol_in[]=A1&symbol_in[]=B+2&user=abc&empty=` |
| `{ 'item.symbol': 'x', flag: true, zero: 0 }` | `item.symbol=x&flag=true&zero=0` |
| `{ when: new Date('2026-12-11T10:00:00Z'), obj: { a: 1, b: [1, 2] } }` | `when=2026-12-11T10:00:00.000Z&obj=%7B%22a%22:1,%22b%22:[1,2]%7D` |

---

## §6 What done looks like

1. §2 walked from step 1 to step 4, and v5's staging checks done with the user.
2. The Status table and Appendix A are complete, with every difference from the plan.
3. `npm test && npm run build` pass, and `git status` is clean after the build.
4. `grep -rn "axios\|fetchAdapter\|xhrAdapter\|requestAdapterName" src package.json index.d.ts` finds nothing (comments count).
5. `grep -rn "console\.\(log\|error\|warn\)" src` shows no line that prints a token, password, PIN, challenge, header, request options or response.
6. `grep -n "localStorage\|sessionStorage" src/globals.js` finds nothing.
7. `npm view previolet version` prints `2.0.0`, and `master`, `v2` and the tag `v2.0.0` point at the same commit.

---

## Appendix A: Implementation record

**Starting commit:** `3490ca8` (Add token url sanity check), branch `async-variant`, tree clean apart from this plan.

| Phase | Commit | Notes |
|---|---|---|
| v0 | `4c589cd` | Branch `v2` made from `async-variant` at `3490ca8`. `npm run build` (Node 24.2.0, npm 11.3.0) left `git status` clean apart from `docs/`: the committed `dist/` and `demo/previolet-sdk.js` are reproduced. One worktree, no other session working in this repository. |
| v1 | `2709961` | `npm test`: `testing/test/fake.test.js` 21 passed, `test/guard.test.js` 10 passed, on the unchanged 1.x source. `npm run build` passed; `dist/` changed only in the bundled copy of `package.json` (new `test` script and `vitest`), because `src/index.js` imports the whole `package.json`. |
| v2 | `84f17ad` | `npm test`: 52 passed (fake 21, guard 10 with only the adapter swapped for `fetch: fake.fetch`, http 21). Every row of the §5 `request` table and all 5 query strings came out as listed. `grep -rn "axios" src package.json` finds nothing; no built file contains `axios`; `dist/previolet-sdk.min.js` went from 50852 to 32082 bytes. §2 step 1 walked: `request: ok`, `wrong password: refused 332`, `expired: isAuthExpired true`. |
| v3 | `8b504ba` | `npm test`: 65 passed (fake 21, guard 10 unchanged, http 21, state 11, logs 2). The logs test was checked to fail when "Saving token" printed the token again. `grep -n "localStorage\|sessionStorage" src/globals.js` finds nothing. §2 steps 1-2 walked: the three step 1 lines, then `instances: a=a@example.test b=b@example.test fresh=(not signed in)` and `logged token: no`. |
| v4 | (this commit) | `npm test`: 67 passed (6 files; `test/package.test.js` added). `npm run build` passed, and `git status` was clean after it; `grep -n "from 'node:\|require(" dist/previolet-sdk.es2015.js dist/previolet-sdk.mjs` finds nothing; §6 items 4 and 6 find nothing. §2 steps 1-2 walked again (same five lines, fake imported as `previolet/testing/node`). §2 step 3 walked: `npm pack`, offline install in a scratch folder, `function function`; `tar tzf` shows `dist/` (7 files), `testing/` (without `test/`), `index.d.ts`, `index.d.mts`, `README.md`, `LICENSE`, `package.json`, and no `src/` or tests. `import` and `require` of `previolet` and `previolet/testing` checked on Node 18.18.0, 20.11.0, 22.13.1 and 24.21.0. `test/types.test-d.ts` compiles with `tsc --noEmit --strict` (TypeScript 5.9.3), and also with `--moduleResolution bundler` and, as an `.mts` file, `nodenext`. |

### Differences from this plan

| Phase | Difference | Reason |
|---|---|---|
| v0 | None. | |
| v1 | `npm install` put `vitest` 3.2.7 in the lock and npm 11 rewrote `package-lock.json` from lockfile version 1 to 3. `package.json` keeps the plan's range `^3.2.0`. | npm 11 always writes version 3. |
| v1 | Added `testing/package.json` with `{ "type": "module" }`. | The fake is ES modules and the root package has no `"type"`; without it Node would read `testing/*.js` as CommonJS (Node 18) or warn while guessing (Node 22+). |
| v1 | The guard tests' database and function calls use an instance with `tokenOverride`; the sign-in tests (login and logout, PIN, wrong password) use the `window` stub, loaded after `vi.resetModules()`. | In 1.x, instances in Node share one stored token, so plain instances would leak state between tests; `$window` is chosen when the module loads. |
| v1 | The fake does not serve `DELETE /__/token` or `/__/function/*` (it answers error 17), so those two tests give the answer with `fake.fail({ path, body: { result } })`. | The fake does not imitate them (its README says so); the fake itself is unchanged. |
| v1 | `testing/README.md` keeps its heading `previolet-fake`; the install section and the two import lines use `previolet/testing` and `previolet/testing/node`. | Only the install section was asked for; the imports would otherwise be wrong. |
| v2 | `src/http.js` is as written in Step 2.1 except one comment: "axios 0.21's buildURL" became "buildURL of the HTTP library 1.x used (version 0.21)". | v2's "Done when" and §6 item 4 require `grep -rn "axios" src` to find nothing, comments included. |
| v2 | `PrevioletSDK.__call` sends no `Authorization` or `Identification` header. | 1.x sent only `getDefaultHeaders()` there, which was always empty; sign-in, guest and logout requests did not carry them. |
| v2 | `logout` and `loginAsGuest` pass `checkError: false` to `PrevioletSDK.__call`; `loginAsGuest` turns a refused answer back into the 1.x path (`if (ret.error_code) logout()`). | In 1.x neither ran `__checkError` on its answer; running it would let a failed guest login call `loginAsGuest` again. A refused logout now rejects (S3). |
| v2 | In `PrevioletSDK.__checkError`, the logout or guest login it starts has `.catch(() => {})`, and `context.user().data.guest` is read only when `data` is set. | Nobody awaits that call, and its `DELETE /__/token` is itself refused once the token is dead, so it would be an unhandled rejection (which ends a Node process). With no user signed in, 1.x threw a `TypeError` here instead of the server's error. |
| v2 | `src/apis/trace.js` reads `$window.location` instead of `window.location`. | In Node `window` does not exist, so `trace().add()` threw a `ReferenceError` before reaching `request()` (S11). |
| v2 | `index.js` also exports `AUTH_EXPIRED_CODES`. | Step 4.1 declares it in `index.d.ts`. |
| v2 | `scripts/node-check.mjs` imports the fake as `../testing/node.js`. | `previolet/testing/node` resolves only once v4 adds the `exports` map; v4 switches it. |
| v3 | `fakeWindow` also keeps `isFakeWindow: true`. | Harmless marker, not storage; Step 3.1 did not mention it. |
| v3 | A `tokenOverride` instance also skips the storage writes of the `currentUser`, `currentApp` and `browserIdentification` setters, and `__loadAuthenticationDataFromResponse` returns at once (instead of every call site skipping it). On such an instance `loginWithUsernameAndPassword` (and so the PIN calls) returns the whole `result`, with `token`; on other instances it still returns `result.data`. | S7 says it writes nothing to storage; the state test checks `setItem`, `removeItem` and `getItem` are never called on the spy. "Return the server's result" in Step 3.2. |
| v3 | `onAuthStateChanged(callback)` on a `tokenOverride` instance still answers the registration once with `false`; later changes are never sent. | That answer is the method's own return, not a state change. |
| v3 | Both environment-instance messages are now debug-only ("not found" too), and print no value. | Step 3.3 removes the non-debug log; the "not found" one was non-debug as well. |
| v3 | Besides the list in Step 3.3, these debug logs now print the event only: "Using fallback tokenFallback", "Using fallback tokenOverride" (they printed the token), "Cannot add function to error chain" (it printed the SDK, whose options hold the token), "User is logged in", "Triggering onAuthStateChanged callback", "Saving application details", and "Backend error details" / "Propagating error" (now "Backend error" with `error_code`). | The rule of Step 3.3: no token, user record or response in a log. |
| v3 | The static calls throw `Error('email required')` / `Error('pin required')` for a missing value, as the instance methods do; `sendLoginPin` returns `{ emailSent: Boolean(...) }`. | Not specified. |
| v3 | `state.test.js`'s bucket case uses `bucket().select(1).add(...)`. | `bucket()` takes no argument; the bucket is chosen with `select`. |
| v3 | `state.test.js` and `logs.test.js` use fake-only passwords and a fake PIN string (`pin` option of the fake) so a 4-digit PIN cannot match a timestamp by chance. | Determinism. |
| v4 | Rollup also writes `dist/previolet-sdk.mjs` (the same ES build as `dist/previolet-sdk.es2015.js`, which stays), and `exports["."].import` points at it. | With `./dist/previolet-sdk.es2015.js`, `import P from 'previolet'` failed on Node 18.18.0 and 20.11.0 ("Named export ... not found. The requested module 'previolet' is a CommonJS module"): the package has no `"type"`, so Node reads that `.js` file as CommonJS. S2 promises Node 18 or later. |
| v4 | `exports["."]` is `{ "import": { "types": "./index.d.mts", "default": "./dist/previolet-sdk.mjs" }, "require": { "types": "./index.d.ts", "default": "./dist/previolet-sdk.js" } }`; `index.d.mts` is a copy of `index.d.ts`, listed in `"files"`, and `test/package.test.js` fails if the two differ (it also checks every `exports` target exists). | With one `types` for both, TypeScript under `NodeNext` (what company-mcp uses, with `"type": "module"`) reads `index.d.ts` as CommonJS, so `new PrevioletSDK(...)` failed with "This expression is not constructable" (checked with TypeScript 5.9.3). |
| v4 | `index.d.ts` starts with `/// <reference lib="es2018.asyncgenerator" />`, and `test/types.test-d.ts` with `/// <reference lib="es2018" />`. | The plan's `tsc` command has no tsconfig, so it targets ES5: `AsyncGenerator` (for `db().iterator()`) and `async` functions do not compile without them. |
| v4 | The type check ran with an installed TypeScript 5.9.3 (`/Users/vioreldram/Work/cli/node_modules/typescript`, read only), not `npx -p typescript@5`, and in the scratch folder of §2 step 3, not in this repository. | `npx` would download TypeScript (no network allowed here; not in the npm cache). Without a tsconfig, `tsc` resolves modules the Node 10 way, which ignores `exports`, so `previolet` and `previolet/testing` resolve only where they are installed. |
| v4 | §2 step 3's install ran as `npm install --offline` of the tarball plus `md5`, `charenc`, `crypt` and `is-buffer` packed from this repository's `node_modules`. | `md5`'s registry metadata was not in the npm cache, and no network was allowed. The tarball itself is installed as in the plan. |
| v4 | `.npmignore` is `testing/.npmignore` (one line, `test`). | A root `.npmignore` does not override `"files"`; one in the subfolder does. |
| v4 | `index.d.ts` also declares `getSelected`, `getRaw`, `getAll`, `serverInfo` and `iterator` on `db()`, `select` on `bucket()`, `updateOptions`, `resourcesToLoad`, `token`, and the `fallback` option. | They exist in `src/`; leaving them out would make working code fail to compile. `db().messages()` is not declared. |
| v4 | The README intro now says "Node.js (18 or later)" and mentions servers. | Matches S2. |

### Live runs

| Phase | What ran | Result | Cost |
|---|---|---|---|
| v0 | `npm run build` | `dist/` unchanged | none |
| v1 | `npm install --save-dev vitest@^3.2.0` | vitest 3.2.7 installed | npm registry download |
| v1 | `npm test && npm run build` | 31 tests passed; build passed | none |
| v2 | `npm test && npm run build`; `node scripts/node-check.mjs` | 52 tests passed; build passed; §2 step 1 as expected | none |
| v3 | `npm test && npm run build`; `node scripts/node-check.mjs` | 65 tests passed; build passed; §2 steps 1-2 as expected | none |
| v4 | `npm test && npm run build`; `node scripts/node-check.mjs`; `npm pack`; offline install in a scratch folder; Node 18/20/22/24 import and require; `tsc` 5.9.3 | 67 tests passed; build passed; §2 steps 1-3 as expected | none |
| v5 | Staging check | not run (with the user) | |
| v6 | Release | not run (with the user) | |
