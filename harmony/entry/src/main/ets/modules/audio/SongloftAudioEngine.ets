import { media } from '@kit.MediaKit'
import { audio } from '@kit.AudioKit'
import { LocalAudioSource } from './LocalAudioSource'

export type AudioStateCallback = (state: string) => void
export type AudioProgressCallback = (positionMs: number, durationMs: number) => void
export type AudioErrorCallback = (code: number, message: string) => void
export type AudioTrackEndCallback = () => void
export type VideoSizeCallback = (width: number, height: number) => void

/**
 * Why the video screen could or could not get a picture.
 *
 * Mirrors `SongloftAudioEngine.VideoTrackState` on Android/iOS: `noTrack` and
 * `failed` must stay distinct so a transcode failure is not misreported as
 * "this file has no video track".
 */
export enum VideoTrackState {
  HAS_TRACK = 'hasTrack',
  NO_TRACK = 'noTrack',
  FAILED = 'failed',
  LOADING = 'loading',
}

/**
 * AVPlayer wrapper — single shared player instance.
 *
 * Design mirrors Android's SongloftAudioEngine (ExoPlayer wrapper):
 * - One player instance shared across playback and video surface
 * - Events forwarded to registered callbacks
 * - Playback commands follow the active source and its preparation state
 */
export class SongloftAudioEngine {
  private loadGeneration: number = 0
  private assignedGeneration: number = 0
  private sourceSerial: Promise<void> = Promise.resolve()
  private sourceId: string = ''
  private pendingSeekMs: number | null = null
  private desiredPlay: boolean = false
  private applyingPlaybackIntent: boolean = false
  private sourceReadyPending: boolean = false
  private initialSeekPending: boolean = false
  private volume: number = 1
  /** 切歌淡入淡出倍率，与用户音量分离；facade 在新曲就绪后恢复到 1。 */
  private fadeMultiplier: number = 1
  private speed: number = 1
  onSourceReady: (sourceId: string, positionMs: number) => void = () => {}

  getSourceId(): string { return this.sourceId }
  private static instance: SongloftAudioEngine | null = null
  private avPlayer: media.AVPlayer | null = null
  private progressTimer: number = -1
  private currentUrl: string = ''
  private localSource: LocalAudioSource = new LocalAudioSource()
  /** Surface id pushed by the video module; applied in the `initialized` transition. */
  private pendingSurfaceId: string = ''

  onStateChange: AudioStateCallback = () => {}
  onProgress: AudioProgressCallback = () => {}
  onError: AudioErrorCallback = () => {}
  onTrackEnd: AudioTrackEndCallback = () => {}

  /** Set by [attachVideoOutput]; cleared by [detachVideoOutput]. */
  private videoSizeCallback: VideoSizeCallback | null = null
  private videoWidth: number = 0
  private videoHeight: number = 0
  private videoOutputAttached: boolean = false
  /** Item status inferred from the state machine — same three-way as iOS/Android. */
  private itemFailed: boolean = false
  private itemReady: boolean = false

  static async getInstance(): Promise<SongloftAudioEngine> {
    if (!SongloftAudioEngine.instance) {
      SongloftAudioEngine.instance = new SongloftAudioEngine()
      await SongloftAudioEngine.instance.init()
    }
    return SongloftAudioEngine.instance
  }

  static release(): void {
    SongloftAudioEngine.instance?.destroy()
    SongloftAudioEngine.instance = null
  }

  private async init(): Promise<void> {
    this.avPlayer = await media.createAVPlayer()
    this.registerCallbacks()
  }

