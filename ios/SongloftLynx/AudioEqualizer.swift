import AVFoundation
import AudioToolbox
import MediaToolbox
import Foundation

/**
 * 10-band parametric equalizer using `MTAudioProcessingTap` + Apple's built-in
 * `kAudioUnitSubType_NBandEQ` AudioUnit.
 *
 * Integrates with AVPlayer without replacing the playback pipeline: an
 * `AVAudioMix` with a processing tap is set on each `AVPlayerItem`.
 */
final class AudioEqualizer {
  static let bandCount = 10
  static let frequencies: [Float] = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]

  private let stateLock = NSLock()
  private var enabled = false
  private var userGains = [Float](repeating: 0, count: bandCount)
  private var pluginProfile = PluginProfile(gains: nil, spatial: nil)
  private weak var currentTap: TapContext?
  private var supported = 0
  private var historyReset = 0

  var pluginCapabilities: Int {
    stateLock.lock()
    defer { stateLock.unlock() }
    return supported
  }

  func setEnabled(_ on: Bool) {
    stateLock.lock()
    enabled = on
    stateLock.unlock()
  }

  func setBand(_ index: Int, gain: Float) {
    guard (0..<Self.bandCount).contains(index), gain.isFinite else { return }
    stateLock.lock()
    userGains[index] = min(max(gain, -12), 12)
    stateLock.unlock()
  }

  func setPluginProfile(_ raw: String, available: Int) -> Bool {
    setPluginAudioEffects(raw, available: available, equalizerOnly: true)
  }

  func setPluginAudioEffects(_ raw: String, available: Int, equalizerOnly: Bool = false) -> Bool {
    var profile = PluginProfile(gains: nil, spatial: nil)
    if !raw.isEmpty {
      guard let decoded = try? JSONDecoder().decode(PluginProfile.self, from: Data(raw.utf8)),
            decoded.gains.map({ $0.count == Self.bandCount &&
              $0.allSatisfy({ $0.isFinite && (-12...12).contains($0) }) }) ?? !equalizerOnly,
            decoded.spatial?.valid ?? true
      else { return false }
      profile = decoded
    }
    if profile.gains != nil && (available & 1) == 0 { return false }
    if let spatial = profile.spatial {
      if equalizerOnly { return false }
      // Check every effect the profile actually uses against the *current*
      // tap capabilities, not just the reverb/width bit chosen by `side`.
      var required = spatial.side == 1 ? 2 : 4
      if spatial.rotation != nil { required |= 16 }
      if spatial.surround != nil { required |= 128 }
      if spatial.dynamics != nil { required |= 32 }
      if spatial.texture != nil { required |= 64 }
      guard (available & required) == required else { return false }
    }
    stateLock.lock()
    pluginProfile = profile
    stateLock.unlock()
    return true
  }

  private struct PluginProfile: Decodable {
    let gains: [Float]?
    let spatial: SpatialProfile?
  }

  struct SpatialProfile: Decodable, Equatable {
    struct Tap: Decodable, Equatable {
      let milliseconds: Double
      let gain: Float
    }
    struct Rotation: Decodable, Equatable {
      let rateHz: Float
      let depth: Float

      var valid: Bool {
        (0.05...2.0).contains(rateHz) && (0...1).contains(depth)
      }

      /// Equal-power pan; centre keeps ~0.707 per channel, extremes keep one.
      func gains(_ phase: Double) -> (Float, Float) {
        let angle = 2 * Double.pi * phase
        let pan = sin(angle) * Double(depth)
        let left = cos((pan + 1) * Double.pi / 4)
        let right = sin((pan + 1) * Double.pi / 4)
        return (Float(left), Float(right))
      }
    }

    struct Dynamics: Decodable, Equatable {
      let thresholdDb: Float
      let ratio: Float
      let attackMs: Float
      let releaseMs: Float
      let makeupDb: Float

      var valid: Bool {
        (-40...0).contains(thresholdDb) && (1...20).contains(ratio) &&
          (1...200).contains(attackMs) && (20...1000).contains(releaseMs) &&
          (0...12).contains(makeupDb)
      }
    }

    struct Texture: Decodable, Equatable {
      let drive: Float
      let mix: Float
      let noise: Float

      var valid: Bool {
        (1...4).contains(drive) && (0...1).contains(mix) && (0...0.05).contains(noise)
      }
    }

    struct Surround: Decodable, Equatable {
      let delayMs: Float
      let rearGain: Float
      let lfeGain: Float

      var valid: Bool {
        (5...80).contains(delayMs) && (0...0.8).contains(rearGain) && (0...0.5).contains(lfeGain)
      }
    }

    let side: Float
    let dry: Float
    let taps: [Tap]
    let rotation: Rotation?
    let dynamics: Dynamics?
    let texture: Texture?
    let surround: Surround?

    var valid: Bool {
      (1...1.5).contains(side) && (0...1).contains(dry) && taps.count <= 48 &&
        taps.allSatisfy { (1...1000).contains($0.milliseconds) && (-1...1).contains($0.gain) } &&
        (dry + taps.reduce(Float(0)) { $0 + abs($1.gain) }) * side <= 1.00001 &&
        (rotation == nil || rotation!.valid) &&
        (dynamics == nil || dynamics!.valid) &&
        (texture == nil || texture!.valid) &&
        (surround == nil || surround!.valid)
    }
  }

  fileprivate func registerTap(_ ctx: TapContext) {
    stateLock.lock()
    currentTap = ctx
    supported = 0
    stateLock.unlock()
  }

  fileprivate func setTapCapabilities(_ capabilities: Int, context: TapContext) {
    stateLock.lock()
    if currentTap === context { supported = capabilities }
    stateLock.unlock()
  }

  func resetPluginSpatialHistory() {
    stateLock.lock()
    historyReset &+= 1
    stateLock.unlock()
  }

  fileprivate func readEffects(_ context: TapContext) {
    guard stateLock.try() else { return }
    let current = currentTap === context
    let gains = current ? pluginProfile.gains ?? (enabled ? userGains : nil) : nil
    let spatial = current ? pluginProfile.spatial : nil
    let reset = historyReset
    stateLock.unlock()
    context.setGains(gains)
    context.setProfile(spatial)
    if context.resetToken != reset {
      context.resetToken = reset
      context.resetHistory()
    }
  }

  /// The caller asynchronously loads this track before entering the main thread.
  func buildAudioMix(for track: AVAssetTrack) -> AVAudioMix? {
    var callbacks = MTAudioProcessingTapCallbacks(
      version: kMTAudioProcessingTapCallbacksVersion_0,
      clientInfo: Unmanaged.passUnretained(self).toOpaque(),
      init: eqTapInit,
      finalize: eqTapFinalize,
      prepare: eqTapPrepare,
      unprepare: eqTapUnprepare,
      process: eqTapProcess
    )

    var tap: MTAudioProcessingTap?
    let status = MTAudioProcessingTapCreate(kCFAllocatorDefault, &callbacks, kMTAudioProcessingTapCreationFlag_PostEffects, &tap)
    guard status == noErr, let tap else { return nil }

    let params = AVMutableAudioMixInputParameters(track: track)
    params.audioTapProcessor = tap

    let mix = AVMutableAudioMix()
    mix.inputParameters = [params]
    return mix
  }

  /// Context passed through the tap's storage pointer.
  class TapContext {
    weak var owner: AudioEqualizer?
    private var equalizer: AVAudioUnitEQ?
    fileprivate var eqInput: AVAudioPCMBuffer?
    private var eqOutput: AVAudioPCMBuffer?
    private var eqGains: [Float]?
    private var renderedFrames: Float64 = 0
    var rate = 0.0
    var channels = 0
    var capacity = 0
    var planar = false
    var cursor = 0
    var writtenFrames = 0
    var resetToken = 0
    var rotationPhase: Double = 0
    var rotationStep: Double = 0
    var profile: SpatialProfile?
    var offsets = [Int](repeating: 0, count: 48)
    var left: [Float] = []
    var right: [Float] = []

    private struct DynamicsState {
      var envelope: Float = 0
      private var attackMs: Float = -1
      private var releaseMs: Float = -1
      private var rate: Double = 0
      private var attackCoefficient: Float = 0
      private var releaseCoefficient: Float = 0

      mutating func process(_ value: Float, _ config: SpatialProfile.Dynamics, sampleRate: Double) -> Float {
        // The envelope coefficients only change with the profile or format.
        if sampleRate != rate || config.attackMs != attackMs || config.releaseMs != releaseMs {
          rate = sampleRate
          attackMs = config.attackMs
          releaseMs = config.releaseMs
          attackCoefficient = coefficient(config.attackMs, sampleRate)
          releaseCoefficient = coefficient(config.releaseMs, sampleRate)
        }
        let level = abs(value)
        let coefficient = level > envelope ? attackCoefficient : releaseCoefficient
        envelope += coefficient * (level - envelope)
        let db = 20 * log10(max(envelope, 1e-5))
        let reduction = max(0, db - config.thresholdDb) * (1 - 1 / config.ratio)
        return value * pow(10, (config.makeupDb - reduction) / 20)
      }

      private func coefficient(_ milliseconds: Float, _ rate: Double) -> Float {
        Float(1 - exp(-1 / (Double(milliseconds) / 1000 * rate)))
      }
    }

    private struct TextureState {
      private var seed: UInt64 = 123456789
      private var hiss: Float = 0

      mutating func process(_ value: Float, _ config: SpatialProfile.Texture) -> Float {
        // Keep the generator width and the normalisation consistent: the LCG
        // wraps at UInt64, so shift to 24 bits before mapping to -1...1.
        seed = seed &* 1664525 &+ 1013904223
        let sample24 = Double((seed >> 40) & 0xFF_FFFF)
        let noise = Float(sample24 / 8_388_607.5 - 1)
        hiss += (noise - hiss) * 0.18
        return value * (1 - config.mix) + tanh(value * config.drive) * config.mix + hiss * config.noise
      }

      mutating func reset() {
        seed = 123456789
        hiss = 0
      }
    }

    private struct DelayLine {
      private var buffer: [Float]
      private var cursor = 0
      private var cachedDelayMs: Float = -1
      private var cachedRate: Double = 0
      private var cachedOffset = 1

      init(_ size: Int) { buffer = [Float](repeating: 0, count: max(1, size)) }

      mutating func write(_ value: Float, delayMs: Float, rate: Double) -> Float {
        let past = buffer[cursor]
        buffer[cursor] = value
        cursor = (cursor + 1) % buffer.count
        guard buffer.count > 1 else { return past }
        if delayMs != cachedDelayMs || rate != cachedRate {
          cachedDelayMs = delayMs
          cachedRate = rate
          cachedOffset = min(max(Int((Double(delayMs) * rate / 1000).rounded()), 1), buffer.count - 1)
        }
        return buffer[(cursor - cachedOffset + buffer.count) % buffer.count]
      }

      mutating func reset() {
        for index in buffer.indices { buffer[index] = 0 }
        cursor = 0
      }
    }

    private var dynamicsLeft = DynamicsState()
    private var dynamicsRight = DynamicsState()
    private var textureLeft = TextureState()
    private var textureRight = TextureState()
    private var surroundLeft = DelayLine(1)
    private var surroundRight = DelayLine(1)
    private var sideLow: Float = 0
    private var lfeStage1: Float = 0
    private var lfeStage2: Float = 0
    private var sideCoefficient: Float = 0
    private var lfeCoefficient: Float = 0

    func prepare(_ format: AudioStreamBasicDescription, maxFrames: CMItemCount) {
      unprepare()
      let channelCount = Int(format.mChannelsPerFrame)
      guard format.mFormatID == kAudioFormatLinearPCM,
            (format.mFormatFlags & kAudioFormatFlagIsFloat) != 0,
            format.mBitsPerChannel == 32, (1...2).contains(channelCount),
            (8000...384000).contains(format.mSampleRate), maxFrames > 0
      else { return }
      rate = format.mSampleRate
      planar = (format.mFormatFlags & kAudioFormatFlagIsNonInterleaved) != 0
      channels = channelCount
      capacity = Int(rate.rounded(.up)) + 1
      left = [Float](repeating: 0, count: capacity)
      right = channels == 2 ? [Float](repeating: 0, count: capacity) : []
      prepareEqualizer(maxFrames: AVAudioFrameCount(maxFrames))
      // bit 2: reverb (mono), bit 4: width, bit 16: stereo rotation.
      // bit 1: EQ presets, bit 8: custom EQ bands (native accepts arbitrary gains).
      // bit 32: dynamics, bit 64: texture, bit 128: virtual surround (stereo only).
      var spatial = channels == 2 ? 6 | 16 | 128 : 2
      spatial |= 32 | 64
      if equalizer != nil { spatial |= 1 | 8 }
      owner?.setTapCapabilities(spatial, context: self)
    }

    func unprepare() {
      owner?.setTapCapabilities(0, context: self)
      if let unit = equalizer?.audioUnit { AudioUnitUninitialize(unit) }
      equalizer = nil
      eqInput = nil
      eqOutput = nil
      eqGains = nil
      renderedFrames = 0
      capacity = 0
      channels = 0
      profile = nil
      cursor = 0
      writtenFrames = 0
      resetDynamics()
    }

    private func prepareEqualizer(maxFrames: AVAudioFrameCount) {
      // NBandEQ takes planar float PCM through its input render callback.
      guard let format = AVAudioFormat(commonFormat: .pcmFormatFloat32, sampleRate: rate,
                                       channels: AVAudioChannelCount(channels), interleaved: false),
            let input = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: maxFrames),
            let output = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: maxFrames)
      else { return }
      let eq = AVAudioUnitEQ(numberOfBands: AudioEqualizer.bandCount)
      let unit = eq.audioUnit
      AudioUnitUninitialize(unit)
      var stream = format.streamDescription.pointee
      let streamSize = UInt32(MemoryLayout<AudioStreamBasicDescription>.size)
      var frameLimit = maxFrames
      var callback = AURenderCallbackStruct(inputProc: eqInputCallback,
        inputProcRefCon: Unmanaged.passUnretained(self).toOpaque())
      guard AudioUnitSetProperty(unit, kAudioUnitProperty_StreamFormat, kAudioUnitScope_Input,
                                 0, &stream, streamSize) == noErr,
            AudioUnitSetProperty(unit, kAudioUnitProperty_StreamFormat, kAudioUnitScope_Output,
                                 0, &stream, streamSize) == noErr,
            AudioUnitSetProperty(unit, kAudioUnitProperty_MaximumFramesPerSlice, kAudioUnitScope_Global,
                                 0, &frameLimit, UInt32(MemoryLayout.size(ofValue: frameLimit))) == noErr,
            AudioUnitSetProperty(unit, kAudioUnitProperty_SetRenderCallback, kAudioUnitScope_Input,
                                 0, &callback, UInt32(MemoryLayout.size(ofValue: callback))) == noErr,
            AudioUnitInitialize(unit) == noErr
      else { return }
      for (band, frequency) in zip(eq.bands, AudioEqualizer.frequencies) {
        band.filterType = .parametric
        band.frequency = min(frequency, Float(rate * 0.49))
        band.bandwidth = 1
        band.gain = 0
        band.bypass = false
      }
      eqInput = input
      eqOutput = output
      equalizer = eq
    }

    func setGains(_ next: [Float]?) {
      guard next != eqGains else { return }
      eqGains = next
      if let next, let equalizer {
        for (band, gain) in zip(equalizer.bands, next) { band.gain = gain }
      }
    }

    private func resetDynamics() {
      dynamicsLeft = DynamicsState()
      dynamicsRight = DynamicsState()
      textureLeft.reset()
      textureRight.reset()
      let size = max(1, Int(rate / 4))
      surroundLeft = DelayLine(size)
      surroundRight = DelayLine(size)
      sideLow = 0
      lfeStage1 = 0
      lfeStage2 = 0
      sideCoefficient = Float(1 - exp(-2 * Double.pi * 3500 / rate))
      lfeCoefficient = Float(1 - exp(-2 * Double.pi * 180 / rate))
    }

    func resetHistory() {
      writtenFrames = 0
      cursor = 0
      resetDynamics()
      if let unit = equalizer?.audioUnit { AudioUnitReset(unit, kAudioUnitScope_Global, 0) }
    }

    private func renderEqualizer(_ first: UnsafeMutablePointer<Float>, _ second: UnsafeMutablePointer<Float>?,
                                 stride: Int, frames: Int) {
      guard let unit = equalizer?.audioUnit, let input = eqInput, let output = eqOutput,
            eqGains?.contains(where: { $0 != 0 }) == true, frames > 0, frames <= Int(input.frameCapacity),
            let source = input.floatChannelData, let result = output.floatChannelData
      else { return }
      input.frameLength = AVAudioFrameCount(frames)
      output.frameLength = AVAudioFrameCount(frames)
      for frame in 0..<frames {
        let index = frame * stride
        source[0][frame] = first[index]
        if channels == 2 { source[1][frame] = second?[frame] ?? first[index + 1] }
      }
      var flags = AudioUnitRenderActionFlags()
      var timestamp = AudioTimeStamp()
      timestamp.mSampleTime = renderedFrames
      timestamp.mFlags = .sampleTimeValid
      renderedFrames += Float64(frames)
      guard AudioUnitRender(unit, &flags, &timestamp, 0, AVAudioFrameCount(frames),
                            output.mutableAudioBufferList) == noErr
      else { return }
      for frame in 0..<frames {
        let index = frame * stride
        first[index] = result[0][frame]
        if channels == 2 {
          if let second { second[frame] = result[1][frame] }
          else { first[index + 1] = result[1][frame] }
        }
      }
    }

    func setProfile(_ next: SpatialProfile?) {
      guard next != profile else { return }
      profile = next
      writtenFrames = 0
      cursor = 0
      rotationPhase = 0
      rotationStep = rate > 0 ? Double(next?.rotation?.rateHz ?? 0) / rate : 0
      resetDynamics()
      if let next {
        for i in next.taps.indices {
          offsets[i] = Int((next.taps[i].milliseconds * rate / 1000).rounded())
        }
      }
    }

    func process(_ buffers: UnsafeMutablePointer<AudioBufferList>, frames: Int, startOfStream: Bool) {
      guard capacity > 0, let owner else { return }
      owner.readEffects(self)
      if startOfStream { resetHistory() }
      let list = UnsafeMutableAudioBufferListPointer(buffers)
      guard let first = list.first?.mData?.assumingMemoryBound(to: Float.self) else { return }
      let second = planar && channels == 2 && list.count == 2
        ? list[1].mData?.assumingMemoryBound(to: Float.self)
        : nil
      if planar && channels == 2 && second == nil { return }
      let stride = planar ? 1 : channels
      renderEqualizer(first, second, stride: stride, frames: frames)
      let stereo = channels == 2
      guard let config = profile, stereo || !config.taps.isEmpty ||
        config.dynamics != nil || config.texture != nil else { return }
      let rotation = stereo ? config.rotation : nil
      let surround = stereo ? config.surround : nil
      for frame in 0..<frames {
        let index = frame * stride
        let l = first[index]
        let r = stereo ? second?[frame] ?? first[index + 1] : l
        let mid = (l + r) * 0.5
        let side = (l - r) * (config.side * 0.5)
        var outL = convolve(mid + side, history: &left, config: config)
        var outR = stereo ? convolve(mid - side, history: &right, config: config) : outL

        if let surround {
          let centre = (outL + outR) * 0.5
          let width = (outL - outR) * 0.5
          // Same-polarity, low-passed side reflections inside the Haas fusion
          // window plus a two-pole low-passed centre LFE: envelopment without
          // cancelling centre vocals.
          sideLow += (width - sideLow) * sideCoefficient
          lfeStage1 += (centre - lfeStage1) * lfeCoefficient
          lfeStage2 += (lfeStage1 - lfeStage2) * lfeCoefficient
          let rearL = surroundLeft.write(sideLow * surround.rearGain, delayMs: surround.delayMs, rate: rate)
          let rearR = surroundRight.write(sideLow * surround.rearGain,
                                          delayMs: surround.delayMs * 1.19, rate: rate)
          outL += rearR + lfeStage2 * surround.lfeGain
          outR += rearL + lfeStage2 * surround.lfeGain
        }
        if let dynamics = config.dynamics {
          outL = dynamicsLeft.process(outL, dynamics, sampleRate: rate)
          if stereo { outR = dynamicsRight.process(outR, dynamics, sampleRate: rate) }
        }
        if let texture = config.texture {
          outL = textureLeft.process(outL, texture)
          if stereo { outR = textureRight.process(outR, texture) }
        }
        if let rotation {
          let (gl, gr) = rotation.gains(rotationPhase)
          outL *= gl
          outR *= gr
          rotationPhase = (rotationPhase + rotationStep).truncatingRemainder(dividingBy: 1)
        }
        first[index] = outL
        if stereo {
          if let second { second[frame] = outR } else { first[index + 1] = outR }
        }
        cursor = (cursor + 1) % capacity
        writtenFrames = min(writtenFrames + 1, capacity)
      }
    }

    private func convolve(_ input: Float, history: inout [Float], config: SpatialProfile) -> Float {
      var result = input * config.dry
      for i in config.taps.indices where offsets[i] <= writtenFrames {
        let past = cursor - offsets[i]
        result += history[past < 0 ? past + capacity : past] * config.taps[i].gain
      }
      history[cursor] = input
      return result
    }
  }
}

