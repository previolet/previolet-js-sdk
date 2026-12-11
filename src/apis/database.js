import Base from './base'
import { urlSerializeObject } from '../utils'

export default class Database extends Base {
  constructor(sdk) {
    super(sdk)
    this.currentDatabase = null
  }

  serverInfo() {
    return this.__call('/__/server', { method: 'GET' }).then(ret => ret.result)
  }

  getAll() {
    return this.__call('/__/index', { method: 'GET' })
      .then(ret => ret && ret.result && ret.result.objects ? ret.result.objects : [])
  }

  select(database) {
    this.currentDatabase = database
    return this
  }

  getSelected() {
    return this.currentDatabase
  }

  add(data) {
    return this.__callDatabase('POST', '', { data: data || {} }).then(resultOrAnswer)
  }

  getRaw(params, fieldProjection) {
    const append = fieldProjection ? '?' + urlSerializeObject(fieldProjection, '_fields') : ''
    return this.__callDatabase('GET', append, { params: params || {} })
  }

  get(params, fieldProjection) {
    return this.getRaw(params, fieldProjection).then(resultOrEmpty)
  }

  getOne(params) {
    return this.__callDatabase('GET', '', { params: { ...(params || {}), _limit: 1 } })
      .then(ret => ret.result && ret.result[0] ? ret.result[0] : false)
  }

  getCount(params) {
    return this.__callDatabase('GET', '/count', { params: params || {} }).then(ret => ret.result ? parseInt(ret.result) : 0)
  }

  update(id, data) {
    return this.__callDatabase('PUT', '/' + id, { data: data || {} }).then(ret => {
      const user = this.sdk.currentUser
      const result = ret.result

      // Keep the signed-in user's own record current.
      if (this.currentDatabase == 'user' && user && id == user._id && result && result.update && result.data && result.data._id == id) {
        this.sdk.currentUser = result.data
      }

      return resultOrAnswer(ret)
    })
  }

  updateByFieldValue(field, value, data) {
    return this.__callDatabase('PUT', fieldValuePath(field, value), { data: data || {} }).then(resultOrAnswer)
  }

  delete(id) {
    return this.__callDatabase('DELETE', '/' + id).then(resultOrAnswer)
  }

  deleteByFieldValue(field, value) {
    return this.__callDatabase('DELETE', fieldValuePath(field, value)).then(resultOrAnswer)
  }

  getFields(params) {
    return this.__callDatabase('GET', '/structure/fields', { params: params || {} }).then(resultOrEmpty)
  }

  getStructure(params) {
    return this.__callDatabase('GET', '/structure', { params: params || {} }).then(resultOrEmpty)
  }

  getFilters(params) {
    return this.__callDatabase('GET', '/structure/filters', { params: params || {} }).then(resultOrEmpty)
  }

  getViews(params) {
    return this.__callDatabase('GET', '/structure/views', { params: params || {} }).then(resultOrEmpty)
  }

  getDistinct(field, params) {
    return this.__callDatabase('GET', '/' + encodeURIComponent(field) + '/distinct', { params }).then(resultOrAnswer)
  }

  messages() {
    const vm = this

    // Each call checks that a collection is selected and that a record id is given.
    const check = id => {
      if (null === vm.currentDatabase) {
        return Promise.reject(new Error('Please select a database'))
      }

      if (! id) {
        return Promise.reject(new Error('Please specify a record Id'))
      }

      return null
    }

    return {
      add(id, message) {
        return check(id) || vm.__call('/__/message-stream', {
          method: 'POST',
          data: { database: vm.currentDatabase, record_id: id, message },
        }).then(ret => ret.result || [])
      },

      notify(id, email, message, type) {
        return check(id) || vm.__call(`/__/message-stream/${vm.currentDatabase}/${id}/notify`, {
          method: 'POST',
          data: {
            database: vm.currentDatabase,
            record_id: id,
            message: { content: [ message ] },
            from: vm.sdk.currentUser,
            to: { email },
            type: type || 'mention',
          },
        }).then(ret => ret.result || [])
      },

      get(id, params) {
        return check(id) || vm.__call(`/__/message-stream/${vm.currentDatabase}/${id}`, { method: 'GET', params })
          .then(ret => ret.result || [])
      },

      delete(id) {
        return check(id) || vm.__call(`/__/message-stream/${id}`, { method: 'DELETE' }).then(ret => ret.result)
      },
    }
  }

  async *iterator(params, fieldProjection) {
    let response
    let _offset = 0
    let _limit  = 10

    do {
      response = await this.get({ ...params, _offset, _limit }, fieldProjection)
      for (const res of response) {
        yield res
      }
      _offset += _limit
      await this.__sleep(1000)
    } while (response.length == _limit)
  }

  __callDatabase(method, append, { params, data } = {}) {
    if (null === this.currentDatabase) {
      return Promise.reject(new Error('Please select a database'))
    }

    return this.__call('/' + this.currentDatabase + (append || ''), { method, params, data })
  }
}

const resultOrAnswer = ret => ret.result ? ret.result : ret
const resultOrEmpty = ret => ret.result ? ret.result : []
const fieldValuePath = (field, value) => '/' + encodeURIComponent(field) + '/' + encodeURIComponent(value)