  private registerCallbacks(): void {
    if (!this.avPlayer) return

    this.avPlayer.on('stateChange', (state: string, reason: media.StateChangeReason) => {
      if (!this.isCurrentSource()) return
      switch (state) {
        case 'idle':
          this.itemReady = false
          this.itemFailed = false
          this.onStateChange('idle')
          break
        case 'initialized': {
          // Bind the video surface **before** `prepare()` — AVPlayer does not
          // pick up a surfaceId set after preparation, so a late-attached video
          // screen has to wait for the next `reset() → surfaceId → prepare()`
          // cycle (the same rule Android has for `setVideoSurface`).
          if (this.videoOutputAttached && this.pendingSurfaceId.length > 0 && this.avPlayer) {
            this.avPlayer.surfaceId = this.pendingSurfaceId
          }
          const generation = this.loadGeneration
          this.avPlayer?.prepare().catch((err: Error): void => {
            if (generation === this.loadGeneration) this.onError(-1, err.message)
          })
          break
        }
        case 'prepared':
          this.itemReady = true
          this.onStateChange('ready')
          if (this.sourceReadyPending && !this.initialSeekPending) {
            if (this.sourceId.length > 0) {
              this.avPlayer?.setVolume(this.volume * this.fadeMultiplier)
              this.setSpeed(this.speed)
            }
            this.prepareSourcePosition()
          }
          break
        case 'playing':
          this.startProgressTimer()
          this.onStateChange('playing')
          break
        case 'paused':
          this.stopProgressTimer()
          this.onStateChange('paused')
          break
        case 'stopped':
          this.stopProgressTimer()
          this.onStateChange('idle')
          break
        case 'completed':
          this.stopProgressTimer()
          this.onStateChange('completed')
          this.onTrackEnd()
          break
        case 'released':
          break
        case 'error':
          this.itemFailed = true
          this.onStateChange('error')
          break
      }
    })

    // AVPlayer fires this once the decoder produces its first frame. Same
    // channel Android reads through `Player.Listener.onVideoSizeChanged` and
    // iOS through KVO on `AVPlayerItem.presentationSize`.
    this.avPlayer.on('videoSizeChange', (width: number, height: number) => {
      if (!this.isCurrentSource() || width <= 0 || height <= 0) return
      this.videoWidth = width
      this.videoHeight = height
      this.videoSizeCallback?.(width, height)
    })

    this.avPlayer.on('error', (err) => {
      if (this.isCurrentSource()) this.onError(err.code, err.message)
    })

    this.avPlayer.on('durationUpdate', (duration: number) => {
      if (!this.isCurrentSource()) return
      this.onProgress(this.avPlayer?.currentTime ?? 0, duration)
    })

    this.avPlayer.on('seekDone', (seekTime: number) => {
      if (!this.isCurrentSource()) return
      if (this.initialSeekPending && this.pendingSeekMs !== null) {
        this.prepareSourcePosition()
        return
      }
      this.onProgress(seekTime, this.avPlayer?.duration ?? 0)
      if (this.initialSeekPending) this.finishSourceLoad()
    })
  }

  private isCurrentSource(): boolean {
    return this.assignedGeneration === this.loadGeneration
  }

  private prepareSourcePosition(): void {
    const position = this.pendingSeekMs
    if (position === null) {
      this.finishSourceLoad()
      return
    }
    this.pendingSeekMs = null
    this.initialSeekPending = true
    const duration = this.avPlayer?.duration ?? 0
    this.avPlayer?.seek(duration > 0 ? Math.min(position, duration) : position)
  }

  private finishSourceLoad(): void {
    if (!this.sourceReadyPending) return
    this.sourceReadyPending = false
    this.initialSeekPending = false
    const generation = this.loadGeneration
    const sourceId = this.sourceId
    this.applyPlaybackIntent().then(() => {
      if (generation !== this.loadGeneration || sourceId.length === 0) return
      this.onSourceReady(sourceId, this.avPlayer?.currentTime ?? 0)
    }).catch((err: Error) => {
      if (generation === this.loadGeneration) this.onError(-1, err.message)
    })
  }

  private async applyPlaybackIntent(): Promise<void> {
    const player = this.avPlayer
    if (!player || !this.isCurrentSource() || this.sourceReadyPending || this.applyingPlaybackIntent) return
    const generation = this.loadGeneration
    this.applyingPlaybackIntent = true
    try {
      while (generation === this.loadGeneration) {
        const play = this.desiredPlay
        const state = player.state
        if (play && (state === 'prepared' || state === 'paused' || state === 'completed')) {
          await player.play()
        } else if (!play && state === 'playing') {
          await player.pause()
        } else {
          return
        }
        // AVPlayer validates pause against its state when called. Apply any
        // newer intent after the pending native transition finishes.
        if (play === this.desiredPlay) return
      }
    } finally {
      if (generation === this.loadGeneration) this.applyingPlaybackIntent = false
    }
  }

