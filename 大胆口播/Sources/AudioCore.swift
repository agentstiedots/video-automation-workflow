import Foundation
import AVFoundation
import CoreAudio

let fm = FileManager.default
let hz = 48_000.0

struct StudioIssue: LocalizedError {
    let reason: String
    init(_ reason: String) { self.reason = reason }
    var errorDescription: String? { reason }
}

func clockString(_ seconds: Double) -> String {
    let t = max(0, Int(seconds))
    return String(format: "%02d:%02d", t / 60, t % 60)
}

func inputName() -> String {
    var dev = AudioDeviceID(kAudioObjectUnknown)
    var size = UInt32(MemoryLayout<AudioDeviceID>.size)
    var addr = AudioObjectPropertyAddress(mSelector: kAudioHardwarePropertyDefaultInputDevice,
                                           mScope: kAudioObjectPropertyScopeGlobal,
                                           mElement: kAudioObjectPropertyElementMain)
    let system = AudioObjectID(kAudioObjectSystemObject)
    guard AudioObjectGetPropertyData(system, &addr, 0, nil, &size, &dev) == noErr,
          dev != kAudioObjectUnknown else { return "系统默认输入" }
    var name: Unmanaged<CFString>?
    size = UInt32(MemoryLayout.size(ofValue: name))
    addr.mSelector = kAudioObjectPropertyName
    guard AudioObjectGetPropertyData(dev, &addr, 0, nil, &size, &name) == noErr,
          let found = name else { return "系统默认输入" }
    return found.takeRetainedValue() as String
}

struct Manuscript {
    let title: String
    let text: String
    var count: Int { text.unicodeScalars.reduce(0) { $0 + (CharacterSet.alphanumerics.contains($1) ? 1 : 0) } }

    init(title: String, text: String) {
        self.title = title
        self.text = text
    }

    init(at url: URL) throws {
        let size = try url.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0
        guard size < 500_000 else { throw StudioIssue("文稿太大，请选取 500 KB 以内的纯文本。") }
        let body = try String(contentsOf: url, encoding: .utf8)
            .replacingOccurrences(of: "\r\n", with: "\n")
            .replacingOccurrences(of: "\r", with: "\n")
            .trimmingCharacters(in: .whitespacesAndNewlines)
        guard !body.isEmpty else { throw StudioIssue("这篇文稿里没有文字。") }
        title = url.deletingPathExtension().lastPathComponent
        text = body
    }
}

struct SoundStyle: Equatable {
    static let colors = ["关闭", "清晰", "温润", "口播"]
    static let noise = ["关闭", "轻度", "加强"]
    let color: Int
    let clean: Int
    var active: Bool { color != 0 || clean != 0 }
    var fileName: String {
        let label = color == 0 ? "原音色" : SoundStyle.colors[color]
        let denoise = clean == 0 ? "无降噪" : SoundStyle.noise[clean] + "降噪"
        return "人声-\(label)-\(denoise).wav"
    }

    var isNarration: Bool { color == 3 }
    func filter(frames: Int64, gain: Double? = nil, meterOnly: Bool = false) -> String {
        var chain: [String] = []
        if isNarration { chain += ["highpass=f=92","highpass=f=80"] }
        else if color != 0 { chain.append("highpass=f=68") }
        if clean != 0 {
            // At 48 kHz, afftdn delays an impulse by 1,200 samples. Flush the tail before trimming.
            let light = isNarration ? "nr=8:nf=-48:tn=1:gs=6" : "nr=6:nf=-52:tn=1:gs=5"
            let settings = clean == 1 ? light : "nr=12:nf=-46:tn=1:gs=7"
            chain += ["apad=pad_len=2400", "afftdn=" + settings, "atrim=start_sample=1200:end_sample=\(frames+1200)", "asetpts=PTS-STARTPTS"]
        }
        if color == 1 {
            chain += ["equalizer=f=250:t=q:w=1.1:g=-1.4", "equalizer=f=3200:t=q:w=0.9:g=1.8"]
        } else if color == 2 {
            chain += ["equalizer=f=160:t=q:w=1.0:g=1.4", "equalizer=f=420:t=q:w=1.1:g=-1.2", "equalizer=f=6500:t=q:w=1.2:g=-0.8"]
        }
        if isNarration {
            if clean > 0 { chain.append("agate=threshold=0.0045:range=0.28:ratio=1.8:attack=4:release=145:knee=3") }
            chain += ["equalizer=f=380:t=q:w=1:g=-1.2", "equalizer=f=2800:t=q:w=0.85:g=1.7",
                      "acompressor=threshold=0.023:ratio=3:attack=2.8:release=155:knee=2.5:detection=rms"]
            if meterOnly { return chain.joined(separator:",") }
            if let db=gain { chain.append("volume=\(db)dB") }
        } else if color != 0 {
            chain.append("acompressor=threshold=0.12:ratio=1.9:attack=15:release=160:makeup=1.35:knee=2.5:detection=rms")
        }
        let limiter=isNarration ? "alimiter=limit=0.79:attack=5:release=70:level=0:latency=1" : "alimiter=limit=0.87:attack=5:release=60:level=0:latency=1"
        chain += [limiter, "apad=whole_len=\(frames)", "atrim=end_sample=\(frames)"]
        return chain.joined(separator: ",")
    }
}

