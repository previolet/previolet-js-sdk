# Previolet JavaScript SDK 2.0.1: bug fixes and a simpler codebase

2.0.1 fixes small bugs that 2.0.0 still carries from 1.x. It also makes the code shorter, with no change to what
callers see: one helper per kind of request, no dead error checks, one logging helper, and a lighter build. It ends with
2.0.1 published to npm.

For an AI coding assistant or a developer working in `/Users/vioreldram/Work/previolet-js-sdk`. It builds on
`docs/sdk-2.0.plan.md` (2.0.0), whose rules still apply. There is no `CLAUDE.md`.

| Phase | Status |
|---|---|
| w0 Preconditions and branch | Done |
| w1 Guard tests for every public call | Done |
| w2 Bug fixes | Done |
| w3 Simpler code (no behaviour change) | Done |
| w4 Lighter build and repository | Done |
| w5 Release (with the user) | Not started |

## §0 How to work

- **Work on branch `fix/2.0.1`**, made in w0 from `v2`.
- **One phase, one commit.** The message is a short imperative sentence starting with the phase: `w2: Fix getRemoteConfig and five other bugs`. Do not push before w5.
- **After every phase:** `npm test && npm run build`, then `node scripts/node-check.mjs`, which must print the five lines listed in `docs/sdk-2.0.plan.md` §2 (steps 1–2).
- **The record.** At the end of each phase, in that phase's own commit:
  - set its row in the Status table;
  - fill its row in Appendix A, with every difference from this plan.

  A check you did not run is written as "not run".
- **Done means done.** A phase is done only when every item in its "Done when" column is done.
- **w3 changes structure only.** If a w1 guard test has to change in w3, the change is wrong: undo it, and do not edit the test.
- **Leave `scripts/staging-check.mjs` alone.** It is untracked on purpose: it belongs to 2.0.0's phase v5. Do not commit, move or delete it.
- **Never put a token, password or PIN** in code, tests, docs, commits or logs. Tests use the fake or a recording `fetch` only.
- **Publishing, pushing and moving `master` are w5 steps, done by the user or with the user present.**

## §1 Decisions

| # | Decision |
|---|---|
| P1 | **(user)** These changes ship as 2.0.1, after 2.0.0, not in it. 2.0.0 keeps the behaviour its staging check tests. |
| P2 | `fix/2.0.1` starts from `v2`. If 2.0.0's v5 or v6 adds commits to `v2`, rebase `fix/2.0.1` onto it before w5. |
| P3 | **w1's tests pin today's behaviour.** For each public call, the test asserts what v2 sends (method, path, query, body) and what the call returns for a given answer. These values are recorded by running the v2 code, not taken from this plan. They are the guard for w3. |
| P4 | **Bug fixes change behaviour, but only where the old behaviour was broken** (§3, Step 2.1). Each fix has its own test. Each changes one w1 test at most, and the commit message names it. |
| P5 | **Three empty methods are removed:** `db().fieldExists()`, `db().addField()` and `db().getDistinctCount()`. They returned `undefined`, are not in `index.d.ts`, and no project under `/Users/vioreldram/Work` calls them (searched on 2026-12-11). |
| P6 | **The error chain is removed.** `Base.addToErrorChain`, `Base.errorChain` and `Base.__checkError` exist only to pass a refused request from an API object to the SDK's `__checkError`, which logs out on errors 1, 7, 8 and 1010. They are replaced by one direct call. No project calls `addToErrorChain` (searched on 2026-12-11). |
| P7 | **The `__checkError(…, ret)` calls after a successful request are removed** (14 in `src/apis/database.js`, 1 in `src/apis/storage.js` and 5 in `src/index.js`). Since 2.0.0, `request()` throws any answer that has `error`, so by the time `.then` runs, `ret.error` is never set and these calls do nothing. |
| P8 | **Babel is removed from the build.** 2.0.0 already needs `fetch` and `AbortSignal.timeout` (Node 18, browsers from 2022), which all support object spread and async generators. Checked on 2026-12-11: without Babel, all eight build outputs are made, the 67 tests pass, `node-check` prints its five lines, and `previolet-sdk.min.js` is 30,985 bytes. |
| P9 | **`dist/` and `demo/previolet-sdk.js` are no longer committed.** They are built before packing (`"prepack": "npm run build"`), so the npm package still contains `dist/`. All eight build outputs stay, with the same names: removing any is a 3.0 change. |
| P10 | **webpack and webpack-dev-server are removed,** along with `webpack.config.js`, `cross-env` and the `dev` script. They only served `demo/`. The README says how to serve it with a static server. |
| P11 | **No stored data changes.** Storage keys, encodings and the browser identification fields stay the same. |

