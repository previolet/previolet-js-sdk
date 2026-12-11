/**
 * Previolet Javascript SDK v2.0.0
 * https://github.com/previolet/previolet-js-sdk
 * Released under the MIT License.
 */

(function (global, factory) {
  typeof exports === 'object' && typeof module !== 'undefined' ? factory(exports) :
  typeof define === 'function' && define.amd ? define(['exports'], factory) :
  (global = typeof globalThis !== 'undefined' ? globalThis : global || self, factory(global.PrevioletSDK = {}));
}(this, (function (exports) { 'use strict';

  function _AsyncGenerator(gen) {
    var front, back;
    function resume(key, arg) {
      try {
        var result = gen[key](arg),
          value = result.value,
          overloaded = value instanceof _OverloadYield;
        Promise.resolve(overloaded ? value.v : value).then(function (arg) {
          if (overloaded) {
            var nextKey = "return" === key ? "return" : "next";
            if (!value.k || arg.done) return resume(nextKey, arg);
            arg = gen[nextKey](arg).value;
          }
          settle(result.done ? "return" : "normal", arg);
        }, function (err) {
          resume("throw", err);
        });
      } catch (err) {
        settle("throw", err);
      }
    }
    function settle(type, value) {
      switch (type) {
        case "return":
          front.resolve({
            value: value,
            done: !0
          });
          break;
        case "throw":
          front.reject(value);
          break;
        default:
          front.resolve({
            value: value,
            done: !1
          });
      }
      (front = front.next) ? resume(front.key, front.arg) : back = null;
    }
    this._invoke = function (key, arg) {
      return new Promise(function (resolve, reject) {
        var request = {
          key: key,
          arg: arg,
          resolve: resolve,
          reject: reject,
          next: null
        };
        back ? back = back.next = request : (front = back = request, resume(key, arg));
      });
    }, "function" != typeof gen.return && (this.return = void 0);
  }
  _AsyncGenerator.prototype["function" == typeof Symbol && Symbol.asyncIterator || "@@asyncIterator"] = function () {
    return this;
  }, _AsyncGenerator.prototype.next = function (arg) {
    return this._invoke("next", arg);
  }, _AsyncGenerator.prototype.throw = function (arg) {
    return this._invoke("throw", arg);
  }, _AsyncGenerator.prototype.return = function (arg) {
    return this._invoke("return", arg);
  };
  function _OverloadYield(value, kind) {
    this.v = value, this.k = kind;
  }
  function _awaitAsyncGenerator(value) {
    return new _OverloadYield(value, 0);
  }
  function ownKeys(object, enumerableOnly) {
    var keys = Object.keys(object);
    if (Object.getOwnPropertySymbols) {
      var symbols = Object.getOwnPropertySymbols(object);
      enumerableOnly && (symbols = symbols.filter(function (sym) {
        return Object.getOwnPropertyDescriptor(object, sym).enumerable;
      })), keys.push.apply(keys, symbols);
    }
    return keys;
  }
  function _objectSpread2(target) {
    for (var i = 1; i < arguments.length; i++) {
      var source = null != arguments[i] ? arguments[i] : {};
      i % 2 ? ownKeys(Object(source), !0).forEach(function (key) {
        _defineProperty(target, key, source[key]);
      }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(target, Object.getOwnPropertyDescriptors(source)) : ownKeys(Object(source)).forEach(function (key) {
        Object.defineProperty(target, key, Object.getOwnPropertyDescriptor(source, key));
      });
    }
    return target;
  }
  function _wrapAsyncGenerator(fn) {
    return function () {
      return new _AsyncGenerator(fn.apply(this, arguments));
    };
  }
  function _defineProperty(obj, key, value) {
    key = _toPropertyKey(key);
    if (key in obj) {
      Object.defineProperty(obj, key, {
        value: value,
        enumerable: true,
        configurable: true,
        writable: true
      });
    } else {
      obj[key] = value;
    }
    return obj;
  }
  function _toPrimitive(input, hint) {
    if (typeof input !== "object" || input === null) return input;
    var prim = input[Symbol.toPrimitive];
    if (prim !== undefined) {
      var res = prim.call(input, hint || "default");
      if (typeof res !== "object") return res;
      throw new TypeError("@@toPrimitive must return a primitive value.");
    }
    return (hint === "string" ? String : Number)(input);
  }
  function _toPropertyKey(arg) {
    var key = _toPrimitive(arg, "string");
    return typeof key === "symbol" ? key : String(key);
  }

  const fakeWindow = {
    setInterval() {},
    open() {},
    location: {
      origin: ''
    },
    isFakeWindow: true
  };
  const fakeNavigator = {
    userAgent: null,
    userLanguage: null,
    language: null,
    platform: typeof __previoletNamespace !== 'undefined' ? 'psdk:' + __previoletNamespace : null,
    standalone: false
  };
  const $window = typeof window !== 'undefined' ? window : fakeWindow;
  const $navigator = typeof navigator !== 'undefined' ? navigator : fakeNavigator;

  function getBaseUrl(options, instance) {
    instance = instance || options.instance;
    var base_url = options.baseUrl.replace('{{instance}}', instance);
    base_url = base_url.replace('{{region}}', options.region);
    base_url = base_url.replace('{{version}}', options.version);
    return base_url;
  }
  function getBaseBucketUrl(options, instance, bucket) {
    instance = instance || options.instance;
    var base_url = options.baseUrl.replace('{{instance}}', 'log-' + instance + '-' + bucket);
    base_url = base_url.replace('{{region}}', options.region);
    base_url = base_url.replace('{{version}}', options.version);
    return base_url;
  }
  function generateRandomNumber(from, to) {
    from = from || 100;
    to = to || 999;
    return Math.floor(Math.random() * to + from);
  }
  function urlSerializeObject(obj, prefix) {
    var str = [],
      p;
    for (p in obj) {
      if (obj.hasOwnProperty(p)) {
        var k = prefix ? prefix + "[" + p + "]" : p,
          v = obj[p];
        str.push(v !== null && typeof v === "object" ? urlSerializeObject(v, k) : encodeURIComponent(k) + "=" + encodeURIComponent(v));
      }
    }
    return str.join("&");
  }
  function storageEncode(value, encodingType) {
    if (encodingType == 'json') {
      return JSON.stringify(value);
    } else {
      return globalThis.btoa(unescape(encodeURIComponent(JSON.stringify(value))));
    }
  }
  function storageDecode(value, encodingType) {
    if (encodingType == 'json') {
      return JSON.parse(value);
    } else {
      return JSON.parse(globalThis.atob(decodeURIComponent(escape(value))));
    }
  }
  function getDisplayMode() {
    let display = 'browser';
    const mqStandAlone = '(display-mode: standalone)';
    if ($navigator.standalone || typeof $window.matchMedia == 'function' && $window.matchMedia(mqStandAlone).matches) {
      display = 'standalone';
    }
    return display;
  }

  const AUTH_EXPIRED_CODES = [1, 7, 8, 1010];
  class PrevioletError extends Error {
    constructor(kind, message, details = {}) {
      super(message);
      this.name = 'PrevioletError';
      this.kind = kind;
      this.status = details.status;
      this.error = details.error;
      this.error_code = details.error_code;
      this.exception_class = details.exception_class;
    }
  }
  function isAuthExpired(error) {
    return error instanceof PrevioletError && (error.status === 401 || AUTH_EXPIRED_CODES.includes(Number(error.error_code)));
  }
  function encode(value) {
    return encodeURIComponent(value).replace(/%3A/gi, ':').replace(/%24/g, '$').replace(/%2C/gi, ',').replace(/%20/g, '+').replace(/%5B/gi, '[').replace(/%5D/gi, ']');
  }
  function serializeQuery(params) {
    const parts = [];
    for (const [key, value] of Object.entries(params || {})) {
      if (value === null || value === undefined) continue;
      const name = Array.isArray(value) ? key + '[]' : key;
      for (let item of Array.isArray(value) ? value : [value]) {
        if (item instanceof Date) item = item.toISOString();else if (item !== null && typeof item === 'object') item = JSON.stringify(item);
        parts.push(encode(name) + '=' + encode(item));
      }
    }
    return parts.join('&');
  }
  const isRawBody = body => typeof FormData !== 'undefined' && body instanceof FormData || typeof Blob !== 'undefined' && body instanceof Blob || body instanceof ArrayBuffer || ArrayBuffer.isView(body) || typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams;
  async function request({
    url,
    method = 'GET',
    token,
    identification,
    query,
    body,
    timeoutMs = 30000,
    fetchImpl
  }) {
    const doFetch = fetchImpl || globalThis.fetch;
    const qs = serializeQuery(query);
    const target = qs ? url + (url.includes('?') ? '&' : '?') + qs : url;
    const headers = {};
    if (token) headers.Authorization = token;
    if (identification) headers.Identification = identification;
    let payload;
    if (body !== undefined && body !== null && body !== false) {
      if (isRawBody(body)) payload = body;else {
        payload = typeof body === 'string' ? body : JSON.stringify(body);
        headers['Content-Type'] = 'application/json';
      }
    }
    let response;
    try {
      response = await doFetch(target, {
        method,
        headers,
        body: payload,
        redirect: 'manual',
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (e) {
      if (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) {
        throw new PrevioletError('timeout', `Previolet did not answer within ${timeoutMs} ms`);
      }
      throw new PrevioletError('network', 'Previolet could not be reached');
    }
    const {
      status
    } = response;
    if (response.type === 'opaqueredirect' || status >= 300 && status < 400) {
      throw new PrevioletError('redirect', 'Previolet answered with a redirect, which is not followed', {
        status
      });
    }
    let data;
    try {
      data = await response.json();
    } catch {
      throw new PrevioletError(status >= 500 ? 'server' : 'invalid_response', `Previolet sent an answer that is not JSON (HTTP ${status})`, {
        status
      });
    }
    if (data && typeof data === 'object' && data.error) {
      throw new PrevioletError('refused', `Previolet refused the request (error_code ${data.error_code})`, {
        status,
        error: data.error,
        error_code: data.error_code,
        exception_class: data.exception_class
      });
    }
    if (status >= 500) throw new PrevioletError('server', `Previolet failed (HTTP ${status})`, {
      status
    });
    if (status === 401) throw new PrevioletError('refused', 'Previolet refused the token (HTTP 401)', {
      status
    });
    if (status >= 400) throw new PrevioletError('refused', `Previolet refused the request (HTTP ${status})`, {
      status
    });
    return data;
  }

  var defaultOptions = {
    baseUrl: 'https://{{instance}}.{{region}}.previolet.com/{{version}}',
    region: 'eu.west1',
    version: 'v1',
    guestTokenExpiration: 3600,
    userTokenExpiration: 86400 * 10,
    storageType: 'localStorage',
    storageNamespace: 'previolet-sdk',
    tokenName: 'token',
    applicationStorage: 'app',
    browserIdentification: 'bid',
    userStorage: 'user',
    debug: false,
    reqIndex: 1,
    sdkVersion: '2.0.0',
    appVersion: '-',
    defaultConfig: {},
    tokenOverride: false,
    tokenFallback: false,
    localStorageObject: null,
    localStorageEncode: 'complex',
    localStorageAsync: true,
    timeoutMs: 30000,
    fetch: null
  };

  var apiErrors = {
    NO_TOKEN: 1,
    TOKEN_DOESNT_MATCH_INSTANCE: 7,
    TOKEN_EXPIRED: 8,
    INVALID_TOKEN: 1010,
    NO_AUTH_SUPPORT: 330,
    NO_AUTH_NAME_OR_CHALLENGE: 331,
    INVALID_NAME_OR_CHALLENGE: 332,
    NO_RULES_FOR_ROLE: 333,
    CANNOT_REFRESH_TOKEN: 334,
    INVALID_RESET_HASH: 801,
    CHALLENGES_DO_NOT_MATCH: 802,
    INVALID_CHALLENGE: 803,
    NO_IDENTITY_PROVIDER_TOKEN: 901,
    IDENTITY_ALREADY_REGISTERED: 902,
    IDENTITY_ID_NOT_FOUND: 903,
    IDENTITY_NOT_FOUND: 904,
    IDENTITY_EMAIL_CONFLICT: 905,
    IDENTITY_MISSING_GROUP: 906
  };

  function createCommonjsModule(fn, basedir, module) {
  	return module = {
  	  path: basedir,
  	  exports: {},
  	  require: function (path, base) {
        return commonjsRequire(path, (base === undefined || base === null) ? module.path : base);
      }
  	}, fn(module, module.exports), module.exports;
  }

  function commonjsRequire () {
  	throw new Error('Dynamic requires are not currently supported by @rollup/plugin-commonjs');
  }

  var crypt = createCommonjsModule(function (module) {
    (function () {
      var base64map = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',
        crypt = {
          rotl: function (n, b) {
            return n << b | n >>> 32 - b;
          },
          rotr: function (n, b) {
            return n << 32 - b | n >>> b;
          },
          endian: function (n) {
            if (n.constructor == Number) {
              return crypt.rotl(n, 8) & 0x00FF00FF | crypt.rotl(n, 24) & 0xFF00FF00;
            }
            for (var i = 0; i < n.length; i++) n[i] = crypt.endian(n[i]);
            return n;
          },
          randomBytes: function (n) {
            for (var bytes = []; n > 0; n--) bytes.push(Math.floor(Math.random() * 256));
            return bytes;
          },
          bytesToWords: function (bytes) {
            for (var words = [], i = 0, b = 0; i < bytes.length; i++, b += 8) words[b >>> 5] |= bytes[i] << 24 - b % 32;
            return words;
          },
          wordsToBytes: function (words) {
            for (var bytes = [], b = 0; b < words.length * 32; b += 8) bytes.push(words[b >>> 5] >>> 24 - b % 32 & 0xFF);
            return bytes;
          },
          bytesToHex: function (bytes) {
            for (var hex = [], i = 0; i < bytes.length; i++) {
              hex.push((bytes[i] >>> 4).toString(16));
              hex.push((bytes[i] & 0xF).toString(16));
            }
            return hex.join('');
          },
          hexToBytes: function (hex) {
            for (var bytes = [], c = 0; c < hex.length; c += 2) bytes.push(parseInt(hex.substr(c, 2), 16));
            return bytes;
          },
          bytesToBase64: function (bytes) {
            for (var base64 = [], i = 0; i < bytes.length; i += 3) {
              var triplet = bytes[i] << 16 | bytes[i + 1] << 8 | bytes[i + 2];
              for (var j = 0; j < 4; j++) if (i * 8 + j * 6 <= bytes.length * 8) base64.push(base64map.charAt(triplet >>> 6 * (3 - j) & 0x3F));else base64.push('=');
            }
            return base64.join('');
          },
          base64ToBytes: function (base64) {
            base64 = base64.replace(/[^A-Z0-9+\/]/ig, '');
            for (var bytes = [], i = 0, imod4 = 0; i < base64.length; imod4 = ++i % 4) {
              if (imod4 == 0) continue;
              bytes.push((base64map.indexOf(base64.charAt(i - 1)) & Math.pow(2, -2 * imod4 + 8) - 1) << imod4 * 2 | base64map.indexOf(base64.charAt(i)) >>> 6 - imod4 * 2);
            }
            return bytes;
          }
        };
      module.exports = crypt;
    })();
  });

  var charenc = {
    utf8: {
      stringToBytes: function (str) {
        return charenc.bin.stringToBytes(unescape(encodeURIComponent(str)));
      },
      bytesToString: function (bytes) {
        return decodeURIComponent(escape(charenc.bin.bytesToString(bytes)));
      }
    },
    bin: {
      stringToBytes: function (str) {
        for (var bytes = [], i = 0; i < str.length; i++) bytes.push(str.charCodeAt(i) & 0xFF);
        return bytes;
      },
      bytesToString: function (bytes) {
        for (var str = [], i = 0; i < bytes.length; i++) str.push(String.fromCharCode(bytes[i]));
        return str.join('');
      }
    }
  };
  var charenc_1 = charenc;

  var isBuffer_1 = function (obj) {
    return obj != null && (isBuffer(obj) || isSlowBuffer(obj) || !!obj._isBuffer);
  };
  function isBuffer(obj) {
    return !!obj.constructor && typeof obj.constructor.isBuffer === 'function' && obj.constructor.isBuffer(obj);
  }
  function isSlowBuffer(obj) {
    return typeof obj.readFloatLE === 'function' && typeof obj.slice === 'function' && isBuffer(obj.slice(0, 0));
  }

  var md5 = createCommonjsModule(function (module) {
    (function () {
      var crypt$1 = crypt,
        utf8 = charenc_1.utf8,
        isBuffer = isBuffer_1,
        bin = charenc_1.bin,
        md5 = function (message, options) {
          if (message.constructor == String) {
            if (options && options.encoding === 'binary') message = bin.stringToBytes(message);else message = utf8.stringToBytes(message);
          } else if (isBuffer(message)) message = Array.prototype.slice.call(message, 0);else if (!Array.isArray(message) && message.constructor !== Uint8Array) message = message.toString();
          var m = crypt$1.bytesToWords(message),
            l = message.length * 8,
            a = 1732584193,
            b = -271733879,
            c = -1732584194,
            d = 271733878;
          for (var i = 0; i < m.length; i++) {
            m[i] = (m[i] << 8 | m[i] >>> 24) & 0x00FF00FF | (m[i] << 24 | m[i] >>> 8) & 0xFF00FF00;
          }
          m[l >>> 5] |= 0x80 << l % 32;
          m[(l + 64 >>> 9 << 4) + 14] = l;
          var FF = md5._ff,
            GG = md5._gg,
            HH = md5._hh,
            II = md5._ii;
          for (var i = 0; i < m.length; i += 16) {
            var aa = a,
              bb = b,
              cc = c,
              dd = d;
            a = FF(a, b, c, d, m[i + 0], 7, -680876936);
            d = FF(d, a, b, c, m[i + 1], 12, -389564586);
            c = FF(c, d, a, b, m[i + 2], 17, 606105819);
            b = FF(b, c, d, a, m[i + 3], 22, -1044525330);
            a = FF(a, b, c, d, m[i + 4], 7, -176418897);
            d = FF(d, a, b, c, m[i + 5], 12, 1200080426);
            c = FF(c, d, a, b, m[i + 6], 17, -1473231341);
            b = FF(b, c, d, a, m[i + 7], 22, -45705983);
            a = FF(a, b, c, d, m[i + 8], 7, 1770035416);
            d = FF(d, a, b, c, m[i + 9], 12, -1958414417);
            c = FF(c, d, a, b, m[i + 10], 17, -42063);
            b = FF(b, c, d, a, m[i + 11], 22, -1990404162);
            a = FF(a, b, c, d, m[i + 12], 7, 1804603682);
            d = FF(d, a, b, c, m[i + 13], 12, -40341101);
            c = FF(c, d, a, b, m[i + 14], 17, -1502002290);
            b = FF(b, c, d, a, m[i + 15], 22, 1236535329);
            a = GG(a, b, c, d, m[i + 1], 5, -165796510);
            d = GG(d, a, b, c, m[i + 6], 9, -1069501632);
            c = GG(c, d, a, b, m[i + 11], 14, 643717713);
            b = GG(b, c, d, a, m[i + 0], 20, -373897302);
            a = GG(a, b, c, d, m[i + 5], 5, -701558691);
            d = GG(d, a, b, c, m[i + 10], 9, 38016083);
            c = GG(c, d, a, b, m[i + 15], 14, -660478335);
            b = GG(b, c, d, a, m[i + 4], 20, -405537848);
            a = GG(a, b, c, d, m[i + 9], 5, 568446438);
            d = GG(d, a, b, c, m[i + 14], 9, -1019803690);
            c = GG(c, d, a, b, m[i + 3], 14, -187363961);
            b = GG(b, c, d, a, m[i + 8], 20, 1163531501);
            a = GG(a, b, c, d, m[i + 13], 5, -1444681467);
            d = GG(d, a, b, c, m[i + 2], 9, -51403784);
            c = GG(c, d, a, b, m[i + 7], 14, 1735328473);
            b = GG(b, c, d, a, m[i + 12], 20, -1926607734);
            a = HH(a, b, c, d, m[i + 5], 4, -378558);
            d = HH(d, a, b, c, m[i + 8], 11, -2022574463);
            c = HH(c, d, a, b, m[i + 11], 16, 1839030562);
            b = HH(b, c, d, a, m[i + 14], 23, -35309556);
            a = HH(a, b, c, d, m[i + 1], 4, -1530992060);
            d = HH(d, a, b, c, m[i + 4], 11, 1272893353);
            c = HH(c, d, a, b, m[i + 7], 16, -155497632);
            b = HH(b, c, d, a, m[i + 10], 23, -1094730640);
            a = HH(a, b, c, d, m[i + 13], 4, 681279174);
            d = HH(d, a, b, c, m[i + 0], 11, -358537222);
            c = HH(c, d, a, b, m[i + 3], 16, -722521979);
            b = HH(b, c, d, a, m[i + 6], 23, 76029189);
            a = HH(a, b, c, d, m[i + 9], 4, -640364487);
            d = HH(d, a, b, c, m[i + 12], 11, -421815835);
            c = HH(c, d, a, b, m[i + 15], 16, 530742520);
            b = HH(b, c, d, a, m[i + 2], 23, -995338651);
            a = II(a, b, c, d, m[i + 0], 6, -198630844);
            d = II(d, a, b, c, m[i + 7], 10, 1126891415);
            c = II(c, d, a, b, m[i + 14], 15, -1416354905);
            b = II(b, c, d, a, m[i + 5], 21, -57434055);
            a = II(a, b, c, d, m[i + 12], 6, 1700485571);
            d = II(d, a, b, c, m[i + 3], 10, -1894986606);
            c = II(c, d, a, b, m[i + 10], 15, -1051523);
            b = II(b, c, d, a, m[i + 1], 21, -2054922799);
            a = II(a, b, c, d, m[i + 8], 6, 1873313359);
            d = II(d, a, b, c, m[i + 15], 10, -30611744);
            c = II(c, d, a, b, m[i + 6], 15, -1560198380);
            b = II(b, c, d, a, m[i + 13], 21, 1309151649);
            a = II(a, b, c, d, m[i + 4], 6, -145523070);
            d = II(d, a, b, c, m[i + 11], 10, -1120210379);
            c = II(c, d, a, b, m[i + 2], 15, 718787259);
            b = II(b, c, d, a, m[i + 9], 21, -343485551);
            a = a + aa >>> 0;
            b = b + bb >>> 0;
            c = c + cc >>> 0;
            d = d + dd >>> 0;
          }
          return crypt$1.endian([a, b, c, d]);
        };
      md5._ff = function (a, b, c, d, x, s, t) {
        var n = a + (b & c | ~b & d) + (x >>> 0) + t;
        return (n << s | n >>> 32 - s) + b;
      };
      md5._gg = function (a, b, c, d, x, s, t) {
        var n = a + (b & d | c & ~d) + (x >>> 0) + t;
        return (n << s | n >>> 32 - s) + b;
      };
      md5._hh = function (a, b, c, d, x, s, t) {
        var n = a + (b ^ c ^ d) + (x >>> 0) + t;
        return (n << s | n >>> 32 - s) + b;
      };
      md5._ii = function (a, b, c, d, x, s, t) {
        var n = a + (c ^ (b | ~d)) + (x >>> 0) + t;
        return (n << s | n >>> 32 - s) + b;
      };
      md5._blocksize = 16;
      md5._digestsize = 16;
      module.exports = function (message, options) {
        if (message === undefined || message === null) throw new Error('Illegal argument ' + message);
        var digestbytes = crypt$1.wordsToBytes(md5(message, options));
        return options && options.asBytes ? digestbytes : options && options.asString ? bin.bytesToString(digestbytes) : crypt$1.bytesToHex(digestbytes);
      };
    })();
  });

  class LocalStorage {
    constructor(namespace) {
      this.namespace = namespace || null;
      this.origin = $window.location && $window.location.origin ? md5($window.location.origin).substr(0, 8) : null;
    }
    setItem(key, value) {
      $window.localStorage.setItem(this._getStorageKey(key), value);
    }
    getItem(key) {
      return $window.localStorage.getItem(this._getStorageKey(key));
    }
    removeItem(key) {
      $window.localStorage.removeItem(this._getStorageKey(key));
    }
    _getStorageKey(key) {
      if (this.namespace) {
        return [this.origin, this.namespace, key].join('.');
      }
      return key;
    }
  }

  class AsyncLocalStorage {
    constructor(namespace) {
      this.namespace = namespace || null;
      this.origin = $window.location && $window.location.origin ? md5($window.location.origin).substr(0, 8) : null;
    }
    setItem(key, value) {
      return Promise.resolve($window.localStorage.setItem(this._getStorageKey(key), value));
    }
    getItem(key) {
      return Promise.resolve($window.localStorage.getItem(this._getStorageKey(key)));
    }
    removeItem(key) {
      return Promise.resolve($window.localStorage.removeItem(this._getStorageKey(key)));
    }
    _getStorageKey(key) {
      if (this.namespace) {
        return [this.origin, this.namespace, key].join('.');
      }
      return key;
    }
  }

  class MemoryStorage {
    constructor() {
      this.items = new Map();
    }
    async setItem(key, value) {
      this.items.set(key, value);
    }
    async getItem(key) {
      return this.items.has(key) ? this.items.get(key) : null;
    }
    async removeItem(key) {
      this.items.delete(key);
    }
  }

  function StorageFactory(options) {
    if (null !== options.localStorageObject) {
      return options.localStorageObject;
    }
    if (options.tokenOverride) {
      return new MemoryStorage();
    }
    if (options.storageType == 'localStorage') {
      try {
        $window.localStorage.setItem('testKey', 'test');
        $window.localStorage.removeItem('testKey');
        if (options.debug && options.localStorageAsync) {
          console.log('Using AsyncLocalStorage');
        }
        return options.localStorageAsync ? new AsyncLocalStorage(options.storageNamespace) : new LocalStorage(options.storageNamespace);
      } catch (e) {}
    }
    return new MemoryStorage();
  }

  class Base {
    constructor(sdk) {
      this.sdk = sdk;
      this.errorChain = [];
    }
    addToErrorChain(context, func) {
      if (typeof func == 'function') {
        this.errorChain.push({
          context,
          func
        });
        if (this.sdk.options.debug) ;
      } else {
        if (this.sdk.options.debug) {
          console.log('Cannot add function to error chain, not a function');
        }
      }
      return this;
    }
    __getTokenToUse() {
      var __token = null;
      if (this.sdk.token) {
        if (this.sdk.options.debug) {
          console.log('Using stored token');
        }
        __token = this.sdk.token;
      }
      if (!__token && this.sdk.options.tokenFallback) {
        if (this.sdk.options.debug) {
          console.log('Token is now the fallback option');
        }
        __token = this.sdk.options.tokenFallback;
      }
      if (this.sdk.options.tokenOverride) {
        if (this.sdk.options.debug) {
          console.log('Token is now the override option');
        }
        __token = this.sdk.options.tokenOverride;
      }
      return __token;
    }
    __call(url, options) {
      let __token = this.__getTokenToUse();
      let __identification = this.sdk.browserIdentification;
      if (this.sdk.options.debug) {
        console.log('Using Identification');
      }
      let endpoint = getBaseUrl(this.sdk.options) + url;
      let req_id = this.sdk.options.reqIndex++;
      if (this.sdk.options.debug) {
        console.log(`> Request (${req_id})`, options.method, endpoint);
      }
      return request({
        url: endpoint,
        method: options.method,
        token: __token,
        identification: globalThis.btoa(JSON.stringify(__identification)),
        query: options.params,
        body: options.data,
        timeoutMs: this.sdk.options.timeoutMs,
        fetchImpl: this.sdk.options.fetch
      }).catch(e => {
        if (e instanceof PrevioletError && e.kind === 'refused') {
          this.__checkError(this, e);
        }
        throw e;
      });
    }
    __call_log(bucket, options) {
      let endpoint = getBaseBucketUrl(this.sdk.options, null, bucket).replace('/v1', '/');
      let req_id = this.sdk.options.reqIndex++;
      if (this.sdk.options.debug) {
        console.log('> XHR Bucket Request (' + req_id + '): ', endpoint);
      }
      return request({
        url: endpoint,
        method: options.method,
        query: options.params,
        body: options.data,
        timeoutMs: this.sdk.options.timeoutMs,
        fetchImpl: this.sdk.options.fetch
      });
    }
    __checkError(context, response) {
      if (response.error) {
        if (this.errorChain.length) {
          this.errorChain.forEach(errorCallback => {
            if (errorCallback.func && typeof errorCallback.func == 'function') {
              if (this.sdk.options.debug) {
                console.log('Propagating error', response.error_code);
              }
              errorCallback.func(errorCallback.context, response);
            }
          });
        } else {
          if (this.sdk.options.debug) {
            console.log('%cBackend error', 'color: #FF3333', response.error_code);
          }
          throw response;
        }
      }
    }
    __sleep(ms) {
      return new Promise(resolve => setTimeout(resolve, ms));
    }
  }

  class Database extends Base {
    constructor(sdk) {
      super(sdk);
      this.currentDatabase = null;
    }
    serverInfo() {
      const options = {
        method: 'GET'
      };
      return this.__call('/__/server', options).then(ret => ret.result);
    }
    getAll() {
      const options = {
        method: 'GET'
      };
      return this.__call('/__/index', options).then(ret => {
        this.__checkError(this, ret);
        return ret && ret.result && ret.result.objects ? ret.result.objects : [];
      });
    }
    select(database) {
      this.currentDatabase = database;
      return this;
    }
    getSelected() {
      return this.currentDatabase;
    }
    add(data) {
      data = data || {};
      const options = {
        method: 'POST',
        data
      };
      return this.__callDatabase(options).then(ret => {
        this.__checkError(this, ret);
        return ret.result ? ret.result : ret;
      });
    }
    getRaw(params, fieldProjection) {
      let append = '';
      params = params || {};
      if (fieldProjection) {
        append = '?' + urlSerializeObject(fieldProjection, '_fields');
      }
      const options = {
        method: 'GET',
        params
      };
      return this.__callDatabase(options, append).then(ret => {
        this.__checkError(this, ret);
        return ret;
      });
    }
    get(params, fieldProjection) {
      return this.getRaw(params, fieldProjection).then(ret => {
        return ret.result ? ret.result : [];
      });
    }
    getOne(params) {
      params = params || {};
      params._limit = 1;
      const options = {
        method: 'GET',
        params
      };
      return this.__callDatabase(options).then(ret => {
        this.__checkError(this, ret);
        return ret.result && ret.result[0] ? ret.result[0] : false;
      });
    }
    getCount(params) {
      params = params || {};
      const options = {
        method: 'GET',
        params
      };
      return this.__callDatabase(options, '/count').then(ret => {
        this.__checkError(this, ret);
        return ret.result ? parseInt(ret.result) : 0;
      });
    }
    update(id, data) {
      data = data || {};
      const options = {
        method: 'PUT',
        data
      };
      return this.__callDatabase(options, '/' + id).then(ret => {
        this.__checkError(this, ret);
        if (this.currentDatabase == 'user' && id == this.sdk.currentUser._id && ret.result && ret.result.update && ret.result.data && ret.result.data._id == id) {
          this.sdk.currentUser = ret.result.data;
        }
        return ret.result ? ret.result : ret;
      });
    }
    updateByFieldValue(field, value, data) {
      data = data || {};
      const options = {
        method: 'PUT',
        data
      };
      return this.__callDatabase(options, '/' + encodeURIComponent(field) + '/' + encodeURIComponent(value)).then(ret => {
        this.__checkError(this, ret);
        return ret.result ? ret.result : ret;
      });
    }
    delete(id) {
      const options = {
        method: 'DELETE'
      };
      return this.__callDatabase(options, '/' + id).then(ret => {
        this.__checkError(this, ret);
        return ret.result ? ret.result : ret;
      });
    }
    deleteByFieldValue(field, value) {
      const options = {
        method: 'DELETE'
      };
      return this.__callDatabase(options, '/' + encodeURIComponent(field) + '/' + encodeURIComponent(value)).then(ret => {
        this.__checkError(this, ret);
        return ret.result ? ret.result : ret;
      });
    }
    fieldExists(name) {}
    addField(params) {}
    getFields(params) {
      params = params || {};
      const options = {
        method: 'GET',
        params
      };
      return this.__callDatabase(options, '/structure/fields').then(ret => {
        this.__checkError(this, ret);
        return ret.result ? ret.result : [];
      });
    }
    getStructure(params) {
      params = params || {};
      const options = {
        method: 'GET',
        params
      };
      return this.__callDatabase(options, '/structure').then(ret => {
        this.__checkError(this, ret);
        return ret.result ? ret.result : [];
      });
    }
    getFilters(params) {
      params = params || {};
      const options = {
        method: 'GET',
        params
      };
      return this.__callDatabase(options, '/structure/filters').then(ret => {
        this.__checkError(this, ret);
        return ret.result ? ret.result : [];
      });
    }
    getViews(params) {
      params = params || {};
      const options = {
        method: 'GET',
        params
      };
      return this.__callDatabase(options, '/structure/views').then(ret => {
        this.__checkError(this, ret);
        return ret.result ? ret.result : [];
      });
    }
    getDistinct(field, params) {
      const options = {
        method: 'GET'
      };
      return this.__callDatabase(options, '/' + encodeURIComponent(field) + '/distinct').then(ret => {
        this.__checkError(this, ret);
        return ret.result ? ret.result : ret;
      });
    }
    messages() {
      const vm = this;
      if (null === vm.currentDatabase) {
        return Promise.reject(new Error('Please select a database'));
      }
      return {
        add(id, message) {
          if (!id) {
            return Promise.reject(new Error('Please specify a record Id'));
          }
          let data = {
            database: vm.currentDatabase,
            record_id: id,
            message
          };
          const options = {
            method: 'POST',
            data
          };
          return vm.__call(`/__/message-stream`, options).then(ret => ret.result || []);
        },
        notify(id, email, message, type) {
          if (!id) {
            return Promise.reject(new Error('Please specify a record Id'));
          }
          type = type || 'mention';
          let data = {
            database: vm.currentDatabase,
            record_id: id,
            message: {
              content: [message]
            },
            from: vm.currentUser,
            to: {
              email
            },
            type
          };
          const options = {
            method: 'POST',
            data
          };
          return vm.__call(`/__/message-stream/${vm.currentDatabase}/${id}/notify`, options).then(ret => ret.result || []);
        },
        get(id, params) {
          if (!id) {
            return Promise.reject(new Error('Please specify a record Id'));
          }
          const options = {
            method: 'GET',
            params
          };
          return vm.__call(`/__/message-stream/${vm.currentDatabase}/${id}`, options).then(ret => ret.result || []);
        },
        delete(id) {
          if (!id) {
            return Promise.reject(new Error('Please specify a record Id'));
          }
          const options = {
            method: 'DELETE'
          };
          return vm.__call(`/__/message-stream/${id}`, options).then(ret => ret.result);
        }
      };
    }
    getDistinctCount(field, params) {}
    iterator(params, fieldProjection) {
      var _this = this;
      return _wrapAsyncGenerator(function* () {
        let response;
        let _offset = 0;
        let _limit = 10;
        do {
          response = yield _awaitAsyncGenerator(_this.get(_objectSpread2(_objectSpread2({}, params), {}, {
            _offset,
            _limit
          }), fieldProjection));
          for (const res of response) {
            yield res;
          }
          _offset += _limit;
          yield _awaitAsyncGenerator(_this.__sleep(1000));
        } while (response.length == _limit);
      })();
    }
    __callDatabase(options, append) {
      append = append || '';
      if (null === this.currentDatabase) {
        return Promise.reject(new Error('Please select a database'));
      }
      return this.__call('/' + this.currentDatabase + append, options);
    }
  }

  class Functions extends Base {
    constructor(sdk) {
      super(sdk);
    }
    getAll() {
      const options = {
        method: 'GET'
      };
      return this.__call('/__/function', options).then(ret => ret.result);
    }
    run(id, data) {
      data = data || false;
      const options = {
        method: 'POST',
        data
      };
      return this.__call('/__/function/' + id, options).then(ret => {
        return ret.result ? ret.result : ret;
      });
    }
    getFunctionIdUrl(functionId) {
      return getBaseUrl(this.sdk.options) + '/__/function/' + functionId + '?token=' + this.__getTokenToUse();
    }
  }

  class Storage extends Base {
    constructor(sdk) {
      super(sdk);
    }
    upload(data) {
      data = data || {};
      const options = {
        method: 'POST',
        data
      };
      return this.__call('/__/storage', options).then(ret => {
        this.__checkError(this, ret);
        return ret.result ? ret.result : ret;
      });
    }
    uploadBase64(file_name, file_base64) {
      return this.upload({
        file_name,
        file_base64
      });
    }
    getAll() {
      const options = {
        method: 'GET'
      };
      return this.__call('/__/storage', options).then(ret => ret.result);
    }
    getUploadUrl() {
      return getBaseUrl(this.sdk.options) + '/__/storage?token=' + this.__getTokenToUse();
    }
    includeToken(url, options) {
      let resize = options && options.resize;
      if (url && url.indexOf('__/storage/static/') != -1) {
        if (resize) {
          url = url.replace('__/storage/static/', '__/storage/static/w_250/');
        }
        if (url.indexOf('?token=') == -1 && url.indexOf('&token=') == -1) {
          url = url.indexOf('?') == -1 ? url + '?token=' + this.__getTokenToUse() : url + '&token=' + this.__getTokenToUse();
        }
      }
      return url;
    }
  }

  class RemoteConfig extends Base {
    constructor(sdk) {
      super(sdk);
    }
    get() {
      const vm = this;
      const options = {
        method: 'GET'
      };
      return this.__call('/__/remote-config', options).then(config => {
        if (typeof config == 'object') {
          var merge_config = vm.sdk.options.defaultConfig;
          Object.keys(config).forEach(key => {
            merge_config[key] = config[key];
          });
          return merge_config;
        } else {
          return vm.sdk.options.defaultConfig;
        }
      });
    }
    defaultConfig(config) {
      this.sdk.options.defaultConfig = config;
    }
  }

  class Bucket extends Base {
    constructor(sdk) {
      super(sdk);
      this.currentBucket = null;
    }
    select(bucket) {
      this.currentBucket = bucket;
      return this;
    }
    add(params) {
      if (null === this.currentBucket) {
        return Promise.reject(new Error('Please select a bucket'));
      }
      return this.log(this.currentBucket, params);
    }
    log(bucket, params) {
      if (!Number.isInteger(bucket)) {
        if (this.sdk.options.debug) {
          console.log('Bucket name should be an integer and not', bucket);
        }
        return;
      }
      if (typeof params != 'object') {
        if (this.sdk.options.debug) {
          console.log('Bucket params should be send as object and not ' + typeof params, params);
        }
        return;
      }
      const options = {
        method: 'GET',
        params
      };
      return this.__call_log(bucket, options);
    }
  }

  class Trace extends Base {
    constructor(sdk) {
      super(sdk);
    }
    add(payload) {
      const vm = this;
      let __token = vm.__getTokenToUse();
      let __identification = vm.sdk.browserIdentification;
      let params = {
        p: payload,
        __token,
        __identification
      };
      if ($window.location && $window.location.href) {
        params.u = $window.location.href;
      }
      const options = {
        method: 'GET',
        params
      };
      return this.__call_log(0, options);
    }
  }

  var name = "previolet";
  var version = "2.0.0";
  var description = "Previolet Javascript SDK";
  var main = "dist/previolet-sdk.js";
  var module = "dist/previolet-sdk.common.js";
  var unpkg = "dist/previolet-sdk.min.js";
  var types = "index.d.ts";
  var exports$1 = {
  	".": {
  		"import": {
  			types: "./index.d.mts",
  			"default": "./dist/previolet-sdk.mjs"
  		},
  		require: {
  			types: "./index.d.ts",
  			"default": "./dist/previolet-sdk.js"
  		}
  	},
  	"./testing": {
  		types: "./testing/index.d.ts",
  		"default": "./testing/index.js"
  	},
  	"./testing/node": {
  		types: "./testing/node.d.ts",
  		"default": "./testing/node.js"
  	},
  	"./dist/*": "./dist/*"
  };
  var engines = {
  	node: ">=18"
  };
  var scripts = {
  	dev: "cross-env NODE_ENV=development webpack-dev-server --open --host 0.0.0.0 --config ./webpack.config.js",
  	build: "rollup --config",
  	test: "vitest run"
  };
  var keywords = [
  	"previolet",
  	"authentication",
  	"database",
  	"storage",
  	"remote-config"
  ];
  var author = "Mark Simons <msimons9740@gmail.com> (https://previolet.com)";
  var repository = {
  	type: "git",
  	url: "git+https://github.com/previolet/previolet-js-sdk.git"
  };
  var files = [
  	"dist",
  	"testing",
  	"index.d.ts",
  	"index.d.mts"
  ];
  var license = "MIT";
  var devDependencies = {
  	"@babel/core": "^7.20.12",
  	"@babel/plugin-proposal-async-generator-functions": "^7.13.15",
  	"@babel/plugin-proposal-object-rest-spread": "^7.13.8",
  	"@rollup/plugin-babel": "^5.3.1",
  	"@rollup/plugin-commonjs": "^14.0.0",
  	"@rollup/plugin-json": "^4.1.0",
  	"@rollup/plugin-node-resolve": "^8.4.0",
  	"@rollup/plugin-replace": "^2.3.4",
  	"cross-env": "^7.0.3",
  	eslint: "^6.7.2",
  	moment: "^2.29.1",
  	rollup: "^2.34.1",
  	"rollup-plugin-banner": "^0.2.1",
  	"rollup-plugin-cleanup": "^3.2.1",
  	"rollup-plugin-node-polyfills": "^0.2.1",
  	"rollup-plugin-terser": "^6.1.0",
  	"supports-color": "^7.2.0",
  	vitest: "^3.2.0",
  	webpack: "^4.44.2",
  	"webpack-cli": "^3.3.12",
  	"webpack-dev-server": "^3.11.0"
  };
  var tags = [
  	"previolet",
  	"authentication",
  	"database",
  	"storage",
  	"remote-config"
  ];
  var dependencies = {
  	md5: "^2.3.0"
  };
  var bugs = {
  	url: "https://github.com/previolet/previolet-js-sdk/issues"
  };
  var homepage = "https://github.com/previolet/previolet-js-sdk#readme";
  var packageData = {
  	name: name,
  	version: version,
  	description: description,
  	main: main,
  	module: module,
  	unpkg: unpkg,
  	types: types,
  	exports: exports$1,
  	engines: engines,
  	scripts: scripts,
  	keywords: keywords,
  	author: author,
  	repository: repository,
  	files: files,
  	license: license,
  	devDependencies: devDependencies,
  	tags: tags,
  	dependencies: dependencies,
  	bugs: bugs,
  	homepage: homepage
  };

  class PrevioletSDK {
    constructor(overrideOptions) {
      const vm = this;
      let options = Object.assign({}, defaultOptions, overrideOptions);
      vm.options = options;
      let prependFallback = '<%= previolet' + String.fromCharCode(46);
      if (options.debug) {
        console.log(`%cPreviolet Javascript SDK (v${packageData.version}) instantiated in debug mode`, 'color: #CC00FF');
      }
      if (options.instance && options.instance == prependFallback + 'options.instance %>' && options.fallback && options.fallback.instance) {
        if (options.debug) {
          console.log('Using fallback instance', options.fallback.instance);
        }
        options.instance = options.fallback.instance;
      }
      if (options.tokenFallback && options.tokenOverride) {
        throw 'Cannot define both tokenFallback and tokenOverride';
      }
      if (options.tokenFallback && options.tokenFallback == prependFallback + 'token.guest %>') {
        if (options.fallback && options.fallback.tokenFallback) {
          if (options.debug) {
            console.log('Using fallback tokenFallback');
          }
          options.tokenFallback = options.fallback.tokenFallback;
        } else {
          if (options.debug) {
            console.log('No fallback tokenFallback provided, defaulting to false');
          }
          options.tokenFallback = false;
        }
      }
      if (options.tokenOverride && options.tokenOverride == prependFallback + 'token.guest %>') {
        if (options.fallback && options.fallback.tokenOverride) {
          if (options.debug) {
            console.log('Using fallback tokenOverride');
          }
          options.tokenOverride = options.fallback.tokenOverride;
        } else {
          if (options.debug) {
            console.log('No fallback tokenOverride provided, defaulting to false');
          }
          options.tokenOverride = false;
        }
      }
      if (options.instance == prependFallback + 'options.instance %>') {
        const env = typeof process !== 'undefined' && process && process.env ? process.env : {};
        const envSource = env.PREVIOLET_INSTANCE || env.VUE_APP_PREVIOLET_INSTANCE;
        if (envSource) {
          if (options.debug) {
            console.log('Using environment variable as instance');
          }
          options.instance = envSource;
        } else if (options.debug) {
          console.log('PREVIOLET_INSTANCE or VUE_APP_PREVIOLET_INSTANCE environment variable not found');
        }
      }
      let token = false;
      let currentApp = null;
      let currentUser = null;
      let browserIdentification = null;
      let headers = {};
      vm.changeHooks = [];
      let baseline_identification = {
        ua: $navigator.userAgent,
        lang: $navigator.language || $navigator.userLanguage,
        plat: $navigator.platform,
        vsdk: vm.options.sdkVersion,
        vapp: vm.options.appVersion,
        ver: vm.options.version,
        dspm: getDisplayMode()
      };
      if (typeof __previoletRayId !== 'undefined') {
        baseline_identification.ray = __previoletRayId;
      }
      vm.onAuthDataCallback = data => {
        return data;
      };
      vm.storageApi = StorageFactory(options);
      vm.auth = () => {
        return {
          GithubAuthProvider: {
            id: 'github'
          },
          GoogleAuthProvider: {
            id: 'google'
          },
          FacebookAuthProvider: {
            id: 'facebook'
          },
          logout: params => {
            if (!vm.auth().isAuthenticated()) {
              if (this.options.debug) console.log('There is no authenticated user');
              return false;
            }
            params = params || {};
            params.preventUserStatePropagation = params.preventUserStatePropagation || false;
            const data = JSON.stringify({
              token: vm.token
            });
            const options = {
              method: 'DELETE',
              data,
              checkError: false
            };
            if (vm.options.debug) console.log('Logging Out');
            vm.token = false;
            vm.currentUser = null;
            vm.storageApi.removeItem(vm.options.tokenName);
            vm.storageApi.removeItem(vm.options.applicationStorage);
            vm.storageApi.removeItem(vm.options.userStorage);
            if (!params.preventUserStatePropagation) {
              vm.__propagateUserState(false);
            }
            return vm.__call('/__/token', options, 'token').then(ret => {
              return ret;
            });
          },
          loginWithUsernameAndPassword: (name, challenge) => {
            if (!name) {
              return Promise.reject(new Error('username required'));
            }
            if (!challenge) {
              return Promise.reject(new Error('password required'));
            }
            if (vm.options.debug) {
              console.log('Logging in');
            }
            const data = JSON.stringify({
              name,
              challenge,
              expire: vm.options.userTokenExpiration
            });
            const options = {
              method: 'POST',
              data
            };
            return vm.__call('/__/auth', options).then(ret => {
              vm.__checkError(vm, ret);
              if (ret && ret.result && ret.result.emailSent) {
                return ret.result;
              }
              if (vm.options.tokenOverride) {
                return ret.result;
              }
              ret = vm.onAuthDataCallback(ret);
              vm.__loadAuthenticationDataFromResponse(ret);
              if (null !== vm.currentUser) {
                vm.__propagateUserState(vm.currentUser);
              }
              return ret.result.data;
            });
          },
          loginWithIdentityProvider: (provider, access_token) => {
            access_token = access_token || this.lastAccessToken;
            this.lastAccessToken = access_token;
            if (this.options.debug) {
              console.log('Logging in with identity provider', provider);
            }
            const params = {
              access_token
            };
            const options = {
              method: 'POST',
              params
            };
            return this.__call('/__/auth/identity/' + provider, options).then(ret => {
              this.__checkError(vm, ret);
              if (!ret.result) {
                vm.__propagateUserState(false);
              } else if (ret.result) {
                if (ret.result.token && ret.result.auth) {
                  ret = vm.onAuthDataCallback(ret);
                  vm.__loadAuthenticationDataFromResponse(ret);
                  vm.__propagateUserState(ret.result.auth);
                } else {
                  vm.__propagateUserState(false);
                }
              }
              return ret.result;
            });
          },
          loginWithUsernameAndPin: (name, challenge) => {
            return vm.auth().loginWithUsernameAndPassword(name, '_pin:' + challenge);
          },
          sendLoginPin: name => {
            return vm.auth().loginWithUsernameAndPassword(name, '_sendEmailPin');
          },
          forgotPassword: (name, params) => {
            if (!name) {
              return Promise.reject(new Error('username required'));
            }
            let origin = params && params.origin ? params.origin : $window.location.origin;
            let skip_email = params && params.skip_email ? params.skip_email : false;
            const data = JSON.stringify({
              name,
              origin,
              skip_email
            });
            const options = {
              method: 'POST',
              data
            };
            return vm.__call('/__/auth/reset', options).then(ret => {
              vm.__checkError(vm, ret);
              return ret.result;
            });
          },
          forgotPasswordConfirmation: (challenge, confirm_challenge, hash) => {
            if (!challenge) {
              return Promise.reject(new Error('challenge required'));
            }
            if (!confirm_challenge) {
              return Promise.reject(new Error('confirm_challenge required'));
            }
            if (!hash) {
              return Promise.reject(new Error('hash required'));
            }
            const data = JSON.stringify({
              challenge,
              confirm_challenge,
              hash
            });
            const options = {
              method: 'POST',
              data
            };
            return vm.__call('/__/auth/reset/confirm', options).then(ret => {
              vm.__checkError(vm, ret);
              return ret.result;
            });
          },
          registerWithIdentityProvider: (provider, email, access_token, trigger_login) => {
            access_token = access_token || this.lastAccessToken;
            trigger_login = trigger_login || true;
            this.lastAccessToken = access_token;
            const data = {
              access_token,
              email,
              role: 'admin'
            };
            const options = {
              method: 'POST',
              data
            };
            return this.__call('/__/auth/identity/' + provider + '/register', options).then(ret => {
              this.__checkError(vm, ret);
              if (trigger_login) {
                return this.loginWithIdentityProvider(provider, access_token);
              } else {
                return ret;
              }
            });
          },
          isAuthenticated: () => {
            let token = this.token;
            if (typeof token == 'string' && token === 'null') {
              return false;
            }
            if (token) {
              return true;
            } else {
              return false;
            }
          },
          loginAsGuest: () => {
            const data = JSON.stringify({
              expire: vm.options.guestTokenExpiration
            });
            const options = {
              method: 'POST',
              data,
              checkError: false
            };
            return vm.__call('/__/auth/guest', options).catch(e => {
              if (e instanceof PrevioletError && e.error_code) {
                return e;
              }
              throw e;
            }).then(ret => {
              if (ret.error_code) {
                vm.auth().logout();
                return;
              }
              ret = vm.onAuthDataCallback(ret);
              vm.__loadAuthenticationDataFromResponse(ret);
              if (null !== vm.currentUser) {
                vm.__propagateUserState(vm.currentUser);
              }
              return ret.result.data;
            });
          },
          onAuthStateChanged: async callback => {
            await vm.resourcesToLoad;
            if (typeof callback == 'function') {
              if (vm.changeHooks.indexOf(callback) == -1) {
                if (vm.options.debug) {
                  console.log('Registered callback function: onAuthStateChanged', callback);
                }
                vm.changeHooks.push(callback);
              } else {
                if (vm.options.debug) {
                  console.log('Callback function onAuthStateChanged is already registered', callback);
                }
              }
              let current_user = vm.currentUser;
              let current_token = vm.token;
              if (vm.options.debug) {
                if (current_user && current_token) {
                  console.log('User is logged in');
                } else {
                  console.log('User is not logged in');
                }
              }
              return current_token && current_user ? callback(current_user) : callback(false);
            } else {
              if (vm.options.debug) {
                console.log('User is not logged in');
              }
              return false;
            }
          },
          onAuthData: callback => {
            if (typeof callback == 'function') {
              vm.onAuthDataCallback = callback;
              if (vm.options.debug) {
                console.log('Replacing onAuthData callback with custom one', callback);
              }
            }
          },
          getToken: () => {
            return this.db().__getTokenToUse();
          },
          getCurrentUser: () => {
            return this.currentUser;
          }
        };
      };
      Object.defineProperties(vm, {
        token: {
          get() {
            return token;
          },
          set(value) {
            if (value == token) {
              return;
            }
            token = value;
            if (!vm.options.tokenOverride) {
              vm.storageApi.setItem(options.tokenName, token);
            }
          }
        },
        headers: {
          get() {
            return headers;
          }
        },
        currentApp: {
          get() {
            return currentApp;
          },
          set(value) {
            currentApp = value;
            if (vm.initialSetupCompleted && !vm.options.tokenOverride) {
              vm.storageApi.setItem(options.applicationStorage, storageEncode(value, options.localStorageEncode));
            }
          }
        },
        currentUser: {
          get() {
            return currentUser;
          },
          set(value) {
            currentUser = value;
            if (vm.initialSetupCompleted && !vm.options.tokenOverride) {
              vm.storageApi.setItem(options.userStorage, storageEncode(value, options.localStorageEncode));
            }
          }
        },
        browserIdentification: {
          get() {
            return browserIdentification;
          },
          set(value) {
            browserIdentification = value;
            if (options.debug) {
              console.log('Setting brower identification', value);
            }
            if (value) {
              value.ts = value.ts || Date.now();
              value.rnd = value.rnd || generateRandomNumber(100000, 999999);
              if (!vm.options.tokenOverride) {
                vm.storageApi.setItem(options.browserIdentification, storageEncode(value, options.localStorageEncode));
              }
            }
          }
        }
      });
      let __db = new Database(vm).addToErrorChain(vm, vm.__checkError);
      vm.db = () => {
        return __db;
      };
      let __functions = new Functions(vm).addToErrorChain(vm, vm.__checkError);
      vm.functions = () => {
        return __functions;
      };
      let __storage = new Storage(vm).addToErrorChain(vm, vm.__checkError);
      vm.storage = () => {
        return __storage;
      };
      let __remoteConfig = new RemoteConfig(vm).addToErrorChain(vm, vm.__checkError);
      vm.remoteConfig = () => {
        return __remoteConfig;
      };
      let __bucket = new Bucket(vm).addToErrorChain(vm, vm.__checkError);
      vm.bucket = () => {
        return __bucket;
      };
      let __trace = new Trace(vm).addToErrorChain(vm, vm.__checkError);
      vm.trace = () => {
        return __trace;
      };
      vm.version = () => {
        return vm.options.sdkVersion;
      };
      vm.app = () => {
        return {
          region: vm.options.region,
          token: vm.token,
          data: vm.currentApp
        };
      };
      vm.user = () => {
        return {
          data: vm.currentUser
        };
      };
      const fetchStoredResources = async vm => {
        if (vm.options.tokenOverride) {
          vm.initialSetupCompleted = true;
          vm.browserIdentification = _objectSpread2({}, baseline_identification);
          return true;
        }
        let [_token, _currentUser, _currentApp, _browserIdentification] = await Promise.all([vm.storageApi.getItem(vm.options.tokenName), vm.__storageGet(vm.options.userStorage), vm.__storageGet(vm.options.applicationStorage), vm.__storageGet(vm.options.browserIdentification)]);
        vm.token = _token;
        vm.currentUser = _currentUser;
        vm.currentApp = _currentApp;
        vm.browserIdentification = _browserIdentification;
        if (!vm.browserIdentification) {
          vm.browserIdentification = _objectSpread2({}, baseline_identification);
          if (vm.options.debug) {
            console.log('Generating browser identification', vm.browserIdentification);
          }
        } else {
          if (vm.options.debug) {
            console.log('Browser identification exists: ', vm.browserIdentification);
          }
          let match = _objectSpread2(_objectSpread2({}, baseline_identification), {}, {
            ts: vm.browserIdentification.ts,
            rnd: vm.browserIdentification.rnd
          });
          if (JSON.stringify(match) != JSON.stringify(vm.browserIdentification)) {
            if (vm.options.debug) {
              console.log('Browser identification changed, renewing', match);
            }
            vm.browserIdentification = match;
          }
        }
        vm.initialSetupCompleted = true;
        return Promise.resolve(true);
      };
      vm.resourcesToLoad = fetchStoredResources(vm);
    }
    getDefaultHeaders() {
      return Object.assign({}, this.headers, {});
    }
    getRemoteConfig() {
      const vm = this;
      return this.functions().getRemoteConfig().then(config => {
        if (typeof config == 'object') {
          let merge = vm.options.defaultConfig;
          Object.keys(config).forEach(key => {
            merge[key] = config[key];
          });
          return merge;
        } else {
          return vm.options.defaultConfig;
        }
      });
    }
    updateOptions(overrideOptions) {
      const vm = this;
      vm.options = Object.assign({}, vm.options, overrideOptions);
      if (vm.options.debug) {
        console.log('Updated SDK Options');
      }
    }
    __propagateUserState(userState) {
      const vm = this;
      if (vm.options.tokenOverride) {
        return;
      }
      vm.changeHooks.forEach(func => {
        if (vm.options.debug) {
          console.log('Triggering onAuthStateChanged callback');
        }
        func(userState);
      });
    }
    __loadAuthenticationDataFromResponse(ret) {
      if (this.options.tokenOverride) {
        return;
      }
      if (ret.result.token) {
        if (this.options.debug) {
          console.log('Saving token');
        }
        this.token = ret.result.token;
      }
      if (ret.result.auth) {
        if (this.options.debug) {
          console.log('Saving user details');
        }
        this.currentUser = ret.result.auth;
      } else {
        if (this.options.debug) {
          console.log('Saving default guest details');
        }
        this.currentUser = {
          name: 'Guest',
          username: 'guest',
          guest: true
        };
      }
      if (ret.result.data) {
        if (ret.result.data[this.options.instance] && ret.result.data[this.options.instance].instance_data) {
          this.currentApp = ret.result.data[this.options.instance].instance_data;
          if (this.options.debug) {
            console.log('Saving application details');
          }
        } else {
          if (this.options.debug) {
            console.log('Application details not available');
          }
        }
      }
    }
    async __storageGet(key) {
      const vm = this;
      let encodedData = await vm.storageApi.getItem(key);
      let decodedData = false;
      if (encodedData) {
        try {
          decodedData = storageDecode(encodedData, vm.options.localStorageEncode);
        } catch (e) {
          console.log('Error decoding data');
        }
      }
      return Promise.resolve(decodedData);
    }
    __checkError(context, response) {
      if (response.error) {
        if (context.options.debug) {
          console.log('%cBackend error', 'color: #FF3333', response.error_code);
        }
        let logout_on_errors = [apiErrors.NO_TOKEN, apiErrors.TOKEN_DOESNT_MATCH_INSTANCE, apiErrors.TOKEN_EXPIRED, apiErrors.INVALID_TOKEN];
        if (!context.options.tokenOverride && response.error_code && logout_on_errors.indexOf(parseInt(response.error_code)) != -1) {
          const userData = context.user().data;
          if (userData && userData.guest) {
            Promise.resolve(context.auth().loginAsGuest()).catch(() => {});
          } else {
            Promise.resolve(context.auth().logout()).catch(() => {});
          }
        }
        throw response;
      }
    }
    __call(url, options, instance) {
      instance = instance || this.options.instance;
      options = options || {};
      let req_id = this.options.reqIndex++;
      let endpoint = getBaseUrl(this.options, instance) + url;
      if (this.options.debug) {
        console.log(`> Request (${req_id})`, options.method, endpoint);
      }
      return request({
        url: endpoint,
        method: options.method,
        query: options.params,
        body: options.data,
        timeoutMs: this.options.timeoutMs,
        fetchImpl: this.options.fetch
      }).catch(e => {
        if (e instanceof PrevioletError && e.kind === 'refused' && options.checkError !== false) {
          this.__checkError(this, e);
        }
        throw e;
      });
    }
    static async sendLoginPin({
      instance,
      region,
      baseUrl,
      email,
      expireSeconds,
      fetch,
      timeoutMs
    } = {}) {
      if (!email) {
        throw new Error('email required');
      }
      const ret = await request({
        url: getBaseUrl(staticOptions({
          instance,
          region,
          baseUrl
        })) + '/__/auth',
        method: 'POST',
        body: {
          name: email,
          challenge: '_sendEmailPin',
          expire: expireSeconds || defaultOptions.userTokenExpiration
        },
        timeoutMs: timeoutMs || defaultOptions.timeoutMs,
        fetchImpl: fetch
      });
      return {
        emailSent: !!(ret.result && ret.result.emailSent)
      };
    }
    static async loginWithPin({
      instance,
      region,
      baseUrl,
      email,
      pin,
      expireSeconds,
      fetch,
      timeoutMs
    } = {}) {
      if (!email) {
        throw new Error('email required');
      }
      if (!pin) {
        throw new Error('pin required');
      }
      const ret = await request({
        url: getBaseUrl(staticOptions({
          instance,
          region,
          baseUrl
        })) + '/__/auth',
        method: 'POST',
        body: {
          name: email,
          challenge: '_pin:' + pin,
          expire: expireSeconds || defaultOptions.userTokenExpiration
        },
        timeoutMs: timeoutMs || defaultOptions.timeoutMs,
        fetchImpl: fetch
      });
      const result = ret.result || {};
      const auth = result.auth || {};
      return {
        token: result.token,
        userId: auth._id,
        email: auth.email,
        expire: result.expire
      };
    }
  }
  function staticOptions({
    instance,
    region,
    baseUrl
  }) {
    return Object.assign({}, defaultOptions, {
      instance,
      region: region || defaultOptions.region,
      baseUrl: baseUrl || defaultOptions.baseUrl
    });
  }
  if (typeof window !== 'undefined') {
    window.PrevioletSDK = PrevioletSDK;
  }

  exports.AUTH_EXPIRED_CODES = AUTH_EXPIRED_CODES;
  exports.PrevioletError = PrevioletError;
  exports.default = PrevioletSDK;
  exports.isAuthExpired = isAuthExpired;

  Object.defineProperty(exports, '__esModule', { value: true });

})));