// MARK: - MTAudioProcessingTap C callbacks

private func eqTapInit(tap: MTAudioProcessingTap, clientInfo: UnsafeMutableRawPointer?, tapStorageOut: UnsafeMutablePointer<UnsafeMutableRawPointer?>) {
  let eq = Unmanaged<AudioEqualizer>.fromOpaque(clientInfo!).takeUnretainedValue()
  let ctx = AudioEqualizer.TapContext()
  ctx.owner = eq
  eq.registerTap(ctx)
  tapStorageOut.pointee = Unmanaged.passRetained(ctx).toOpaque()
}

private func eqTapFinalize(tap: MTAudioProcessingTap) {
  let storage = MTAudioProcessingTapGetStorage(tap)
  Unmanaged<AudioEqualizer.TapContext>.fromOpaque(storage).takeRetainedValue().unprepare()
}

private let eqInputCallback: AURenderCallback = { refcon, _, _, _, frames, buffers in
  let context = Unmanaged<AudioEqualizer.TapContext>.fromOpaque(refcon).takeUnretainedValue()
  guard let buffers, let input = context.eqInput, frames <= input.frameLength else { return kAudio_ParamError }
  let source = UnsafeMutableAudioBufferListPointer(input.mutableAudioBufferList)
  let target = UnsafeMutableAudioBufferListPointer(buffers)
  guard source.count == target.count else { return kAudio_ParamError }
  let bytes = Int(frames) * MemoryLayout<Float>.stride
  for index in source.indices {
    guard let data = source[index].mData else { return kAudio_ParamError }
    if let output = target[index].mData {
      guard target[index].mDataByteSize >= bytes else { return kAudio_ParamError }
      if output != data { output.copyMemory(from: data, byteCount: bytes) }
    } else {
      target[index].mData = data
    }
    target[index].mDataByteSize = UInt32(bytes)
  }
  return noErr
}