  private invalidateSource(): number {
    ++this.loadGeneration
    this.applyingPlaybackIntent = false
    this.sourceReadyPending = false
    this.initialSeekPending = false
    this.pendingSeekMs = null
    this.stopProgressTimer()
    return this.loadGeneration
  }

  load(url: string, startMs: number, autoplay: boolean, sourceId: string): Promise<void> {
    const generation = this.invalidateSource()
    // A play or pause command can arrive before the queued reset finishes.
    this.desiredPlay = autoplay
    this.sourceReadyPending = true
    this.pendingSeekMs = startMs > 0 ? startMs : null
    // Serialize native stop and reset. Preparation stays outside the queue so
    // a later command can cancel a source while it is opening.
    this.sourceSerial = this.sourceSerial.catch(() => {}).then(async () => {
      const player = this.avPlayer
      if (generation !== this.loadGeneration || !player) return
      await player.reset()
      if (generation !== this.loadGeneration) return
      this.sourceId = sourceId
      this.assignedGeneration = generation
      this.itemReady = false
      this.itemFailed = false
      this.videoWidth = 0
      this.videoHeight = 0
      this.currentUrl = url
      this.onStateChange('loading')
      this.localSource.assign(player, url)
    }).catch((err: Error) => {
      if (generation === this.loadGeneration) {
        this.sourceReadyPending = false
        this.pendingSeekMs = null
      }
      throw err
    })
    return this.sourceSerial
  }

  resume(): Promise<void> {
    this.desiredPlay = true
    return this.applyPlaybackIntent()
  }

  pause(): Promise<void> {
    this.desiredPlay = false
    return this.applyPlaybackIntent()
  }

  stop(sourceId: string = this.sourceId): Promise<void> {
    const generation = this.invalidateSource()
    this.desiredPlay = false
    this.sourceSerial = this.sourceSerial.catch(() => {}).then(async () => {
      const player = this.avPlayer
      if (generation !== this.loadGeneration || !player) return
      switch (player.state) {
        case 'prepared':
        case 'playing':
        case 'paused':
        case 'completed':
          await player.stop()
          break
        case 'initialized':
        case 'error':
          await player.reset()
          break
      }
      if (generation !== this.loadGeneration) return
      this.sourceId = sourceId
      this.itemReady = false
      this.itemFailed = false
      this.onStateChange('idle')
    })
    return this.sourceSerial
  }

  async seek(positionMs: number): Promise<void> {
    if (this.sourceReadyPending) {
      this.pendingSeekMs = Math.max(0, positionMs)
      return
    }
    if (this.isCurrentSource()) this.avPlayer?.seek(positionMs)
  }

  /** 淡入淡出专用倍率（0-1），只作用于播放器，不写用户音量。 */
  setFadeVolume(multiplier: number): void {
    this.fadeMultiplier = Math.min(1, Math.max(0, multiplier))
    this.avPlayer?.setVolume(this.volume * this.fadeMultiplier)
  }

  setVolume(volume: number): void {
    this.volume = volume
    // volume: 0-1 float (converted from 0-100 by store layer)
    this.avPlayer?.setVolume(this.volume * this.fadeMultiplier)
  }

  getVolume(): number { return this.volume }

  setSpeed(speed: number): void {
    this.speed = speed
    if (!this.avPlayer) return
    // AVPlayer speed mapping
    const speedMode = this.mapSpeed(speed)
    this.avPlayer.setSpeed(speedMode)
  }

  getPosition(): number {
    return this.avPlayer?.currentTime ?? 0
  }

  getDuration(): number {
    return this.avPlayer?.duration ?? 0
  }

  isPlaying(): boolean {
    return this.avPlayer?.state === 'playing'
  }

  // MARK: - Video output

