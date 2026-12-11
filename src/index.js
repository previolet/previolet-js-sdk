import { getBaseUrl, generateRandomNumber, storageDecode, storageEncode, getDisplayMode } from './utils'
import { request, PrevioletError, isAuthExpired, AUTH_EXPIRED_CODES } from './http'
import { $window, $navigator } from './globals'
import defaultOptions from './options'
import apiErrors from './errors'
import StorageFactory from './storage'
import DatabaseApi from './apis/database'
import FunctionsApi from './apis/functions'
import StorageApi from './apis/storage'
import RemoteConfig from './apis/remote-config'
import Bucket from './apis/bucket'
import Trace from './apis/trace'
import packageData from '../package.json'

export { PrevioletError, isAuthExpired, AUTH_EXPIRED_CODES }

export default class PrevioletSDK {
	constructor (overrideOptions) {
    const vm = this

    let options = Object.assign({}, defaultOptions, overrideOptions)
    vm.options = options

    let prependFallback = '<%= previolet' + String.fromCharCode(46) // '<%= previolet.'

    if (options.debug) {
      console.log(`%cPreviolet Javascript SDK (v${packageData.version}) instantiated in debug mode`, 'color: #CC00FF')
    }

    if (options.instance && 
        options.instance == prependFallback + 'options.instance %>' && 
        options.fallback && 
        options.fallback.instance) {
      if (options.debug) {
        console.log('Using fallback instance', options.fallback.instance)
      }

      options.instance = options.fallback.instance
    }

    if (options.tokenFallback && options.tokenOverride) {
      throw 'Cannot define both tokenFallback and tokenOverride'
    }

    if (options.tokenFallback && options.tokenFallback == prependFallback + 'token.guest %>') {
      if (options.fallback && options.fallback.tokenFallback) {
        if (options.debug) {
          console.log('Using fallback tokenFallback')
        }

        options.tokenFallback = options.fallback.tokenFallback
      } else {
        if (options.debug) {
          console.log('No fallback tokenFallback provided, defaulting to false')
        }

        options.tokenFallback = false
      }
    }

    if (options.tokenOverride && options.tokenOverride == prependFallback + 'token.guest %>') {
      if (options.fallback && options.fallback.tokenOverride) {
        if (options.debug) {
          console.log('Using fallback tokenOverride')
        }

        options.tokenOverride = options.fallback.tokenOverride
      } else {
        if (options.debug) {
          console.log('No fallback tokenOverride provided, defaulting to false')
        }

        options.tokenOverride = false
      }
    }

    if (options.instance == prependFallback + 'options.instance %>') {
      const env = typeof process !== 'undefined' && process && process.env ? process.env : {}
      const envSource = env.PREVIOLET_INSTANCE || env.VUE_APP_PREVIOLET_INSTANCE
      if (envSource) {
        if (options.debug) {
          console.log('Using environment variable as instance')
        }
        options.instance = envSource
      } else if (options.debug) {
        console.log('PREVIOLET_INSTANCE or VUE_APP_PREVIOLET_INSTANCE environment variable not found')
      }
    }

    let token = false
    let currentApp = null
    let currentUser = null
    let browserIdentification = null
    let lastAccessToken = null
    let headers = {}
    let initialSetupCompleted = false
    vm.changeHooks = []

    // Include display mode in the identification

    let baseline_identification = {
        ua: $navigator.userAgent,
      lang: $navigator.language || $navigator.userLanguage,
      plat: $navigator.platform,
      vsdk: vm.options.sdkVersion,
      vapp: vm.options.appVersion,
       ver: vm.options.version,
      dspm: getDisplayMode(),
    }

    if (typeof __previoletRayId !== 'undefined') {
      baseline_identification.ray = __previoletRayId
    }

    vm.onAuthDataCallback = (data) => {
      return data
    }

    vm.storageApi = StorageFactory(options)

    vm.auth = () => {
      return {
        GithubAuthProvider: {
          id: 'github',
        },

        GoogleAuthProvider: {
          id: 'google',
        },

        FacebookAuthProvider: {
          id: 'facebook',
        },

        logout: (params) => {
          if (! vm.auth().isAuthenticated()) {
            if (this.options.debug) console.log('There is no authenticated user')
            return false
          }

          params = params || {}
          params.preventUserStatePropagation = params.preventUserStatePropagation || false

          const data = JSON.stringify({
            token: vm.token
          })

          const options = {
            method: 'DELETE',
            data,
            checkError: false,
          }

          if (vm.options.debug) console.log('Logging Out')

          // Remove token from storage
          vm.token = false

          // Remove user data
          vm.currentUser = null

          vm.storageApi.removeItem(vm.options.tokenName)
          vm.storageApi.removeItem(vm.options.applicationStorage)
          vm.storageApi.removeItem(vm.options.userStorage)

          if (! params.preventUserStatePropagation) {
            vm.__propagateUserState(false)
          }

          return vm.__call('/__/token', options, 'token').then(ret => {
            return ret
          })
        },

        loginWithUsernameAndPassword: (name, challenge) => {
          if (! name) {
            return Promise.reject(new Error('username required'))
          }

          if (! challenge) {
            return Promise.reject(new Error('password required'))
          }

          if (vm.options.debug) {
            console.log('Logging in')
          }

          const data = JSON.stringify({
            name,
            challenge,
            expire: vm.options.userTokenExpiration,
          })

          const options = {
            method: 'POST',
            data,
          }

          return vm.__call('/__/auth', options).then(ret => {
            vm.__checkError(vm, ret)

            if (ret && ret.result && ret.result.emailSent) {
              // we only sent a login with pin request, nothing else to do
              return ret.result
            }

            if (vm.options.tokenOverride) {
              // Stateless: the token is not kept here, the caller keeps it.
              return ret.result
            }

            ret = vm.onAuthDataCallback(ret)
            vm.__loadAuthenticationDataFromResponse(ret)

            if (null !== vm.currentUser) {
              vm.__propagateUserState(vm.currentUser)
            }

            return ret.result.data
          })
        },

        loginWithIdentityProvider: (provider, access_token) => {
          access_token = access_token || this.lastAccessToken
          this.lastAccessToken = access_token

          if (this.options.debug) {
            console.log('Logging in with identity provider', provider)
          }

          const params = {
            access_token,
          }

          const options = {
            method: 'POST',
            params,
          }

          return this.__call('/__/auth/identity/' + provider, options).then(ret => {
            this.__checkError(vm, ret)

            if (! ret.result) {
              vm.__propagateUserState(false)
            } else if (ret.result) {
              if (ret.result.token && ret.result.auth) {
                ret = vm.onAuthDataCallback(ret)
                vm.__loadAuthenticationDataFromResponse(ret)
                vm.__propagateUserState(ret.result.auth)
              } else {
                vm.__propagateUserState(false)
              }
            }

            return ret.result
          })
        },

        loginWithUsernameAndPin: (name, challenge) => {
          return vm.auth().loginWithUsernameAndPassword(name, '_pin:' + challenge)
        },

        sendLoginPin: (name) => {
          return vm.auth().loginWithUsernameAndPassword(name, '_sendEmailPin')
        },

        forgotPassword: (name, params) => {
          if (! name) {
            return Promise.reject(new Error('username required'))
          }

          let origin = params && params.origin ? params.origin : $window.location.origin
          let skip_email = params && params.skip_email ? params.skip_email : false

          const data = JSON.stringify({
            name,
            origin,
            skip_email,
          })

          const options = {
            method: 'POST',
            data,
          }

          return vm.__call('/__/auth/reset', options).then(ret => {
            vm.__checkError(vm, ret)
            return ret.result
          })
        },

        forgotPasswordConfirmation: (challenge, confirm_challenge, hash) => {
          if (! challenge) {
            return Promise.reject(new Error('challenge required'))
          }

          if (! confirm_challenge) {
            return Promise.reject(new Error('confirm_challenge required'))
          }

          if (! hash) {
            return Promise.reject(new Error('hash required'))
          }

          const data = JSON.stringify({
            challenge,
            confirm_challenge,
            hash,
          })

          const options = {
            method: 'POST',
            data,
          }

          return vm.__call('/__/auth/reset/confirm', options).then(ret => {
            vm.__checkError(vm, ret)
            return ret.result
          })
        },

        registerWithIdentityProvider: (provider, email, access_token, trigger_login) => {
          access_token = access_token || this.lastAccessToken
          trigger_login = trigger_login || true
          this.lastAccessToken = access_token

          const data = {
            access_token,
            email,
            role: 'admin'
          }

          const options = {
            method: 'POST',
            data,
          }

          return this.__call('/__/auth/identity/' + provider + '/register', options).then(ret => {
            this.__checkError(vm, ret)

            if (trigger_login) {
              return this.loginWithIdentityProvider(provider, access_token)
            } else {
              return ret
            }
          })
        },

        isAuthenticated: () => {
          let token = this.token

          if (typeof token == 'string' && token === 'null') {
            return false
          }

          if (token) {
            return true
          } else {
            return false
          }
        },

        loginAsGuest: () => {
          const data = JSON.stringify({
            expire: vm.options.guestTokenExpiration
          })

          const options = {
            method: 'POST',
            data,
            checkError: false,
          }

          return vm.__call('/__/auth/guest', options).catch(e => {
            if (e instanceof PrevioletError && e.error_code) {
              return e
            }
            throw e
          }).then(ret => {
            if (ret.error_code) {
              vm.auth().logout()
              return
            }

            ret = vm.onAuthDataCallback(ret)
            vm.__loadAuthenticationDataFromResponse(ret)

            if (null !== vm.currentUser) {
              vm.__propagateUserState(vm.currentUser)
            }

            return ret.result.data
          })
        },

        onAuthStateChanged: async callback => {
          await vm.resourcesToLoad

          if (typeof callback == 'function') {
            if (vm.changeHooks.indexOf(callback) == -1) {
              if (vm.options.debug) {
                console.log('Registered callback function: onAuthStateChanged', callback)
              }

              vm.changeHooks.push(callback)
            } else {
              if (vm.options.debug) {
                console.log('Callback function onAuthStateChanged is already registered', callback)
              }
            }

            let current_user = vm.currentUser
            let current_token = vm.token

            if (vm.options.debug) {
              if (current_user && current_token) {
                console.log('User is logged in')
              } else {
                console.log('User is not logged in')
              }
            }

            return current_token && current_user ? callback(current_user) : callback(false)
          } else {
            if (vm.options.debug) {
              console.log('User is not logged in')
            }

            return false
          }
        },

        onAuthData: (callback) => {
          if (typeof callback == 'function') {
            vm.onAuthDataCallback = callback

            if (vm.options.debug) {
              console.log('Replacing onAuthData callback with custom one', callback)
            }
          }
        },

        getToken: () => {
          return this.db().__getTokenToUse()
        },

        getCurrentUser: () => {
          return this.currentUser
        }
      }
    }

    Object.defineProperties(vm, {
      token: {
        get() {
          return token
        },
        set(value) {
          if (value == token) {
            return
          }

          token = value

          if (! vm.options.tokenOverride) {
            vm.storageApi.setItem(options.tokenName, token)
          }
        }
      },

      headers: {
        get() {
          return headers
        }
      },

      currentApp: {
        get() {
          return currentApp
        },
        set(value) {
          currentApp = value

          if (vm.initialSetupCompleted && ! vm.options.tokenOverride) {
            vm.storageApi.setItem(options.applicationStorage, storageEncode(value, options.localStorageEncode))
          }
        }
      },

      currentUser: {
        get() {
          return currentUser
        },
        set(value) {
          currentUser = value

          if (vm.initialSetupCompleted && ! vm.options.tokenOverride) {
            vm.storageApi.setItem(options.userStorage, storageEncode(value, options.localStorageEncode))
          }
        }
      },

      browserIdentification: {
        get() {
          return browserIdentification
        },
        set(value) {
          browserIdentification = value

          if (options.debug) {
            console.log('Setting brower identification', value)
          }

          if (value) {
            value.ts = value.ts || Date.now()
            value.rnd = value.rnd || generateRandomNumber(100000, 999999)

            if (! vm.options.tokenOverride) {
              vm.storageApi.setItem(options.browserIdentification, storageEncode(value, options.localStorageEncode))
            }
          }
        }
      },
    })

    let __db = new DatabaseApi(vm).addToErrorChain(vm, vm.__checkError)
    vm.db = () => {
      return __db
    }

    let __functions = new FunctionsApi(vm).addToErrorChain(vm, vm.__checkError)
    vm.functions = () => {
      return __functions
    }

    let __storage = new StorageApi(vm).addToErrorChain(vm, vm.__checkError)
    vm.storage = () => {
      return __storage
    }

    let __remoteConfig = new RemoteConfig(vm).addToErrorChain(vm, vm.__checkError)
    vm.remoteConfig = () => {
      return __remoteConfig
    }

    let __bucket = new Bucket(vm).addToErrorChain(vm, vm.__checkError)
    vm.bucket = () => {
      return __bucket
    }

    let __trace = new Trace(vm).addToErrorChain(vm, vm.__checkError)
    vm.trace = () => {
      return __trace
    }

    vm.version = () => {
      return vm.options.sdkVersion
    }

    vm.app = () => {
      return {
        region: vm.options.region,
        token: vm.token,
        data: vm.currentApp,
      }
    }

    vm.user = () => {
      return {
        data: vm.currentUser,
      }
    }

    const fetchStoredResources = async (vm) => {
      if (vm.options.tokenOverride) {
        // Stateless: nothing is read from or written to storage.
        vm.initialSetupCompleted = true
        vm.browserIdentification = { ...baseline_identification }
        return true
      }

      let [ _token, _currentUser, _currentApp, _browserIdentification ] = await Promise.all(
        [ 
          vm.storageApi.getItem(vm.options.tokenName),
          vm.__storageGet(vm.options.userStorage),
          vm.__storageGet(vm.options.applicationStorage),
          vm.__storageGet(vm.options.browserIdentification),
        ]
      )

      vm.token                 = _token
      vm.currentUser           = _currentUser
      vm.currentApp            = _currentApp
      vm.browserIdentification = _browserIdentification

      // Handle browser identification
      if (! vm.browserIdentification) {
        vm.browserIdentification = { ...baseline_identification }

        if (vm.options.debug) {
          console.log('Generating browser identification', vm.browserIdentification)
        }
      } else {
        // Check if anything changed and if so, update the identification
        if (vm.options.debug) {
          console.log('Browser identification exists: ', vm.browserIdentification)
        }

        let match = {
            ...baseline_identification,
            ts: vm.browserIdentification.ts,
           rnd: vm.browserIdentification.rnd,
        }

        if (JSON.stringify(match) != JSON.stringify(vm.browserIdentification)) {
          if (vm.options.debug) {
            console.log('Browser identification changed, renewing', match)
          }

          vm.browserIdentification = match
        }
      }

      vm.initialSetupCompleted = true
      return Promise.resolve(true)
    }

    vm.resourcesToLoad = fetchStoredResources(vm)
  }

