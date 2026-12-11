import { $window } from './globals'
import { debugLog } from './utils'
import LocalStorage from './storage/local-storage'
import AsyncLocalStorage from './storage/async-local-storage'
import MemoryStorage from './storage/memory-storage'

export default function StorageFactory(options) {
  if (null !== options.localStorageObject) {
    return options.localStorageObject
  }

  // An instance with tokenOverride keeps nothing between uses (one instance per user on a server).
  if (options.tokenOverride) {
    return new MemoryStorage()
  }

  if (options.storageType == 'localStorage') {
    try {
      $window.localStorage.setItem('testKey', 'test')
      $window.localStorage.removeItem('testKey')

      if (options.localStorageAsync) {
        debugLog(options, 'Using AsyncLocalStorage')
      }

      return options.localStorageAsync ? new AsyncLocalStorage(options.storageNamespace) : new LocalStorage(options.storageNamespace)
    } catch(e) {}
  }

  return new MemoryStorage()
}
