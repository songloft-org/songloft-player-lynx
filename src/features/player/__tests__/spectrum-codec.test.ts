import { describe, expect, test } from 'vitest'

import {
  base64ToBytes,
  parseSpectrum,
  spectrumColor,
  type SpectrumPalette,
} from '../data/spectrum-codec.js'

function makeSpc(frames: number, bands: number): Uint8Array {
  const buf = new Uint8Array(14 + frames * bands)
  buf[0] = 0x53; buf[1] = 0x50; buf[2] = 0x43; buf[3] = 0x31
  const view = new DataView(buf.buffer)
  view.setUint16(4, 8000, true)
  view.setUint16(6, 40, true)
  view.setUint16(8, bands, true)
  view.setUint32(10, frames, true)
  for (let i = 0; i < frames; i++) {
    for (let b = 0; b < bands; b++) buf[14 + i * bands + b] = (i * 10 + b) & 0xff
  }
  return buf
}

describe('parseSpectrum', () => {
  test('解析合法 SPC1', () => {
    const data = parseSpectrum(makeSpc(100, 32))!
    expect(data).not.toBeNull()
    expect(data.sampleRate).toBe(8000)
    expect(data.frameMs).toBe(40)
    expect(data.bands).toBe(32)
    expect(data.frames.length).toBe(100)
    expect(data.frames[0].bands[0]).toBe(0)
    expect(data.frames[1].bands[0]).toBe(10)
  })

  test('坏 magic 返回 null', () => {
    const buf = makeSpc(2, 4)
    buf[0] = 0x58
    expect(parseSpectrum(buf)).toBeNull()
  })

  test('帧数超出实际长度返回 null', () => {
    const buf = makeSpc(2, 4)
    new DataView(buf.buffer).setUint32(10, 999, true)
    expect(parseSpectrum(buf)).toBeNull()
  })

  test('过短返回 null', () => {
    expect(parseSpectrum(new Uint8Array(5))).toBeNull()
  })

  test('frameAt 按进度取帧并钳制', () => {
    const data = parseSpectrum(makeSpc(3, 4))!
    expect(data.frameAt(0)!.bands[0]).toBe(0)
    expect(data.frameAt(50)!.bands[0]).toBe(10)
    expect(data.frameAt(99999)!.bands[0]).toBe(20)
    expect(data.frameAt(-5)!.bands[0]).toBe(0)
  })
})

describe('base64ToBytes', () => {
  test('解码 base64', () => {
    const bytes = base64ToBytes('U1BDMQ==') // "SPC1"
    expect(Array.from(bytes)).toEqual([0x53, 0x50, 0x43, 0x31])
  })
})

describe('bandsAt 帧间插值', () => {
  test('整帧位置返回原值', () => {
    const data = parseSpectrum(makeSpc(3, 4))!
    expect(Array.from(data.bandsAt(0)!)).toEqual([0, 1, 2, 3])
  })

  test('半帧位置线性插值', () => {
    const buf = makeSpc(2, 4)
    for (let b = 0; b < 4; b++) buf[14 + 4 + b] = 100
    const data = parseSpectrum(buf)!
    expect(Array.from(data.bandsAt(20)!)).toEqual([
      Math.round((0 + 100) / 2),
      Math.round((1 + 100) / 2),
      Math.round((2 + 100) / 2),
      Math.round((3 + 100) / 2),
    ])
  })

  test('末帧之后钳制', () => {
    const data = parseSpectrum(makeSpc(2, 4))!
    expect(data.bandsAt(99999)!.length).toBe(4)
  })
})

describe('spectrumColor', () => {
  test('黑白模式灰阶', () => {
    expect(spectrumColor(0, 32, 255, 'mono')).toEqual({ r: 255, g: 255, b: 255 })
    expect(spectrumColor(0, 32, 0, 'mono')).toEqual({ r: 0, g: 0, b: 0 })
  })

  test('彩色模式低高频色相不同', () => {
    const low = spectrumColor(0, 32, 200, 'color' as SpectrumPalette)
    const high = spectrumColor(31, 32, 200, 'color')
    expect(low.b).toBeGreaterThan(low.r)
    expect(high.r).toBeGreaterThan(high.b)
  })
})
