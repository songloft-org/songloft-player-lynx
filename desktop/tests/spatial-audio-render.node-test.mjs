// Real lavfi rendering checks. These complement the filter-string tests in
// player.node-test.mjs: a syntactically plausible graph can still be rejected
// by FFmpeg, or render silence. Set SONGLOFT_FFMPEG to a specific binary when
// ffmpeg is not on PATH.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { spatialFilters } from '../host/spatial-effects.mjs'

const SAMPLE_RATE = 48000

function ffmpegBinary() {
  if (process.env.SONGLOFT_FFMPEG) return process.env.SONGLOFT_FFMPEG
  const probe = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' })
  return probe.error ? null : 'ffmpeg'
}

const ffmpeg = ffmpegBinary()
const renderTest = ffmpeg ? test : test.skip

function render(profile, input, seconds, stereo = true) {
  const args = [
    '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', input,
    '-af', spatialFilters(profile, stereo), '-t', String(seconds),
    '-ar', String(SAMPLE_RATE), '-f', 's16le', '-acodec', 'pcm_s16le', '-',
  ]
  const result = spawnSync(ffmpeg, args, { maxBuffer: 128 * 1024 * 1024 })
  assert.equal(result.status, 0, `ffmpeg rejected the filter: ${result.stderr?.toString() ?? ''}`)
  const bytes = result.stdout
  assert.equal(bytes.length % (stereo ? 4 : 2), 0, 'ffmpeg must return PCM16')
  return bytes
}

function frames(bytes) {
  const count = bytes.length / 4
  return Array.from({ length: count }, (_, index) => {
    const left = bytes.readInt16LE(index * 4)
    const right = bytes.readInt16LE(index * 4 + 2)
    return [Math.abs(left), Math.abs(right), left, right]
  })
}

function peakIn(data, from, to, channel) {
  let peak = 0
  for (let index = from; index < Math.min(to, data.length); index++)
    peak = Math.max(peak, data[index][channel])
  return peak
}

const tone = (amplitude, seconds) =>
  `aevalsrc=${amplitude}*sin(2*PI*1000*t)|${amplitude}*sin(2*PI*1000*t):s=${SAMPLE_RATE}:d=${seconds}`
const silence = (seconds) => `aevalsrc=0|0:s=${SAMPLE_RATE}:d=${seconds}`
const impulse = (right) => `aevalsrc=0.5*not(n)|${right}*not(n):s=${SAMPLE_RATE}:d=0.2`

renderTest('rotation renders a real equal-power channel swap', () => {
  const data = frames(render(
    { side: 1, dry: 1, taps: [], rotation: { rateHz: 1, depth: 1 } },
    tone('0.25', 1), 1,
  ))
  assert.equal(data.length, SAMPLE_RATE)
  const quarterLeft = peakIn(data, 11520, 12480, 0)
  const quarterRight = peakIn(data, 11520, 12480, 1)
  const threeQuarterLeft = peakIn(data, 35520, 36480, 0)
  const threeQuarterRight = peakIn(data, 35520, 36480, 1)
  assert.ok(quarterRight > quarterLeft * 4, `quarter period must favour right: ${quarterLeft}/${quarterRight}`)
  assert.ok(threeQuarterLeft > threeQuarterRight * 4,
    `three-quarter period must favour left: ${threeQuarterLeft}/${threeQuarterRight}`)
})

renderTest('virtual surround adds same-polarity decorrelated early reflections', () => {
  for (const surround of [
    { delayMs: 12, rearGain: 0.18, lfeGain: 0.10 },
    { delayMs: 16, rearGain: 0.24, lfeGain: 0.14 },
  ]) {
    const profile = { side: 1, dry: 0.94, taps: [], surround }
    const stereo = frames(render(profile, impulse(-0.5), 0.2))
    const centre = frames(render(profile, impulse(0.5), 0.2))
    const near = Math.round(surround.delayMs * SAMPLE_RATE / 1000)
    const far = Math.round(surround.delayMs * 1.19 * SAMPLE_RATE / 1000)
    // Same-polarity reflections preserve the side signal instead of cancelling it.
    assert.ok(stereo[near][3] > 1000 && stereo[near][2] >= 0)
    assert.ok(stereo.slice(far - 1, far + 2).some(([, , left]) => left > 1000))
    assert.ok(stereo.slice(far - 1, far + 2).every(([, , , right]) => right >= 0))
    // A centred source produces no delayed rear reflection, only low-passed LFE.
    assert.ok(centre[1][2] > 0, 'centred input still contributes to the low-pass channel')
    assert.ok(centre.slice(near - 2, far + 3).every(([left, right]) => left <= 1 && right <= 1),
      'centred input must produce no delayed rear signal')
    // Loudness stays near the dry signal rather than dropping ~8 dB.
    const dry = frames(render({ side: 1, dry: 1, taps: [] }, tone('0.5', 0.2), 0.2))
    const wet = frames(render(profile, tone('0.5', 0.2), 0.2))
    const rms = data => Math.sqrt(data.slice(SAMPLE_RATE / 10).reduce(
      (sum, [left, right]) => sum + (left * left + right * right) / 2, 0) / (data.length - SAMPLE_RATE / 10))
    assert.ok(rms(wet) > rms(dry) * 0.85, `surround must keep loudness close to dry: ${rms(wet)}/${rms(dry)}`)
  }
})

