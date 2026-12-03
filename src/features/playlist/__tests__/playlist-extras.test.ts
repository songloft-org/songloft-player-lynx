import { describe, expect, test } from 'vitest'
import type { Playlist } from '../../../models/playlist.js'
import type { Song } from '../../../models/song.js'
import {
  findDuplicateSongIds,
  formatTotalDuration,
  sortPlaylistsByCreatedAt,
  sortPlaylistsBySongCount,
  songIdentity,
  totalDurationSeconds,
} from '../domain/playlist-extras.js'

function song(id: number, title: string, artist: string, duration = 0): Song {
  return { id, title, artist, duration } as Song
}
function pl(id: number, name: string, count: number, createdAt: string): Playlist {
  return { id, name, songCount: count, createdAt } as Playlist
}

describe('formatTotalDuration', () => {
  test('formats minutes and seconds', () => {
    expect(formatTotalDuration(0)).toBe('0:00')
    expect(formatTotalDuration(65)).toBe('1:05')
    expect(formatTotalDuration(3725)).toBe('1:02:05')
  })

  test('clamps invalid and negative input', () => {
    expect(formatTotalDuration(-5)).toBe('0:00')
    expect(formatTotalDuration(NaN)).toBe('0:00')
  })
})

describe('totalDurationSeconds', () => {
  test('sums durations, ignoring missing ones', () => {
    expect(totalDurationSeconds([song(1, 'a', 'b', 100), song(2, 'c', 'd', 20), song(3, 'e', 'f')])).toBe(120)
  })
})

describe('songIdentity / findDuplicateSongIds', () => {
  test('identity ignores case and surrounding whitespace', () => {
    expect(songIdentity(song(1, ' 晴天 ', ' 周杰伦 '))).toBe(songIdentity(song(2, '晴天', '周杰伦')))
  })

  test('keeps the first occurrence, returns null when nothing to remove', () => {
    expect(findDuplicateSongIds([song(1, 'a', 'x'), song(2, 'b', 'y')])).toBeNull()
    const dupes = [
      song(1, '晴天', '周杰伦'),
      song(2, 'other', 'x'),
      song(3, '晴天', '周杰伦'),
      song(4, '晴天', '周杰伦'),
    ]
    expect(findDuplicateSongIds(dupes)).toEqual([3, 4])
  })

  test('different artists are not duplicates', () => {
    expect(findDuplicateSongIds([song(1, 'a', 'x'), song(2, 'a', 'y')])).toBeNull()
  })
})

describe('playlist sort helpers', () => {
  const lists = [pl(1, 'A', 5, '2026-01-01'), pl(2, 'B', 20, '2026-03-01'), pl(3, 'C', 5, '2026-02-01')]

  test('by song count descending, name tiebreak', () => {
    expect(sortPlaylistsBySongCount(lists)).toEqual([2, 1, 3])
  })

  test('by createdAt newest first, or ascending', () => {
    expect(sortPlaylistsByCreatedAt(lists)).toEqual([2, 3, 1])
    expect(sortPlaylistsByCreatedAt(lists, true)).toEqual([1, 3, 2])
  })

  test('returns null when already in that order', () => {
    const sorted = [lists[1]!, lists[2]!, lists[0]!]
    expect(sortPlaylistsByCreatedAt(sorted)).toBeNull()
    expect(sortPlaylistsBySongCount([lists[1]!, lists[0]!, lists[2]!])).toBeNull()
  })
})
