import { getBaseUrl } from '../utils'
import Base from './base'

export default class Storage extends Base {
  upload(data) {
    return this.__call('/__/storage', { method: 'POST', data: data || {} }).then(ret => ret.result ? ret.result : ret)
  }

  uploadBase64(file_name, file_base64) {
    return this.upload({ file_name, file_base64 })
  }

  getAll() {
    return this.__call('/__/storage', { method: 'GET' }).then(ret => ret.result)
  }

  getUploadUrl() {
    return getBaseUrl(this.sdk.options) + '/__/storage?token=' + this.__getTokenToUse()
  }

  includeToken (url, options) {
    let resize = options && options.resize

    if (url && url.indexOf('__/storage/static/') != -1) {
      if (resize) {
        url = url.replace('__/storage/static/', '__/storage/static/w_250/')
      }

      if (url.indexOf('?token=') == -1 && url.indexOf('&token=') == -1) {
        url = url.indexOf('?') == -1 ? url + '?token=' + this.__getTokenToUse() : url + '&token=' + this.__getTokenToUse()
      }
    }

    return url
  }
}
