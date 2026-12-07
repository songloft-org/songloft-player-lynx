import AVFoundation
import CoreMedia
import Foundation

@main
struct PluginAudioEffectsSmoke {
  private static let sampleRate = 48_000

  @MainActor
  static func main() async throws {
    guard CommandLine.arguments.count == 2 else {
      fatalError("Pass a scratch directory for the generated WAV files")
    }
    let directory = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
    let eqTone = directory.appendingPathComponent("eq-tone.wav")
    let bassTone = directory.appendingPathComponent("bass-tone.wav")
    try writeTone(to: eqTone, frequency: 1_000, peak: 0.2)
    try writeTone(to: bassTone, frequency: 62, peak: 0.99)

    let equalizer = AudioEqualizer()
    let flat = try await peak(eqTone, through: equalizer)
    equalizer.setEnabled(true)
    equalizer.setBand(5, gain: 6)
    let boosted = try await peak(eqTone, through: equalizer)
    try require(abs(flat - 0.2) < 0.002 && (0.38...0.41).contains(boosted), "NBandEQ did not process the tap PCM")

    let combined = """
      {"gains":[6,5,4,2,0,0,0,0,0,0],"spatial":{"side":1.5,"dry":0.13,"taps":[{"milliseconds":11,"gain":0.015}]}}
      """
    try require(equalizer.setPluginAudioEffects(combined, available: 7), "Combined profile was rejected")
    let processed = try await peak(bassTone, through: equalizer)
    try require((0.15..<1.0).contains(processed), "Combined output was dry or overloaded")
    // 8 Hz is outside the production range (0.05-2 Hz) and the profile would
    // be rejected before the tap ever ran. Use 1 Hz and assert the actual
    // channel swap at a quarter and three quarters of the period.
    let rejected = """
      {"gains":null,"spatial":{"side":1.0,"dry":1.0,"taps":[],"rotation":{"rateHz":8.0,"depth":1.0}}}
      """
    try require(!equalizer.setPluginAudioEffects(rejected, available: 23), "8 Hz rotation must be rejected")
    let rotating = """
      {"gains":null,"spatial":{"side":1.0,"dry":1.0,"taps":[],"rotation":{"rateHz":1.0,"depth":1.0}}}
      """
    try require(equalizer.setPluginAudioEffects(rotating, available: 23), "Rotation profile was rejected")
    // The capability snapshot can go stale when the output switches to mono.
    try require(!equalizer.setPluginAudioEffects(rotating, available: 7),
                "Rotation must be rejected when the current tap lost stereo")
    let rotated = try await channelPeaks(bassTone, through: equalizer)
    try require(rotated.quarterRight > rotated.quarterLeft * 1.3 &&
                rotated.threeQuarterLeft > rotated.threeQuarterRight * 1.3,
                "Rotation did not swap the dominant channel over one period")

    let full = """
      {"gains":null,"spatial":{"side":1.0,"dry":0.22,"taps":[],
       "dynamics":{"thresholdDb":-18.0,"ratio":4.0,"attackMs":10.0,"releaseMs":160.0,"makeupDb":2.0},
       "texture":{"drive":1.5,"mix":0.3,"noise":0.01},
       "surround":{"delayMs":23.0,"rearGain":0.32,"lfeGain":0.18}}}
      """
    try require(equalizer.setPluginAudioEffects(full, available: 255), "Full DSP profile was rejected")
    let fullDsp = try await peak(bassTone, through: equalizer)
    try require(fullDsp > 0 && fullDsp < 1.2, "Full DSP output was silent or overloaded")

    // Texture must be bounded on silence. Vinyl/tape add a zero-mean tint;
    // tube only soft-saturates and stays silent when its input is silent.
    let silenceURL = FileManager.default.temporaryDirectory
      .appendingPathComponent("plugin-audio-silence-\(UUID().uuidString).caf")
    defer { try? FileManager.default.removeItem(at: silenceURL) }
    try writeSilence(to: silenceURL)
    let vinyl = """
      {"gains":null,"spatial":{"side":1.0,"dry":1.0,"taps":[],
       "texture":{"drive":1.1,"mix":0.18,"noise":0.012}}}
      """
    try require(equalizer.setPluginAudioEffects(vinyl, available: 255), "Vinyl profile was rejected")
    let vinylPeak = try await peak(silenceURL, through: equalizer)
    try require(vinylPeak > 0 && vinylPeak < 0.05, "Vinyl noise must stay bounded on silence, got \(vinylPeak)")
    let tube = """
      {"gains":null,"spatial":{"side":1.0,"dry":1.0,"taps":[],
       "texture":{"drive":2.2,"mix":0.45,"noise":0}}}
      """
    try require(equalizer.setPluginAudioEffects(tube, available: 255), "Tube profile was rejected")
    let tubePeak = try await peak(silenceURL, through: equalizer)
    try require(tubePeak < 0.0001, "Tube must not invent noise on silence, got \(tubePeak)")

    // Low-amplitude input keeps the tint audible without saturating.
    let quietURL = FileManager.default.temporaryDirectory
      .appendingPathComponent("plugin-audio-quiet-\(UUID().uuidString).caf")
    defer { try? FileManager.default.removeItem(at: quietURL) }
    try writeTone(to: quietURL, frequency: 1_000, peak: 0.01)
    let quietPeak = try await peak(quietURL, through: equalizer)
    try require(quietPeak > 0 && quietPeak < 0.2, "Low-level tube input must stay bounded, got \(quietPeak)")

    try require(equalizer.setPluginAudioEffects("", available: 0), "Clear failed after the tap was released")
    let restored = try await peak(eqTone, through: equalizer)
    try require(abs(restored - boosted) < 0.002, "Clear did not restore user EQ")
    print("AVAudioMix peak amplitudes. Flat:", flat, "EQ:", boosted, "combined:", processed,
          "rotated:", rotated, "full:", fullDsp, "restored:", restored)
  }