  getDefaultHeaders() {
    return Object.assign({}, this.headers, {})
  }

  getRemoteConfig() {
    const vm = this

    return this.functions().getRemoteConfig().then(config => {
      if (typeof config == 'object') {
        let merge = vm.options.defaultConfig
        Object.keys(config).forEach(key => {
          merge[key] = config[key]
        })

        return merge
      } else {
        return vm.options.defaultConfig
      }
    })
  }

  updateOptions(overrideOptions) {
    const vm = this
    vm.options = Object.assign({}, vm.options, overrideOptions)

    if (vm.options.debug) {
      console.log('Updated SDK Options')
    }
  }

  __propagateUserState(userState) {
    const vm = this

    if (vm.options.tokenOverride) {
      return
    }

    vm.changeHooks.forEach(func => {
      if (vm.options.debug) {
        console.log('Triggering onAuthStateChanged callback')
      }

      func(userState)
    })
  }

  __loadAuthenticationDataFromResponse(ret) {
    if (this.options.tokenOverride) {
      // Stateless: a server keeps tokens itself.
      return
    }

    if (ret.result.token) {
      if (this.options.debug) {
        console.log('Saving token')
      }

      this.token = ret.result.token
    }

    if (ret.result.auth) {
      if (this.options.debug) {
        console.log('Saving user details')
      }

      this.currentUser = ret.result.auth
    } else {
      if (this.options.debug) {
        console.log('Saving default guest details')
      }

      this.currentUser = {
        name: 'Guest',
        username: 'guest',
        guest: true,
      }
    }

    if (ret.result.data) {
      if (ret.result.data[this.options.instance] && ret.result.data[this.options.instance].instance_data) {
        this.currentApp = ret.result.data[this.options.instance].instance_data

        if (this.options.debug) {
          console.log('Saving application details')
        }
      } else {
        if (this.options.debug) {
          console.log('Application details not available')
        }
      }
    }
  }