struct Take {
    let dir: URL
    var raw: URL { dir.appendingPathComponent("原声.wav") }
    var joined: URL { dir.appendingPathComponent("拼接配音.wav") }
    var isJoined: Bool { fm.fileExists(atPath: joined.path) }
    var label: String { dir.lastPathComponent }
    var script: URL { dir.appendingPathComponent("逐字稿.txt") }
    func track(_ style: SoundStyle) -> URL { style.active ? dir.appendingPathComponent(style.fileName) : raw }
    static func new(in root: URL, text: Manuscript) throws -> Take {
        try fm.createDirectory(at: root, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_US_POSIX")
        format.dateFormat = "yyyy-MM-dd HH.mm.ss"
        let label = String(text.title.prefix(26)).replacingOccurrences(of:"/",with:"／").replacingOccurrences(of:"\0",with:"")
        let prefix = format.string(from: Date()) + " " + label
        let dir = root.appendingPathComponent(prefix + " " + UUID().uuidString.prefix(6), isDirectory: true)
        try fm.createDirectory(at: dir, withIntermediateDirectories: false, attributes: [.posixPermissions: 0o700])
        let take = Take(dir: dir)
        try text.text.write(to: take.script, atomically: true, encoding: .utf8)
        return take
    }

    static func all(in root: URL) -> [Take] {
        let dirs = (try? fm.contentsOfDirectory(at: root, includingPropertiesForKeys: nil, options: .skipsHiddenFiles)) ?? []
        return dirs.map(Take.init).filter { fm.fileExists(atPath: $0.raw.path) }.sorted { $0.label > $1.label }
    }

    static func selected(in root: URL) -> URL? {
        guard let data = try? Data(contentsOf: root.appendingPathComponent("已选配音.json")),
              let choice = try? JSONDecoder().decode([String:String].self, from: data),
              let name = choice["录音目录"], let file = choice["使用音轨"],
              !name.contains("/"), !file.contains("/"), !["", ".", ".."].contains(name),
              file.hasSuffix(".wav") else { return nil }
        let dir = root.appendingPathComponent(name, isDirectory: true)
        let track = dir.appendingPathComponent(file)
        guard fm.fileExists(atPath: track.path), fm.fileExists(atPath: Take(dir: dir).raw.path) else { return nil }
        return track
    }

    func select(_ track: URL, root: URL) throws {
        guard track.deletingLastPathComponent().standardizedFileURL.path == dir.standardizedFileURL.path,
              try AVAudioFile(forReading: track).length > 0 else { throw StudioIssue("无法读取这条录音。") }
        let object = ["录音目录": label, "使用音轨": track.lastPathComponent, "逐字稿": script.lastPathComponent,
                      "选用时间": ISO8601DateFormatter().string(from: Date())]
        let data = try JSONSerialization.data(withJSONObject: object, options: [.prettyPrinted,.sortedKeys])
        try data.write(to: root.appendingPathComponent("已选配音.json"), options: .atomic)
    }
}

enum LocalAudio {
    static let executable = ["/opt/homebrew/bin/ffmpeg", "/usr/local/bin/ffmpeg"].first { fm.isExecutableFile(atPath: $0) }
    static let recordingSettings: [String: Any] = [
        AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: hz, AVNumberOfChannelsKey: 1,
        AVLinearPCMBitDepthKey: 24, AVLinearPCMIsBigEndianKey: false,
        AVLinearPCMIsFloatKey: false, AVLinearPCMIsNonInterleaved: false
    ]

