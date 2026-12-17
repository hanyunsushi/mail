import { lstatSync, mkdtempSync, readdirSync, realpathSync, rmSync, statfsSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'

export function newJob() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'mail-release-')))
  const key = lstatSync(dir)
  const free = () => {
    const volume = statfsSync(tmpdir())
    return volume.bavail * volume.bsize
  }
  console.log('Job', dir, 'free bytes', free())
  function retire() {
    if (!existsSync(dir)) return
    const end = lstatSync(dir)
    assert(key.dev === end.dev && key.ino === end.ino && dir === realpathSync(dir))
    const paths = readdirSync(dir, { recursive: true })
    for (const path of paths) {
      const file = lstatSync(join(dir, path))
      assert(file.dev === key.dev && !file.isSymbolicLink() && (file.isDirectory() || file.nlink === 1))
    }
    console.log('Retiring temporary job', dir, 'entries', paths.length)
    assert.equal(lstatSync(dir).ino, key.ino)
    rmSync(dir, { recursive: true })
    assert(!existsSync(dir))
    console.log('Free bytes after cleanup', free())
  }
  return { dir, retire }
}
