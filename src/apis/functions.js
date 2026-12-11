import { getBaseUrl } from '../utils'
import Base from './base'

export default class Functions extends Base {
  getAll() {
    return this.__call('/__/function', { method: 'GET' }).then(ret => ret.result)
  }

  run(id, data) {
    return this.__call('/__/function/' + id, { method: 'POST', data: data || false }).then(ret => ret.result ? ret.result : ret)
  }

  getFunctionIdUrl(functionId) {
    return getBaseUrl(this.sdk.options) + '/__/function/' + functionId + '?token=' + this.__getTokenToUse()
  }
}
