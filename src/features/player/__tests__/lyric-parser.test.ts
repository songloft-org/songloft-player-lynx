import { describe, expect, test } from 'vitest'

import { findCurrentLine, parseEnhancedLrc, parseLrc, parsePlain, selectTimedLyric,
  shiftEnhancedLrcByLine, shiftLrcTimestamps, stringifyLyric } from '../domain/lyric-parser.js'

describe('parseLrc', () => {
  test('parses mm:ss.xx timestamps into ms, sorted', () => {
    const lines = parseLrc('[00:12.50]Hello\n[00:01.00]First\n[01:00.000]Minute')
    expect(lines).toEqual([
      { timeMs: 1_000, text: 'First' },
      { timeMs: 12_500, text: 'Hello' },
      { timeMs: 60_000, text: 'Minute' },
    ])
  })

  test('handles multiple time tags on one line (each becomes a line)', () => {
    const lines = parseLrc('[00:01.00][00:02.00]Repeat')
    expect(lines).toEqual([
      { timeMs: 1_000, text: 'Repeat' },
      { timeMs: 2_000, text: 'Repeat' },
    ])
  })

  test('pads 1–2 digit fractional seconds to milliseconds', () => {
    expect(parseLrc('[00:00.5]x')[0].timeMs).toBe(500)
    expect(parseLrc('[00:00.05]x')[0].timeMs).toBe(50)
  })

  test('skips lines without a time tag / blank lines', () => {
    expect(parseLrc('metadata line\n\n[00:03.00]Line')).toEqual([
      { timeMs: 3_000, text: 'Line' },
    ])
  })
})

test('parsePlain splits non-empty lines at time 0', () => {
  expect(parsePlain('a\n\n  b  \nc')).toEqual([
    { timeMs: 0, text: 'a' },
    { timeMs: 0, text: 'b' },
    { timeMs: 0, text: 'c' },
  ])
})

describe('findCurrentLine', () => {
  const lines = [
    { timeMs: 1_000, text: 'a' },
    { timeMs: 2_000, text: 'b' },
    { timeMs: 3_000, text: 'c' },
  ]

  test('returns -1 before the first line', () => {
    expect(findCurrentLine(lines, 0)).toBe(-1)
    expect(findCurrentLine(lines, 999)).toBe(-1)
  })

  test('returns the last line whose time is <= position', () => {
    expect(findCurrentLine(lines, 1_000)).toBe(0)
    expect(findCurrentLine(lines, 2_500)).toBe(1)
    expect(findCurrentLine(lines, 3_000)).toBe(2)
  })

  test('stays on the last line past the end', () => {
    expect(findCurrentLine(lines, 999_999)).toBe(2)
  })

  test('returns -1 for empty lyrics', () => {
    expect(findCurrentLine([], 1_000)).toBe(-1)
  })
})

describe('stringifyLyric', () => {
  test('formats lines as [mm:ss.mmm]text, zero-padded, trailing newline', () => {
    expect(stringifyLyric([
      { timeMs: 1_000, text: 'First' },
      { timeMs: 12_345, text: 'Hello' },
      { timeMs: 601_234, text: 'Minute' },
    ])).toBe('[00:01.000]First\n[00:12.345]Hello\n[10:01.234]Minute\n')
  })

  test('sorts lines by time before writing', () => {
    const out = stringifyLyric([
      { timeMs: 2_000, text: 'second' },
      { timeMs: 1_000, text: 'first' },
    ])
    expect(out).toBe('[00:01.000]first\n[00:02.000]second\n')
  })

  test('clamps negative timestamps to zero', () => {
    expect(stringifyLyric([{ timeMs: -300, text: 'x' }])).toBe('[00:00.000]x\n')
  })

  test('empty text lines serialize as bare timestamps', () => {
    expect(stringifyLyric([{ timeMs: 5_000, text: '' }])).toBe('[00:05.000]\n')
  })

  test('round-trips parseLrc output unchanged (word timing dropped)', () => {
    const lrc = '[00:01.000]first\n[00:02.500]second line\n[01:03.250]third\n'
    expect(stringifyLyric(parseLrc(lrc))).toBe(lrc)
  })

  test('returns empty string for no lines', () => {
    expect(stringifyLyric([])).toBe('')
  })
})

describe('shiftLrcTimestamps (lyric timing adjust companions)', () => {
  test('shifts plain LRC line tags by the global offset', () => {
    const shifted = shiftLrcTimestamps('[00:01.000]one\n[00:02.500]two', 1000)
    expect(shifted).toBe('[00:02.000]one\n[00:03.500]two')
  })

  test('shifts enhanced word tags but leaves relative offsets untouched', () => {
    const src = '[00:01.00]<00:01.00>Hel<00:01.20>lo\n[00:02.00]<0,200>ok'
    const shifted = shiftLrcTimestamps(src, 500)
    expect(shifted).toContain('[00:01.500]<00:01.500>Hel<00:01.700>lo')
    expect(shifted).toContain('<0,200>ok')
  })

  test('clamps negative times to zero', () => {
    expect(shiftLrcTimestamps('[00:00.200]x', -500)).toBe('[00:00.000]x')
  })
})

test('shifting enhanced lyrics preserves their timing tags and applies edits in playback order', () => {
  const source = '[ar:Artist]\n[00:04.00][[00:04.00]]later\n[00:01.00]<00:01.00>Hel<00:01.20>lo\n[00:02.00]<0,200>relative'
  const shifted = shiftEnhancedLrcByLine(source, [500, 1000, 2000])
  expect(shifted).toBe('[ar:Artist]\n[00:06.000][[00:06.000]]later\n[00:01.500]<00:01.500>Hel<00:01.700>lo\n[00:03.000]<0,200>relative')
  expect(parseEnhancedLrc(shifted).map(line => line.timeMs)).toEqual([1500, 3000, 6000])
})

test('two timestamps sharing a plain row can receive different edits', () => {
  expect(shiftEnhancedLrcByLine('[00:01.00][00:04.00]repeat', [100, 200]))
    .toBe('[00:01.100]repeat\n[00:04.200]repeat')
})

test('relative word timing without a line tag is shifted from its zero anchor', () => {
  const shifted = shiftEnhancedLrcByLine('<100,200>first<300,100>second', [500])
  expect(shifted).toBe('<600,200>first<800,100>second')
  expect(parseEnhancedLrc(shifted)[0]?.timeMs).toBe(600)
})

test('an unusable enhanced field does not hide the main track from the timing editor', () => {
  expect(selectTimedLyric('[00:01.00]main', 'untimed filler')).toEqual({
    lines: [{ timeMs: 1000, text: 'main' }], fromEnhanced: false,
  })
})
