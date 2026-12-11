export declare const ErrorCode: Readonly<{
  NO_TOKEN: 1
  INVALID_REQUEST: 17
  INVALID_MODEL: 18
  INVALID_FIELD_TYPE: 36
  CANNOT_UPDATE_FIELD: 37
  ERROR_GETTING_ITEM: 80
  INVALID_NAME_OR_CHALLENGE: 332
  INVALID_TOKEN: 1010
}>

export type Row = { _id: string; [field: string]: any }

export interface FakeUser {
  email: string
  password?: string
  group?: string
  [field: string]: unknown
}

export interface GroupRule {
  read?: string[] | '*'
  write?: string[] | '*'
  /** Per collection, the field that must hold the user's id (dot notation allowed). */
  own?: Record<string, string>
}

export interface FakeOptions {
  baseUrl?: string
  instance?: string
  /** Milliseconds, like Date.now. */
  now?: () => number
  /** Generates the next login PIN. */
  pin?: () => string
  users?: FakeUser[]
  collections?: Record<string, Array<Record<string, unknown>>>
  /** Per user group. Without rules every signed-in user may do everything. */
  rules?: Record<string, GroupRule>
  /** Per collection, link fields (stored as a list of ids) and their target collection. */
  links?: Record<string, Record<string, string>>
  /** Field names a collection accepts as filters even when no row has them yet. */
  fields?: Record<string, string[]>
}

export interface Fault {
  method?: string
  /** Path after the base URL, such as "/report". */
  path?: string | RegExp
  /** How many requests it affects. Default 1. */
  times?: number
  delayMs?: number
  networkError?: boolean
  redirectTo?: string
  /** Answer with this text, which need not be JSON. */
  raw?: string
  errorCode?: number
  status?: number
  body?: unknown
}

export interface RecordedRequest {
  method: string
  url: string
  path: string
  search: string
  headers: Record<string, string>
  body?: any
}

export interface FakePreviolet {
  readonly baseUrl: string
  readonly requests: RecordedRequest[]
  fetch(input: string | URL | Request, init?: RequestInit): Promise<Response>
  fail(fault: Fault): void
  addUser(user: FakeUser): Row
  seed(collection: string, rows: Array<Record<string, unknown>>, options?: { owner?: string | Row }): Row[]
  rows(collection: string): Row[]
  signIn(email: string, expireSeconds?: number): string
  lastPin(email: string): string | undefined
  reset(): void
}

export declare function createFakePreviolet(options?: FakeOptions): FakePreviolet
