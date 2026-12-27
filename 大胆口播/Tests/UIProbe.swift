import AppKit
import AVFoundation

private final class FakeInput: RecordingSource {
    weak var delegate: AVAudioRecorderDelegate?
    let url: URL
    var isRecording=true
    var currentTime: TimeInterval=4.9
    init(_ url:URL) { self.url=url }
    func updateMeters() {}
    func peakPower(forChannel channelNumber: Int) -> Float { -11 }
    func averagePower(forChannel channelNumber: Int) -> Float { -18 }
    func record() -> Bool { isRecording=true; return true }
    func pause() { isRecording=false }
    func stop() { isRecording=false }
}

extension Studio {
    func snapshot(_ name: String) {
        view.layoutSubtreeIfNeeded()
        let rect = view.bounds
        let rep = view.bitmapImageRepForCachingDisplay(in:rect)!
        view.cacheDisplay(in:rect,to:rep)
        try! rep.representation(using:.png,properties:[:])!.write(to:home.appendingPathComponent(name+".png"))
    }
    func checkUI() {
        guard let p=plan else { fatalError("Missing plan") }
        precondition(view.inParts && view.voiceFollow && p.parts.count == 14 && p.usesCues)
        precondition(!view.chapters.join.isEnabled)
        precondition(view.style.isNarration && !view.check.isEnabled)
        snapshot("parts")
        precondition(view.prompt.follow("当你们公司的每一个"))
        precondition(view.prompt.upcoming != nil)
        snapshot("cue")
        view.prompt.clearCue()
        precondition(view.prompt.upcoming == nil && view.prompt.spokenRange != nil)
        view.chapters.numbers[8].performClick(nil)
        precondition(partIndex==8 && manuscript!.text.contains("软件工程体系"))
        precondition(view.prompt.follow("每一个应用开发者都成为优秀的软件工程师"))
        snapshot("highlight")
        previousPart()
        precondition(partIndex==7 && view.prompt.spokenRange == nil)
        view.workflow.selectedSegment=1
        switchRecordingMode()
        view.layoutSubtreeIfNeeded()
        precondition(view.prompt.follow("那企业的治理能力跟上了吗"))
        let end=view.prompt.scroll.contentView.bounds.minY
        precondition(end>0)
        snapshot("jump")
        precondition(view.prompt.follow("第一工人查工资"))
        precondition(view.prompt.scroll.contentView.bounds.minY<end)
        view.prompt.top()
        print("Script",manuscript!.title,manuscript!.count)
        precondition(manuscript!.text.contains("优秀的软件工程体系"))
        precondition(mode == .ready && recorder == nil && tick == nil)
        precondition(!view.use.isEnabled && view.main.isEnabled)
        snapshot("studio")
        let start=view.prompt.scroll.contentView.bounds.minY
        view.prompt.advance(seconds:1,rate:view.rate)
        precondition(view.prompt.scroll.contentView.bounds.minY==start)
        view.prompt.advance(seconds:15,rate:view.rate)
        precondition(view.prompt.scroll.contentView.bounds.minY>start)
        view.prompt.top()
        view.rewind.performClick(nil)
        view.preview.performClick(nil)
        precondition(rehearsal && recorder == nil && tick != nil)
        view.preview.performClick(nil)
        precondition(!rehearsal && tick == nil)
        view.delay.state = .on
        countIn()
        precondition(mode == .countdown && recorder == nil)
        cancelCountdown()
        precondition(mode == .ready && recorder == nil)
        let t=try! Take.new(in:recordings,text:manuscript!)
        try! fm.copyItem(at:home.appendingPathComponent("测试信号.wav"),to:t.raw)
        let fake=FakeInput(t.raw)
        take=t
        recorder=fake
        mode = .recording
        peakSeen = -11
        refresh()
        pauseResume()
        precondition(!fake.isRecording && mode == .paused && tick==nil)
        pauseResume()
        precondition(fake.isRecording && mode == .recording && tick != nil)
        view.timer.stringValue="01:23"
        view.setStatus("录音中 · 空格暂停",color:accent)
        view.displayLevel(-21,-11,false)
        refresh()
        snapshot("recording")
        mainAction()
        precondition(!fake.isRecording && recorder == nil && mode == .processing)
        precondition(view.prompt.scroll.contentView.bounds.minY==0)
        DispatchQueue.main.asyncAfter(deadline:.now()+1.0) { self.checkReview(t) }
    }
    private func checkReview(_ t:Take) {
        precondition(view.track.selectedSegment==1 && view.play.isEnabled)
        precondition(view.check.isEnabled && report != nil)
        snapshot("check")
        view.track.selectedSegment=0
        view.trackChanged()
        precondition(currentTrack == t.raw)
        view.scrub.doubleValue=0.5
        view.scrubChanged()
        view.track.selectedSegment=1
        view.trackChanged()
        precondition(view.scrub.doubleValue==0.5 && currentTrack == t.track(view.style))
        view.use.performClick(nil)
        precondition(selectedPath==t.track(view.style).path)
        view.setStatus("已选作配音",color:green)
        view.resetMeter()
        window.setContentSize(NSSize(width:914,height:634))
        snapshot("compact")
        view.noise.selectedSegment=2
        view.styleChanged()
        precondition(view.render.isEnabled)
        processTake()
        precondition(mode == .processing)
        DispatchQueue.main.asyncAfter(deadline:.now()+1.2) {
            precondition(self.mode == .ready && self.view.track.selectedSegment == 1)
            self.checkParts(original:t)
        }
    }
    private func checkParts(original t:Take) {
        view.workflow.selectedSegment=0
        switchRecordingMode()
        showPart(0)
        precondition(takes.isEmpty && !view.use.isEnabled)
        view.noise.selectedSegment=0
        view.tone.selectedSegment=0
        view.styleChanged()
        let p=plan!
        var first:Take?
        for i in p.parts.indices {
            precondition(partIndex==i)
            let sample=try! Take.new(in:takeRoot,text:manuscript!)
            try! fm.copyItem(at:home.appendingPathComponent("测试信号.wav"),to:sample.raw)
            if i==0 { first=sample }
            take=sample
            recorder=FakeInput(sample.raw)
            mode = .recording
            peakSeen = -12
            refresh()
            precondition(!view.workflow.isEnabled && !view.chapters.next.isEnabled)
            finish()
            precondition(view.use.isEnabled)
            if i==5 { snapshot("progress") }
            acceptPart()
            precondition(p.parts[i].selection==sample.raw)
        }
        precondition(view.chapters.join.isEnabled && chosenParts.count == p.parts.count)
        showPart(0)
        precondition(!view.use.isEnabled && take?.raw == first!.raw)
        let second=try! Take.new(in:takeRoot,text:manuscript!)
        try! fm.copyItem(at:t.raw,to:second.raw)
        scanTakes(prefer:second.dir)
        precondition(p.parts[0].selection == first!.raw && takes.count==2)
        snapshot("retake")
        acceptPart()
        loadScript(home.appendingPathComponent("稿件/人人开发之后.txt"))
        precondition(p.parts[0].selection == second.raw && take?.raw == second.raw && chosenParts.count==14)
        precondition(fm.fileExists(atPath:first!.raw.path))
        joinParts()
        precondition(mode == .joining && !view.main.isEnabled)
        DispatchQueue.main.asyncAfter(deadline:.now()+2.0) {
            precondition(self.mode == .ready && self.take?.isJoined == true && !self.view.inParts)
            precondition(self.currentTrack == self.take?.joined && self.view.use.isEnabled)
            precondition(Take.selected(in:self.recordings)?.deletingLastPathComponent().path == t.dir.path)
            self.pickTrack()
            precondition(Take.selected(in:self.recordings) == self.take?.joined)
            self.snapshot("joined")
            self.take=t
            let saved=try! Data(contentsOf:t.raw)
            self.recorder=FakeInput(t.raw)
            self.mode = .paused
            self.view.noise.selectedSegment=0
            self.view.tone.selectedSegment=0
            precondition(self.prepareToClose() && self.recorder==nil)
            let original=try! Data(contentsOf:t.raw)
            precondition(saved==original)
            print("PASS segments, jump, re-read, 14 sections, retake, restore, stitch, prompt, countdown, recording, pause/resume, save, review, A/B index, processing, selection and close")
            exit(0)
        }
    }
}
