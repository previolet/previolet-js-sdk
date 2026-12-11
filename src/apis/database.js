import Base from './base'
import { urlSerializeObject } from '../utils'

export default class Database extends Base {
  constructor(sdk) {
    super(sdk)
    this.currentDatabase = null
  }

  serverInfo() {
    const options = {
      method: 'GET',
    }

    return this.__call('/__/server', options).then(ret => ret.result)
  }

  getAll() {
    const options = {
      method: 'GET',
    }

    return this.__call('/__/index', options).then(ret => {
      this.__checkError(this, ret)
      return ret && ret.result && ret.result.objects ? ret.result.objects : []
    })
  }

  select(database) {
    this.currentDatabase = database
    return this
  }

  getSelected() {
    return this.currentDatabase
  }

  add(data) {
    data = data || {}

    const options = {
      method: 'POST',
      data,
    }

    return this.__callDatabase(options).then(ret => {
      this.__checkError(this, ret)
      return ret.result ? ret.result : ret
    })
  }

  getRaw(params, fieldProjection) {
    let append = ''
    params = params || {}

    if (fieldProjection) {
      append = '?' + urlSerializeObject(fieldProjection, '_fields')
    }

    const options = {
      method: 'GET',
      params,
    }

    return this.__callDatabase(options, append).then(ret => {
      this.__checkError(this, ret)
      return ret
    })
  }

  get(params, fieldProjection) {
    return this.getRaw(params, fieldProjection).then(ret => {
      return ret.result ? ret.result : []
    })
  }

  getOne(params) {
    params = { ...(params || {}), _limit: 1 }

    const options = {
      method: 'GET',
      params,
    }

    return this.__callDatabase(options).then(ret => {
      this.__checkError(this, ret)
      return ret.result && ret.result[0] ? ret.result[0] : false
    })
  }

  getCount(params) {
    params = params || {}

    const options = {
      method: 'GET',
      params,
    }

    return this.__callDatabase(options, '/count').then(ret => {
      this.__checkError(this, ret)
      return ret.result ? parseInt(ret.result) : 0
    })
  }

  update(id, data) {
    data = data || {}

    const options = {
      method: 'PUT',
      data,
    }

    return this.__callDatabase(options, '/' + id).then(ret => {
      this.__checkError(this, ret)

      if (
        this.currentDatabase == 'user' && 
        this.sdk.currentUser &&
        id == this.sdk.currentUser._id && 
        ret.result && 
        ret.result.update && 
        ret.result.data &&
        ret.result.data._id == id) {
        this.sdk.currentUser = ret.result.data
      }

      return ret.result ? ret.result : ret
    })
  }

  updateByFieldValue(field, value, data) {
    data = data || {}

    const options = {
      method: 'PUT',
      data,
    }

    return this.__callDatabase(options, '/' + encodeURIComponent(field) + '/' + encodeURIComponent(value)).then(ret => {
      this.__checkError(this, ret)
      return ret.result ? ret.result : ret
    })
  }

  delete(id) {
    const options = {
      method: 'DELETE',
    }

    return this.__callDatabase(options, '/' + id).then(ret => {
      this.__checkError(this, ret)
      return ret.result ? ret.result : ret
    })
  }

  deleteByFieldValue(field, value) {
    const options = {
      method: 'DELETE',
    }

    return this.__callDatabase(options, '/' + encodeURIComponent(field) + '/' + encodeURIComponent(value)).then(ret => {
      this.__checkError(this, ret)
      return ret.result ? ret.result : ret
    })
  }

  getFields(params) {
    params = params || {}

    const options = {
      method: 'GET',
      params,
    }

    return this.__callDatabase(options, '/structure/fields').then(ret => {
      this.__checkError(this, ret)
      return ret.result ? ret.result : []
    })
  }

  getStructure(params) {
    params = params || {}

    const options = {
      method: 'GET',
      params,
    }

    return this.__callDatabase(options, '/structure').then(ret => {
      this.__checkError(this, ret)
      return ret.result ? ret.result : []
    })
  }

  getFilters(params) {
    params = params || {}

    const options = {
      method: 'GET',
      params,
    }

    return this.__callDatabase(options, '/structure/filters').then(ret => {
      this.__checkError(this, ret)
      return ret.result ? ret.result : []
    })
  }

  getViews(params) {
    params = params || {}

    const options = {
      method: 'GET',
      params,
    }

    return this.__callDatabase(options, '/structure/views').then(ret => {
      this.__checkError(this, ret)
      return ret.result ? ret.result : []
    })
  }

  getDistinct(field, params) {
    const options = {
      method: 'GET',
      params,
    }

    return this.__callDatabase(options, '/' + encodeURIComponent(field) + '/distinct').then(ret => {
      this.__checkError(this, ret)
      return ret.result ? ret.result : ret
    })
  }

  messages() {
    const vm = this

    const noDatabase = () => Promise.reject(new Error('Please select a database'))

    return {
      add(id, message) {
        if (null === vm.currentDatabase) {
          return noDatabase()
        }

        if (! id) {
          return Promise.reject(new Error('Please specify a record Id'))
        }

        let data = {
          database: vm.currentDatabase,
          record_id: id,
          message,
        }

        const options = {
          method: 'POST',
          data,
        }

        return vm.__call(`/__/message-stream`, options).then(ret => ret.result || [])
      },

      notify(id, email, message, type) {
        if (null === vm.currentDatabase) {
          return noDatabase()
        }

        if (! id) {
          return Promise.reject(new Error('Please specify a record Id'))
        }

        type = type || 'mention'

        let data = {
          database: vm.currentDatabase,
          record_id: id,
          message: {
            content: [ message ],
          },
          from: vm.sdk.currentUser,
          to: {
            email,
          },
          type,
        }

        const options = {
          method: 'POST',
          data,
        }

        return vm.__call(`/__/message-stream/${vm.currentDatabase}/${id}/notify`, options).then(ret => ret.result || [])
      },

      get(id, params) {
        if (null === vm.currentDatabase) {
          return noDatabase()
        }

        if (! id) {
          return Promise.reject(new Error('Please specify a record Id'))
        }

        const options = {
          method: 'GET',
          params,
        }

        return vm.__call(`/__/message-stream/${vm.currentDatabase}/${id}`, options).then(ret => ret.result || [])
      },

      delete(id) {
        if (null === vm.currentDatabase) {
          return noDatabase()
        }

        if (! id) {
          return Promise.reject(new Error('Please specify a record Id'))
        }

        const options = {
          method: 'DELETE',
        }

        return vm.__call(`/__/message-stream/${id}`, options).then(ret => ret.result)
      }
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

  __callDatabase(options, append) {
    append = append || ''

    if (null === this.currentDatabase) {
      return Promise.reject(new Error('Please select a database'))
    }

    return this.__call('/' + this.currentDatabase + append, options)
  }
}
