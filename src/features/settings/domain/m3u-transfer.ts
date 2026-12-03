/**
 * Browser-side M3U transfer. The current host's text-file bridge is shared with
 * JSON backup, so the picker/mime are passed per call instead of adding a second
 * native module.
 *
 * Native hosts have no "save arbitrary text file" bridge (only upload-to-server),
 * so both directions are web-only and surface `file_transfer_unavailable`
 * elsewhere — the settings page hides the rows in that case.
 */

import type { Song } from '../../../models/song.js'
import { isWebPlatform } from '../../../native/web-platform.js'
import { pickJsonText, saveJsonText, type FileTransferLabels } from '../../../native/web-files.js'
import { getSongsApi } from '../../library/api/index.js'
import { getPlaylistApi } from '../../playlist/api/index.js'
import { matchM3uEntries, m3uPlaylistTitle, parseM3u, toM3u } from './m3u.js'

const M3U_ACCEPT = '.m3u,.m3u8,audio/x-mpegurl,text/plain'
const M3U_MIME = 'audio/x-mpegurl;charset=utf-8'
const PAGE_SIZE = 500

export interface M3uImportResult {
  name: string
  matched: number
  missing: number
}

export async function exportM3u(
  songs: readonly Song[],
  title: string,
  labels: FileTransferLabels,
): Promise<void> {
  if (!isWebPlatform()) throw new Error('file_transfer_unavailable')
  const safeName = title.replace(/[\\/:*?"<>|]/g, '_').slice(0, 60) || 'playlist'
  await saveJsonText({
    ...labels,
    accept: M3U_ACCEPT,
    mimeType: M3U_MIME,
    text: toM3u(songs, title),
    fileName: `${safeName}.m3u`,
  })
}

/** Load the whole library in pages so a large collection does not miss a match. */
async function allLibrarySongs(): Promise<Song[]> {
  const api = getSongsApi()
  const all: Song[] = []
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const page = await api.getSongs({ excludePlaylistLabels: 'none' }, { limit: PAGE_SIZE, offset })
    all.push(...page.songs)
    if (page.songs.length === 0 || all.length >= page.total) break
  }
  return all
}

export async function importM3u(labels: FileTransferLabels): Promise<M3uImportResult> {
  if (!isWebPlatform()) throw new Error('file_transfer_unavailable')
  const text = await pickJsonText({ ...labels, accept: M3U_ACCEPT })
  const entries = parseM3u(text)
  if (entries.length === 0) throw new Error('invalid_m3u')
  const library = await allLibrarySongs()
  const { songs, missing } = matchM3uEntries(entries, library)
  if (songs.length === 0) throw new Error('no_matching_songs')

  const name = m3uPlaylistTitle(text) || `M3U ${new Date().toISOString().slice(0, 10)}`
  const api = getPlaylistApi()
  const created = await api.createPlaylist({ name })
  const { skipped } = await api.addSongsToPlaylist(created.id, songs.map((song) => song.id))
  return {
    name,
    matched: songs.length - skipped,
    missing: missing.length + skipped,
  }
}
