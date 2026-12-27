import Foundation
import AVFoundation

enum Stitch {
    private static let chunk = 8192
    private static func source(_ url: URL) throws -> AVAudioFile {
        let file = try AVAudioFile(forReading:url)
        guard file.length > 0, file.fileFormat.channelCount == 1, file.fileFormat.sampleRate == hz,
              file.fileFormat.streamDescription.pointee.mBitsPerChannel == 24
        else { throw StudioIssue("需要有效的 48 kHz、24 位单声道录音。") }
        return file
    }

    // Only shorten silence at the two ends. Never gate or remove pauses between words.
    private static func bounds(_ file: AVAudioFile, trim: Bool) throws -> Range<Int64> {
        let all = Int64(0)..<file.length
        guard trim else { return all }
        let block = AVAudioPCMBuffer(pcmFormat:file.processingFormat,frameCapacity:AVAudioFrameCount(chunk))!
        var first:Int64?, last:Int64 = 0, cursor:Int64 = 0
        while cursor < file.length {
            try file.read(into:block,frameCount:AVAudioFrameCount(min(Int64(chunk),file.length-cursor)))
            guard block.frameLength > 0 else { throw StudioIssue("录音不完整") }
            let samples = block.floatChannelData![0]
            for i in 0..<Int(block.frameLength) where abs(samples[i]) > 0.0032 {
                let pos = cursor + Int64(i)
                if first == nil { first = pos }
                last = pos
            }
            cursor += Int64(block.frameLength)
        }
        guard let start = first, last-start > 2400 else { return all }
        return max(0,start-5760)..<min(file.length,last+1+7200)
    }

    private static func copy(_ source:AVAudioFile, to dest:AVAudioFile, range:Range<Int64>, fade:Bool) throws {
        let buffer = AVAudioPCMBuffer(pcmFormat:source.processingFormat,frameCapacity:AVAudioFrameCount(chunk))!
        source.framePosition = range.lowerBound
        var offset = range.lowerBound
        while offset < range.upperBound {
            let remaining = range.upperBound - offset
            try source.read(into:buffer,frameCount:AVAudioFrameCount(min(Int64(chunk),remaining)))
            let read = Int(buffer.frameLength)
            guard read > 0 else { throw StudioIssue("音频文件提前结束") }
            if fade && (offset-range.lowerBound < 192 || remaining-Int64(read) < 192) {
                let p = buffer.floatChannelData![0]
                for i in 0..<read {
                    let edge = min(offset + Int64(i) - range.lowerBound, remaining - Int64(i) - 1)
                    if edge < 192 { p[i] *= Float(edge) / 192 }
                }
            }
            try dest.write(from:buffer)
            offset += Int64(read)
        }
    }

    private static func write(_ plan: ReadingPlan, _ output:Take, trim:Bool) throws -> Int64 {
        let raw = try AVAudioFile(forWriting:output.raw, settings:LocalAudio.recordingSettings)
        let mixed = try AVAudioFile(forWriting:output.joined, settings:LocalAudio.recordingSettings)
        let gapFrames:AVAudioFrameCount = 3840
        let gap = AVAudioPCMBuffer(pcmFormat:raw.processingFormat,frameCapacity:gapFrames)!
        gap.frameLength = gapFrames
        memset(gap.floatChannelData![0],0,Int(gapFrames)*MemoryLayout<Float>.size)
        var cursor:Int64 = 0
        var entries:[[String:Any]] = []
        for (i, part) in plan.parts.enumerated() {
            guard let url = part.selection else { throw StudioIssue("请先为第 \(i+1) 段选用一遍录音。") }
            let take = Take(dir:url.deletingLastPathComponent())
            do {
                guard try String(contentsOf:take.script,encoding:.utf8) == part.script.text else {
                    throw StudioIssue("所选录音与稿件不一致，请重新选择。")
                }
                let original = try source(take.raw)
                let selected = try source(url)
                guard original.length == selected.length else { throw StudioIssue("选中音轨和原声长度不一致。") }
                let range = try bounds(selected, trim:trim)
                if trim && i > 0 { try raw.write(from:gap); try mixed.write(from:gap); cursor += Int64(gapFrames) }
                try copy(original, to:raw, range:range, fade:trim)
                try copy(selected, to:mixed, range:range, fade:trim)
                let end = cursor + range.upperBound - range.lowerBound
                entries.append(["段号":i+1,"小标题":part.name,"文案":part.script.text,
                                "开始秒":Double(cursor)/hz,"结束秒":Double(end)/hz,
                                "原始起始帧":range.lowerBound,"原始结束帧不含":range.upperBound,
                                "录音目录":take.label,"音轨":url.lastPathComponent])
                cursor = end
            } catch {
                throw StudioIssue("第 \(i+1) 段「\(part.name)」无法拼接。\(error.localizedDescription)")
            }
        }
        let map:[String:Any] = ["分段项目":plan.folder.lastPathComponent, "收短首尾静音":trim,
                               "采样率":Int(hz), "总帧数":cursor, "段落":entries]
        let json = try JSONSerialization.data(withJSONObject:map,options:[.prettyPrinted,.sortedKeys])
        try json.write(to:output.dir.appendingPathComponent("分段时间轴.json"),options:.atomic)
        return cursor
    }

    static func export(_ plan: ReadingPlan, into root:URL, trim:Bool) throws -> Take {
        let staging = root.appendingPathComponent(".拼接-" + UUID().uuidString,isDirectory:true)
        try fm.createDirectory(at:staging,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
        defer { try? fm.removeItem(at:staging) }
        let temp = try Take.new(in:staging, text:Manuscript(title:"拼接 · " + plan.full.title,text:plan.full.text))
        let frames = try write(plan,temp,trim:trim)
        guard try source(temp.raw).length == frames, try source(temp.joined).length == frames
            else { throw StudioIssue("拼接时长校验失败。已保留所有分段。") }
        let final = root.appendingPathComponent(temp.label,isDirectory:true)
        try fm.moveItem(at:temp.dir,to:final)
        return Take(dir:final)
    }
}
