import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import test from 'node:test'
import { publishDevRelease } from '../publish-dev-release.mjs'

const apk = 'songloft-lynx-android.apk'
const desktop = 'songloft-lynx-standard-win32-x64.exe'
const desktopManifest = 'desktop-standard-win32-x64.json'
const legacy = 'songloft-lynx-standard-win32-x64-old.exe'
const uploaded = (name, contents) => ({
  name,
  state: 'uploaded',
  digest: `sha256:${createHash('sha256').update(contents).digest('hex')}`,
})

function fixture(t, { exists = true, draft = false, faults = {} } = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'lynx-dev-release-'))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  const expected = new Map([[apk, uploaded(apk, 'new APK')], ['version.json', uploaded('version.json', 'new metadata')]])
  writeFileSync(join(directory, apk), 'new APK')
  writeFileSync(join(directory, 'version.json'), 'new metadata')

  const assets = new Map(exists ? [
    [apk, uploaded(apk, 'old APK')],
    ['version.json', expected.get('version.json')],
    [desktop, uploaded(desktop, 'desktop build')],
    [legacy, uploaded(legacy, 'legacy desktop build')],
  ] : [])
  const calls = [], delays = []
  function github([resource, command, tag, repoFlag, repository, ...args]) {
    assert.deepEqual([resource, tag, repoFlag, repository], ['release', 'dev', '--repo', 'owner/repo'])
    const label = command === 'edit' ? args[0] : command
    const name = ['upload', 'delete-asset'].includes(command) ? basename(args[0]) : undefined
    calls.push(name ? [label, name] : [label])
    switch (command) {
      case 'view':
        if (!exists) throw new Error('release not found')
        return JSON.stringify({ isDraft: draft, assets: [...assets.values()] })
      case 'create':
        assert.equal(exists, false)
        assert.ok(args.includes('--verify-tag') && args.includes('--draft'))
        exists = true
        draft = true
        faults.create?.()
        break
      case 'edit':
        assert.equal(exists, true)
        if (label === '--draft=false') {
          assert.equal(draft, true)
          for (const [name, asset] of expected) assert.deepEqual(assets.get(name), asset)
          assert.equal(assets.has(legacy), false)
        }
        draft = label === '--draft=true'
        faults.edit?.(label)
        break
      case 'upload':
        assert.equal(draft, true)
        assert.ok(args.includes('--clobber'))
        if (!faults.upload?.(name, assets, expected)) assets.set(name, expected.get(name))
        break
      case 'delete-asset':
        assert.equal(draft, true)
        assets.delete(name)
        faults.delete?.()
        break
      default:
        assert.fail(`Unexpected gh command: ${command}`)
    }
  }
  const publish = () => publishDevRelease({
    repository: 'owner/repo', directory, notesFile: 'notes.md', github,
    wait: async delay => { delays.push(delay) },
  })
  return { publish, assets, calls, delays, isDraft: () => draft }
}

test('retries a failed clobber, replaces the starter asset and keeps an already verified asset', async t => {
  let attempt = 0
  const release = fixture(t, { faults: { upload(name, assets) {
    assert.equal(name, apk)
    if (++attempt === 1) throw new Error('HTTP 502: Server Error (https://api.github.com/repos/owner/repo/releases/assets/42)')
    if (attempt === 2) {
      assets.set(name, { name, state: 'starter' })
      throw new Error('HTTP 502: Bad Gateway')
    }
    assert.equal(assets.get(name).state, 'starter')
  } } })
  release.assets.set(desktopManifest, { name: desktopManifest, state: 'starter' })
  await release.publish()
  assert.deepEqual(release.delays, [2000, 4000])
  assert.deepEqual(release.calls.filter(([command]) => command === 'upload'), Array(3).fill(['upload', apk]))
  assert.ok(release.assets.has(desktop))
  assert.equal(release.assets.has(desktopManifest), false)
  assert.equal(release.isDraft(), false)
})

test('reconciles completed uploads, deletions and publication after lost 5xx responses', async t => {
  const release = fixture(t, { faults: {
    upload(name, assets, expected) {
      assets.set(name, expected.get(name))
      throw new Error('HTTP 503: Service Unavailable')
    },
    delete() { throw new Error('HTTP 502: Bad Gateway') },
    edit(label) { if (label === '--draft=false') throw new Error('HTTP 504: Gateway Timeout') },
  } })
  await release.publish()
  assert.deepEqual(release.delays, [2000, 2000, 2000])
  assert.equal(release.calls.filter(([command]) => command === 'upload').length, 1)
  assert.equal(release.calls.filter(([command]) => command === 'delete-asset').length, 1)
  assert.equal(release.calls.filter(([command]) => command === '--draft=false').length, 1)
})

test('resumes a new draft when the create response fails after GitHub created it', async t => {
  const release = fixture(t, { exists: false, faults: { create() { throw new Error('HTTP 502: Bad Gateway') } } })
  await release.publish()
  assert.deepEqual(release.delays, [2000])
  assert.equal(release.calls.filter(([command]) => command === 'create').length, 1)
  assert.equal(release.isDraft(), false)
})

test('leaves a draft after a permanent error, exhausted retries, or an invalid uploaded digest', async t => {
  const cases = [
    [() => { throw new Error('HTTP 403: Forbidden') }, /HTTP 403/, []],
    [() => { throw new Error('HTTP 502: Bad Gateway') }, /HTTP 502/, [2000, 4000, 8000]],
    [() => true, /Missing or invalid dev release asset/, []],
  ]
  for (const [upload, error, delays] of cases) {
    const release = fixture(t, { faults: { upload } })
    await assert.rejects(release.publish(), error)
    assert.deepEqual(release.delays, delays)
    assert.equal(release.isDraft(), true)
    assert.equal(release.calls.some(([command]) => command === '--draft=false'), false)
  }
})
