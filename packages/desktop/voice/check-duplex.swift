// Opt-in live route check: all microphone samples are discarded; no recognition, files or provider calls.
import Foundation

@main
struct CheckDuplex {
    static func main() throws {
        let audio = FullDuplexAudioIO(configuration: .init(outputSampleRate: 24000, playbackPrebufferFrames: 1))
        defer { audio.stop() }
        try audio.start { _ in }
        audio.beginPlayback()
        audio.schedulePlayback([Float](repeating: 0, count: 24000))
        audio.finishPlayback()
        RunLoop.current.run(until: Date().addingTimeInterval(0.15))
        audio.pausePlayback()
        RunLoop.current.run(until: Date().addingTimeInterval(0.3))
        audio.resumePlayback()
        RunLoop.current.run(until: Date().addingTimeInterval(1.4))
        let stats = audio.statistics()
        guard audio.state == .running, stats.capturedSamples > 0, stats.completedBuffers > 0,
              stats.scheduledBuffers == stats.completedBuffers else {
            throw FullDuplexAudioError.invalidConfiguration("live capture or playback did not complete")
        }
        print("Live duplex route passed: capture frames flowed; silent playback, pause and resume completed.")
    }
}
