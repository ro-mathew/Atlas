import AVFoundation
import Foundation
enum AudioIO {
    /// Build downstream first using the negotiated route format rather than effect defaults.
    static func connectPlayback(engine: AVAudioEngine, player: AVAudioPlayerNode,
                                pitch: AVAudioUnitTimePitch, format: AVAudioFormat) throws {
        let mixer = engine.mainMixerNode
        guard format.sampleRate > 0, format.channelCount > 0 else { throw FullDuplexAudioError.invalidDeviceFormat }
        engine.attach(pitch)
        engine.attach(player)
        if !engine.isInManualRenderingMode {
            engine.connect(mixer, to: engine.outputNode,
                           format: format)
        }
        engine.connect(pitch, to: mixer, format: format)
        engine.connect(player, to: pitch, format: format)
        guard playbackConnected(engine: engine, player: player, pitch: pitch) else {
            throw FullDuplexAudioError.invalidConfiguration("the playback player is disconnected from the output route")
        }
    }

    static func playbackConnected(engine: AVAudioEngine, player: AVAudioPlayerNode, pitch: AVAudioUnitTimePitch) -> Bool {
        engine.outputConnectionPoints(for: player, outputBus: 0).contains { $0.node === pitch }
            && engine.outputConnectionPoints(for: pitch, outputBus: 0).contains { $0.node === engine.mainMixerNode }
            && (engine.isInManualRenderingMode || engine.outputConnectionPoints(for: engine.mainMixerNode, outputBus: 0).contains { $0.node === engine.outputNode })
    }

    static func enableVoiceProcessingIfRequested(
        _ enabled: Bool,
        setEnabled: (Bool) throws -> Void
    ) throws {
        guard enabled else { return }
        try setEnabled(true)
    }

    static func resampleMicrophoneBuffer(
        _ inputBuffer: AVAudioPCMBuffer,
        with converter: AVAudioConverter,
        to targetFormat: AVAudioFormat
    ) -> [Float]? {
        let ratio = targetFormat.sampleRate / inputBuffer.format.sampleRate
        let capacity = AVAudioFrameCount(
            (Double(inputBuffer.frameLength) * ratio).rounded(.up) + 16)
        guard capacity > 0,
              let outputBuffer = AVAudioPCMBuffer(
                pcmFormat: targetFormat, frameCapacity: capacity)
        else { return nil }

        var conversionError: NSError?
        var consumed = false
        converter.convert(to: outputBuffer, error: &conversionError) { _, status in
            if consumed {
                status.pointee = .noDataNow
                return nil
            }
            consumed = true
            status.pointee = .haveData
            return inputBuffer
        }
        guard conversionError == nil else { return nil }

        let count = Int(outputBuffer.frameLength)
        guard count > 0, let data = outputBuffer.floatChannelData else { return [] }
        return Array(UnsafeBufferPointer(start: data[0], count: count))
    }
}
