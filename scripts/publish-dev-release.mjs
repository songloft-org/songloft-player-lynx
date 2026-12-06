import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { setTimeout } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

// Keep the current desktop assets when the desktop matrix is disabled.
const retainedDesktopAssets = new Set([
  'songloft-lynx-standard-win32-x64.exe',
  'songloft-lynx-standard-darwin-arm64.zip',
  'songloft-lynx-standard-darwin-arm64.dmg',
  'songloft-lynx-standard-darwin-x64.zip',
  'songloft-lynx-standard-darwin-x64.dmg',
  'desktop-standard-win32-x64.json',
  'desktop-standard-darwin-arm64.json',
  'desktop-standard-darwin-x64.json',
])

function runGitHub(args) {
  try {
    return execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  } catch (error) {
    throw new Error(error.stderr?.trim() || error.message)
  }
}

async function digestFile(path) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return `sha256:${hash.digest('hex')}`
}

export async function publishDevRelease({ repository, directory, notesFile, github = runGitHub, wait = setTimeout }) {
  const assets = new Map()
  for (const name of await readdir(directory)) {
    if (name.startsWith('.')) continue
    const path = resolve(directory, name)
    assets.set(name, { path, digest: await digestFile(path) })
  }
  if (!assets.size) throw new Error('No dev release assets')

  const gh = (command, ...args) => github(['release', command, 'dev', '--repo', repository, ...args])
  const view = () => JSON.parse(gh('view', '--json', 'assets,isDraft'))
  const readDraft = () => {
    const release = view()
    if (!release.isDraft) throw new Error('Expected the dev release to be a draft')
    return release.assets
  }
  const matches = (remote, name, digest) => remote.some(asset =>
    asset.name === name && asset.state === 'uploaded' && asset.digest === digest,
  )
  const shouldRemove = ({ name, state }) => !assets.has(name) &&
    (!retainedDesktopAssets.has(name) || state !== 'uploaded')

  async function retry(label, operation) {
    for (let attempt = 0; ; attempt++) {
      try {
        return operation(attempt)
      } catch (error) {
        if (attempt === 3 || !/\bHTTP 5\d\d\b/.test(error.message)) {
          throw new Error(`${label}: ${error.message}`)
        }
        const delay = 2000 * 2 ** attempt
        console.warn(`${label}: ${error.message}; retrying in ${delay / 1000}s`)
        await wait(delay)
      }
    }
  }

  const releaseFlags = ['--title', 'Dev build', '--notes-file', notesFile, '--prerelease', '--latest=false']
  await retry('Prepare dev release draft', () => {
    try {
      view()
    } catch (error) {
      if (error.message !== 'release not found') throw error
      gh('create', '--draft', '--verify-tag', ...releaseFlags)
      return
    }
    gh('edit', '--draft=true', ...releaseFlags)
  })

  const remote = await retry('Read dev release draft', readDraft)
  for (const [name, { path, digest }] of assets) {
    if (matches(remote, name, digest)) continue
    await retry(`Upload ${name}`, (attempt) => {
      // The server may have stored the file even if the previous response failed.
      if (attempt && matches(readDraft(), name, digest)) return
      gh('upload', path, '--clobber')
    })
  }

  for (const asset of remote) {
    if (!shouldRemove(asset)) continue
    const { name } = asset
    await retry(`Remove ${name}`, (attempt) => {
      if (attempt && !readDraft().some(asset => asset.name === name)) return
      gh('delete-asset', name, '--yes')
    })
  }

  const verified = await retry('Verify dev release draft', readDraft)
  for (const [name, { digest }] of assets) {
    if (!matches(verified, name, digest)) throw new Error(`Missing or invalid dev release asset: ${name}`)
  }
  if (verified.some(shouldRemove)) throw new Error('Unexpected assets on dev release draft')

  await retry('Publish dev release', (attempt) => {
    if (attempt && !view().isDraft) return
    gh('edit', '--draft=false', '--prerelease', '--latest=false')
  })
  console.log(`Published dev release with ${assets.size} verified assets`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [directory, notesFile] = process.argv.slice(2)
  publishDevRelease({ repository: process.env.GITHUB_REPOSITORY, directory, notesFile }).catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}