## Not in this plan

- Removing build formats (AMD, IIFE, `common`, `es2015`), or making `"module"` point at an ES module build. Both belong to 3.0.
- Merging `LocalStorage` and `AsyncLocalStorage`. `sdk.storageApi` is reachable by callers, and with `localStorageAsync: false` it returns values directly, not in a promise.
- The token in URLs (`getFunctionIdUrl`, `getUploadUrl`, `includeToken`), and `role: 'admin'` in `registerWithIdentityProvider`. Both are unchanged, as in 2.0.0.
- `db().select()` setting state on the shared `db()` object, so two `select()` calls on one instance race. Changing that changes how every caller writes queries.
- `getDefaultHeaders()` and the `headers` getter. They are unused inside the SDK but public.

---

## §2 Check it by hand

After every phase, in `previolet-js-sdk`:

| # | From | Do | Expect |
|---|---|---|---|
| 1 | w1 | `node scripts/node-check.mjs` | The five lines of `docs/sdk-2.0.plan.md` §2, steps 1–2. |
| 2 | w4 | `rm -rf dist && npm pack --dry-run --json 2>/dev/null \| grep -c '"path": "dist/'` | `7`: packing builds `dist/` first (checked on 2026-12-11 with `prepack` on a copy of `v2`). |
| 3 | w4 | `git status --short` after `npm run build` | Empty: build outputs are ignored. |

---

## §3 Target code

### Step 1.1: guard tests (`test/calls.test.js`)

There is one test per public call below. Each test builds an SDK whose `fetch` records the request and answers
with a fixed JSON body. In each test, an instance with `tokenOverride` makes the call, then the test asserts:

- the method, the path after the base address, the query string and the parsed body;
- the value the call returns.

Run the tests on `v2`'s code and copy what it really does into the expected values (P3). If v2 does something that is
listed as a bug in Step 2.1, assert today's behaviour anyway, and mark the test `// BUG: fixed in w2 (B<n>)`.

| Call | Fixed answer to use |
|---|---|
| `db().serverInfo()`, `db().getAll()` | `{ result: { objects: ['a'] } }` |
| `db().select('note').getRaw({ x: 1 }, { name: 1 })` | `{ result: [{ _id: '1' }] }` |
| `getFields`, `getStructure`, `getFilters`, `getViews`, each with `{ x: 1 }` | `{ result: ['f'] }`, then `{}` |
| `getDistinct('kind', { x: 1 })` | `{ result: ['a'] }` |
| `updateByFieldValue('code', 'A 1', { t: 1 })`, `deleteByFieldValue('code', 'A 1')` | `{ result: { ok: 1 } }`, then `{}` |
| `update(id, data)` on `select('user')`, on an instance with `tokenOverride` (no `currentUser`) | `{ result: { update: 1, data: { _id: id } } }` |
| `db().messages()` on a selected collection: `add`, `notify`, `get`, `delete` | `{ result: [] }` |
| `db().messages()` with no collection selected | — |
| `functions().getAll()` | `{ result: [] }` |
| `storage().upload({ file_name: 'a.txt', file_base64: 'YQ==' })`, `uploadBase64('a.txt', 'YQ==')`, `getAll()` | `{ result: { url: 'u' } }` |
| `remoteConfig().get()` with `defaultConfig: { a: 1, b: 1 }` | `{ b: 2 }`; check `sdk.options.defaultConfig` afterwards |
| `sdk.getRemoteConfig()` | — |
| `auth().forgotPassword('x@example.test', { origin: 'https://o.test' })`, `forgotPasswordConfirmation('p', 'p', 'h')` | `{ result: true }` |
| `auth().loginWithIdentityProvider('google', 'at')` (no `tokenOverride`) | `{ result: { token: 'tk-x', auth: { _id: 'u1' } } }` |
| `auth().registerWithIdentityProvider('google', 'x@example.test', 'at')`, and the same with `false` as the 4th argument | `{ result: { ok: 1 } }`, then the identity answer above |
| `auth().loginAsGuest()` (no `tokenOverride`) | `{ result: { token: 'tk-g' } }` |
| `db().select('note').getOne(params)` | check that `params` is unchanged afterwards |

