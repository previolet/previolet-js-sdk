import Base from './base'
import { $window } from '../globals'

export default class Trace extends Base {
  add(payload) {
    let params = {
      p: payload,
      __token: this.__getTokenToUse(),
      __identification: this.sdk.browserIdentification,
    }

    if ($window.location && $window.location.href) {
      params.u = $window.location.href
    }

    return this.__call_log(0, { method: 'GET', params })
  }
}
