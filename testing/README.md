# previolet-fake

An in-memory fake of the Previolet REST API for tests. No dependencies. Runs in Node 18+, Cloudflare Workers and browsers.

It imitates only the parts listed below. **Passing against the fake does not prove that something works on a real instance.**

## Install

It ships with the SDK (`npm install previolet`):

```js
import { createFakePreviolet } from 'previolet/testing'
```

## In a test

Pass `fake.fetch` to the code that makes requests:

```js
import { createFakePreviolet } from 'previolet/testing'

const fake = createFakePreviolet({
  users: [{ email: 'ana@example.test' }, { email: 'dan@example.test' }],
  collections: { plan: [{ name: 'plus' }] },
  rules: {
    contributor: { read: ['report', 'plan'], write: ['report'], own: { report: 'context._id' } },
  },
})
fake.seed('report', [{ reportName: 'Hala' }], { owner: 'ana@example.test' })

const response = await fake.fetch(`${fake.baseUrl}/report`, {
  headers: { Authorization: fake.signIn('ana@example.test') },
})
```

## Over HTTP

For programs that only take a URL (Node only):

```js
import { startFakePreviolet } from 'previolet/testing/node'

const { fake, url, close } = await startFakePreviolet({ users: [{ email: 'ana@example.test' }] }, { port: 8790 })
```

## What it imitates

| Area | Behaviour |
|---|---|
| Sign in | `POST /__/auth` with a password, `_sendEmailPin` or `_pin:<pin>`. PINs have 4 digits, work once, and older ones stay valid. `fake.lastPin(email)` reads the "email". |
| Tokens | Raw token in `Authorization`; missing is `error_code` 1, unknown or expired is 1010 |
| Rows | `GET /<c>`, `GET /<c>/count`, `GET /<c>/<id>`, `POST /<c>`, `PUT /<c>/<id>`, `DELETE /<c>/<id>` |
| Lists | `_limit` defaults to **10**; `_offset`, `_sort=field.desc`, `_q` |
| Filters | `field=`, `field_not=`, `field_in[0]=`, `field_not_in[0]=`, `field_at_min=`, `field_at_max=`, `field_exists=`, dot notation. **A filter on an unknown field is silently ignored.** |
| Records | `_created`, `_order` and `context` (owner) are set on create; `_updated` only on a change; an `_id` in the body is ignored |
| Links | Stored as a list of ids, returned as full records (`links` option) |
| Access | Optional per-group read and write lists and "own rows" fields. Another user's record is HTTP 403, `error_code` 80 |
| Users | Passwords are masked |
| Errors | Usually **HTTP 200** with `error_code`, `error` and `exception_class` |

Not imitated: server functions, saved filters and views, file storage, field validation, full-text ranking, and the admin endpoints.

## Making it misbehave

`fake.fail(...)` affects the next matching request:

```js
fake.fail({ path: '/report', delayMs: 100 })           // slow
fake.fail({ status: 500 })                             // server error
fake.fail({ errorCode: 1010 })                         // expired token
fake.fail({ networkError: true })                      // dropped connection
fake.fail({ redirectTo: 'https://example.com/' })      // redirect
fake.fail({ raw: '<html>', status: 502 })              // not JSON
```

`fake.requests` records every request, `fake.rows(name)` returns stored rows and `fake.reset()` starts over.

## Where the behaviour comes from

Checked on a staging instance (Kost Plus, November 2026): sign-in and PIN rules, error codes 332 and 80, HTTP 200 errors, masked passwords, missing `_updated` on new rows. Taken from reading the backend code and **not** checked on a server: error codes 1, 17, 18, 36, 37 and their HTTP statuses, filter suffixes and list encoding.

## Tests

```bash
npm test
```
