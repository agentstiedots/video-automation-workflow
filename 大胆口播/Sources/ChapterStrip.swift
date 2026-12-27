import AppKit

final class ChapterStrip: Panel {
    weak var owner:StudioView?
    private let tile=NSColor(0x2A4143)
    let chooser=NSPopUpButton(frame:.zero,pullsDown:false)
    let countLabel=label("",13,.medium,fog,mono:true)
    lazy var previous=ActionButton("","chevron.left",tile,smoke,13){ [weak self] in self?.owner?.studio?.previousPart() }
    lazy var next=ActionButton("","chevron.right",tile,smoke,13){ [weak self] in self?.owner?.studio?.nextPart() }
    lazy var join=ActionButton(" 拼接全篇","waveform",mint,charcoal,13){ [weak self] in self?.owner?.studio?.joinParts() }
    private(set) var numbers:[ActionButton]=[]
    private var start=0
    private var index=0
    private var count=0

    override init(frame:NSRect) {
        super.init(frame:frame)
        for v in [chooser,countLabel,previous,next,join] as [NSView] { add(v) }
        chooser.appearance=NSAppearance(named:.darkAqua)
        chooser.font = .systemFont(ofSize:14,weight:.medium)
        chooser.controlSize = .large
        chooser.cell?.lineBreakMode = .byTruncatingTail
        chooser.target=self
        chooser.action=#selector(pick)
        chooser.setAccessibilityLabel("选择要录制的段落")
        previous.toolTip="上一段    ⌘ ["
        next.toolTip="下一段    ⌘ ]"
        for i in 0..<14 {
            let button=ActionButton("1","",tile,smoke,13,radius:7){ [weak self] in
                guard let s=self else { return }
                s.owner?.studio?.showPart(s.start+i)
            }
            numbers.append(button)
            add(button)
        }
    }
    required init?(coder:NSCoder){ fatalError() }

    @objc private func pick() { owner?.studio?.showPart(chooser.indexOfSelectedItem) }
    func present(_ plan:ReadingPlan,index:Int,selected:Set<Int>,recorded:Set<Int>) {
        self.index=index
        count=plan.parts.count
        start = min(max(0,index-6),max(0,count-numbers.count))
        chooser.removeAllItems()
        for (i,p) in plan.parts.enumerated() {
            let tag=selected.contains(i) ? "  ✓" : recorded.contains(i) ? "  ○" : ""
            let name=String(format:"%02d",i+1)+"   "+p.name+tag
            chooser.addItem(withTitle:name)
            guard i>=start && i<start+numbers.count else { continue }
            let b=numbers[i-start]
            let current=i==index
            b.foreground=current ? charcoal : selected.contains(i) ? mint : recorded.contains(i) ? NSColor(0xFFCF93) : smoke
            b.change(String(i+1),nil,current ? mint : selected.contains(i) ? NSColor(0x1F4D43) : tile)
            b.layer?.borderWidth = selected.contains(i) ? 1 : 0
            b.layer?.borderColor = NSColor(0x428167).cgColor
            b.toolTip=name+"\n"+String(p.script.text.prefix(75))
            b.setAccessibilityLabel(name)
        }
        chooser.selectItem(at:index)
        join.toolTip=selected.count==count ? "按稿件顺序拼接已采用的录音，保留分段原声" : "每一段都采用一遍后即可拼接"
        needsLayout=true
    }
    func allowNavigation(_ ready:Bool, canJoin:Bool) {
        numbers.forEach { $0.isEnabled=ready }
        chooser.isEnabled=ready
        previous.isEnabled=ready && index>0
        next.isEnabled=ready && index+1<count
        join.isEnabled=ready && canJoin
    }
    override func layout() {
        super.layout()
        let w=bounds.width
        let n=min(numbers.count,count)
        let step = min(62, (w+5)/CGFloat(max(1,n)))
        for (i,b) in numbers.enumerated() {
            b.isHidden=i>=n
            b.place(step*CGFloat(i),0,step-5,29)
        }
        let menuW=min(278,w-326)
        previous.place(0,42,33,32)
        chooser.place(40,40,menuW,36)
        next.place(48+menuW,42,33,32)
        countLabel.place(95+menuW,48,w-215-menuW,20)
        join.place(w-113,41,113,34)
    }
}
