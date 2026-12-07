// Use the same impulse coefficients as the Web and native audio processors.
// The generated lavfi graph contains only validated numbers and no URLs.
const finite = (value, min, max) =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max

function validateDynamics(value) {
  if (value === undefined) return
  if (!value || !finite(value.thresholdDb, -40, 0) || !finite(value.ratio, 1, 20) ||
      !finite(value.attackMs, 1, 200) || !finite(value.releaseMs, 20, 1000) ||
      !finite(value.makeupDb, 0, 12))
    throw new Error('Invalid plugin spatial profile')
}

function validateTexture(value) {
  if (value === undefined) return
  if (!value || !finite(value.drive, 1, 4) || !finite(value.mix, 0, 1) ||
      !finite(value.noise, 0, 0.05))
    throw new Error('Invalid plugin spatial profile')
}

function validateSurround(value) {
  if (value === undefined) return
  if (!value || !finite(value.delayMs, 5, 80) || !finite(value.rearGain, 0, 0.8) ||
      !finite(value.lfeGain, 0, 0.5))
    throw new Error('Invalid plugin spatial profile')
}

export function spatialFilters(profile) {
  if (!profile) return ''
  const { side, dry, taps, rotation, dynamics, texture, surround } = profile
  if (!Number.isFinite(side) || side < 1 || side > 1.5 ||
      !Number.isFinite(dry) || dry < 0 || dry > 1 ||
      !Array.isArray(taps) || taps.length > 48 ||
      taps.some(tap => !tap || !Number.isFinite(tap.milliseconds) || tap.milliseconds < 1 ||
        tap.milliseconds > 1000 || !Number.isFinite(tap.gain) || Math.abs(tap.gain) > 1) ||
      (dry + taps.reduce((sum, tap) => sum + Math.abs(tap.gain), 0)) * side > 1.00001 ||
      (rotation !== undefined && (!rotation || !Number.isFinite(rotation.rateHz) ||
        rotation.rateHz < 0.05 || rotation.rateHz > 2 ||
        !Number.isFinite(rotation.depth) || rotation.depth < 0 || rotation.depth > 1)))
    throw new Error('Invalid plugin spatial profile')
  validateDynamics(dynamics)
  validateTexture(texture)
  validateSurround(surround)

  const direct = (1 + side) / 2
  const cross = (1 - side) / 2
  const matrix = side === 1 ? '' :
    `aformat=channel_layouts=stereo,pan=stereo|c0=${direct}*c0${cross}*c1|c1=${direct}*c1${cross}*c0,`
  // Equal-power pan driven by ffmpeg's time variable `t`. `pan` only accepts
  // static coefficients, so use `aeval`, whose per-channel expressions are
  // evaluated per sample. Verified with FFmpeg 8.0.1: the dominant channel
  // swaps across the rotation period.
  const spin = rotation ? (() => {
    const phase = `2*PI*${rotation.rateHz}*t`
    const pan = `sin(${phase})*${rotation.depth}`
    const gl = `cos((${pan}+1)*PI/4)`
    const gr = `sin((${pan}+1)*PI/4)`
    return `aeval=exprs=val(0)*${gl}|val(1)*${gr},`
  })() : ''
  let base
  if (!taps.length) {
    base = `${matrix}${spin}volume=${dry}`
  } else {
    const rate = 48000
    const inputs = taps.map((_, index) => `[tap${index}]`).join('')
    const delayed = taps.map(({ milliseconds, gain }, index) =>
      `[tap${index}]adelay=${Math.round(milliseconds * rate / 1000)}S:all=1,volume=${gain}[wet${index}]`,
    )
    const wet = taps.map((_, index) => `[wet${index}]`).join('')
    base = [
      `${matrix}aresample=${rate},asplit=${taps.length + 1}[direct]${inputs}`,
      `[direct]volume=${dry}[dry]`,
      ...delayed,
      `[dry]${wet}amix=inputs=${taps.length + 1}:duration=first:normalize=0${spin ? `,${spin.replace(/,$/, '')}` : ''}`,
    ].join(';')
  }

  const extras = []
  if (dynamics) {
    extras.push(`acompressor=threshold=${dynamics.thresholdDb}dB:ratio=${dynamics.ratio}:` +
      `attack=${dynamics.attackMs}:release=${dynamics.releaseMs}:makeup=${dynamics.makeupDb}dB`)
  }
  if (texture) {
    const ratio = (2 + texture.drive * 3).toFixed(2)
    const makeup = (texture.drive * texture.mix).toFixed(2)
    extras.push(`acompressor=threshold=-16dB:ratio=${ratio}:attack=5:release=80:makeup=${makeup}dB`)
    if (texture.noise > 0) {
      // aecho produces nothing on silence. Use a bounded, zero-mean random
      // component instead so vinyl/tape keep their signature texture.
      const level = texture.noise.toFixed(4)
      extras.push(`aeval=exprs=val(0)+${level}*(random(0)*2-1)|val(1)+${level}*(random(1)*2-1)`)
    }
    extras.push('alimiter=limit=0.95')
  }
  if (surround) {
    const rear = surround.rearGain.toFixed(3)
    const lfe = surround.lfeGain.toFixed(3)
    const delay = Math.round(surround.delayMs)
    const far = Math.round(surround.delayMs * 1.27)
    // aecho takes in_gain:out_gain:delays:decays, with multiple taps separated
    // by `|`. Extra positional arguments are rejected by FFmpeg 8.0.1.
    extras.push(`aecho=0.8:${rear}:${delay}|${far}:${(surround.rearGain * 0.7).toFixed(3)}|` +
      `${(surround.rearGain * 0.45).toFixed(3)},` +
      `pan=stereo|c0=c0+${lfe}*c1|c1=c1+${lfe}*c0`)
  }
  return extras.length ? `${base},${extras.join(',')}` : base
}