  async __storageGet(key) {
    const vm = this

    let encodedData = await vm.storageApi.getItem(key)
    let decodedData = false

    if (encodedData) {
      try {
        decodedData = storageDecode(encodedData, vm.options.localStorageEncode)
      } catch (e) {
        console.log('Error decoding data')
      }
    }

    return Promise.resolve(decodedData)
  }

  __checkError (context, response) {
    if (response.error) {
      if (context.options.debug) {
        console.log('%cBackend error', 'color: #FF3333', response.error_code)
      }

      let logout_on_errors = [
        apiErrors.NO_TOKEN,
        apiErrors.TOKEN_DOESNT_MATCH_INSTANCE,
        apiErrors.TOKEN_EXPIRED,
        apiErrors.INVALID_TOKEN,
      ]

      if (! context.options.tokenOverride && response.error_code && logout_on_errors.indexOf(parseInt(response.error_code)) != -1) {
        // If the user was logged in as guest, get another token. Nobody waits on these calls, so their failures are dropped.
        const userData = context.user().data
        if (userData && userData.guest) {
          Promise.resolve(context.auth().loginAsGuest()).catch(() => {})
        } else {
          Promise.resolve(context.auth().logout()).catch(() => {})
        }
      }

      throw response
    }
  }

  __call(url, options, instance) {
    instance = instance || this.options.instance
    options = options || {}

    let req_id = this.options.reqIndex ++
    let endpoint = getBaseUrl(this.options, instance) + url

    if (this.options.debug) {
      console.log(`> Request (${req_id})`, options.method, endpoint)
    }

    return request({
      url: endpoint,
      method: options.method,
      query: options.params,
      body: options.data,
      timeoutMs: this.options.timeoutMs,
      fetchImpl: this.options.fetch,
    }).catch(e => {
      // Previolet answers errors with HTTP 200: the logout rule runs here, as it did on the answer in 1.x.
      if (e instanceof PrevioletError && e.kind === 'refused' && options.checkError !== false) {
        this.__checkError(this, e)
      }
      throw e
    })
  }

