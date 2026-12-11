import Base from './base'
import { debugLog } from '../utils'

export default class Bucket extends Base {
  constructor(sdk) {
    super(sdk)
    this.currentBucket = null
  }

  select(bucket) {
    this.currentBucket = bucket
    return this
  }

  add(params) {
    if (null === this.currentBucket) {
      return Promise.reject(new Error('Please select a bucket'))
    }

    return this.log(this.currentBucket, params)
  }

  log(bucket, params) {
    if (! Number.isInteger(bucket)) {
      debugLog(this.sdk.options, 'Bucket name should be an integer and not', bucket)
      return
    }

    if (typeof params != 'object') {
      debugLog(this.sdk.options, 'Bucket params should be send as object and not ' + typeof params, params)
      return
    }

    return this.__call_log(bucket, { method: 'GET', params })
  }
}
