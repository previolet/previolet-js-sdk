// Outside a browser there is no storage here: each SDK instance gets its own MemoryStorage (see storage.js).
const fakeDocument = {
  createElement() { },
}

const fakeWindow = {
  setInterval() { },
  open() { },
  location: {
    origin: '',
  },
  isFakeWindow: true,
}

const fakeNavigator = {
  userAgent: null,
  userLanguage: null,
  language: null,
  platform: typeof __previoletNamespace !== 'undefined' ? 'psdk:' + __previoletNamespace : null,
  standalone: false,
}

export const $document = typeof document !== 'undefined' ? document : fakeDocument
export const $window = typeof window !== 'undefined' ? window : fakeWindow
export const $navigator = typeof navigator !== 'undefined' ? navigator : fakeNavigator