private func eqTapPrepare(tap: MTAudioProcessingTap, maxFrames: CMItemCount, processingFormat: UnsafePointer<AudioStreamBasicDescription>) {
  let storage = MTAudioProcessingTapGetStorage(tap)
  let ctx = Unmanaged<AudioEqualizer.TapContext>.fromOpaque(storage).takeUnretainedValue()
  ctx.prepare(processingFormat.pointee, maxFrames: maxFrames)
}

private func eqTapUnprepare(tap: MTAudioProcessingTap) {
  let ctx = Unmanaged<AudioEqualizer.TapContext>.fromOpaque(MTAudioProcessingTapGetStorage(tap)).takeUnretainedValue()
  ctx.unprepare()
}

private func eqTapProcess(tap: MTAudioProcessingTap, numberFrames: CMItemCount, flags: MTAudioProcessingTapFlags, bufferListInOut: UnsafeMutablePointer<AudioBufferList>, numberFramesOut: UnsafeMutablePointer<CMItemCount>, flagsOut: UnsafeMutablePointer<MTAudioProcessingTapFlags>) {
  var sourceFlags: MTAudioProcessingTapFlags = 0
  let status = MTAudioProcessingTapGetSourceAudio(tap, numberFrames, bufferListInOut, &sourceFlags, nil, numberFramesOut)
  guard status == noErr else { return }

  let storage = MTAudioProcessingTapGetStorage(tap)
  let ctx = Unmanaged<AudioEqualizer.TapContext>.fromOpaque(storage).takeUnretainedValue()
  flagsOut.pointee = sourceFlags
  ctx.process(bufferListInOut, frames: Int(numberFramesOut.pointee),
              startOfStream: (flags | sourceFlags) & kMTAudioProcessingTapFlag_StartOfStream != 0)
}
