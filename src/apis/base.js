import { getBaseUrl, getBaseBucketUrl } from '../utils'
import { request, PrevioletError } from '../http'

export default class Base {
  constructor(sdk) {
    this.sdk = sdk
    this.errorChain = []
  }

  addToErrorChain(context, func) {
    if (typeof func == 'function') {
      this.errorChain.push({
        context,
        func
      })

      if (this.sdk.options.debug) {
        // console.log('Added function to error chain', context, func)
      }
    } else {
      if (this.sdk.options.debug) {
        console.log('Cannot add function to error chain, not a function', context, func)
      }
    }

    return this
  }

  __getTokenToUse() {
    var __token = null

    if (this.sdk.token) {
      if (this.sdk.options.debug) {
        console.log('Using stored token', this.sdk.token)
      }
      __token = this.sdk.token
    }

    if (! __token && this.sdk.options.tokenFallback) {
      if (this.sdk.options.debug) {
        console.log('Token is now the fallback option', this.sdk.options.tokenFallback)
      }
      __token = this.sdk.options.tokenFallback
    }

    if (this.sdk.options.tokenOverride) {
      if (this.sdk.options.debug) {
        console.log('Token is now the override option', this.sdk.options.tokenOverride)
      }
      __token = this.sdk.options.tokenOverride
    }

    return __token
  }

  __call(url, options) {
    let __token = this.__getTokenToUse()
    let __identification = this.sdk.browserIdentification

    if (this.sdk.options.debug) {
      console.log('Using Identification', __identification)
    }

    let endpoint = getBaseUrl(this.sdk.options) + url
    let req_id = this.sdk.options.reqIndex ++

    if (this.sdk.options.debug) {
      console.log(`> Request (${req_id}, ${__token}):`, endpoint, options)
    }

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
      // Previolet answers errors with HTTP 200: the error chain (and its logout rule) runs here.
      if (e instanceof PrevioletError && e.kind === 'refused') {
        this.__checkError(this, e)
      }
      throw e
    })
  }

  __call_log(bucket, options) {
    let endpoint = getBaseBucketUrl(this.sdk.options, null, bucket).replace('/v1', '/')
    let req_id = this.sdk.options.reqIndex ++

    if (this.sdk.options.debug) {
      console.log('> XHR Bucket Request (' + req_id + '): ', endpoint)
    }

    return request({
      url: endpoint,
      method: options.method,
      query: options.params,
      body: options.data,
      timeoutMs: this.sdk.options.timeoutMs,
      fetchImpl: this.sdk.options.fetch,
    })
  }

  __checkError (context, response) {
    if (response.error) {

      if (this.errorChain.length) {
        // Propagate error to error chain
        this.errorChain.forEach(errorCallback => {
          if (errorCallback.func && typeof errorCallback.func == 'function') {
            if (this.sdk.options.debug) {
              console.log('Propagating error', response)
            }

            errorCallback.func(errorCallback.context, response)
          }
        })
      } else {
        // Looks like we're handling errors
        if (this.sdk.options.debug) {
          console.log('%cBackend error details', 'color: #FF3333', response)
        }

        throw response
      }
    }
  }

  __sleep (ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