The fixed answers contain no real token. Strings such as `'tk-x'` are made up for the tests.

### Step 2.1: bug fixes

Each fix has a new test in `test/fixes.test.js`, named for what it promises. Where the fix changes a guard test, delete
the `// BUG` mark and update that one expectation.

| # | Where | Today | After |
|---|---|---|---|
| B1 | `PrevioletSDK.getRemoteConfig()` in `src/index.js` | Calls `this.functions().getRemoteConfig()`, which does not exist, so it always throws a `TypeError`. | `return this.remoteConfig().get()`. |
| B2 | `RemoteConfig.get()` in `src/apis/remote-config.js` | Copies the server's keys into `sdk.options.defaultConfig` itself, so the defaults change after each call. | Returns `{ ...defaultConfig, ...config }` when the answer is an object, and a copy of `defaultConfig` otherwise. `options.defaultConfig` is not changed. |
| B3 | `auth().registerWithIdentityProvider` in `src/index.js` | `trigger_login || true` ignores `false`. After registering, it calls `this.loginWithIdentityProvider`, which is `undefined` on the SDK, so the call always throws a `TypeError` after a successful registration. | `trigger_login` is `true` only when it is `undefined`. Logging in calls `vm.auth().loginWithIdentityProvider(provider, access_token)`. |
| B4 | `db().getOne(params)` | Sets `_limit: 1` on the caller's own `params` object. | Sends `{ ...params, _limit: 1 }`, leaving the caller's object unchanged. |
| B5 | `db().update(id, data)` on `select('user')` | Reads `this.sdk.currentUser._id`, which throws a `TypeError` after a successful update when no user is signed in (any `tokenOverride` instance, so every server). | Checks `currentUser` exists first. |
| B6 | `generateRandomNumber(from, to)` in `src/utils.js` | Returns `from` up to `from + to - 1`. | Returns a whole number from `from` to `to`, both included: `Math.floor(Math.random() * (to - from + 1)) + from`. It is used only for `browserIdentification.rnd`; stored values are kept. |
| B7 | `db().getDistinct(field, params)` | Ignores `params`. | Sends `params` as the query. |
| B8 | `db().messages().notify(...)` | Sends `from: vm.currentUser`, where `vm` is the database API, which has no `currentUser`, so `from` is always missing. | Sends `from: vm.sdk.currentUser`. |
| B9 | `db().messages()` with no collection selected | Returns a rejected promise, so `messages().add(...)` throws `TypeError: … is not a function` and leaves the rejection unhandled. | Returns the same four methods. Each rejects with `new Error('Please select a database')`. |
| B10 | `db().fieldExists`, `db().addField`, `db().getDistinctCount` | Empty: return `undefined`. | Removed (P5). |

`CHANGELOG.md` gets a 2.0.1 entry with one line per fix.

### Step 3.1: one helper per database request (`src/apis/database.js`)

`__callDatabase(options, append)` becomes `__callDatabase(method, append, { params, data } = {})`. Each method becomes
one call plus how it reads the answer, using three helpers at the bottom of the file:

