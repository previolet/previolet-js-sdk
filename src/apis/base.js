import { getBaseUrl, getBaseBucketUrl, debugLog } from '../utils'
import { request, PrevioletError } from '../http'

export default class Base {
  constructor(sdk) {
    this.sdk = sdk
  }

  __getTokenToUse() {
    var __token = null

    if (this.sdk.token) {
      debugLog(this.sdk.options, 'Using stored token')
      __token = this.sdk.token
    }

    if (! __token && this.sdk.options.tokenFallback) {
      debugLog(this.sdk.options, 'Token is now the fallback option')
      __token = this.sdk.options.tokenFallback
    }

    if (this.sdk.options.tokenOverride) {
      debugLog(this.sdk.options, 'Token is now the override option')
      __token = this.sdk.options.tokenOverride
    }

    return __token
  }

  __call(url, options) {
    let __token = this.__getTokenToUse()
    let __identification = this.sdk.browserIdentification

    debugLog(this.sdk.options, 'Using Identification')

    let endpoint = getBaseUrl(this.sdk.options) + url
    let req_id = this.sdk.options.reqIndex ++

    debugLog(this.sdk.options, `> Request (${req_id})`, options.method, endpoint)

    return request({
      url: endpoint,
      method: options.method,
      token: __token,
      identification: globalThis.btoa(JSON.stringify(__identification)),
      query: options.params,
      body: options.data,
      timeoutMs: this.sdk.options.timeoutMs,
      fetchImpl: this.sdk.options.fetch,
    }).catch(e => {
      // Previolet answers errors with HTTP 200: the SDK's logout rule runs here.
      if (e instanceof PrevioletError && e.kind === 'refused') {
        this.sdk.__checkError(this.sdk, e)
      }
      throw e
    })
  }

  __call_log(bucket, options) {
    let endpoint = getBaseBucketUrl(this.sdk.options, null, bucket).replace('/v1', '/')
    let req_id = this.sdk.options.reqIndex ++

    debugLog(this.sdk.options, '> XHR Bucket Request (' + req_id + '): ', endpoint)

    return request({
      url: endpoint,
      method: options.method,
      query: options.params,
      body: options.data,
      timeoutMs: this.sdk.options.timeoutMs,
      fetchImpl: this.sdk.options.fetch,
    })
  }

  __sleep (ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
