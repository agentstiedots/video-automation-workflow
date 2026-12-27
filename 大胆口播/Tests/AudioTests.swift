import Foundation
import AVFoundation

@main
struct AudioTests {
    static let samples = 239_377
    static let hit = 24_001
    static func makeSignal(_ url: URL) throws {
        // Same PCM settings as capture, with deterministic low-level noise, a tone and a sync click.
        let out = try AVAudioFile(forWriting: url, settings: LocalAudio.recordingSettings)
        let buffer = AVAudioPCMBuffer(pcmFormat: out.processingFormat, frameCapacity: AVAudioFrameCount(samples))!
        buffer.frameLength = buffer.frameCapacity
        let data = buffer.floatChannelData![0]
        var seed: UInt32 = 57
        for i in 0..<samples {
            seed = 1_664_525 &* seed &+ 1_013_904_223
            let noise = (Float(seed) / Float(UInt32.max) - 0.5) * 0.004
            data[i] = noise + (i > 48_000 && i < 192_000 ? 0.18 * sin(Float(i) * 0.03141593) : 0)
        }
        data[hit] = 0.68
        data[samples - 301] = 0.5
        try out.write(from: buffer)
    }
    static func checkSignal(_ file: AVAudioFile) throws -> Float {
        let buffer = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(file.length))!
        try file.read(into: buffer)
        precondition(buffer.frameLength == samples)
        let data = buffer.floatChannelData![0]
        func peak(_ range: Range<Int>) -> Int {
            range.max { abs(data[$0]) < abs(data[$1]) }!
        }
        precondition(peak(0..<48_000) == hit && peak(200_000..<samples) == samples-301)
        var power: Float = 0
        for i in 205_000..<235_000 { power += data[i] * data[i] }
        return 10 * log10(power / 30_000)
    }
    static func main() throws {
        let root = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
        let text = try Manuscript(at: URL(fileURLWithPath: "稿件/人人开发之后.txt"))
        let a = try Take.new(in: root, text: text)
        let b = try Take.new(in: root, text: text)
        precondition(a.dir != b.dir)
        let fixture = root.appendingPathComponent("测试信号.wav")
        try makeSignal(fixture)
        try fm.copyItem(at: fixture, to: a.raw)
        let original = try Data(contentsOf: a.raw)
        let length = try AVAudioFile(forReading: a.raw).length
        var baseline: Float = 0
        for i in SoundStyle.colors.indices {
            for j in SoundStyle.noise.indices {
                let style = SoundStyle(color: i, clean: j)
                let url = try LocalAudio.process(a, style: style)
                let again = try LocalAudio.process(a, style: style)
                let file = try AVAudioFile(forReading: url)
                precondition(file.length == length && url == again)
                precondition(file.fileFormat.streamDescription.pointee.mBitsPerChannel == 24)
                let db = try checkSignal(file)
                if i == 0 && j == 0 { baseline = db }
                if i == 0 && j > 0 { precondition(db < baseline) }
                print(i, j, file.length, url.lastPathComponent, String(format: "%.1f dBFS", db))
            }
        }
        let after = try Data(contentsOf: a.raw)
        precondition(after == original && Take.all(in: root).count == 1)
        let pick = a.track(SoundStyle(color: 1,clean: 1))
        try a.select(pick, root: root)
        let json = try Data(contentsOf: root.appendingPathComponent("已选配音.json"))
        let obj = try JSONSerialization.jsonObject(with: json) as! [String:String]
        precondition(obj["使用音轨"] == pick.lastPathComponent)
        let saved = try String(contentsOf: a.script, encoding: .utf8)
        precondition(saved == text.text)
        try fm.copyItem(at: fixture, to: b.raw)
        let style = SoundStyle(color: 1,clean: 1)
        let damaged = b.track(style)
        let bytes = Data([0,1,2,3])
        try bytes.write(to: damaged)
        do {
            _ = try LocalAudio.process(b, style: style)
            preconditionFailure("The broken processed track was accepted")
        } catch is StudioIssue {}
        let existing = try Data(contentsOf: damaged)
        let preserved = try Data(contentsOf: b.raw)
        precondition(preserved == original && existing == bytes)
        precondition(LocalAudio.narrationGain(lufs:-60)==0)
        precondition(LocalAudio.narrationGain(lufs:-50)==24)
        precondition(LocalAudio.narrationGain(lufs:-20)==2)
        precondition(LocalAudio.narrationGain(lufs:Double.nan)==0)
        let silent=try Take.new(in:root,text:text)
        do {
            let out=try AVAudioFile(forWriting:silent.raw,settings:LocalAudio.recordingSettings)
            let quiet=AVAudioPCMBuffer(pcmFormat:out.processingFormat,frameCapacity:48_000)!
            quiet.frameLength=quiet.frameCapacity
            memset(quiet.floatChannelData![0],0,48_000*MemoryLayout<Float>.size)
            try out.write(from:quiet)
        }
        let silentURL=try LocalAudio.process(silent,style:SoundStyle(color:3,clean:1))
        let floor=try RecordingCheck.analyze(silentURL)
        precondition(floor.peak < -100)
        func response(_ hz:Double) -> Double {
            var filter=VoiceFilter(sampleRate:48000,cutoff:95,highPass:true)
            var sum=0.0
            for i in 0..<48000 {
                let y=filter.sample(sin(Double(i)*2*Double.pi*hz/48000))
                sum+=y*y
            }
            return 10*log10(sum/24000)
        }
        let rumble=response(60), center=response(1000)
        precondition(rumble < -8 && abs(center)<0.01)
        print("PASS digital silence, recognition filter dB at 60 Hz and 1 kHz",rumble,center)
        let originalStats=try RecordingCheck.analyze(a.raw)
        precondition(!originalStats.clipped && originalStats.gap>20 && originalStats.peak < -1)
        precondition(SoundStyle.matching("人声-口播-轻度降噪.wav")==SoundStyle(color:3,clean:1))
        try SegmentTests.run(in:root.appendingPathComponent("SegmentTests"), script:text)
        print("PASS 12 styles, mic diagnostics, gain bounds, save, selection, safe failure and original preservation",a.label)
    }
}
