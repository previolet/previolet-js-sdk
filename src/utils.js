import { $window, $navigator } from './globals'

export function camelCase(name) {
  return name.replace(/([\:\-\_]+(.))/g, function (_, separator, letter, offset) {
    return offset ? letter.toUpperCase() : letter
  })
}

export function getBaseUrl(options, instance) {
  instance = instance || options.instance
  var base_url = options.baseUrl.replace('{{instance}}', instance)
  base_url = base_url.replace('{{region}}', options.region)
  base_url = base_url.replace('{{version}}', options.version)

  return base_url
}

export function getBaseBucketUrl(options, instance, bucket) {
  return getBaseUrl(options, 'log-' + (instance || options.instance) + '-' + bucket)
}

/** console.log, only in debug mode. */
export function debugLog(options, ...args) {
  if (options.debug) {
    console.log(...args)
  }
}

export function generateRandomNumber(from, to) {
  from = from || 100
  to = to || 999

  return Math.floor(Math.random() * (to - from + 1)) + from
}

export function urlSerializeObject(obj, prefix) {
  var str = [], p
  for (p in obj) {
    if (obj.hasOwnProperty(p)) {
      var k = prefix ? prefix + "[" + p + "]" : p, v = obj[p]
      str.push((v !== null && typeof v === "object") ?
        urlSerializeObject(v, k) :
        encodeURIComponent(k) + "=" + encodeURIComponent(v))
    }
  }
  return str.join("&")
}

export function storageEncode(value, encodingType) {
  if (encodingType == 'json') {
    return JSON.stringify(value)
  } else {
    return globalThis.btoa(unescape(encodeURIComponent(JSON.stringify(value))))
  }
}

export function storageDecode(value, encodingType) {
  if (encodingType == 'json') {
    return JSON.parse(value)
  } else {
    return JSON.parse(globalThis.atob(decodeURIComponent(escape(value))))
  }
}

export function getDisplayMode() {
  let display = 'browser'
  const mqStandAlone = '(display-mode: standalone)'
  if ($navigator.standalone || (typeof $window.matchMedia == 'function' && $window.matchMedia(mqStandAlone).matches)) {
    display = 'standalone'
  }
  return display
}