```js
const resultOrAnswer = ret => ret.result ? ret.result : ret
const resultOrEmpty = ret => ret.result ? ret.result : []
const fieldValuePath = (field, value) => '/' + encodeURIComponent(field) + '/' + encodeURIComponent(value)
```

For example:

```js
  add(data) {
    return this.__callDatabase('POST', '', { data: data || {} }).then(resultOrAnswer)
  }

  getCount(params) {
    return this.__callDatabase('GET', '/count', { params: params || {} }).then(ret => ret.result ? parseInt(ret.result) : 0)
  }
```

Prototyped on 2026-12-11 on a copy of `v2`: the file went from 352 to 200 lines, and the 67 tests passed. That
prototype also included B4, B5 and B10.

`src/apis/storage.js`, `src/apis/functions.js`, `src/apis/remote-config.js`, `src/apis/bucket.js` and
`src/apis/trace.js` get the same shape. The `const options = { method: … }` blocks are written inline as
`{ method: 'GET' }`, and the `x = x || {}` lines move into the call.

### Step 3.2: one error path (`src/apis/base.js`, `src/index.js`)

- **In `Base.__call`'s `.catch`,** `this.__checkError(this, e)` becomes `this.sdk.__checkError(this.sdk, e)`.
- **Removed from `src/apis/base.js`:**
  - `addToErrorChain`;
  - `errorChain` in the constructor;
  - `Base.__checkError`.
- **Removed from `src/index.js`:** the six `.addToErrorChain(vm, vm.__checkError)` calls.
- **Removed everywhere:** every `__checkError(…, ret)` inside a `.then` (P7). Check what is left with
  `grep -rn "__checkError" src`. It must show only:
  - the definition in `src/index.js`;
  - the call in `PrevioletSDK.__call`;
  - the call in `Base.__call`.

### Step 3.3: `auth()` built once, one sign-in step (`src/index.js`)

- **`vm.auth`** becomes `const auth = { … }` followed by `vm.auth = () => auth`. The object's contents do not change.
- **`__applyLogin(ret)`** is a new method that runs the steps every login repeats:
  1. `ret = this.onAuthDataCallback(ret)`;
  2. `this.__loadAuthenticationDataFromResponse(ret)`;
  3. if `this.currentUser` is not `null`, `this.__propagateUserState(this.currentUser)`.

  It returns `ret`. `loginWithUsernameAndPassword`, `loginAsGuest` and the success branch of `loginWithIdentityProvider`
  use it.

  In `loginWithIdentityProvider`, the user it propagates (`currentUser`) is the same `ret.result.auth` that the code
  propagates today, because `__loadAuthenticationDataFromResponse` has just set `currentUser` to it.

### Step 3.4: one logging helper and one placeholder helper (`src/utils.js`, all of `src/`)

- **`debugLog(options, ...args)`** is added to `src/utils.js`. It calls `console.log(...args)` only when `options.debug`
  is set.
  - Every `if (<x>.options.debug) { console.log(…) }` becomes `debugLog(<x>.options, …)`, with the same arguments.
  - Commented-out logs are deleted.
- **`console.log('Error decoding data')`** in `__storageGet` stays as it is: it is the one log that is not a debug log.
- **The constructor's three placeholder checks** (`prependFallback + 'options.instance %>'` and
  `prependFallback + 'token.guest %>'`) use `const isPlaceholder = (value, name) => value === '<%= previolet.' + name + ' %>'`.
  - `'<%= previolet.'` is built with `String.fromCharCode(46)` as today, so that build tools do not replace it.
  - The order of the checks does not change.
- **`getBaseBucketUrl(options, instance, bucket)`** becomes
  `getBaseUrl(options, 'log-' + (instance || options.instance) + '-' + bucket)`.

`test/logs.test.js` must still pass unchanged.

### Step 4.1: build and repository (`rollup.config.js`, `package.json`, `.gitignore`, `README.md`)

