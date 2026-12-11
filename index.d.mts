// Types for the previolet SDK, written by hand. The source is src/.
/// <reference lib="es2018.asyncgenerator" />

export type Row = Record<string, any> & { _id: string }

export type Query = Record<string, unknown>

export interface PrevioletOptions {
  /** The instance id, such as "c12345678". */
  instance?: string
  /** Default 'https://{{instance}}.{{region}}.previolet.com/{{version}}'. An address without placeholders is used as is. */
  baseUrl?: string
  region?: string
  version?: string
  /** In seconds. */
  guestTokenExpiration?: number
  /** In seconds. */
  userTokenExpiration?: number
  storageType?: string
  storageNamespace?: string
  tokenName?: string
  applicationStorage?: string
  browserIdentification?: string
  userStorage?: string
  debug?: boolean
  reqIndex?: number
  sdkVersion?: string
  appVersion?: string
  defaultConfig?: Record<string, unknown>
  /** A token used on every request. The instance then keeps no state: one instance per user on a server. */
  tokenOverride?: string | false
  /** A token used when nobody is signed in. */
  tokenFallback?: string | false
  /** Your own storage, with setItem, getItem and removeItem (sync or async). */
  localStorageObject?: PrevioletStorage | null
  localStorageEncode?: 'complex' | 'json'
  localStorageAsync?: boolean
  /** Default 30000. */
  timeoutMs?: number
  /** Default globalThis.fetch. */
  fetch?: typeof fetch | null
  fallback?: { instance?: string; tokenFallback?: string; tokenOverride?: string }
}

export interface PrevioletStorage {
  setItem(key: string, value: any): unknown
  getItem(key: string): any
  removeItem(key: string): unknown
}

export interface PrevioletUser {
  _id?: string
  email?: string
  name?: string
  username?: string
  guest?: boolean
  [field: string]: any
}

export interface AuthProvider {
  id: string
}

export interface Auth {
  GithubAuthProvider: AuthProvider
  GoogleAuthProvider: AuthProvider
  FacebookAuthProvider: AuthProvider
  logout(params?: { preventUserStatePropagation?: boolean }): Promise<any> | false
  /** Returns the instance data; with tokenOverride, the server's whole result (with `token`), which is not kept. */
  loginWithUsernameAndPassword(name: string, challenge: string): Promise<any>
  loginWithIdentityProvider(provider: string, accessToken?: string): Promise<any>
  loginWithUsernameAndPin(name: string, pin: string): Promise<any>
  sendLoginPin(name: string): Promise<{ emailSent: boolean }>
  forgotPassword(name: string, params?: { origin?: string; skip_email?: boolean }): Promise<any>
  forgotPasswordConfirmation(challenge: string, confirmChallenge: string, hash: string): Promise<any>
  registerWithIdentityProvider(provider: string, email: string, accessToken?: string, triggerLogin?: boolean): Promise<any>
  isAuthenticated(): boolean
  loginAsGuest(): Promise<any>
  onAuthStateChanged(callback: (user: PrevioletUser | false) => unknown): Promise<unknown>
  onAuthData(callback: (data: any) => any): void
  getToken(): string | null
  getCurrentUser(): PrevioletUser | null
}

export interface Database {
  select(collection: string): Database
  getSelected(): string | null
  get(params?: Query, fieldProjection?: Record<string, unknown>): Promise<Row[]>
  getRaw(params?: Query, fieldProjection?: Record<string, unknown>): Promise<{ result?: Row[]; [key: string]: any }>
  getOne(params?: Query): Promise<Row | false>
  getCount(params?: Query): Promise<number>
  add(data?: Record<string, unknown>): Promise<Row>
  update(id: string, data?: Record<string, unknown>): Promise<{ update: number; data: Row } & Record<string, any>>
  updateByFieldValue(field: string, value: string | number, data?: Record<string, unknown>): Promise<any>
  delete(id: string): Promise<any>
  deleteByFieldValue(field: string, value: string | number): Promise<any>
  getDistinct(field: string, params?: Query): Promise<any>
  getFields(params?: Query): Promise<any[]>
  getStructure(params?: Query): Promise<any>
  getFilters(params?: Query): Promise<any[]>
  getViews(params?: Query): Promise<any[]>
  getAll(): Promise<any[]>
  serverInfo(): Promise<any>
  iterator(params?: Query, fieldProjection?: Record<string, unknown>): AsyncGenerator<Row>
}

export interface Functions {
  run(id: string, data?: unknown): Promise<any>
  getAll(): Promise<any[]>
  /** Contains the token: never log it. */
  getFunctionIdUrl(functionId: string): string
}

export interface Storage {
  upload(data?: Record<string, unknown> | FormData): Promise<any>
  uploadBase64(fileName: string, fileBase64: string): Promise<any>
  getAll(): Promise<any[]>
  /** Contains the token: never log it. */
  getUploadUrl(): string
  /** Adds the token to a storage address: never log the result. */
  includeToken(url: string, options?: { resize?: boolean }): string
}

export interface RemoteConfig {
  get(): Promise<Record<string, any>>
  defaultConfig(config: Record<string, unknown>): void
}

export interface Bucket {
  select(bucket: number): Bucket
  add(params: Record<string, unknown>): Promise<any> | undefined
  log(bucket: number, params: Record<string, unknown>): Promise<any> | undefined
}

export interface Trace {
  add(payload: unknown): Promise<any>
}

export interface ServerOptions {
  instance?: string
  region?: string
  baseUrl?: string
  email: string
  /** In seconds; default 864000. */
  expireSeconds?: number
  fetch?: typeof fetch
  timeoutMs?: number
}

export default class PrevioletSDK {
  constructor(options?: PrevioletOptions)
  options: Required<Pick<PrevioletOptions, 'baseUrl' | 'region' | 'version' | 'timeoutMs'>> & PrevioletOptions
  /** Settles once stored state has been read. */
  resourcesToLoad: Promise<boolean>
  readonly token: string | false | null

  auth(): Auth
  db(): Database
  functions(): Functions
  storage(): Storage
  remoteConfig(): RemoteConfig
  bucket(): Bucket
  trace(): Trace
  app(): { region: string; token: string | false | null; data: any }
  user(): { data: PrevioletUser | null }
  version(): string
  updateOptions(options: PrevioletOptions): void

  /** For servers: e-mails a sign-in PIN. */
  static sendLoginPin(options: ServerOptions): Promise<{ emailSent: boolean }>
  /** For servers: signs in with an e-mailed PIN. Nothing is stored. */
  static loginWithPin(options: ServerOptions & { pin: string }): Promise<{ token: string; userId: string; email: string; expire: number }>
}

export type PrevioletErrorKind = 'refused' | 'server' | 'timeout' | 'network' | 'redirect' | 'invalid_response'

export declare class PrevioletError extends Error {
  constructor(kind: PrevioletErrorKind, message: string, details?: { status?: number; error?: string; error_code?: number; exception_class?: string })
  name: 'PrevioletError'
  kind: PrevioletErrorKind
  /** The HTTP status, when there was an answer. */
  status?: number
  /** The server's error text. Not in `message`. */
  error?: string
  error_code?: number
  exception_class?: string
}

/** True when the token is missing, expired or not for this instance (error codes 1, 7, 8, 1010, or HTTP 401). */
export declare function isAuthExpired(error: unknown): error is PrevioletError

export declare const AUTH_EXPIRED_CODES: number[]