renderTest('mono PCM is unchanged when stereo-only filters are suspended', () => {
  const input = `aevalsrc=0.25*sin(2*PI*1000*t):s=${SAMPLE_RATE}:d=1`
  const surround = { delayMs: 23, rearGain: 0.32, lfeGain: 0.18 }
  const dry = 1 / (1 + surround.rearGain + surround.lfeGain)
  const bypass = render({ side: 1, dry: 1, taps: [] }, input, 1, false)
  const suspended = render({ side: 1, dry, taps: [], rotation: { rateHz: 1, depth: 1 }, surround }, input, 1, false)
  assert.equal(suspended.length, SAMPLE_RATE * 2)
  assert.deepEqual(suspended, bypass)
})

renderTest('texture noise preserves the mono layout when stereo-only filters are suspended', () => {
  const texture = { drive: 1.1, mix: 0.18, noise: 0.012 }
  const pcm = render({ side: 1, dry: 1, taps: [], texture, rotation: { rateHz: 1, depth: 1 } },
    `aevalsrc=0:s=${SAMPLE_RATE}:d=0.1`, 0.1, false)
  assert.equal(pcm.length, SAMPLE_RATE / 10 * 2)
  assert.ok(pcm.some(byte => byte !== 0))
})

renderTest('vinyl and tube share one bounded texture contract', () => {
  const texture = { drive: 2.2, mix: 0.45, noise: 0.012 }
  const vinyl = frames(render({ side: 1, dry: 1, taps: [], texture }, silence(0.5), 0.5))
  const tube = frames(render(
    { side: 1, dry: 1, taps: [], texture: { ...texture, noise: 0 } },
    silence(0.5), 0.5,
  ))
  const vinylPeak = peakIn(vinyl, 0, vinyl.length, 0)
  const tubePeak = peakIn(tube, 0, tube.length, 0)
  assert.ok(vinylPeak > 0 && vinylPeak < 2500, `vinyl noise must be bounded on silence: ${vinylPeak}`)
  assert.equal(tubePeak, 0, 'tube must not invent noise on silence')
  let crossings = 0
  for (let index = 1; index < vinyl.length; index++)
    if ((vinyl[index - 1][2] >= 0) !== (vinyl[index][2] >= 0)) crossings++
  assert.ok(crossings > 2000, `vinyl noise must be zero-mean broadband, got ${crossings} crossings`)

  const cleanTone = frames(render({ side: 1, dry: 1, taps: [] }, tone('0.9', 1), 1))
  const saturated = frames(render(
    { side: 1, dry: 1, taps: [], texture: { ...texture, noise: 0 } },
    tone('0.9', 1), 1,
  ))
  const from = SAMPLE_RATE / 2
  assert.ok(peakIn(saturated, from, saturated.length, 0) <
    peakIn(cleanTone, from, cleanTone.length, 0) / 2, 'tube must soft-saturate a steady 0.9FS tone')
})

renderTest('every effect together still produces finite PCM', () => {
  const data = frames(render({
    side: 1.2,
    dry: 0.2,
    taps: [{ milliseconds: 11, gain: 0.1 }],
    rotation: { rateHz: 1, depth: 0.8 },
    dynamics: { thresholdDb: -18, ratio: 4, attackMs: 10, releaseMs: 160, makeupDb: 2 },
    texture: { drive: 1.1, mix: 0.18, noise: 0.012 },
    surround: { delayMs: 23, rearGain: 0.32, lfeGain: 0.18 },
  }, tone('0.25', 1), 1))
  assert.equal(data.length, SAMPLE_RATE)
  const peak = peakIn(data, 0, data.length, 0)
  assert.ok(peak > 0 && peak <= 32767, `combined graph must output PCM, peak=${peak}`)
  assert.ok(data.filter(([left, right]) => left || right).length > SAMPLE_RATE * 0.9,
    'combined graph must not drop most frames')
})
