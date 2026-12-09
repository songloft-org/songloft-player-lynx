/**
 * SPC1 频谱数据解码（与服务端 internal/services/spectrum_codec.go 对应）。
 * Lynx transport 的响应体是 string，所以走 base64 JSON 接口，先解 base64 再解析。
 *
 * 格式（小端）："SPC1" | sampleRate u16 | frameMs u16 | bands u16 |
 * frameCount u32 | 每帧 bands 字节（0-255 频段能量）。
 */

export interface SpectrumFrame {
  bands: Uint8Array
}

export interface SpectrumData {
  sampleRate: number
  frameMs: number
  bands: number
  frames: SpectrumFrame[]
  frameAt(positionMs: number): SpectrumFrame | null
  bandsAt(positionMs: number): Uint8Array | null
}

/** 解码 base64 为字节（兼容 Lynx/浏览器/Node 环境）。 */
export function base64ToBytes(b64: string): Uint8Array {
  if (typeof atob === 'function') {
    const bin = atob(b64)
    const out = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
    return out
  }
  // Node 环境
  const buf = Buffer.from(b64, 'base64')
  return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
}

/** 解析 SPC1 二进制；格式错误返回 null（静默降级）。 */
export function parseSpectrum(buf: Uint8Array): SpectrumData | null {
  const header = 14
  if (buf.length < header) return null
  if (buf[0] !== 0x53 || buf[1] !== 0x50 || buf[2] !== 0x43 || buf[3] !== 0x31) return null // SPC1
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  const sampleRate = view.getUint16(4, true)
  const frameMs = view.getUint16(6, true)
  const bands = view.getUint16(8, true)
  const count = view.getUint32(10, true)
  if (bands === 0 || bands > 256 || frameMs === 0) return null
  if (header + count * bands > buf.length) return null

  const frames: SpectrumFrame[] = []
  for (let i = 0; i < count; i++) {
    const off = header + i * bands
    frames.push({ bands: buf.subarray(off, off + bands) })
  }
  return {
    sampleRate,
    frameMs,
    bands,
    frames,
    frameAt(positionMs: number): SpectrumFrame | null {
      if (frames.length === 0) return null
      let idx = Math.floor(positionMs / frameMs)
      if (idx < 0) idx = 0
      if (idx >= frames.length) idx = frames.length - 1
      return frames[idx]
    },
    bandsAt(positionMs: number): Uint8Array | null {
      const cur = this.frameAt(positionMs)
      if (!cur) return null
      let idx = Math.floor(positionMs / frameMs)
      const t = positionMs / frameMs - idx
      if (t <= 0 || idx < 0 || idx >= frames.length - 1) return cur.bands
      const next = frames[idx + 1].bands
      if (next.length !== cur.bands.length) return cur.bands
      const out = new Uint8Array(cur.bands.length)
      for (let i = 0; i < out.length; i++) {
        out[i] = Math.round(cur.bands[i] + (next[i] - cur.bands[i]) * t)
      }
      return out
    },
  }
}

export type SpectrumPalette = 'mono' | 'color'

export interface Rgb {
  r: number
  g: number
  b: number
}

/** 把单帧频段能量映射为颜色。mono=灰阶，color=青→红渐变。 */
export function spectrumColor(
  band: number,
  totalBands: number,
  value: number,
  palette: SpectrumPalette,
): Rgb {
  const v = Math.max(0, Math.min(255, value)) / 255
  if (palette === 'mono') {
    const g = Math.round(255 * v)
    return { r: g, g, b: g }
  }
  const t = totalBands <= 1 ? 0 : band / (totalBands - 1)
  const hue = (190 - t * 180) / 360 // 190° -> 10°
  return hsvToRgb(hue, 0.85, 0.35 + 0.65 * v)
}

function hsvToRgb(h: number, s: number, v: number): Rgb {
  if (s <= 0) {
    const g = Math.round(v * 255)
    return { r: g, g, b: g }
  }
  const i = Math.floor(h * 6)
  const f = h * 6 - i
  const p = v * (1 - s)
  const q = v * (1 - f * s)
  const t = v * (1 - (1 - f) * s)
  let r = 0, g = 0, b = 0
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break
    case 1: r = q; g = v; b = p; break
    case 2: r = p; g = v; b = t; break
    case 3: r = p; g = q; b = v; break
    case 4: r = t; g = p; b = v; break
    case 5: r = v; g = p; b = q; break
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) }
}