  /**
   * Bind the decoder output to `surfaceId` and register a size callback.
   *
   * AVPlayer only accepts a `surfaceId` while in the `initialized` state (before
   * `prepare()`), so a late attach — user opens the video screen after the audio
   * player is already playing — must reset the pipeline. Same rule as Android,
   * whose `setVideoSurface` needs an equivalent `player.setVideoSurface(view)`
   * before decoding a frame.
   */
  async attachVideoOutput(surfaceId: string, onVideoSize: VideoSizeCallback | null): Promise<void> {
    this.videoOutputAttached = true
    this.videoSizeCallback = onVideoSize
    this.pendingSurfaceId = surfaceId

    if (!this.avPlayer) return
    if (this.avPlayer.state === 'initialized') {
      this.avPlayer.surfaceId = surfaceId
      return
    }
    if (this.avPlayer.state === 'prepared' || this.avPlayer.state === 'playing'
      || this.avPlayer.state === 'paused' || this.avPlayer.state === 'completed') {
      // Re-prepare with the surface bound. Retain the current url + position so
      // the audio does not jump — same trick Android uses when swapping the
      // SurfaceView underneath ExoPlayer.
      const url = this.currentUrl
      const position = this.avPlayer.currentTime
      if (url.length === 0) return
      await this.avPlayer.reset()
      this.localSource.assign(this.avPlayer, url)
      // `initialized` transition (above) will pick up `pendingSurfaceId` and
      // then trigger prepare(); on `ready`, re-seek and resume.
      const seekAfterReady = (state: string): void => {
        if (state === 'ready' && position > 0) {
          this.avPlayer?.seek(position)
        }
      }
      const prevOn = this.onStateChange
      this.onStateChange = (state: string): void => {
        prevOn(state)
        seekAfterReady(state)
      }
    }

    if (this.videoWidth > 0 && this.videoHeight > 0) {
      // Replay the last-known size — a page that opened the video screen
      // *after* the first frame decoded would otherwise never learn the
      // aspect ratio and could not compute the letterbox rect.
      onVideoSize?.(this.videoWidth, this.videoHeight)
    }
  }

  detachVideoOutput(): void {
    this.videoOutputAttached = false
    this.videoSizeCallback = null
    this.pendingSurfaceId = ''
    // Leaving `avPlayer.surfaceId` set is harmless — the decoder just draws
    // into a hidden XComponent — and clearing it here would fault the running
    // stream. The XComponent host handles visibility.
  }

  hasVideoTrack(): boolean {
    return this.videoWidth > 0 && this.videoHeight > 0
  }

  /**
   * Three-way `HAS_TRACK / NO_TRACK / FAILED / LOADING`, same vocabulary as
   * Android / iOS. `videoSizeChange` fires for any stream that carries a
   * decodable picture — a genuinely audio-only file simply never fires it, so
   * `NO_TRACK` is the "ready-but-no-size" branch.
   */
  videoTrackState(): VideoTrackState {
    if (this.itemFailed) return VideoTrackState.FAILED
    if (!this.itemReady) return VideoTrackState.LOADING
    return this.hasVideoTrack() ? VideoTrackState.HAS_TRACK : VideoTrackState.NO_TRACK
  }

  currentVideoSize(): [number, number] | null {
    if (this.videoWidth <= 0 || this.videoHeight <= 0) return null
    return [this.videoWidth, this.videoHeight]
  }

  private mapSpeed(speed: number): media.PlaybackSpeed {
    if (speed <= 0.5) return media.PlaybackSpeed.SPEED_FORWARD_0_50_X
    if (speed <= 0.75) return media.PlaybackSpeed.SPEED_FORWARD_0_75_X
    if (speed <= 1.0) return media.PlaybackSpeed.SPEED_FORWARD_1_00_X
    if (speed <= 1.25) return media.PlaybackSpeed.SPEED_FORWARD_1_25_X
    if (speed <= 1.5) return media.PlaybackSpeed.SPEED_FORWARD_1_50_X
    if (speed <= 1.75) return media.PlaybackSpeed.SPEED_FORWARD_1_75_X
    return media.PlaybackSpeed.SPEED_FORWARD_2_00_X
  }

  private startProgressTimer(): void {
    this.stopProgressTimer()
    this.progressTimer = setInterval(() => {
      if (this.avPlayer && this.avPlayer.state === 'playing') {
        this.onProgress(this.avPlayer.currentTime, this.avPlayer.duration)
      }
    }, 500)
  }

  private stopProgressTimer(): void {
    if (this.progressTimer >= 0) {
      clearInterval(this.progressTimer)
      this.progressTimer = -1
    }
  }

  private destroy(): void {
    this.invalidateSource()
    const player = this.avPlayer
    this.avPlayer = null
    if (player) void player.release().finally(() => this.localSource.close()).catch(() => {})
    else this.localSource.close()
  }
}
