import AppKit

private let soft = NSColor(0xE7EEE9)
private let tile = NSColor(0x2A4143)

private func segments(_ words: [String], selected: Int) -> NSSegmentedControl {
    let c = NSSegmentedControl(labels: words, trackingMode: .selectOne, target: nil, action: nil)
    c.segmentDistribution = .fillEqually
    c.segmentStyle = .rounded
    c.controlSize = .large
    c.font = .systemFont(ofSize: 14,weight: .medium)
    c.selectedSegment = selected
    return c
}

final class StudioView: Panel {
    weak var studio: Studio?
    let logo = Logo()
    let brand = label("大胆口播",21,.bold)
    let byline = label("刘大胆 AI 实测",13,.medium,muted)
    lazy var loadFile = ActionButton(" 打开稿件", "doc.text", .white) { [weak self] in self?.studio?.chooseFile() }
    lazy var showFolder = ActionButton(" 录音文件夹", "folder", .white) { [weak self] in self?.studio?.showRecordings() }

    let workflow = segments(["分段录音","整篇录音"],selected:0)
    lazy var chapters = ChapterStrip()
    let nextCue = label("",13,.regular,fog)
    let board = Panel(), side = Panel(), bar = Panel()
    let title = label("",17,.semibold,.white)
    let length = label("",13,.regular,fog,mono:true)
    let prompt = Prompter(frame: .zero)
    let topRule = NSView(), bottomRule = NSView()
    lazy var smaller = ActionButton("A−","",tile,smoke,15) { [weak self] in self?.changeSize(-2) }
    lazy var bigger = ActionButton("A＋","",tile,smoke,15) { [weak self] in self?.changeSize(2) }
    lazy var rewind = ActionButton(" 回到开头","arrow.up.to.line",tile,smoke,13) { [weak self] in self?.prompt.top() }
    lazy var preview = ActionButton(" 试读","play.fill",tile,smoke,13) { [weak self] in self?.studio?.rehearse() }
    let scrollMode = segments(["语音跟读", "匀速", "手动"],selected:0)
    let followHint = label("",13,.medium,smoke)
    let rateSlider = NSSlider(value: 305,minValue: 140,maxValue: 440,target:nil,action:nil)
    let readingRate = label("305 字/分",13,.medium,smoke,mono:true)
    var autoscroll: Bool { scrollMode.selectedSegment == 1 }
    var voiceFollow: Bool { scrollMode.selectedSegment == 0 }
    var inParts: Bool { workflow.selectedSegment == 0 }
    var rate: Int { Int((rateSlider.doubleValue/5).rounded())*5 }
    var wordCount = 0

    let micHead = label("输入",16,.semibold)
    lazy var check = ActionButton(" 收音检查","waveform",soft,green,12) { [weak self] in self?.studio?.showInputReport() }
    lazy var inputButton = ActionButton(" 声音设置","slider.horizontal.3",.clear,green,12) {
        if let url=URL(string:"x-apple.systempreferences:com.apple.Sound-Settings.extension") { NSWorkspace.shared.open(url) }
    }
    let mic = label("系统默认麦克风",14,.medium)
    let meter = LevelMeter()
    let micHelp = label("录音时显示输入电平",12,.regular,muted)
    let db = label("−∞ dB",12,.medium,muted,mono:true)
    let line1 = NSView(), line2 = NSView()
    let fxHead = label("人声处理",16,.semibold)
    let local = label("停止后处理 · 原声保留",12,.regular,muted)
    let toneTitle = label("音色",13,.medium)
    let noiseTitle = label("降噪",13,.medium)
    let tone = segments(SoundStyle.colors,selected:1)
    let noise = segments(SoundStyle.noise,selected:1)
    let fxHint = label("",12,.regular,muted)
    var style: SoundStyle { SoundStyle(color:tone.selectedSegment,clean:noise.selectedSegment) }
    let playHead = label("回听",16,.semibold)
    let history = NSPopUpButton(frame:.zero,pullsDown:false)
    let track = segments(["原声","处理版"],selected:0)
    lazy var play = ActionButton("","play.fill",soft,green,16,radius:16) { [weak self] in self?.studio?.playPause() }
    let scrub = NSSlider(value:0,minValue:0,maxValue:1,target:nil,action:nil)
    let playTime = label("00:00",12,.medium,muted,mono:true)
    lazy var render = ActionButton(" 生成处理版","waveform",soft,green,13) { [weak self] in self?.studio?.processTake() }
    lazy var use = ActionButton(" 选作配音","checkmark.circle",green,.white,13) { [weak self] in self?.studio?.pickTrack() }

