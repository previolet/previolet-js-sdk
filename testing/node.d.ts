import type { FakeOptions, FakePreviolet } from './index.js'

export declare function startFakePreviolet(
  options?: Omit<FakeOptions, 'baseUrl'>,
  listen?: { port?: number; host?: string },
): Promise<{ fake: FakePreviolet; url: string; close(): Promise<void> }>
