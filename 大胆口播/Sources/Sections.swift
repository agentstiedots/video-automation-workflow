import AppKit
import AVFoundation

extension Studio {
    func loadPartState() {
        recordedParts.removeAll()
        chosenParts.removeAll()
        guard let p=plan else { return }
        for (i,part) in p.parts.enumerated() where fm.fileExists(atPath:part.folder.path) {
            if part.selection != nil { chosenParts.insert(i); recordedParts.insert(i) }
            else if !Take.all(in:part.folder).isEmpty { recordedParts.insert(i) }
        }
    }
    func switchRecordingMode() {
        guard mode == .ready,let plan=plan else { return }
        if view.inParts { showPart(partIndex) }
        else {
            stopPlayback()
            stopRehearsal()
            manuscript=plan.full
            view.present(plan.full)
            view.needsLayout=true
            view.timer.stringValue="00:00"
            scanTakes()
            view.setStatus("整篇录音 · 准备就绪",color:green)
        }
    }
    func showPart(_ index:Int) {
        guard mode == .ready, view.inParts, let plan=plan, plan.parts.indices.contains(index) else { return }
        stopPlayback()
        stopRehearsal()
        partIndex=index
        let part=plan.parts[index]
        manuscript=part.script
        view.present(part.script)
        view.timer.stringValue="00:00"
        scanTakes()
        if index+1<plan.parts.count {
            let next=plan.parts[index+1]
            let preview=next.script.text.replacingOccurrences(of:"\n",with:" ")
            view.nextCue.stringValue="下一段    "+preview
            view.nextCue.toolTip=preview
        } else {
            view.nextCue.stringValue="最后一段    全部采用后，点「拼接全篇」回听。"
            view.nextCue.toolTip=nil
        }
        let saved=chosenParts.contains(index)
        let state=saved ? "已采用 · 重录保留旧版" : takes.isEmpty ? "准备录制" : "已录 · 请回听选用"
        view.setStatus("第 \(index+1) 段 · "+state,color:saved ? green : muted)
        view.needsLayout=true
    }
    func updateParts() {
        guard view.inParts,let plan=plan else { return }
        view.title.stringValue=plan.full.title
        view.title.toolTip=plan.full.title
        view.length.stringValue="已采用 \(chosenParts.count) / \(plan.parts.count) 段    ·    全稿 \(plan.full.count) 字"
        view.chapters.present(plan,index:partIndex,selected:chosenParts,recorded:recordedParts)
    }
    @objc func previousPart() { showPart(partIndex-1) }
    @objc func nextPart() { showPart(partIndex+1) }
    @objc func acceptPart() {
        if currentPart != nil && view.use.isEnabled { pickTrack() }
    }
    func advanceAfterSelection() {
        guard let p=plan else { return }
        chosenParts.insert(partIndex)
        let total=p.parts.count
        if let next=(1..<total).map({ (partIndex+$0)%total }).first(where:{ !chosenParts.contains($0) }) {
            showPart(next)
        } else {
            scanTakes(prefer:take?.dir)
            view.setStatus("全部已采用 · 可以拼接全篇",color:green)
        }
    }
    @objc func toggleTrim(_ sender:NSMenuItem) {
        trimEdges.toggle()
        sender.state=trimEdges ? .on : .off
    }
    @objc func joinParts() {
        guard mode == .ready,view.inParts,let p=plan else { return }
        loadPartState()
        updateParts()
        if let missing=p.parts.indices.first(where:{ !chosenParts.contains($0) }) {
            showPart(missing)
            view.setStatus("请先为第 \(missing+1) 段选用一遍",color:accent)
            return
        }
        stopPlayback()
        stopRehearsal()
        mode = .joining
        view.setStatus("按段落顺序拼接中")
        refresh()
        let root=recordings, trim=trimEdges
        DispatchQueue.global(qos:.userInitiated).async {
            let result=Result { try Stitch.export(p,into:root,trim:trim) }
            DispatchQueue.main.async {
                self.mode = .ready
                switch result {
                case .success(let full):
                    self.view.workflow.selectedSegment=1
                    self.manuscript=p.full
                    self.view.present(p.full)
                    self.view.needsLayout=true
                    self.scanTakes(prefer:full.dir)
                    self.view.timer.stringValue=self.view.playTime.stringValue
                    self.view.setStatus("已拼接 · 回听后选作配音",color:green)
                case .failure(let err):
                    self.loadPartState()
                    self.updateParts()
                    if !self.willQuit { self.fault("拼接没有完成，原录音已保留",err) }
                }
                self.refresh()
                if self.willQuit { NSApp.terminate(nil) }
            }
        }
    }
}