  /** For servers: asks Previolet to e-mail a sign-in PIN. Returns { emailSent }. */
  static async sendLoginPin({ instance, region, baseUrl, email, expireSeconds, fetch, timeoutMs } = {}) {
    if (! email) {
      throw new Error('email required')
    }

    const ret = await request({
      url: getBaseUrl(staticOptions({ instance, region, baseUrl })) + '/__/auth',
      method: 'POST',
      body: { name: email, challenge: '_sendEmailPin', expire: expireSeconds || defaultOptions.userTokenExpiration },
      timeoutMs: timeoutMs || defaultOptions.timeoutMs,
      fetchImpl: fetch,
    })

    return { emailSent: !! (ret.result && ret.result.emailSent) }
  }

  /** For servers: signs in with an e-mailed PIN. Returns { token, userId, email, expire }; nothing is stored. */
  static async loginWithPin({ instance, region, baseUrl, email, pin, expireSeconds, fetch, timeoutMs } = {}) {
    if (! email) {
      throw new Error('email required')
    }

    if (! pin) {
      throw new Error('pin required')
    }

    const ret = await request({
      url: getBaseUrl(staticOptions({ instance, region, baseUrl })) + '/__/auth',
      method: 'POST',
      body: { name: email, challenge: '_pin:' + pin, expire: expireSeconds || defaultOptions.userTokenExpiration },
      timeoutMs: timeoutMs || defaultOptions.timeoutMs,
      fetchImpl: fetch,
    })

    const result = ret.result || {}
    const auth = result.auth || {}

    return { token: result.token, userId: auth._id, email: auth.email, expire: result.expire }
  }
}

function staticOptions({ instance, region, baseUrl }) {
  return Object.assign({}, defaultOptions, {
    instance,
    region: region || defaultOptions.region,
    baseUrl: baseUrl || defaultOptions.baseUrl,
  })
}

// For <script> tags; only in a real browser.
if (typeof window !== 'undefined') {
  window.PrevioletSDK = PrevioletSDK
}

/*
// UMD (Universal Module Definition)
// https://github.com/umdjs/umd/blob/master/templates/returnExports.js
(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        // AMD. Register as an anonymous module.
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        // Node. Does not work with strict CommonJS, but
        // only CommonJS-like environments that support module.exports,
        // like Node.
        module.exports = factory();
    } else {
        // Browser globals (root is window)
        root.PrevioletSDK = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {

    // Just return a value to define the module export.
    // This example returns an object, but the module
    // can return a function as the exported value.
    return PrevioletSDK;
}))
*/
