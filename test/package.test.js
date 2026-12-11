// The package's own files that are written by hand and must stay in step.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

describe('package', () => {
  it('index.d.mts (types for import) is the same as index.d.ts (types for require)', () => {
    expect(read('index.d.mts')).toBe(read('index.d.ts'))
  })

  it('exports every file it names', () => {
    const pkg = JSON.parse(read('package.json'))
    const targets = []
    const walk = value => (typeof value === 'string' ? targets.push(value) : Object.values(value).forEach(walk))
    walk(pkg.exports)
    expect(targets.length).toBe(9)
    for (const target of targets.filter(item => !item.includes('*'))) {
      expect(() => read(target), target).not.toThrow()
    }
  })
})