- **`rollup.config.js`:** remove the `babel` import and plugin. The eight outputs are unchanged.
- **`package.json`:**
  - remove `@babel/core`, `@babel/plugin-proposal-async-generator-functions`, `@babel/plugin-proposal-object-rest-spread`,
    `@rollup/plugin-babel`, `webpack`, `webpack-cli`, `webpack-dev-server` and `cross-env` from `devDependencies`
    (whichever are present);
  - remove the `dev` script;
  - add `"prepack": "npm run build"`.

  Then run `npm install`, so that `package-lock.json` follows.
- **Delete `webpack.config.js`.**
- **`.gitignore`:** add `/dist/` and `/demo/previolet-sdk.js`. Then run `git rm -r --cached dist demo/previolet-sdk.js`.
- **`README.md`:** wherever it mentions `npm run dev`, say instead: run `npm run build`, then serve `demo/` with any static
  server, for example `python3 -m http.server -d demo 9010`.
- **`CHANGELOG.md`:** add to the 2.0.1 entry: Babel removed (the build needs Node 18 or later, like the SDK), webpack
  removed, and `dist/` built when packing instead of being committed.

### Step 5.1: release (with the user)

1. `npm test && npm run build`. `npm pack --dry-run` lists `dist/` and `testing/`, and does not list `src/` or `test/`.
2. Check that 2.0.0 is published (`npm view previolet version` prints `2.0.0`). Rebase `fix/2.0.1` onto `master` if
   `v2` moved (P2).
3. Set `"version": "2.0.1"`.
4. **The user** fast-forwards `master` to `fix/2.0.1`, tags `v2.0.1`, runs `npm publish` and pushes `master` and the tag.
5. `npm view previolet version` prints `2.0.1`.

---

## §4 Phases

| Phase | Steps | Done when |
|---|---|---|
| w0 | — | `v2` has a clean tree, apart from two untracked files: this plan, and `scripts/staging-check.mjs` (leave it). Branch `fix/2.0.1` is made from `v2`, and its starting commit is recorded. This plan is committed on it. If anything else is uncommitted, or another session is working in this repository, stop and ask. Status and Appendix A are updated in the phase's commit. |
| w1 | 1.1 | `test/calls.test.js` passes on unchanged `src/`. Each `// BUG` mark names its fix. §2 step 1 is walked. Status and Appendix A are updated in the phase's commit. |
| w2 | 2.1 | `test/fixes.test.js` has one test per fix B1–B10 and passes. The only guard tests that changed are the ones marked `// BUG`, and those marks are gone. CHANGELOG entry added. §2 step 1 is walked. Status and Appendix A are updated in the phase's commit. |
| w3 | 3.1–3.4 | Every test passes, and no test file changed in this phase (`git diff --stat HEAD~1 -- test` is empty). The `grep` checks in §6 pass. §2 step 1 is walked. Status and Appendix A are updated in the phase's commit. |
| w4 | 4.1 | `npm test` passes, and so do §2 steps 1–3. `grep -rn "babel\|webpack" package.json rollup.config.js` finds nothing. Status and Appendix A are updated in the phase's commit. |
| w5 | 5.1 | **With the user**, after 2.0.0 is published. 2.0.1 is published, `master` and the tag are pushed, and the registry check passes. Status and Appendix A are updated in the phase's commit. |

---

## §5 Tests

None needs a network.

| Test file | Covers |
|---|---|
| All 2.0.0 tests (`test/guard.test.js`, `http.test.js`, `state.test.js`, `logs.test.js`, `package.test.js`, `types.test-d.ts`, `testing/test/fake.test.js`) | Unchanged in every phase; they must keep passing. |
| `test/calls.test.js` | Step 1.1: every public call sends the same request and returns the same value before and after w3. |
| `test/fixes.test.js` | Each fix has its own test: `getRemoteConfig returns the merged config`; `remote config leaves the defaults unchanged`; `registerWithIdentityProvider logs in after registering`; `registerWithIdentityProvider with false does not log in`; `getOne leaves the caller's params unchanged`; `updating a user row works with no signed-in user`; `generateRandomNumber stays within from and to` (over 10,000 draws with `from = to - 2`, every value is one of the three); `getDistinct sends its params`; `notify sends the signed-in user as from`; `messages() without a collection rejects each call`; `fieldExists, addField and getDistinctCount are gone`. |