  private static func writeSilence(to url: URL) throws {
    let format = AVAudioFormat(commonFormat: .pcmFormatFloat32, sampleRate: Double(sampleRate),
                               channels: 2, interleaved: true)!
    let pcm = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(sampleRate))!
    pcm.frameLength = AVAudioFrameCount(sampleRate)
    pcm.floatChannelData!.pointee.update(repeating: 0, count: 2 * sampleRate)
    let file = try AVAudioFile(forWriting: url, settings: format.settings,
                              commonFormat: .pcmFormatFloat32, interleaved: true)
    try file.write(from: pcm)
  }

  private static func writeTone(to url: URL, frequency: Double, peak: Float) throws {
    let format = AVAudioFormat(commonFormat: .pcmFormatFloat32, sampleRate: Double(sampleRate),
                               channels: 2, interleaved: true)!
    let pcm = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(sampleRate))!
    pcm.frameLength = AVAudioFrameCount(sampleRate)
    let samples = pcm.floatChannelData!
    for frame in 0..<sampleRate {
      let value = peak * Float(sin(2 * Double.pi * frequency * Double(frame) / Double(sampleRate)))
      samples[0][2 * frame] = value
      samples[0][2 * frame + 1] = -value
    }
    let file = try AVAudioFile(forWriting: url, settings: format.settings,
                              commonFormat: .pcmFormatFloat32, interleaved: true)
    try file.write(from: pcm)
  }

  @MainActor
  private static func peak(_ url: URL, through equalizer: AudioEqualizer) async throws -> Float {
    let asset = AVURLAsset(url: url)
    let tracks = try await asset.loadTracks(withMediaType: .audio)
    guard let track = tracks.first, let mix = equalizer.buildAudioMix(for: track) else {
      throw SmokeError("Could not create the AVAudioMix tap")
    }
    let reader = try AVAssetReader(asset: asset)
    let output = AVAssetReaderAudioMixOutput(audioTracks: [track], audioSettings: [
      AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 32,
      AVLinearPCMIsFloatKey: true, AVLinearPCMIsNonInterleaved: false,
      AVSampleRateKey: sampleRate, AVNumberOfChannelsKey: 2,
    ])
    output.audioMix = mix
    reader.add(output)
    try require(reader.startReading(), "AVAssetReader could not start")
    var peak: Float = 0
    var samples = 0
    while let buffer = output.copyNextSampleBuffer(), let block = CMSampleBufferGetDataBuffer(buffer) {
      var bytes: UnsafeMutablePointer<Int8>?
      var length = 0
      let status = CMBlockBufferGetDataPointer(block, atOffset: 0, lengthAtOffsetOut: nil,
                                                totalLengthOut: &length, dataPointerOut: &bytes)
      let sampleSize = MemoryLayout<Float>.stride
      guard status == noErr, let bytes, length % sampleSize == 0 else {
        throw SmokeError("Could not read interleaved float PCM")
      }
      let floats = UnsafeRawPointer(bytes).assumingMemoryBound(to: Float.self)
      let count = length / sampleSize
      for index in 0..<count { peak = max(peak, abs(floats[index])) }
      samples += count
    }
    try require(reader.status == .completed && samples == 2 * sampleRate, "PCM sample count changed")
    return peak
  }

  private static func channelPeaks(_ url: URL, through equalizer: AudioEqualizer) async throws ->
      (quarterLeft: Float, quarterRight: Float, threeQuarterLeft: Float, threeQuarterRight: Float) {
    let asset = AVURLAsset(url: url)
    let tracks = try await asset.loadTracks(withMediaType: .audio)
    guard let track = tracks.first, let mix = equalizer.buildAudioMix(for: track) else {
      throw SmokeError("Could not create the AVAudioMix tap")
    }
    let reader = try AVAssetReader(asset: asset)
    let output = AVAssetReaderAudioMixOutput(audioTracks: [track], audioSettings: [
      AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 32,
      AVLinearPCMIsFloatKey: true, AVLinearPCMIsNonInterleaved: false,
      AVSampleRateKey: sampleRate, AVNumberOfChannelsKey: 2,
    ])
    output.audioMix = mix
    reader.add(output)
    try require(reader.startReading(), "AVAssetReader could not start")
    var leftQ: Float = 0, rightQ: Float = 0, left3Q: Float = 0, right3Q: Float = 0
    var frames = 0
    let sampleSize = MemoryLayout<Float>.stride
    while let buffer = output.copyNextSampleBuffer(), let block = CMSampleBufferGetDataBuffer(buffer) {
      var bytes: UnsafeMutablePointer<Int8>?
      var length = 0
      let status = CMBlockBufferGetDataPointer(block, atOffset: 0, lengthAtOffsetOut: nil,
                                                totalLengthOut: &length, dataPointerOut: &bytes)
      guard status == noErr, let bytes, length % sampleSize == 0 else {
        throw SmokeError("Could not read interleaved float PCM")
      }
      let floats = UnsafeRawPointer(bytes).assumingMemoryBound(to: Float.self)
      let count = length / sampleSize / 2
      for frame in 0..<count {
        // Equal-power rotation: right peaks near 0.25 s, left near 0.75 s.
        let window = frames + frame
        let l = abs(floats[2 * frame])
        let r = abs(floats[2 * frame + 1])
        if (11_000..<13_000).contains(window) { leftQ = max(leftQ, l); rightQ = max(rightQ, r) }
        if (35_000..<37_000).contains(window) { left3Q = max(left3Q, l); right3Q = max(right3Q, r) }
      }
      frames += count
    }
    return (leftQ, rightQ, left3Q, right3Q)
  }

  private static func require(_ condition: Bool, _ message: String) throws {
    if !condition { throw SmokeError(message) }
  }

  private struct SmokeError: Error, CustomStringConvertible {
    let description: String
    init(_ description: String) { self.description = description }
  }
}
