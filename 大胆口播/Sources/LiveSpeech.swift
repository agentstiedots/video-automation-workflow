import AVFoundation
import AudioToolbox
import Speech
import Accelerate

protocol RecordingSource: AnyObject {
    var url: URL { get }
    var delegate: AVAudioRecorderDelegate? { get set }
    var isRecording: Bool { get }
    var currentTime: TimeInterval { get }
    func updateMeters()
    func peakPower(forChannel channelNumber: Int) -> Float
    func averagePower(forChannel channelNumber: Int) -> Float
    func record() -> Bool
    func pause()
    func stop()
}
extension AVAudioRecorder: RecordingSource {}

// Core Audio converts the mic's native sample rate to our 24-bit mono WAV format.
// Use one input tap for both writing the recording and optional local dictation.
final class MicWriter {
    private var file: ExtAudioFileRef?
    private(set) var seconds = 0.0
    private(set) var peak:Float = -160
    private(set) var average:Float = -160
    private let input: AVAudioFormat
    init(url: URL, format: AVAudioFormat) throws {
        input = format
        guard input.channelCount > 0, input.sampleRate > 0, input.commonFormat == .pcmFormatFloat32 else {
            throw StudioIssue("输入设备格式不支持语音跟读。")
        }
        var wav = AudioStreamBasicDescription(mSampleRate:hz,mFormatID:kAudioFormatLinearPCM,
             mFormatFlags:kAudioFormatFlagIsSignedInteger | kAudioFormatFlagIsPacked,mBytesPerPacket:3,
             mFramesPerPacket:1,mBytesPerFrame:3,mChannelsPerFrame:1,mBitsPerChannel:24,mReserved:0)
        let result = ExtAudioFileCreateWithURL(url as CFURL,kAudioFileWAVEType,&wav,nil,0,&file)
        guard result == noErr, let ref=file else { throw StudioIssue("无法创建录音文件。") }
        var native = format.streamDescription.pointee
        let size = UInt32(MemoryLayout<AudioStreamBasicDescription>.size)
        guard ExtAudioFileSetProperty(ref,kExtAudioFileProperty_ClientDataFormat,size,&native) == noErr,
              ExtAudioFileWriteAsync(ref,0,nil) == noErr else {
            _ = close()
            throw StudioIssue("麦克风格式转换不可用。")
        }
    }
    func append(_ buffer:AVAudioPCMBuffer) -> Bool {
        guard let ref=file, buffer.format.isEqual(input), buffer.frameLength>0,
              ExtAudioFileWriteAsync(ref,buffer.frameLength,buffer.audioBufferList) == noErr else { return false }
        seconds += Double(buffer.frameLength)/input.sampleRate
        if let channel=buffer.floatChannelData?[0] {
            var p:Float = 0, rms:Float = 0
            vDSP_maxmgv(channel,buffer.stride,&p,vDSP_Length(buffer.frameLength))
            vDSP_rmsqv(channel,buffer.stride,&rms,vDSP_Length(buffer.frameLength))
            peak = 20 * log10(max(0.00000001,p))
            average = 20 * log10(max(0.00000001,rms))
        }
        return true
    }
    @discardableResult func close() -> Bool {
        guard let ref=file else { return true }
        file=nil
        return ExtAudioFileDispose(ref) == noErr
    }
    deinit { close() }
}

