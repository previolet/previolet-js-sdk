import Base from './base'

export default class RemoteConfig extends Base {
  constructor(sdk) {
    super(sdk)
  }

  get() {
    const vm = this
    const options = {
      method: 'GET',
    }

    return this.__call('/__/remote-config', options).then(config => {
      // A new object each time: the defaults stay as they were given.
      if (typeof config == 'object') {
        return { ...vm.sdk.options.defaultConfig, ...config }
      } else {
        return { ...vm.sdk.options.defaultConfig }
      }
    })
  }

  defaultConfig(config) {
    this.sdk.options.defaultConfig = config
  }
}
