import AppKit
import AVFoundation
import Speech
import UniformTypeIdentifiers

final class Studio: NSObject, NSApplicationDelegate, NSWindowDelegate, AVAudioRecorderDelegate, AVAudioPlayerDelegate {
    enum Mode { case ready, requesting, countdown, recording, paused, processing, joining }
    let view = StudioView(frame:NSRect(x:0,y:0,width:1080,height:744))
    let home: URL
    var recordings: URL { home.appendingPathComponent("录音",isDirectory:true) }
    var window: NSWindow!
    var mode:Mode = .ready
    var manuscript:Manuscript?
    var plan:ReadingPlan?
    var partIndex = 0
    var chosenParts=Set<Int>(), recordedParts=Set<Int>()
    var currentPart:Passage? {
        guard view.inParts,let plan=plan,plan.parts.indices.contains(partIndex) else { return nil }
        return plan.parts[partIndex]
    }
    var takeRoot: URL { currentPart?.folder ?? recordings }
    var recognizer:SFSpeechRecognizer?
    var trimEdges = true
    var processedTrack:URL? {
        guard let t=take else { return nil }
        if t.isJoined { return t.joined }
        guard view.style.active else { return nil }
        let u=t.track(view.style)
        return fm.fileExists(atPath:u.path) ? u : nil
    }
    var rehearsal=false, willQuit=false
    var recorder:RecordingSource?
    var player:AVAudioPlayer?
    var takes:[Take]=[]
    var take:Take?
    var currentTrack:URL? {
        guard let t=take else { return nil }
        return view.track.selectedSegment == 1 ? (processedTrack ?? t.raw) : t.raw
    }
    var selectedPath:String?
    var countdownEnd=0.0, meterWarning=0.0, lastTime=0.0
    var tick:Timer?
    var counter=0
    var authID=UUID()
    var peakSeen:Float = -160
    var didClip=false
    var report:RecordingCheck?
    var reportID=UUID()

    init(home:URL) {
        self.home=home
        super.init()
    }

