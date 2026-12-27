import Foundation
import AVFoundation

// One Butterworth section. Use separate state for recognition and for offline measurement.
struct VoiceFilter {
    let b0,b1,b2,a1,a2:Double
    private var z1=0.0, z2=0.0

    init(sampleRate:Double,cutoff:Double,highPass:Bool,q:Double=0.70710678) {
        let k=tan(Double.pi*cutoff/sampleRate)
        let norm=1/(1+k/q+k*k)
        b0=(highPass ? 1:k*k)*norm
        b1=(highPass ? -2:2)*b0
        b2=b0
        a1=2*(k*k-1)*norm
        a2=(1-k/q+k*k)*norm
    }
    @inline(__always) mutating func sample(_ x:Double) -> Double {
        let y=b0*x+z1
        z1=b1*x-a1*y+z2
        z2=b2*x-a2*y
        return y
    }
}

// No assumptions about silence at the start. The quiet windows may contain breathing or soft speech.
struct RecordingCheck {
    let peak, quiet, speech, lowRatio:Double
    let clipped:Bool
    var gap:Double { speech-quiet }

    var note:String {
        if clipped || peak > -0.6 { return "峰值过高，降低输入或稍离远" }
        if speech < -55 { return "收音偏弱，检查输入设备" }
        if peak < -20 && speech < -33 { return "说话偏轻，请靠近麦克风" }
        if gap >= 7 && lowRatio>0.58 && quiet > -57 { return "低频较多，远离风口和震动" }
        if gap < 9 && quiet > -47 { return "声音起伏小，检查环境声" }
        if peak < -18 { return "电平偏低，靠近麦克风试试" }
        return "原声峰值正常"
    }
    var detail:String {
        let stats=String(format:"原声峰值  %.1f dBFS\n较响片段  %.1f dBFS\n较静片段  %.1f dBFS\n较静片段低频能量占比  %.0f%%",peak,speech,quiet,100*lowRatio)
        return stats+"\n\n\(note)。\n\n每 50 毫秒测一次，取第 90 和第 10 百分位的平均电平。低频按最静约 15% 的片段估算 100 Hz 以下能量。停顿可能包含呼吸和轻声，这些数值不能当作环境噪声的精确测量。"
    }
    static func analyze(_ url:URL) throws -> RecordingCheck {
        let file=try AVAudioFile(forReading:url)
        let rate=file.processingFormat.sampleRate
        guard file.length>0,rate>=8000,let buf=AVAudioPCMBuffer(pcmFormat:file.processingFormat,frameCapacity:8192) else {
            throw StudioIssue("这段录音太短，无法检查收音。")
        }
        var l1=VoiceFilter(sampleRate:rate,cutoff:100,highPass:false,q:0.5411961)
        var l2=VoiceFilter(sampleRate:rate,cutoff:100,highPass:false,q:1.306563)
        var chunks=[(energy:Double,bass:Double)]()
        let frames=Int(rate/20)
        var loudest=0.0, count=0, e=0.0, b=0.0, clipped=false
        // Check up to the first minute even for long takes.
        while file.framePosition < min(file.length,Int64(rate*60)) {
            try file.read(into:buf,frameCount:8192)
            guard buf.frameLength>0 else { break }
            let samples=buf.floatChannelData![0]
            for i in 0..<Int(buf.frameLength) {
                let x=Double(samples[i])
                let low=l2.sample(l1.sample(x))
                loudest=max(loudest,abs(x))
                if abs(x) >= 0.99995 { clipped=true }
                e += x*x
                b += low*low
                count+=1
                if count==frames {
                    chunks.append((e/Double(count),b/Double(count)))
                    e=0; b=0; count=0
                }
            }
        }
        if chunks.isEmpty { throw StudioIssue("录音不足 50 毫秒。") }
        chunks.sort { $0.energy<$1.energy }
        let floor=chunks.prefix(max(1,chunks.count*15/100))
        let ratio=floor.reduce(0){ $0+$1.bass }/max(1e-14,floor.reduce(0){ $0+$1.energy })
        func level(_ p:Int) -> Double { 10*log10(max(1e-14,chunks[(chunks.count-1)*p/100].energy)) }
        return RecordingCheck(peak:20*log10(max(loudest,1e-7)),quiet:level(10),speech:level(90),lowRatio:min(ratio,1),clipped:clipped)
    }
}