    private static func validOutput(_ url: URL, frames: Int64) -> Bool {
        guard let file = try? AVAudioFile(forReading: url) else { return false }
        let format = file.fileFormat.streamDescription.pointee
        return file.length == frames && format.mSampleRate == hz && format.mChannelsPerFrame == 1 &&
            format.mFormatID == kAudioFormatLinearPCM && format.mBitsPerChannel == 24
    }

    // Measure after the EQ and compressor, then apply a single gain for the entire take.
    // Avoid dynamic normalization changing the envelope, length or alignment at segment boundaries.
    static func narrationGain(lufs:Double) -> Double {
        guard lufs.isFinite, lufs > -51 else { return 0 }
        return min(24,max(-18,-18-lufs))
    }
    private static func measureGain(_ path:String,_ url:URL,_ filters:String) throws -> Double {
        let read=Pipe(), job=Process()
        job.executableURL=URL(fileURLWithPath:path)
        job.arguments=["-nostdin","-hide_banner","-nostats","-threads","1","-filter_threads","1",
                       "-i",url.path,"-af",filters+",loudnorm=I=-18:TP=-2:LRA=10:print_format=json","-f","null","-"]
        job.standardError=read
        job.standardOutput=FileHandle.nullDevice
        try job.run()
        let output=String(decoding:read.fileHandleForReading.readDataToEndOfFile(),as:UTF8.self)
        job.waitUntilExit()
        guard job.terminationStatus == 0, let left=output.lastIndex(of:"{"),
              let right=output[left...].firstIndex(of:"}"),
              let json=try? JSONSerialization.jsonObject(with:Data(output[left...right].utf8)) as? [String:Any],
              let i=json["input_i"] as? String, let db=Double(i) else {
            throw StudioIssue("无法测量这段音频的响度。请切回原声或其他音色。")
        }
        return narrationGain(lufs:db)
    }

    static func process(_ take: Take, style: SoundStyle) throws -> URL {
        let src = try AVAudioFile(forReading: take.raw)
        guard src.length > 0, src.fileFormat.sampleRate == hz, src.fileFormat.channelCount == 1
            else { throw StudioIssue("需要有声音数据的 48 kHz 单声道原声。") }
        if !style.active { return take.raw }
        let end = take.track(style)
        if fm.fileExists(atPath: end.path) {
            guard validOutput(end, frames: src.length) else {
                throw StudioIssue("已有的处理版不完整，原声仍在。请先移走不完整文件再处理。")
            }
            return end
        }
        guard let path = executable else { throw StudioIssue("找不到 FFmpeg。已保存原声，可直接播放。") }
        let gain = style.isNarration ? try measureGain(path,take.raw,style.filter(frames:src.length,meterOnly:true)) : nil
        let tmp = take.dir.appendingPathComponent(".\(UUID().uuidString).wav")
        defer { try? fm.removeItem(at: tmp) }
        let job = Process()
        job.executableURL = URL(fileURLWithPath: path)
        job.arguments = ["-nostdin","-v","error","-n","-threads","1","-filter_threads","1",
                         "-i",take.raw.path,"-map_metadata","-1","-af",style.filter(frames: src.length,gain:gain),
                         "-ar","48000","-ac","1","-c:a","pcm_s24le",tmp.path]
        job.standardError = FileHandle.nullDevice
        job.standardOutput = FileHandle.nullDevice
        try job.run()
        job.waitUntilExit()
        guard job.terminationStatus == 0, validOutput(tmp, frames: src.length)
          else { throw StudioIssue("处理没有完成。原声已保留，请检查空间或改用其他设置。") }
        try fm.moveItem(at: tmp, to: end)
        return end
    }
}