---

## §6 What done looks like

1. §2 walked from start to end in every phase, and w5 done with the user.
2. The Status table and Appendix A are complete, with every difference from the plan.
3. `npm test && npm run build` pass, and `git status --short` is empty after the build.
4. `grep -rn "addToErrorChain\|errorChain\|fieldExists\|addField\|getDistinctCount" src index.d.ts` finds nothing (comments count).
5. `grep -rn "__checkError" src` finds exactly 3 lines: the definition in `src/index.js` and the calls in `PrevioletSDK.__call` and `Base.__call`.
6. `grep -rn "options.debug" src` finds only `debugLog` in `src/utils.js`, plus any place that decides something other than logging (record each one in Appendix A).
7. `grep -rn "babel\|webpack" package.json rollup.config.js` finds nothing, and `git ls-files dist` is empty.

---

## Appendix A: Implementation record

**Starting commit:** `b0d6b1d` (v4: Add types, package exports, README and changelog for 2.0.0), branch `v2`; tree clean apart from this plan and `scripts/staging-check.mjs`.

| Phase | Commit | Notes |
|---|---|---|
| w0 | `487d5e3` | Branch `fix/2.0.1` made from `v2` at `b0d6b1d`. One worktree; no other session working in this repository. `scripts/staging-check.mjs` left untracked. |
| w1 | `0695872` | `test/calls.test.js`: 23 tests, all passing on unchanged `src/` at the first run, so every expected value is what v2 does. `npm test`: 90 passed (7 files). `npm run build` passed with no change to `dist/`. §2 step 1 walked: the five lines. 8 `// BUG` marks (B1, B2, B3, B4, B5, B7, B8, B9; the B3 mark covers the two `registerWithIdentityProvider` tests). B6 and B10 have no guard test: `generateRandomNumber` and the three empty methods are not in the call table. |
| w2 | `ed0b252` | `test/fixes.test.js`: 11 tests (B3 has two), each named as in §5; all 11 failed on the w1 source (checked by stashing `src/`) and pass now. `npm test`: 101 passed (8 files). Guard tests changed: exactly the 8 marked `// BUG` (getDistinct, update on user, getOne, messages add/notify/get/delete, messages with no collection, remoteConfig().get, getRemoteConfig, registerWithIdentityProvider); no `// BUG` mark is left. CHANGELOG 2.0.1 entry added. `npm run build` passed. §2 step 1 walked: the five lines. |
| w3 | `e797148` | `npm test`: 101 passed (8 files); `git diff --stat HEAD~1 -- test` is empty (no test file changed). §6 checks: item 4 finds nothing; item 5 finds exactly the 3 lines (definition in `src/index.js`, `PrevioletSDK.__call`, `Base.__call`); item 6 finds only `debugLog` in `src/utils.js`. `src/apis/database.js` went from 355 to 171 lines, `src/apis/base.js` from 135 to 78, `src/index.js` from 860 to 786. `npm run build` passed. §2 step 1 walked: the five lines. |
| w4 | (this commit) | `npm test` (with `dist/` and `demo/previolet-sdk.js` deleted first): 101 passed (8 files). §2 step 1: the five lines. §2 step 2: `rm -rf dist && npm pack --dry-run --json` lists 7 `dist/` paths (built by `prepack`); the packed list also has `testing/`, both `index.d.*`, `README.md`, `LICENSE`, and no `src/` or `test/`. §2 step 3: after `npm run build`, `git status --short` shows only `?? scripts/staging-check.mjs` (left untracked on purpose; the build outputs are ignored). `grep -rn "babel\|webpack" package.json rollup.config.js` finds nothing; `git ls-files dist` is empty. `dist/previolet-sdk.min.js` is 27,813 bytes. `npm install` after removing the dev dependencies only removed packages. |

