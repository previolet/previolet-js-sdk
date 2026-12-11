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

// The same encoding as buildURL of the HTTP library 1.x used (version 0.21): arrays as key[]=v, objects as JSON,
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
