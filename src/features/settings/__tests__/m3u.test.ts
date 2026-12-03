import { expect, test } from 'vitest'

import type { Song } from '../../../models/song.js'
import {
  matchM3uEntries,
  m3uPlaylistTitle,
  normalizeLocation,
  parseM3u,
  toM3u,
} from '../domain/m3u.js'

function song(id: number, title: string, artist: string, filePath: string, extra: Partial<Song> = {}): Song {
  return { id, type: 'local', title, artist, filePath, duration: 100, ...extra } as Song
}

test('toM3u writes header, extinf and location, skipping live entries', () => {
  const text = toM3u([
    song(1, 'A', 'Artist', '/music/a.flac'),
    song(2, 'B', 'Artist', '', { filePath: '', url: 'https://example.test/b.mp3', type: 'remote' }),
    song(3, 'Live', 'Radio', '/music/live.mp3', { type: 'radio', isLive: true }),
  ], 'My list')
  const lines = text.split('\n')
  expect(lines[0]).toBe('#EXTM3U')
  expect(lines[1]).toBe('#PLAYLIST:My list')
  expect(lines).toContain('#EXTINF:100,Artist - A')
  expect(lines).toContain('/music/a.flac')
  expect(lines).toContain('https://example.test/b.mp3')
  expect(text).not.toContain('live.mp3')
})

test('parseM3u tolerates BOM, comments and CRLF', () => {
  const text = '\uFEFF#EXTM3U\r\n#PLAYLIST:List\r\n#EXTINF:123,Artist - Title\r\n/music/a.flac\r\n\r\n'
  expect(m3uPlaylistTitle(text)).toBe('List')
  expect(parseM3u(text)).toEqual([{
    durationSec: 123,
    artist: 'Artist',
    title: 'Title',
    location: '/music/a.flac',
  }])
})

test('a label without artist stays in the title', () => {
  const [entry] = parseM3u('#EXTM3U\n#EXTINF:-1,Solo\nhttps://x.test/a.mp3\n')
  expect(entry.title).toBe('Solo')
  expect(entry.artist).toBeUndefined()
  expect(entry.durationSec).toBeUndefined()
})

test('normalizeLocation unifies separators and case', () => {
  expect(normalizeLocation('.\\Music\\A.flac')).toBe('music/a.flac')
  expect(normalizeLocation('/MUSIC/a.flac')).toBe('/music/a.flac')
})

test('matchM3uEntries prefers location and falls back to title+artist', () => {
  const library = [
    song(1, 'A', 'Artist', '/music/a.flac'),
    song(2, 'B', 'Other', '/music/b.flac'),
  ]
  const result = matchM3uEntries(parseM3u(
    '#EXTM3U\n#EXTINF:100,Artist - A\n.\\Music\\A.flac\n#EXTINF:100,Other - B\nhttps://elsewhere/b.mp3\n#EXTINF:100,Nobody - C\n/music/c.flac\n',
  ), library)
  expect(result.songs.map((s) => s.id)).toEqual([1, 2])
  expect(result.missing).toHaveLength(1)
  expect(result.missing[0].title).toBe('C')
})

test('a song matched twice is only added once', () => {
  const library = [song(1, 'A', 'Artist', '/music/a.flac')]
  const result = matchM3uEntries(parseM3u(
    '#EXTM3U\n#EXTINF:100,Artist - A\n/music/a.flac\n#EXTINF:100,Artist - A\n/music/a.flac\n',
  ), library)
  expect(result.songs).toHaveLength(1)
})
