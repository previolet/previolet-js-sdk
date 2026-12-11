// Storage for one SDK instance, kept in memory: used where there is no localStorage, and with tokenOverride.
class MemoryStorage {
  constructor() {
    this.items = new Map()
  }

  async setItem(key, value) {
    this.items.set(key, value)
  }

  async getItem(key) {
    return this.items.has(key) ? this.items.get(key) : null
  }

  async removeItem(key) {
    this.items.delete(key)
  }
}

export default MemoryStorage
