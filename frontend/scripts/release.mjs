// This is an assets-only Worker. Never use the API Worker or upstream Pages commands.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lstatSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statfsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../', import.meta.url))
const name = 'creeperxmailfrontend'
const url = 'https://mail.kreeper.cc'
const api = 'https://api.kreeper.cc'
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const run = (...args) => execFileSync('pnpm', args, { cwd: root, stdio: 'inherit', env })
const worker = (...args) => JSON.parse(execFileSync('pnpm', ['exec', 'wrangler', ...args, '--name', name, '--json'], { cwd: root, encoding: 'utf8', env }))
const config = JSON.parse(readFileSync(join(root, 'wrangler.jsonc')))
assert.equal(config.name, name)
assert.deepEqual(config.assets, { directory: './dist', not_found_handling: 'single-page-application' })
assert.deepEqual(Object.keys(config).sort(), ['$schema', 'assets', 'compatibility_date', 'name'])
const mode = process.argv[2] || 'check'
assert(['check', 'upload', 'verify'].includes(mode))
const revision = git('rev-parse', 'HEAD')
const dir = realpathSync(mkdtempSync(join(tmpdir(), 'mail-release-')))
const key = lstatSync(dir)
const env = { ...process.env, TMPDIR: dir, WRANGLER_LOG_PATH: join(dir, 'logs'), WRANGLER_SEND_METRICS: 'false',
  VITE_API_BASE: api, VITE_DEFAULT_LANG: 'zh', VITE_IS_TELEGRAM: 'false', VITE_GOOGLE_AD_SLOT: '', VITE_GOOGLE_AD_CLIENT: '', VITE_CF_WEB_ANALY_TOKEN: '' }
function current() {
  const last = worker('deployments', 'list').sort((a,b) => b.created_on.localeCompare(a.created_on))[0]
  assert.equal(last.versions.length, 1)
  assert.equal(last.versions[0].percentage, 100)
  const id = last.versions[0].version_id
  const resources = worker('versions', 'view', id).resources
  assert.equal(resources.bindings.length, 0)
  assert.equal(resources.script_runtime.assets.not_found_handling, 'single-page-application')
  return id
}
async function download(target) {
  const { promisify } = await import('node:util')
  const { execFile } = await import('node:child_process')
  return (await promisify(execFile)('curl', ['-fsS','--retry','2','--max-time','55','--proto','=https',target],
    { encoding:'buffer', maxBuffer: 26 * 1024 * 1024 })).stdout
}
function manifest() {
  const dist = join(root, 'dist')
  assert.equal(realpathSync(dist), resolve(dist))
  const files = {}
  for (const path of readdirSync(dist, { recursive: true }).sort()) {
    const file = join(dist, path)
    assert.equal(realpathSync(file), file)
    if (lstatSync(file).isDirectory()) continue
    assert(lstatSync(file).isFile() && !/(^|\/)\.|\.map$/.test(path))
    files[path] = sha(readFileSync(file))
  }
  const home = readFileSync(join(dist, 'index.html'), 'utf8')
  const entry = home.match(/src="\/(assets\/index-[\w-]+\.js)"/)?.[1]
  assert(files[entry] && files['brand/kreeper-placeholder-transparent.svg'])
  const js = readFileSync(join(dist, entry), 'utf8')
  assert(js.includes(api) && js.includes('Kreeper Mail') && !js.includes('temp-email-api.xxx.xxx'))
  return files
}
try {
  console.log('Job', dir, 'free bytes', statfsSync(dir).bavail * statfsSync(dir).bsize)
  if (mode !== 'verify') {
    if (mode === 'upload') assert(!git('status', '--porcelain', '--', '.'), 'Commit frontend changes before upload')
    run('index:build')
    run('test')
    run('build')
    run('exec','wrangler','deploy','--dry-run','--keep-vars','--outdir',join(dir,'dry'))
  }
  const files = manifest()
  console.log('Asset inventory',Object.keys(files).length, sha(JSON.stringify(files)))
  if (mode === 'upload') {
    const previous = current()
    assert.equal(previous, process.env.MAIL_EXPECTED_VERSION, 'Unexpected live version')
    assert.equal(git('rev-parse','HEAD'), revision)
    assert(!git('status', '--porcelain', '--', '.'))
    run('exec','wrangler','versions','upload','--keep-vars','--tag','mail-'+revision.slice(0,10),'--message','Mail frontend '+revision)
    assert.equal(current(), previous)
  } else if (mode === 'verify') {
    assert.equal(current(), process.env.MAIL_EXPECTED_VERSION)
    const routes = ['/', '/user', '/admin', '/redeem', '/user/oauth2/callback', '/telegram_mail', '/en/', '/ja/user']
    const checks = [...routes.map(path => [path, files['index.html']]),
      ...Object.entries(files).filter(([path]) => path !== 'index.html').map(([path,digest]) => ['/'+path,digest])]
    async function verify() {
      while (checks.length) {
        const [path,digest] = checks.shift()
        const actual = sha(await download(url+path))
        assert.equal(actual, digest, 'Unexpected response for '+path)
      }
    }
    const result = await Promise.allSettled(Array.from({length:5}, verify))
    for (const job of result) if (job.status === 'rejected') throw job.reason
    const settings = JSON.parse(await download(api+'/open_api/settings'))
    assert(Array.isArray(settings.domains) && settings.version)
    console.log('Verified', routes.length, 'routes and',Object.keys(files).length-1,'assets. API',settings.version)
  }
} finally {
  const end = lstatSync(dir)
  assert(key.dev === end.dev && key.ino === end.ino && dir === realpathSync(dir))
  for (const path of readdirSync(dir,{recursive:true})) {
    const file = lstatSync(join(dir,path))
    assert(file.dev === key.dev && !file.isSymbolicLink())
  }
  console.log('Retiring job temporary files', dir)
  rmSync(dir,{ recursive:true })
  console.log('Free bytes after cleanup', statfsSync(tmpdir()).bavail * statfsSync(tmpdir()).bsize)
}
