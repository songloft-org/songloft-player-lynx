import { EventEmitter } from 'node:events'
import { spatialFilters } from './spatial-effects.mjs'

const frequencies = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]
const monoEffects = 1 | 2 | 8 | 32 | 64 // EQ, reverb, custom bands, dynamics, texture
const stereoEffects = 4 | 16 | 128 // width, rotation, surround
const finite = (value, min, max) => {
  if (!Number.isFinite(value) || value < min || value > max)
    throw new Error('Invalid player value')
  return value
}
// mpv string-list options escape commas and backslashes with a backslash.
const listValue = (value) =>
  value.replaceAll('\\', '\\\\').replaceAll(',', '\\,')

export class DesktopPlayer extends EventEmitter {
  #generation = 0
  #sourceId = null
  #ready = false
  #intent = false
  #state = 'idle'
  #timer
  #deadline = 0
  #eq = false
  #bands = frequencies.map(() => 0)
  #pluginBands = null
  #pluginProfile = null
  #pluginSpatial = { filters: '', stereo: false }
  #observedStereo = false
  #pendingFilterWrite = Promise.resolve()
  #metadata = {}
  #plugin = null
  constructor({ native, network, media = null }) {
    super()
    Object.assign(this, { native, network, media })
    // Initialize once for the application lifetime, including while all macOS
    // windows are closed. Initialization failure is fatal, never mock playback.
    native.player('status')
    this.#timer = setInterval(() => this.#tick(), 100)
  }
  #emit(type, data = {}) {
    this.emit('event', {
      type,
      ...data,
      ...(this.#sourceId ? { sourceId: this.#sourceId } : {}),
    })
  }
  #setState(state) {
    if (state === this.#state) return
    this.#state = state
    this.#emit('stateChanged', { state })
  }
  #tick() {
    try {
      if (this.#plugin?.playing) {
        const elapsed = Date.now() - this.#plugin.updated
        this.media?.update({ ...this.#plugin, positionMs: Math.min(
          this.#plugin.durationMs || Infinity, this.#plugin.positionMs + elapsed,
        ) })
      }
      const status = this.status()
      if (!this.#sourceId || status.generation !== this.#generation) return
      if (status.error) throw new Error(status.error)
      if (!this.#ready && status.ready) {
        this.#ready = true
        this.#setState('ready')
        this.#emit('sourceReady', { positionMs: status.positionMs })
        this.native.player('set', 'pause', this.#intent ? 'no' : 'yes')
      }
      if (!this.#ready && Date.now() > this.#deadline)
        throw new Error('Source preparation timed out')
      if (this.#ready) {
        const stereo = this.#isStereo(status)
        if (stereo !== this.#observedStereo) {
          this.#observedStereo = stereo
          if (this.#pluginProfile) {
            void this.#refreshSpatialFilters()
              .catch(error => console.warn('Could not update plugin audio filters', error))
          }
        }
        this.#setState(
          status.completed ? 'completed' : status.paused ? 'paused' : 'playing',
        )
        this.#emit('progress', status)
        if (!this.#plugin) this.media?.update({ ...this.#metadata, ...status, state: this.#state })
      }
    } catch (error) {
      if (this.#state !== 'error') {
        this.#setState('error')
        this.#emit('error', { code: 'mpv_error', message: error.message })
        this.media?.clear()
        try {
          this.native.player('command', ['stop'])
        } catch {}
      }
    }
  }
  status() {
    return this.native.player('status')
  }
  async command({ method, value, options = {} }) {
    switch (method) {
      case 'load': {
        if (typeof value !== 'string' || !value || value.includes('\0'))
          throw new Error('Invalid source')
        const id = options.sourceId
        if (typeof id !== 'string' || !id || id.length > 256)
          throw new Error('Source identity required')
        const start = finite(options.initialPositionMs ?? 0, 0, 1e12) / 1000
        const headers = Object.entries(options.headers ?? {})
          .map(([key, value]) => {
            if (
              !/^[!#$%&'*+.^_`|~\w-]+$/.test(key) ||
              typeof value !== 'string' ||
              /[\r\n\0]/.test(value)
            )
              throw new Error('Invalid media header')
            return listValue(`${key}: ${value}`)
          })
          .join(',')
        const settings = this.network.options
        const fileOptions = {
          pause: 'yes',
          start: String(start),
          'http-header-fields': headers,
          'tls-verify': settings.insecureTls ? 'no' : 'yes',
          'http-proxy': settings.proxy ?? '',
          cookies: 'no',
        }
        const generation = ++this.#generation
        this.#sourceId = id
        this.#ready = false
        this.#intent = options.autoplay === true
        this.#deadline = Date.now() + 45000
        this.#setState('loading')
        await this.#queueFilterOperation(() => {
          if (generation !== this.#generation || this.#sourceId !== id) return
          // File-local filters take effect before playback, even if replacing
          // the previous file's live filters failed.
          const spatial = spatialFilters(this.#pluginProfile, false)
          this.native.player('load', value, generation, {
            ...fileOptions,
            af: this.#equalizerFilters(this.#pluginBands, spatial),
          })
          this.#pluginSpatial = { filters: spatial, stereo: false }
          this.#observedStereo = false
        })
        break
      }
      case 'play':
      case 'pause':
        this.#intent = method === 'play'
        if (this.#ready)
          this.native.player('set', 'pause', this.#intent ? 'no' : 'yes')
        break
      case 'stop':
        this.native.player('command', ['stop'])
        this.#ready = false
        this.#intent = false
        this.#setState('idle')
        this.#sourceId = null
        this.media?.clear()
        break
      case 'seek':
        this.native.player('command', [
          'seek',
          String(finite(value, 0, 1e12) / 1000),
          'absolute+exact',
        ])
        break
      case 'volume':
        this.native.player('set', 'volume', String(finite(value, 0, 1) * 100))
        break
      case 'speed':
        this.#metadata.speed = finite(value, 0.5, 3)
        this.native.player('set', 'speed', String(finite(value, 0.5, 3)))
        break
      case 'pluginAudioEffectsAvailable': {
        const supported = monoEffects | (this.#isStereo(this.status()) ? stereoEffects : 0)
        return options.includeApplied === true
          ? { supported, applied: this.#pluginSpatial.stereo ? supported : monoEffects }
          : supported
      }
      case 'pluginEqualizerAvailable':
        return true
      case 'pluginAudioEffects':
      case 'pluginEqualizer':
      case 'equalizerEnabled':
      case 'equalizerBand':
        return this.#writeFilters(method, value, options)
      case 'pluginMedia': {
        if (!value) {
          this.#plugin = null
          this.media?.clear()
          return
        }
        const data = JSON.parse(value)
        this.#plugin = { ...data, state: data.playing ? 'playing' : 'paused',
          positionMs: data.position * 1000, durationMs: data.duration * 1000,
          speed: 1, updated: Date.now(), artworkUrl: data.coverUrl }
        this.media?.update(this.#plugin)
        return
      }
      case 'metadata':
        this.#metadata = { speed: this.#metadata.speed ?? 1, ...options }
        break
      case 'favorite':
        this.#metadata.favorite = value === true
        break
      case 'lyric':
        this.#metadata.lyric = value
        this.#metadata.lyricInTitle = options.inTitle === true
        break
      case 'volumeQuery':
        this.#emit('volumeChanged', { volume: this.status().volume * 100 })
        break
      case 'next':
      case 'previous':
        this.remote(method)
        break
      default:
        throw new Error('Unsupported player command')
    }
    return null
  }
  #isStereo(status) {
    return status.ready && status.generation === this.#generation && status.audioChannels === 2
  }
  #equalizerFilters(pluginBands = this.#pluginBands, spatial = this.#pluginSpatial.filters) {
    const bands = pluginBands ?? this.#bands
    const eq = pluginBands !== null || this.#eq
      ? frequencies
          .map(
            (frequency, index) =>
              `equalizer=f=${frequency}:t=o:w=1:g=${bands[index]}`,
          )
          .join(',')
      : ''
    const filters = [eq, spatial].filter(Boolean).join(',')
    return filters ? `lavfi=[${filters}]` : ''
  }
  #queueFilterOperation(operation) {
    const write = this.#pendingFilterWrite.then(operation)
    this.#pendingFilterWrite = write.catch(() => {})
    return write
  }
  #writeFilters(method, value, options) {
    return this.#queueFilterOperation(async () => {
      // Serialize all writes to mpv's single audio filter property, including
      // host EQ edits issued while a plugin write is waiting for its reply.
      if (method === 'equalizerEnabled') {
        this.#eq = value === true
      } else if (method === 'equalizerBand') {
        const index = finite(options.index, 0, 9)
        if (!Number.isInteger(index)) throw new Error('Invalid EQ index')
        this.#bands[index] = finite(value, -15, 15)
      } else {
        const profile = value === '' ? {} : JSON.parse(value)
        const gains = profile.gains ?? null
        if (gains !== null && (!Array.isArray(gains) || gains.length !== frequencies.length ||
          gains.some((gain) => typeof gain !== 'number' || !Number.isFinite(gain) || gain < -12 || gain > 12)))
          throw new Error('Invalid plugin equalizer profile')
        const pluginProfile = method === 'pluginAudioEffects' ? profile.spatial ?? null : null
        const stereo = pluginProfile !== null && this.#isStereo(this.status())
        if (!stereo && pluginProfile &&
            (pluginProfile.rotation || pluginProfile.surround || pluginProfile.side > 1))
          throw new Error('Plugin audio effects require a stereo source')
        const spatial = spatialFilters(pluginProfile, stereo)
        const filters = this.#equalizerFilters(gains, spatial)
        if (method === 'pluginAudioEffects') await this.#setPluginFilters(filters)
        else this.native.player('set', 'af', filters)
        this.#pluginBands = gains
        this.#pluginProfile = pluginProfile
        this.#pluginSpatial = { filters: spatial, stereo }
        return null
      }
      this.native.player('set', 'af', this.#equalizerFilters())
      return null
    })
  }
  #refreshSpatialFilters() {
    const generation = this.#generation
    return this.#queueFilterOperation(async () => {
      if (!this.#pluginProfile || generation !== this.#generation || !this.#sourceId) return
      const stereo = this.#isStereo(this.status())
      const spatial = spatialFilters(this.#pluginProfile, stereo)
      if (spatial === this.#pluginSpatial.filters) return
      await this.#setPluginFilters(this.#equalizerFilters(this.#pluginBands, spatial))
      this.#pluginSpatial = { filters: spatial, stereo }
    })
  }
  async #setPluginFilters(filters) {
    const request = this.native.player('setAudioFilters', filters)
    const deadline = Date.now() + 1500
    while (Date.now() < deadline) {
      const { filterReply, filterError } = this.status()
      if (filterReply === request) {
        if (filterError) throw new Error(filterError)
        return
      }
      await new Promise(resolve => setTimeout(resolve, 15))
    }
    // The request may still reach mpv after the host times out. Restore the
    // last confirmed filter graph in the same command queue.
    this.native.player('setAudioFilters', this.#equalizerFilters())
    throw new Error('The player did not confirm audio filters')
  }
  pluginAction(action, positionMs) {
    if (!this.#plugin) return false
    if (action !== 'toggleFavorite') this.#emit('mediaAction', {
      session: this.#plugin.session, action: action === 'stop' ? 'pause' : action,
      ...(action === 'seek' ? { position: positionMs / 1000 } : {}),
    })
    return true
  }
  remote(command) {
    if (this.pluginAction(command)) return
    if (
      !['play', 'pause', 'stop', 'next', 'previous', 'toggleFavorite'].includes(
        command,
      )
    )
      return
    if (['play', 'pause', 'stop'].includes(command))
      this.command({ method: command }).catch(() => {})
    this.#emit('remoteCommand', { command })
  }
  async close() {
    clearInterval(this.#timer)
    await this.command({ method: 'stop' })
    await this.#pendingFilterWrite
    this.media?.close()
    this.native.player('shutdown')
    this.removeAllListeners()
  }
}
