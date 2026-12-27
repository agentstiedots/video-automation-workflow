import AppKit
import AVFoundation

extension Studio {
    func scanTakes(prefer: URL?=nil) {
        let root=takeRoot
        takes=Take.all(in:root)
        let chosen=Take.selected(in:root)
        selectedPath=chosen?.path
        let chosenFolder=chosen?.deletingLastPathComponent().path
        if currentPart != nil {
            if takes.isEmpty { recordedParts.remove(partIndex) } else { recordedParts.insert(partIndex) }
            if chosen == nil { chosenParts.remove(partIndex) } else { chosenParts.insert(partIndex) }
            updateParts()
        }
        view.history.removeAllItems()
        if takes.isEmpty { view.history.addItem(withTitle:currentPart == nil ? "还没有录音" : "本段尚未录音") }
        else {
            for (i,t) in takes.enumerated() {
                let marker=t.dir.path == chosenFolder ? "✓ " : ""
                let clock=String(t.label.dropFirst(11).prefix(8)).replacingOccurrences(of:".",with:":")
                let name=currentPart != nil ? "第 \(takes.count-i) 遍 · \(clock)" :
                    t.isJoined ? "全篇拼接 · \(t.label.prefix(19))" : t.label
                view.history.addItem(withTitle:marker+name)
            }
        }
        let target=prefer?.path ?? (currentPart == nil ? nil : chosenFolder)
        let idx=takes.firstIndex { $0.dir.path == target } ?? 0
        view.history.selectItem(at:idx)
        chooseHistory()
    }
    func chooseHistory() {
        guard mode == .ready else { return }
        stopPlayback()
        let index=view.history.indexOfSelectedItem
        take=takes.indices.contains(index) ? takes[index] : nil
        view.history.toolTip=take?.label
        analyzeCurrentTake()
        view.track.selectedSegment=0
        view.updateHint()
        if let t=take {
            if t.isJoined { view.fxHint.stringValue="拼接版使用每一段选定的音轨" }
            if let path=selectedPath,URL(fileURLWithPath:path).deletingLastPathComponent().path == t.dir.path,
               let style=SoundStyle.matching(URL(fileURLWithPath:path).lastPathComponent) {
                view.tone.selectedSegment=style.color
                view.noise.selectedSegment=style.clean
                view.updateHint()
            }
            if processedTrack != nil && selectedPath != t.raw.path { view.track.selectedSegment=1 }
        }
        updateDuration()
        refresh()
    }
    func styleChanged() {
        stopPlayback()
        view.track.selectedSegment=0
        if let t=take {
            if t.isJoined {
                view.track.selectedSegment=1
                view.setStatus("拼接版沿用各段已选音色")
                view.fxHint.stringValue="拼接版使用每一段选定的音轨"
            } else if view.style.active && fm.fileExists(atPath:t.track(view.style).path) {
                view.track.selectedSegment=1
                view.setStatus("已切换处理参数")
            } else if view.style.active {
                view.setStatus("点「生成处理版」可重新试听")
            } else { view.setStatus("只保留原声") }
        }
        refresh()
    }
    private func updateDuration() {
        if let url=currentTrack, let file=try? AVAudioFile(forReading:url) {
            view.playTime.stringValue=clockString(Double(file.length)/file.fileFormat.sampleRate)
        } else { view.playTime.stringValue="00:00" }
    }
    func swapTrack() {
        let position=player?.currentTime
        let wasPlaying=player?.isPlaying == true
        let slider=view.scrub.doubleValue
        stopPlayback()
        view.scrub.doubleValue=slider
        if position != nil || wasPlaying {
            preparePlayer(at:position, start:wasPlaying)
        } else if slider > 0 { seek() } else { updateDuration() }
        refresh()
    }
    func stopPlayback() {
        player?.stop()
        player=nil
        view.play.change("","play.fill")
        view.scrub.doubleValue=0
        updateDuration()
        manageTimer()
    }
    func seek() {
        if let p=player { p.currentTime=p.duration*view.scrub.doubleValue; view.playTime.stringValue=clockString(p.currentTime) }
        else if let url=currentTrack, let file=try? AVAudioFile(forReading:url) {
            view.playTime.stringValue=clockString(Double(file.length)/file.fileFormat.sampleRate * view.scrub.doubleValue)
        }
    }
    func playPause() {
        guard mode == .ready else { return }
        if let p=player, p.isPlaying {
            p.pause()
            view.play.change("","play.fill")
        } else { preparePlayer(at:player?.currentTime, start:true) }
        manageTimer()
    }
    private func preparePlayer(at seconds:Double?, start:Bool) {
        guard let url=currentTrack else { return }
        do {
            let p=try AVAudioPlayer(contentsOf:url)
            p.delegate=self
            let wanted=seconds ?? p.duration*view.scrub.doubleValue
            p.currentTime=wanted>=p.duration ? 0 : wanted
            if start && !p.play() { throw StudioIssue("播放设备不可用，请检查声音输出。") }
            player=p
            view.play.change("",start ? "pause.fill" : "play.fill")
        } catch {
            stopPlayback()
            fault("无法回听录音",error)
        }
    }
    func audioPlayerDidFinishPlaying(_ player: AVAudioPlayer, successfully flag: Bool) {
        if self.player === player { stopPlayback() }
    }
    func processTake() {
        guard mode == .ready, let t=take, !t.isJoined, view.style.active else { return }
        let style=view.style
        stopPlayback()
        stopRehearsal()
        mode = .processing
        view.setStatus("原声已存 · 正在本机处理")
        refresh()
        DispatchQueue.global(qos:.userInitiated).async {
            let result=Result { try LocalAudio.process(t,style:style) }
            DispatchQueue.main.async {
                self.mode = .ready
                switch result {
                case .success:
                    self.view.track.selectedSegment=1
                    let replacing = self.currentPart != nil && self.selectedPath != nil && self.currentTrack?.path != self.selectedPath
                    let saved = replacing ? "新录已保存 · 点替换后才生效" : "原声和处理版已保存"
                    self.view.setStatus(self.didClip ? "已保存 · 高峰值，请回听" : saved,color:self.didClip ? accent : green)
                case .failure(let e):
                    self.view.track.selectedSegment=0
                    if !self.willQuit { self.fault("处理失败，原声已保留",e) }
                }
                self.updateDuration()
                self.refresh()
                if self.willQuit { NSApp.terminate(nil) }
            }
        }
    }
    func pickTrack() {
        guard mode == .ready, let t=take, let url=currentTrack else { return }
        do {
            try t.select(url,root:takeRoot)
            selectedPath=url.path
            if currentPart != nil { advanceAfterSelection(); return }
            view.setStatus("已选作配音 · \(url.deletingPathExtension().lastPathComponent)",color:green)
            refresh()
        } catch { fault("没有选中录音",error) }
    }
    func prepareToClose() -> Bool {
        stopRehearsal()
        stopPlayback()
        cancelCountdown()
        if recorder != nil { finish() }
        if mode == .processing || mode == .joining {
            willQuit=true
            view.setStatus("正在保存，完成后退出")
            return false
        }
        return true
    }
    func windowShouldClose(_ sender:NSWindow) -> Bool { prepareToClose() }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication) -> Bool { true }
    func applicationShouldTerminate(_ sender:NSApplication) -> NSApplication.TerminateReply {
        prepareToClose() ? .terminateNow : .terminateCancel
    }
}
