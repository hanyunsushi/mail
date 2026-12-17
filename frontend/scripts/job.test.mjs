import { expect, it } from 'vitest'
import { existsSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { newJob } from './job.mjs'

it('cleans the job on success and repeated exit', () => {
  const j = newJob()
  writeFileSync(join(j.dir, 'smoke'), '')
  j.retire()
  j.retire()
  expect(existsSync(j.dir)).toBe(false)
})
it('retires failed jobs without affecting another job', () => {
  const first = newJob(), second = newJob()
  try {
    expect(() => {
      try { throw Error('failed build') } finally { first.retire() }
    }).toThrow('failed build')
    expect(existsSync(first.dir)).toBe(false)
    expect(existsSync(second.dir)).toBe(true)
  } finally { second.retire() }
})
it('rejects a link to another protected directory', () => {
  const j = newJob(), other = newJob()
  const link = join(j.dir, 'linked')
  symlinkSync(other.dir, link, 'dir')
  try {
    expect(j.retire).toThrow()
    expect(existsSync(other.dir)).toBe(true)
  } finally {
    unlinkSync(link)
    j.retire()
    other.retire()
  }
})