    let timer = label("00:00",31,.semibold,ink,mono:true)
    let status = label("准备就绪",13,.medium,muted)
    lazy var main = ActionButton(" 开始录音","record.circle",accent,.white,17,radius:24) { [weak self] in self?.studio?.mainAction() }
    lazy var pause = ActionButton(" 暂停","pause.fill",soft,ink,14,radius:22) { [weak self] in self?.studio?.pauseResume() }
    let delay = NSButton(checkboxWithTitle:"3 秒倒计时",target:nil,action:nil)
    let hint = label("48 kHz   /   24 bit   /   WAV",12,.regular,muted,mono:true)

    override init(frame: NSRect) {
        super.init(frame:frame)
        surface(paper,0)
        for v in [logo,brand,byline,workflow,loadFile,showFolder,board,side,bar] as [NSView] { add(v) }
        board.surface(charcoal,18)
        side.surface(.white,18)
        bar.surface(.white,18)
        for v in [title,length,prompt,topRule,bottomRule,smaller,bigger,rewind,preview,scrollMode,rateSlider,readingRate,followHint,chapters,nextCue] as [NSView] { board.add(v) }
        workflow.target=self
        workflow.action=#selector(workflowChanged)
        workflow.setAccessibilityLabel("录音模式")
        chapters.owner=self
        scrollMode.target=self
        scrollMode.action=#selector(scrollChanged)
        scrollMode.appearance=NSAppearance(named:.darkAqua)
        scrollMode.setAccessibilityLabel("提词方式")
        scrollMode.setWidth(83,forSegment:0)
        scrollMode.setWidth(54,forSegment:1)
        scrollMode.setWidth(54,forSegment:2)
        scrollMode.segmentDistribution = .fit
        scrollMode.toolTip="语音跟读只在录音时启用。匀速按设定速度滚动，也可用触控板手动滑动。"
        topRule.surface(tile,0)
        bottomRule.surface(tile,0)
        rateSlider.appearance=NSAppearance(named:.darkAqua)
        rateSlider.target=self
        rateSlider.action=#selector(rateChanged)
        rateSlider.isContinuous=true
        rateSlider.setAccessibilityLabel("提词速度，每分钟字数")
        rateSlider.toolTip="手动拖动稿件可以随时调整阅读位置。"
        smaller.toolTip="减小字号"
        bigger.toolTip="增大字号"
        preview.toolTip="只预览提词效果，不开麦克风。录音时才会按声音定位。"
        for v in [micHead,check,inputButton,mic,meter,micHelp,db,line1,fxHead,local,toneTitle,tone,noiseTitle,noise,fxHint,line2,playHead,history,track,play,scrub,playTime,render,use] as [NSView] { side.add(v) }
        for v in [timer,status,main,pause,delay,hint] as [NSView] { bar.add(v) }
        [line1,line2].forEach { $0.surface(soft,0) }
        [local,db,playTime,hint].forEach { $0.alignment = .right }
        history.font = .systemFont(ofSize:12)
        history.cell?.lineBreakMode = .byTruncatingTail
        history.target=self
        history.action=#selector(historyChanged)
        history.setAccessibilityLabel("本机录音记录")
        track.target=self
        track.action=#selector(trackChanged)
        track.toolTip="播放时切换，比较同一位置的声音"
        tone.toolTip="口播减轻低频、平衡音量。清晰突出字头，温润略加厚中低频。原声始终保留。"
        check.isEnabled=false
        check.toolTip="先录一小段，再点这里查看本次原声电平和低频情况"
        noise.toolTip="减少稳定的风扇声、空调底噪。优先轻度。"
        for c in [tone,noise] { c.target=self; c.action=#selector(styleChanged) }
        tone.setAccessibilityLabel("音色")
        noise.setAccessibilityLabel("降噪")
        play.toolTip="播放或暂停"
        play.setAccessibilityLabel("播放或暂停")
        scrub.target=self
        scrub.action=#selector(scrubChanged)
        scrub.isContinuous=true
        scrub.setAccessibilityLabel("回听进度")
        use.toolTip="标记当前音轨，用于后续视频剪辑。不会上传或发布。"
        main.toolTip="开始或停止录音    ⌘ R"
        pause.toolTip="暂停或继续    空格"
        delay.state = .on
        delay.font = .systemFont(ofSize:13,weight:.medium)
        delay.target=self
        delay.action=#selector(saveSettings)
        hint.alignment = .right
        restoreSettings()
    }
    required init?(coder: NSCoder) { fatalError() }
    private func restoreSettings() {
        let d=UserDefaults.standard
        d.register(defaults:["voice.tone":3,"voice.noise":1,"voice.rate":305,"voice.size":27,"voice.scroll":0,"voice.workflow":0,"voice.delay":true])
        let old=max(0,min(SoundStyle.colors.count-1,d.integer(forKey:"voice.tone")))
        #if STUDIO_CHECK
        tone.selectedSegment=3
        #else
        // Upgrade only the old default pair. Never change an already selected take.
        let upgrade = !d.bool(forKey:"voice.narrationIntroduced") && old==1 && d.integer(forKey:"voice.noise")==1
        tone.selectedSegment = upgrade ? 3 : old
        d.set(tone.selectedSegment,forKey:"voice.tone")
        d.set(true,forKey:"voice.narrationIntroduced")
        #endif
        noise.selectedSegment=max(0,min(2,d.integer(forKey:"voice.noise")))
        rateSlider.doubleValue=d.double(forKey:"voice.rate")
        prompt.pointSize=CGFloat(max(19,min(45,d.integer(forKey:"voice.size"))))
        delay.state=d.bool(forKey:"voice.delay") ? .on : .off
        scrollMode.selectedSegment=max(0,min(2,d.integer(forKey:"voice.scroll")))
        workflow.selectedSegment=max(0,min(1,d.integer(forKey:"voice.workflow")))
        updateScroll()
        updateLength()
        updateHint()
    }
    @objc private func saveSettings() {
        #if !STUDIO_CHECK
        let d=UserDefaults.standard
        d.set(tone.selectedSegment,forKey:"voice.tone")
        d.set(noise.selectedSegment,forKey:"voice.noise")
        d.set(rate,forKey:"voice.rate")
        d.set(Int(prompt.pointSize),forKey:"voice.size")
        d.set(scrollMode.selectedSegment,forKey:"voice.scroll")
        d.set(workflow.selectedSegment,forKey:"voice.workflow")
        d.set(delay.state == .on,forKey:"voice.delay")
        #endif
    }
    func present(_ script: Manuscript) {
        title.stringValue = script.title
        title.toolTip = script.title
        wordCount = script.count
        prompt.load(script)
        updateLength()
    }
    func setStatus(_ text:String, color:NSColor=muted) {
        status.stringValue=text
        status.textColor=color
        status.toolTip=text
    }
    func resetMeter() {
        meter.peak = -100
        meter.volume = -100
        db.stringValue="−∞ dB"
        micHelp.textColor=muted
        micHelp.stringValue="录音时显示输入电平"
        micHelp.toolTip=nil
    }
    func displayLevel(_ avg:Float, _ peak:Float, _ warn:Bool) {
        meter.peak=peak
        meter.volume=avg
        db.stringValue=peak < -90 ? "−∞ dB" : String(format:"%.0f dB",peak)
        micHelp.textColor=warn ? accent : muted
        micHelp.stringValue=warn ? "音量偏高，稍微离远一点" : (avg < -65 ? "当前声音很轻" : "说话时峰值建议 −12 至 −6 dB")
    }
    private func changeSize(_ delta:CGFloat) {
        prompt.pointSize=max(19,min(45,prompt.pointSize+delta))
        prompt.typeset()
        saveSettings()
    }
    private func updateLength() {
        readingRate.stringValue="\(rate) 字/分"
        let seconds=Double(wordCount*60)/Double(max(1,rate))
        if inParts {
            chapters.countLabel.stringValue=autoscroll ? "\(wordCount) 字 · \(clockString(seconds))" : "本段 \(wordCount) 字"
        } else {
            length.stringValue=autoscroll ? "\(wordCount) 字   ·   约 \(clockString(seconds))" : "\(wordCount) 字   ·   整篇录音"
        }
    }
    @objc private func workflowChanged() {
        studio?.switchRecordingMode()
        saveSettings()
    }
    @objc private func scrollChanged() {
        studio?.stopRehearsal()
        prompt.clearFollow()
        updateScroll()
        updateLength()
        saveSettings()
        studio?.refresh()
    }
    func updateScroll() {
        let showRate=autoscroll || (studio?.rehearsal == true && !voiceFollow)
        rateSlider.isHidden = !showRate
        readingRate.isHidden = !showRate
        followHint.isHidden = showRate
        followHint.stringValue=voiceFollow ? (studio?.rehearsal == true ? "模拟高亮 · 未开麦" : "按实际朗读位置高亮 · 支持跳读") : "手动滑动文稿"
    }
    func updateHint() {
        switch style.color {
        case 1: fxHint.stringValue="提亮人声，轻压动态，保留原音高"
        case 3: fxHint.stringValue="减轻低频，平衡重音和句尾响度"
        case 2: fxHint.stringValue="增加厚度，柔化高频，保留原音高"
        default: fxHint.stringValue=style.clean == 0 ? "仅保存原声，不自动处理" : "仅降噪和限制峰值，不调整音色"
        }
    }
    @objc func rateChanged() { updateLength(); saveSettings() }
    @objc func historyChanged() { studio?.chooseHistory() }
    @objc func trackChanged() { studio?.swapTrack() }
    @objc func styleChanged() { updateHint(); saveSettings(); studio?.styleChanged() }
    @objc func scrubChanged() { studio?.seek() }

    override func layout() {
        super.layout()
        let w=bounds.width, h=bounds.height
        let right:CGFloat=302, gap:CGFloat=16, pad:CGFloat=20
        let left=w-2*pad-gap-right, area=h-180
        let r=right-40
        logo.place(92,19,32,32)
        brand.place(135,21,112,28)
        byline.place(243,27,155,19)
        workflow.place(w/2-86,18,172,33)
        byline.isHidden=w<948
        loadFile.place(w-pad-260,17,120,36)
        showFolder.place(w-pad-130,17,130,36)
        board.place(pad,70,left,area)
        side.place(w-right-pad,70,right,area)
        bar.place(pad,h-94,w-2*pad,76)
        title.place(26,16,left-250,24)
        length.place(26,43,left-250,18)
        smaller.place(left-204,21,39,32)
        bigger.place(left-159,21,42,32)
        rewind.place(left-111,21,94,32)
        chapters.isHidden = !inParts
        chapters.place(22,75,left-44,80)
        let top:CGFloat=inParts ? 164 : 76
        topRule.place(24,top,left-48,1)
        bottomRule.place(24,area-61,left-48,1)
        let hasCue = inParts && area>515
        nextCue.isHidden = !hasCue
        nextCue.place(28,area-96,left-58,21)
        prompt.place(29,top+17,left-47,area-top-(hasCue ? 122 : 91))
        scrollMode.place(20,area-48,197,33)
        let sliderW=min(175,left-440)
        rateSlider.place(233,area-44,sliderW,24)
        readingRate.place(242+sliderW,area-41,95,20)
        followHint.place(233,area-42,left-346,21)
        preview.place(left-100,area-47,80,32)

        let gapY = min(16, max(0,(area-474)/7))
        micHead.place(20,14+gapY*0.35,80,22)
        check.place(88,10+gapY*0.35,95,28)
        inputButton.place(190,10+gapY*0.35,96,28)
        mic.place(20,41+gapY*0.6,r,21)
        meter.place(20,69+gapY*0.9,r,13)
        micHelp.place(20,88+gapY,210,19)
        db.place(right-83,88+gapY,63,19)
        let a:CGFloat=114+gapY*1.7
        line1.place(20,a,r,1)
        fxHead.place(20,a+12+gapY*0.35,98,22)
        local.place(121,a+16+gapY*0.35,r-101,18)
        toneTitle.place(20,a+50+gapY,42,20)
        tone.place(65,a+43+gapY,r-45,31)
        noiseTitle.place(20,a+89+gapY*1.5,42,20)
        noise.place(65,a+82+gapY*1.5,r-45,31)
        fxHint.place(20,a+120+gapY*1.65,r,19)
        let b:CGFloat=a+150+gapY*2.35
        line2.place(20,b,r,1)
        playHead.place(20,b+13+gapY*0.45,66,24)
        history.place(78,b+10+gapY*0.45,r-56,28)
        track.place(18,b+47+gapY,r+4,31)
        play.place(20,b+89+gapY*1.6,33,33)
        scrub.place(63,b+95+gapY*1.6,r-105,22)
        playTime.place(right-78,b+97+gapY*1.6,58,19)
        render.place(20,b+135+gapY*2.3,r/2-13,35)
        use.place(15+r/2,b+135+gapY*2.3,r/2+5,35)
        let barW=bar.bounds.width
        timer.place(24,8,174,39)
        status.place(25,48,barW/2-182,21)
        main.place(barW/2-145,14,178,48)
        pause.place(barW/2+45,16,100,44)
        delay.place(barW-134,14,112,23)
        hint.place(barW-222,44,198,18)
    }
}