final class LocalDictation {
    private let recognizer:SFSpeechRecognizer
    private var task:SFSpeechRecognitionTask?
    private var generation = 0
    private var attempts = 0
    private var renewal:Timer?
    private let lock=NSLock()
    private var request:SFSpeechAudioBufferRecognitionRequest?
    private var lowCut:VoiceFilter?
    private var lowCutRate=0.0
    let report:(String) -> Void
    let state:(String) -> Void
    static func available() -> SFSpeechRecognizer? {
        guard let r = SFSpeechRecognizer(locale:Locale(identifier:"zh-CN")),
              r.supportsOnDeviceRecognition else { return nil }
        return r
    }
    init(_ recognizer:SFSpeechRecognizer, report:@escaping(String)->Void, state:@escaping(String)->Void) {
        self.recognizer=recognizer
        self.report=report
        self.state=state
    }
    func feed(_ pcm:AVAudioPCMBuffer) {
        lock.lock()
        defer { lock.unlock() }
        guard let active=request else { return }
        // Apply a low cut to the recognizer's copy only. Keep the WAV free of DSP.
        if pcm.format.channelCount==1, let input=pcm.floatChannelData?[0],
           let filtered=AVAudioPCMBuffer(pcmFormat:pcm.format,frameCapacity:pcm.frameLength) {
            if lowCut == nil || pcm.format.sampleRate != lowCutRate {
                lowCutRate=pcm.format.sampleRate
                lowCut=VoiceFilter(sampleRate:lowCutRate,cutoff:95,highPass:true)
            }
            filtered.frameLength=pcm.frameLength
            let dst=filtered.floatChannelData![0]
            var filter=lowCut!
            for i in 0..<Int(pcm.frameLength) { dst[i]=Float(filter.sample(Double(input[i]))) }
            lowCut=filter
            active.append(filtered)
        } else { active.append(pcm) }
    }
    func start() {
        stop()
        guard recognizer.supportsOnDeviceRecognition else {
            state("离线跟读不可用 · 请手动滑动")
            return
        }
        let id=generation
        let req = SFSpeechAudioBufferRecognitionRequest()
        req.requiresOnDeviceRecognition = true
        req.shouldReportPartialResults = true
        req.taskHint = .dictation
        recognizer.queue = .main
        req.contextualStrings = ["报工","出库单","低代码","记工","刘大胆","看板","软件工程","独立开发应用","工资表","治理能力"]
        lock.lock()
        request = req
        lock.unlock()
        state("正在听 · 可跳读或回读")
        task = recognizer.recognitionTask(with:req) { [weak self] result,error in
            let update = { [weak self] in
                guard let s=self, id==s.generation else { return }
                if let r=result, !r.bestTranscription.formattedString.isEmpty {
                    s.attempts=0
                    s.report(r.bestTranscription.formattedString)
                }
                if result?.isFinal == true || error != nil {
                    let noVoice = (error as NSError?)?.code == 1110
                    if error != nil && !noVoice { s.attempts += 1 }
                    s.stop()
                    if s.attempts >= 3 {
                        s.state("跟读不可用 · 录音继续，手动滑动")
                    } else {
                        s.schedule(error != nil && !noVoice ? 1.0 : 0.08)
                    }
                }
            }
            if Thread.isMainThread { update() } else { DispatchQueue.main.async(execute:update) }
        }
        // An on-device recognition task may end before a long recording. Never restart the file writer.
        schedule(48)
    }
    private func schedule(_ seconds:TimeInterval) {
        renewal?.invalidate()
        renewal=Timer.scheduledTimer(withTimeInterval:seconds,repeats:false){ [weak self] _ in self?.start() }
    }
    func stop() {
        generation += 1
        renewal?.invalidate()
        renewal=nil
        lock.lock()
        let old = request
        request=nil
        lowCut=nil
        lock.unlock()
        old?.endAudio()
        task?.cancel()
        task=nil
    }
}

final class FollowRecorder: RecordingSource {
    weak var delegate: AVAudioRecorderDelegate?
    let url:URL
    let listener:LocalDictation
    private let engine=AVAudioEngine()
    private let lock=NSLock()
    private var writer:MicWriter?
    private var active=false
    private var installed=false
    private var maxPeak:Float = -160
    private var level:Float = -160
    private var avg:Float = -160
    private var elapsed:TimeInterval = 0
    private(set) var failed=false
    var currentTime:TimeInterval { lock.lock(); defer { lock.unlock() }; return elapsed }
    var isRecording:Bool { lock.lock(); let on=active; lock.unlock(); return on && engine.isRunning }
    func updateMeters() {
        lock.lock()
        level=maxPeak
        avg=writer?.average ?? -160
        maxPeak = -160
        lock.unlock()
    }
    func peakPower(forChannel channelNumber: Int) -> Float { level }
    func averagePower(forChannel channelNumber: Int) -> Float { avg }

    init(url:URL, listener:LocalDictation) throws {
        self.url=url
        self.listener=listener
        #if STUDIO_CHECK
        throw StudioIssue("测试版不开麦")
        #else
        let node=engine.inputNode
        let format=node.outputFormat(forBus:0)
        writer=try MicWriter(url:url,format:format)
        // The engine may deliver a different block size depending on the device.
        node.installTap(onBus:0,bufferSize:512,format:nil){ [weak self] buffer,_ in
            self?.receive(buffer)
        }
        installed=true
        #endif
    }
    private func receive(_ pcm:AVAudioPCMBuffer) {
        lock.lock()
        guard active, let out=writer, pcm.frameLength > 0 else { lock.unlock(); return }
        if !out.append(pcm) {
            failed=true
            active=false
            lock.unlock()
            return
        }
        elapsed=out.seconds
        maxPeak=max(maxPeak,out.peak)
        lock.unlock()
        listener.feed(pcm)
    }
    func record() -> Bool {
        guard installed else { return false }
        do {
            listener.start()
            lock.lock(); active=true; lock.unlock()
            try engine.start()
            return true
        } catch {
            lock.lock(); active=false; lock.unlock()
            listener.stop()
            return false
        }
    }
    func pause() {
        lock.lock(); active=false; lock.unlock()
        engine.pause()
        listener.stop()
    }
    func stop() {
        lock.lock(); active=false; lock.unlock()
        if installed {
            engine.inputNode.removeTap(onBus:0)
            installed=false
            engine.stop()
        }
        listener.stop()
        if writer?.close() == false { failed=true }
        writer=nil
    }
    deinit { stop() }
}