### Differences from this plan

| Phase | Difference | Reason |
|---|---|---|
| w0 | None. | |
| w1 | Every test uses `tokenOverride: 'tk-test'` (a made-up string) except the three sign-in calls the table marks "no `tokenOverride`" (`loginWithIdentityProvider`, `registerWithIdentityProvider`, `loginAsGuest`). `getRemoteConfig` throws synchronously in v2, so its test checks `expect(() => ...).toThrow(TypeError)`. `update` on `user` uses the id `u1`. The `getRaw` query is `?_fields%5Bname%5D=1&x=1` (projection first, as v2 builds it). | The table leaves these details open. |
| w2 | The B3 guard is one `it` inside a loop over `undefined` and `false`, so that one test now expects two different results (login after registering; registration only). | It was one test with one `// BUG` mark in w1. |
| w2 | The `notify` guard now expects `from: null` in the body. | On a `tokenOverride` instance nobody is signed in, so `vm.sdk.currentUser` is `null` and is sent (it was `undefined`, which JSON drops). The signed-in case is in `fixes.test.js`. |
| w2 | In B9, each of the four methods checks for a selected collection when it is called, not when `messages()` is called. | The methods read `vm.currentDatabase` at call time anyway; this keeps the check and the use together. |
| w2 | `remoteConfig().get()` returns `{ ...defaultConfig }` (a copy) also when the answer is not an object, as Step 2.1 says; the B2 test checks both branches. | — |
| w2 | The guard tests' header comment was reworded (it described the `// BUG` marks, now gone). | — |
| w3 | `storage.js`'s `if (options.debug && options.localStorageAsync)` became `if (options.localStorageAsync) { debugLog(options, ...) }`. | So that §6 item 6 finds `options.debug` only in `debugLog`; same output. |
| w3 | The two nested debug logs in `onAuthStateChanged` became one `debugLog(vm.options, current_user && current_token ? 'User is logged in' : 'User is not logged in')`. | Same output, one helper call. |
| w3 | `Base.__checkError`'s debug log "Propagating error" is gone with the method; the SDK's own "Backend error" debug log still prints for every refused request. | Step 3.2 removes `Base.__checkError`. |
| w3 | `isPlaceholder` compares with `===` where the code had `==`. | As Step 3.4 writes it; the options are strings, so nothing changes in practice. |
| w3 | `messages()` shares one check (`check(id)`: collection selected, then record id) across its four methods; the empty `constructor(sdk) { super(sdk) }` of `Storage`, `Functions`, `RemoteConfig` and `Trace` is removed, as are unused `const vm = this` lines. | Same shape as Step 3.1 asks for; same behaviour (the guard tests pass unchanged). |
| w3 | Removing the `__checkError(…, ret)` calls (P7) also removes a `TypeError` that `getRaw` would have thrown on an answer of JSON `null`; it now returns `null`. | Edge case of P7: `null.error` threw. No real answer is `null`. |
| w4 | Added `"pretest": "npm run build"`. | Without `dist/` (any fresh clone, now that it is not committed) `npm test` failed: `test/package.test.js` checks that every `exports` target exists. The build takes about 0.3 s without Babel. |
| w4 | The README never mentioned `npm run dev`, so a short "Building and the demo" section was added instead, with the static-server command. | P10 says the README tells how to serve `demo/`. |
| w4 | `dist/previolet-sdk.min.js` is 27,813 bytes, not the 30,985 of P8. | P8 was measured on a copy of `v2`; w3 made the code shorter. |
| w4 | `package-lock.json` still lists `@babel/code-frame`, `@babel/highlight` and `@babel/helper-validator-identifier`. | Dependencies of `eslint` and `rollup-plugin-terser`; the plan's grep covers only `package.json` and `rollup.config.js`. |
| w4 | §2 step 3 shows one line, `?? scripts/staging-check.mjs`, not an empty output. | That file is left untracked on purpose (§0); everything the build writes is ignored. |