    func applicationDidFinishLaunching(_ notification:Notification) {
        makeWindow()
        makeMenu()
        view.mic.stringValue=inputName()
        let scripts = home.appendingPathComponent("稿件",isDirectory:true)
        let docs = ((try? fm.contentsOfDirectory(at:scripts,includingPropertiesForKeys:[.contentModificationDateKey],options:.skipsHiddenFiles)) ?? [])
            .filter { $0.pathExtension.lowercased() == "txt" }
        func modified(_ u:URL) -> Date { (try? u.resourceValues(forKeys:[.contentModificationDateKey]).contentModificationDate) ?? .distantPast }
        if let url=docs.max(by:{modified($0) < modified($1)}) ?? Bundle.main.url(forResource:"人人开发之后",withExtension:"txt") {
            loadScript(url)
        } else { scanTakes() }
        refresh()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
        #if STUDIO_CHECK
        DispatchQueue.main.async { self.checkUI() }
        #endif
    }
    func applicationDidBecomeActive(_ notification: Notification) {
        if mode == .ready { view.mic.stringValue=inputName() }
    }
    private func makeWindow() {
        view.studio=self
        let screen = NSScreen.main?.visibleFrame.size ?? NSSize(width:1200,height:800)
        let frame = NSRect(x:0,y:0,width:min(1110,screen.width-40),height:min(758,screen.height-30))
        window = NSWindow(contentRect:frame,styleMask:[.titled,.closable,.resizable,.miniaturizable,.fullSizeContentView],backing:.buffered,defer:false)
        window.isReleasedWhenClosed=false
        window.minSize=NSSize(width:914,height:634)
        window.title="大胆口播"
        window.titlebarAppearsTransparent=true
        window.titleVisibility = .hidden
        window.backgroundColor=paper
        window.appearance=NSAppearance(named:.aqua)
        window.contentView=view
        window.isMovableByWindowBackground=true
        window.delegate=self
        window.center()
    }
    private func makeMenu() {
        let menu=NSMenu()
        func section(_ title:String) -> NSMenu {
            let top=NSMenuItem()
            menu.addItem(top)
            let child=NSMenu(title:title)
            top.submenu=child
            return child
        }
        let appMenu=section("大胆口播")
        appMenu.addItem(withTitle:"隐藏大胆口播",action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        appMenu.addItem(withTitle:"退出大胆口播",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let recordMenu=section("录音")
        func item(_ title:String,_ action:Selector,_ key:String,_ mask:NSEvent.ModifierFlags=[.command]) {
            let i=recordMenu.addItem(withTitle:title,action:action,keyEquivalent:key)
            i.keyEquivalentModifierMask=mask
            i.target=self
        }
        item("打开逐字稿…",#selector(chooseFile),"o")
        item("打开录音文件夹",#selector(showRecordings),"f",[.command,.shift])
        recordMenu.addItem(.separator())
        item("开始或停止录音",#selector(mainAction),"r")
        item("暂停或继续",#selector(pauseResume)," ",[])
        item("取消倒计时",#selector(cancelCountdown),"\u{1b}",[])
        recordMenu.addItem(.separator())
        item("上一段",#selector(previousPart),"[")
        item("下一段",#selector(nextPart),"]")
        item("采用本段",#selector(acceptPart),"\r")
        item("拼接全篇",#selector(joinParts),"j",[.command,.shift])
        let trim=recordMenu.addItem(withTitle:"拼接时收短段首尾静音",action:#selector(toggleTrim(_:)),keyEquivalent:"")
        trim.target=self
        trim.state = .on
        let edit=section("编辑")
        edit.addItem(withTitle:"拷贝",action:#selector(NSText.copy(_:)),keyEquivalent:"c")
        edit.addItem(withTitle:"全选",action:#selector(NSText.selectAll(_:)),keyEquivalent:"a")
        let w=section("窗口")
        w.addItem(withTitle:"最小化",action:#selector(NSWindow.miniaturize(_:)),keyEquivalent:"m")
        w.addItem(withTitle:"关闭窗口",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        NSApp.mainMenu=menu
    }
    @objc func chooseFile() {
        guard mode == .ready else { return }
        stopRehearsal()
        let picker=NSOpenPanel()
        picker.allowedContentTypes=[.plainText]
        picker.allowsMultipleSelection=false
        picker.prompt="载入逐字稿"
        picker.beginSheetModal(for:window) { [weak self] answer in
            if answer == .OK, let url=picker.url { self?.loadScript(url) }
        }
    }
    func loadScript(_ url: URL) {
        do {
            let s=try Manuscript(at:url)
            let p=ReadingPlan(script:s,source:url,recordings:recordings)
            guard !p.parts.isEmpty else { throw StudioIssue("没有可录制的段落。") }
            plan=p
            loadPartState()
            partIndex=p.parts.indices.first(where:{ !chosenParts.contains($0) }) ?? 0
            switchRecordingMode()
        } catch { fault("稿件无法读取，请选 UTF-8 文本",error) }
        refresh()
    }
    @objc func showRecordings() {
        do {
            try fm.createDirectory(at:recordings,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
            if let track=currentTrack, fm.fileExists(atPath:track.path) {
                NSWorkspace.shared.activateFileViewerSelecting([track])
            } else { NSWorkspace.shared.open(recordings) }
        } catch { fault("打不开录音文件夹",error) }
    }
    func fault(_ title:String,_ error:Error) {
        view.setStatus(title,color:accent)
        #if STUDIO_CHECK
        print(title,error.localizedDescription)
        #else
        let box=NSAlert()
        box.messageText=title
        box.informativeText=error.localizedDescription
        box.beginSheetModal(for:window)
        #endif
    }
    func analyzeCurrentTake() {
        reportID=UUID()
        let id=reportID
        view.resetMeter()
        report=nil
        view.check.isEnabled=false
        view.check.toolTip="回听单条原声时检查收音"
        guard let t=take,!t.isJoined else { return }
        DispatchQueue.global(qos:.utility).async {
            let stats=try? RecordingCheck.analyze(t.raw)
            DispatchQueue.main.async { [weak self] in
                guard let s=self,s.reportID==id,let result=stats,s.take?.dir==t.dir,
                      s.mode == .ready || s.mode == .processing else { return }
                s.report=result
                s.view.check.isEnabled=s.mode == .ready
                s.view.check.toolTip=result.detail
                s.view.micHelp.stringValue=result.note
                s.view.micHelp.toolTip=result.detail
                s.view.db.stringValue=String(format:"%.1f dB",result.peak)
            }
        }
    }
    func showInputReport() {
        guard mode == .ready,let info=report else { return }
        let alert=NSAlert()
        alert.messageText="收音检查 · 原声前 60 秒内"
        alert.informativeText=info.detail
        alert.addButton(withTitle:"知道了")
        alert.beginSheetModal(for:window)
    }
    func refresh() {
        let ready = mode == .ready
        let capturing = mode == .recording || mode == .paused
        let selected = take != nil
        let processed = processedTrack != nil
        view.main.isEnabled=(mode != .processing && mode != .joining && manuscript != nil)
        view.workflow.isEnabled=ready && plan != nil
        view.scrollMode.isEnabled=ready && !rehearsal
        view.chapters.allowNavigation(ready,canJoin:plan != nil && chosenParts.count==plan?.parts.count)
        view.check.isEnabled=ready && report != nil
        view.pause.isEnabled=capturing
        view.delay.isEnabled=ready
        view.preview.isEnabled=ready
        view.loadFile.isEnabled=ready
        [view.tone,view.noise].forEach { $0.isEnabled=ready }
        view.history.isEnabled=ready && selected
        view.scrub.isEnabled=ready && selected
        view.render.isEnabled=ready && selected && view.style.active && !processed
        view.render.change(processed ? " 已生成" : " 生成处理版",processed ? "checkmark" : "waveform")
        view.play.isEnabled=ready && selected
        view.track.setLabel(take?.isJoined == true ? "拼接版" : "处理版",forSegment:1)
        view.track.isEnabled=ready && processed
        if !processed { view.track.selectedSegment=0 }
        let chosen = selectedPath != nil && selectedPath==currentTrack?.path
        view.use.isEnabled=ready && selected && !chosen
        if let plan=plan,view.inParts {
            let more=chosenParts.union([partIndex]).count < plan.parts.count
            let choose=chosenParts.contains(partIndex) ? " 替换本段" : more ? " 采用并下一段" : " 采用此遍"
            view.use.change(chosen ? " 本段已采用" : choose,chosen ? "checkmark.circle.fill" : "checkmark.circle")
            view.use.toolTip="选中当前音轨并转到下一待选段落。旧录音保留。"
        } else {
            view.use.change(chosen ? " 已选配音" : " 选作配音",chosen ? "checkmark.circle.fill" : "checkmark.circle")
            view.use.toolTip="选择用来剪辑的完整音轨。不会上传或发布。"
        }
        view.preview.change(rehearsal ? " 停止" : (view.voiceFollow ? " 演示" : " 试读"),rehearsal ? "stop.fill" : "play.fill")
        view.pause.change(mode == .paused ? " 继续" : " 暂停",mode == .paused ? "play.fill" : "pause.fill")
        switch mode {
        case .requesting,.countdown: view.main.change(" 取消","xmark",ink)
        case .recording,.paused: view.main.change(" 停止并保存","stop.fill",accent)
        case .ready: view.main.change(view.inParts ? (take==nil ? " 录制本段" : " 重录本段") : " 开始录音","record.circle",accent)
        case .joining: view.main.change(" 正在拼接","waveform",ink)
        case .processing: view.main.change(" 处理中","waveform",ink)
        }
        view.timer.textColor = capturing ? accent : ink
        manageTimer()
    }
    func manageTimer() {
        let need = rehearsal || mode == .countdown || mode == .recording || player?.isPlaying == true
        if need && tick == nil {
            lastTime=ProcessInfo.processInfo.systemUptime
            let timer=Timer(timeInterval:1.0/30.0,repeats:true){ [weak self] _ in self?.pulse() }
            timer.tolerance=0.008
            RunLoop.main.add(timer,forMode:.common)
            tick=timer
        } else if !need { tick?.invalidate(); tick=nil }
    }
    private func pulse() {
        let now=ProcessInfo.processInfo.systemUptime
        let dt=min(0.16,max(0,now-lastTime))
        lastTime=now
        counter += 1
        if mode == .countdown {
            let seconds=Int(ceil(countdownEnd-now))
            if seconds<=0 { begin() } else { view.timer.stringValue="00:0\(seconds)" }
            return
        }
        if rehearsal && view.voiceFollow {
            if view.prompt.demoFinished(seconds:dt) {
                stopRehearsal()
                view.setStatus("演示结束 · 没有录音")
                refresh()
            }
        } else if rehearsal || (mode == .recording && view.autoscroll) {
            view.prompt.advance(seconds:dt,rate:view.rate)
            if rehearsal && view.prompt.atBottom {
                rehearsal=false
                view.updateScroll()
                view.setStatus("试读到末屏 · 可回到开头")
                refresh()
            }
        }
        if counter%3 != 0 { return }
        if let r=recorder, mode == .recording {
            guard r.isRecording else { finish(interrupted:true); return }
            r.updateMeters()
            let p=r.peakPower(forChannel:0)
            peakSeen=max(peakSeen,p)
            if p > -1 { meterWarning=now+1; didClip=true }
            let mean=r.averagePower(forChannel:0)
            if mean < -48 { view.prompt.clearCue() }
            view.displayLevel(mean,p,meterWarning>now)
            if r.currentTime > 2 && peakSeen < -22 && mean > -49 {
                view.micHelp.stringValue="收音偏轻，稍靠近麦克风"
            }
            view.timer.stringValue=clockString(r.currentTime)
            if r.currentTime > 4 && peakSeen < -60 {
                view.setStatus("几乎无声音，请检查输入设备",color:accent)
            } else if r.currentTime>4 && peakSeen >= -60 {
                view.setStatus("录音中 · 空格暂停",color:accent)
            }
        }
        if let p=player, p.isPlaying {
            view.scrub.doubleValue=p.currentTime/max(0.01,p.duration)
            view.playTime.stringValue=clockString(p.currentTime)
        }
    }
    func rehearse() {
        guard mode == .ready else { return }
        if rehearsal || view.prompt.atBottom { view.prompt.top() }
        rehearsal.toggle()
        if rehearsal && view.voiceFollow { view.prompt.prepareDemo() }
        view.updateScroll()
        view.setStatus(rehearsal ? (view.voiceFollow ? "跟读演示 · 没有录音" : "试读中 · 没有录音") : "已停止试读")
        refresh()
    }
    func stopRehearsal() {
        if rehearsal { view.prompt.top() }
        rehearsal=false
        view.updateScroll()
        manageTimer()
    }
    @objc func mainAction() {
        switch mode {
        case .ready:
            stopRehearsal()
            if view.prompt.atBottom { view.prompt.top() }
            stopPlayback()
            guard manuscript != nil else { return }
            #if STUDIO_CHECK
            return
            #else
            switch AVCaptureDevice.authorizationStatus(for:.audio) {
            case .authorized: prepareReading()
            case .notDetermined:
                mode = .requesting
                let id=UUID()
                authID=id
                view.setStatus("请允许使用麦克风")
                refresh()
                AVCaptureDevice.requestAccess(for:.audio) { [weak self] ok in
                    DispatchQueue.main.async {
                        guard let self=self, self.authID == id, self.mode == .requesting else { return }
                        if ok { self.prepareReading() } else { self.permissionNeeded() }
                    }
                }
            default: permissionNeeded()
            }
            #endif
        case .requesting,.countdown: cancelCountdown()
        case .recording,.paused: finish()
        case .processing,.joining: break
        }
    }
    private func prepareReading() {
        recognizer=nil
        view.prompt.clearFollow()
        view.updateScroll()
        guard view.voiceFollow else { countIn(); return }
        #if STUDIO_CHECK
        return
        #else
        guard let local=LocalDictation.available() else {
            view.followHint.stringValue="无离线中文识别 · 手动滑动"
            countIn()
            return
        }
        let token=UUID()
        authID=token
        mode = .requesting
        view.setStatus("请允许语音识别 · 仅本机")
        refresh()
        func result(_ state:SFSpeechRecognizerAuthorizationStatus) {
            guard self.mode == .requesting && self.authID == token else { return }
            if state == .authorized { self.recognizer=local }
            else { self.view.followHint.stringValue="语音识别未授权 · 手动滑动" }
            self.countIn()
        }
        let auth=SFSpeechRecognizer.authorizationStatus()
        if auth == .notDetermined {
            SFSpeechRecognizer.requestAuthorization { answer in
                DispatchQueue.main.async { result(answer) }
            }
        } else { result(auth) }
        #endif
    }
    func permissionNeeded() {
        mode = .ready
        refresh()
        view.setStatus("需要允许麦克风",color:accent)
        let alert=NSAlert()
        alert.messageText="请在系统设置中允许「大胆口播」使用麦克风"
        alert.informativeText="打开隐私与安全性里的麦克风选项。允许后请重新打开应用。"
        alert.addButton(withTitle:"打开麦克风设置")
        alert.addButton(withTitle:"取消")
        alert.beginSheetModal(for:window) { response in
            if response == .alertFirstButtonReturn, let url=URL(string:"x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone") { NSWorkspace.shared.open(url) }
        }
    }
    func countIn() {
        if view.delay.state == .on {
            mode = .countdown
            countdownEnd=ProcessInfo.processInfo.systemUptime + 3
            view.timer.stringValue="00:03"
            view.setStatus("即将开始 · 按 Esc 取消",color:accent)
            refresh()
        } else { begin() }
    }
    @objc func cancelCountdown() {
        guard mode == .countdown || mode == .requesting else { return }
        authID=UUID()
        mode = .ready
        view.timer.stringValue="00:00"
        view.setStatus("已取消 · 未开始录音")
        refresh()
    }
    private func begin() {
        guard let manuscript=manuscript else { cancelCountdown(); return }
        #if STUDIO_CHECK
        cancelCountdown()
        #else
        do {
            let target=try Take.new(in:takeRoot,text:manuscript)
            let free=(try? target.dir.resourceValues(forKeys:[.volumeAvailableCapacityKey]))?.volumeAvailableCapacity ?? 100_000_000
            guard free > 50_000_000 else { throw StudioIssue("可用空间不足 50 MB，请释放磁盘空间。") }
            if view.voiceFollow, let local=recognizer {
                let listener = LocalDictation(local,report:{ [weak self] words in
                    guard let s=self,s.mode == .recording else { return }
                    if s.view.prompt.follow(words) { s.view.followHint.stringValue="跟读中 · 可跳读或回读" }
                }, state:{ [weak self] notice in self?.view.followHint.stringValue=notice })
                if let mic=try? FollowRecorder(url:target.raw,listener:listener), mic.record() {
                    recorder=mic
                } else {
                    view.followHint.stringValue="跟读未启动 · 请手动滑动"
                }
            }
            if recorder == nil {
                let audio=try AVAudioRecorder(url:target.raw,settings:LocalAudio.recordingSettings)
                audio.delegate=self
                audio.isMeteringEnabled=true
                guard audio.prepareToRecord(), audio.record() else { throw StudioIssue("无法启动录音，请检查麦克风权限和系统输入设备。") }
                recorder=audio
            }
            take=target
            reportID=UUID()
            report=nil
            view.resetMeter()
            mode = .recording
            meterWarning=0
            peakSeen = -160
            didClip=false
            view.timer.stringValue="00:00"
            view.setStatus("录音中 · 空格暂停",color:accent)
            view.mic.stringValue=inputName()
            refresh()
        } catch {
            mode = .ready
            view.timer.stringValue="00:00"
            refresh()
            fault("无法开始录音",error)
        }
        #endif
    }
    @objc func pauseResume() {
        guard let r=recorder else { return }
        if mode == .recording {
            r.pause()
            mode = .paused
            view.resetMeter()
            view.setStatus("已暂停 · 空格继续")
            view.prompt.clearCue()
            if r is FollowRecorder { view.followHint.stringValue="跟读已暂停" }
        } else if mode == .paused {
            guard r.record() else { finish(interrupted:true); return }
            mode = .recording
            view.setStatus("录音中 · 空格暂停",color:accent)
        }
        refresh()
    }
    func finish(interrupted:Bool=false) {
        guard let r=recorder else { return }
        recorder=nil
        r.delegate=nil
        r.stop()
        recognizer=nil
        view.updateScroll()
        view.resetMeter()
        view.prompt.top()
        mode = .ready
        scanTakes(prefer:take?.dir)
        refresh()
        guard let src=try? AVAudioFile(forReading:r.url), src.length>0 else {
            view.setStatus("未录到有效音频，请检查输入",color:accent)
            return
        }
        view.timer.stringValue=clockString(Double(src.length)/src.fileFormat.sampleRate)
        if interrupted || (r as? FollowRecorder)?.failed == true {
            view.setStatus("录音中断 · 请回听已保存的原声",color:accent)
        } else if peakSeen < -60 {
            view.setStatus("已保存 · 声音很轻，请检查输入",color:accent)
        } else if view.style.active { processTake() }
        else { view.setStatus(didClip ? "原声已存 · 出现高峰值，请回听" : "原声已保存",color:didClip ? accent : green) }
    }
    func audioRecorderDidFinishRecording(_ recorder: AVAudioRecorder, successfully flag: Bool) {
        if self.recorder === recorder { finish(interrupted:true) }
    }
    func audioRecorderEncodeErrorDidOccur(_ recorder: AVAudioRecorder, error: Error?) {
        if self.recorder === recorder { finish(interrupted:true) }
    }
}
