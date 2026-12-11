import Base from './base'

export default class RemoteConfig extends Base {
  get() {
    return this.__call('/__/remote-config', { method: 'GET' }).then(config => {
      // A new object each time: the defaults stay as they were given.
      return typeof config == 'object' ? { ...this.sdk.options.defaultConfig, ...config } : { ...this.sdk.options.defaultConfig }
    })
  }

  defaultConfig(config) {
    this.sdk.options.defaultConfig = config
  }
}
