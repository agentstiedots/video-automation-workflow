import AppKit

extension NSColor {
    convenience init(_ rgb: Int) {
        self.init(srgbRed: CGFloat((rgb >> 16) & 255) / 255,
                  green: CGFloat((rgb >> 8) & 255) / 255,
                  blue: CGFloat(rgb & 255) / 255, alpha: 1)
    }
}
let ink = NSColor(0x202D30), muted = NSColor(0x637171), mint = NSColor(0x9EE5C4)
let green = NSColor(0x11654F), accent = NSColor(0xDA4637), paper = NSColor(0xEFF2EF)
let charcoal = NSColor(0x192A2D), smoke = NSColor(0xD9E1DF), fog = NSColor(0xB5C9C7)

extension NSView {
    func place(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat) {
        frame = NSRect(x: x, y: y, width: max(1, w), height: max(1, h))
    }
    func surface(_ color: NSColor, _ radius: CGFloat) {
        wantsLayer = true
        layer?.backgroundColor = color.cgColor
        layer?.cornerRadius = radius
        layer?.cornerCurve = .continuous
    }
    @discardableResult func add<T: NSView>(_ child: T) -> T {
        addSubview(child)
        return child
    }
}
class Panel: NSView {
    override var isFlipped: Bool { true }
}
func label(_ s: String, _ size: CGFloat = 14, _ weight: NSFont.Weight = .regular,
           _ fg: NSColor = ink, mono: Bool = false) -> NSTextField {
    let l = NSTextField(labelWithString: s)
    l.font = mono ? .monospacedDigitSystemFont(ofSize: size, weight: weight) : .systemFont(ofSize: size, weight: weight)
    l.textColor = fg
    l.lineBreakMode = .byTruncatingTail
    l.maximumNumberOfLines = 1
    return l
}
func symbol(_ name: String, _ size: CGFloat = 14) -> NSImage? {
    NSImage(systemSymbolName: name, accessibilityDescription: nil)?
        .withSymbolConfiguration(.init(pointSize: size, weight: .medium))
}

final class ActionButton: NSButton {
    private var callback: () -> Void = {}
    var fill = NSColor.clear { didSet { refresh() } }
    var foreground = ink { didSet { refresh() } }
    init(_ title: String, _ imageName: String = "", _ bg: NSColor = .clear,
         _ fg: NSColor = ink, _ size: CGFloat = 14, radius: CGFloat = 9, action: @escaping () -> Void) {
        super.init(frame: .zero)
        self.title = title
        callback = action
        font = .systemFont(ofSize: size, weight: .medium)
        isBordered = false
        bezelStyle = .regularSquare
        setButtonType(.momentaryChange)
        focusRingType = .exterior
        if !imageName.isEmpty {
            image = symbol(imageName, size)
            imagePosition = title.isEmpty ? .imageOnly : .imageLeading
        }
        imageScaling = .scaleNone
        imageHugsTitle = true
        target = self
        self.action = #selector(pressAction)
        surface(bg, radius)
        fill = bg
        foreground = fg
        refresh()
    }
    required init?(coder: NSCoder) { fatalError() }
    @objc private func pressAction() { callback() }
    func refresh() {
        layer?.backgroundColor = fill.cgColor
        contentTintColor = foreground
        attributedTitle = NSAttributedString(string: title,
            attributes: [.foregroundColor: foreground, .font: font ?? .systemFont(ofSize: 14)])
        alphaValue = isEnabled ? 1 : 0.45
    }
    func change(_ text: String, _ icon: String? = nil, _ bg: NSColor? = nil) {
        title = text
        if let icon = icon { image = symbol(icon, font?.pointSize ?? 14) }
        if let bg = bg { fill = bg }
        refresh()
    }
    override var isEnabled: Bool { didSet { refresh() } }
}

final class LevelMeter: NSView {
    var volume: Float = -100 { didSet { needsDisplay = true } }
    var peak: Float = -100
    override func draw(_ dirtyRect: NSRect) {
        let count = 36
        for i in 0..<count {
            let v = Float(i) * 60 / Float(count) - 60
            let on = v <= volume || (peak >= v && peak < v + 1.67)
            let color = v > -4 ? accent : (v > -12 ? NSColor(0xD6A143) : NSColor(0x238563))
            (on ? color : NSColor(0xE1E8E6)).setFill()
            let w = bounds.width / CGFloat(count)
            NSBezierPath(roundedRect: NSRect(x: CGFloat(i)*w, y: 0, width: w-2, height: bounds.height),
                         xRadius: 2, yRadius: 2).fill()
        }
    }
}

final class Logo: NSView {
    override func draw(_ dirtyRect: NSRect) {
        accent.setFill()
        NSBezierPath(roundedRect: bounds, xRadius: 9, yRadius: 9).fill()
        NSColor.white.setFill()
        for (idx, fraction) in [0.22,0.48,0.68,0.4,0.23].enumerated() {
            let w = bounds.width, h = w * CGFloat(fraction)
            let x = w*(0.16 + CGFloat(idx)*0.147)
            NSBezierPath(roundedRect: .init(x: x,y:(w-h)/2,width:w*0.092,height:h),xRadius:w*0.046,yRadius:w*0.046).fill()
        }
    }
}

// A read-only prompter. AppKit draws only the visible text and keeps manual scrolling available.
final class Prompter: Panel {
    let text = NSTextView(frame: .zero)
    let scroll = NSScrollView(frame: .zero)
    var pointSize: CGFloat = 27
    private var body = ""
    private var lastWidth: CGFloat = 0
    private var glyphCount = 1
    private var offset: CGFloat = 0
    private var lastPosition: CGFloat = 0
    private var runHeight: CGFloat = 0
    private var lead: CGFloat?
    private var demoTime=0.0, demoCount=0
    private var demoText:[Character]=[]
    private let cursor = SpeechCursor()
    private(set) var spokenRange: NSRange?
    private(set) var upcoming: NSRange?
    private var lastMatchTime = 0.0
    private var pace = 5.0

    override init(frame: NSRect) {
        super.init(frame: frame)
        scroll.drawsBackground = false
        scroll.hasVerticalScroller = true
        scroll.scrollerStyle = .overlay
        scroll.scrollerKnobStyle = .light
        scroll.autohidesScrollers = true
        scroll.verticalScrollElasticity = .none
        text.isEditable = false
        text.isSelectable = true
        text.drawsBackground = false
        text.isRichText = false
        text.isVerticallyResizable = false
        text.isHorizontallyResizable = false
        text.textContainerInset = .zero
        text.textContainer?.lineFragmentPadding = 0
        text.textContainer?.widthTracksTextView = false
        text.textContainer?.heightTracksTextView = false
        text.textContainer?.lineBreakMode = .byWordWrapping
        text.textColor = .white
        scroll.documentView = text
        add(scroll)
    }
    required init?(coder: NSCoder) { fatalError() }
    override func layout() {
        super.layout()
        scroll.frame = bounds
        if abs(bounds.width-lastWidth)>1 || text.frame.height < bounds.height { typeset() }
    }
    func load(_ manuscript: Manuscript) {
        clearFollow()
        body = manuscript.text
        cursor.load(body.components(separatedBy:"\n").filter { !$0.trimmingCharacters(in:.whitespaces).isEmpty }.joined(separator:"\n"))
        glyphCount = max(1, manuscript.count)
        typeset()
        top()
    }
    func typeset() {
        guard bounds.width>50, let box=text.textContainer, let manager=text.layoutManager else { return }
        let ratio = scroll.contentView.bounds.minY / max(runHeight,1)
        lastWidth = bounds.width
        let style = NSMutableParagraphStyle()
        style.lineSpacing = pointSize*0.32
        style.paragraphSpacing = pointSize*0.48
        style.lineBreakMode = .byWordWrapping
        let formatted = NSMutableAttributedString()
        for part in body.components(separatedBy: "\n").filter({ !$0.trimmingCharacters(in:.whitespaces).isEmpty }) {
            let lead = formatted.length == 0
            let message = (lead ? "" : "\n") + part
            formatted.append(NSAttributedString(string: message, attributes: [
                .font: NSFont.systemFont(ofSize: pointSize, weight: lead ? .semibold : .medium),
                .foregroundColor: lead ? mint : NSColor(0xF2F6F5), .paragraphStyle: style]))
        }
        box.containerSize = .init(width: bounds.width-12, height: .greatestFiniteMagnitude)
        text.textStorage?.setAttributedString(formatted)
        manager.ensureLayout(for: box)
        runHeight = ceil(manager.usedRect(for: box).height)
        text.frame = NSRect(x: 0, y: 0, width: bounds.width, height: max(bounds.height, runHeight+32))
        move(ratio * runHeight)
        if let r=spokenRange, NSMaxRange(r)<=text.string.utf16.count {
            manager.addTemporaryAttributes([.backgroundColor:mint,.foregroundColor:charcoal],forCharacterRange:r)
        }
    }
    private func move(_ y: CGFloat) {
        offset = min(max(0,y),max(0,text.frame.height-scroll.contentSize.height))
        scroll.contentView.scroll(to: NSPoint(x:0,y:offset))
        scroll.reflectScrolledClipView(scroll.contentView)
        lastPosition = scroll.contentView.bounds.minY
    }
    func top() { clearFollow(); lead=nil; move(0) }
    func prepareDemo() {
        top()
        demoTime=0
        demoCount=0
        demoText=Array(text.string)
    }
    func demoFinished(seconds:Double) -> Bool {
        demoTime += seconds
        let count=min(Int(demoTime*5.5),demoText.count)
        if count>demoCount {
            demoCount=count
            follow(String(demoText[max(0,count-44)..<count]))
        }
        return count>=demoText.count && demoTime > Double(count)/5.5 + 0.8
    }
    func clearCue() {
        if let r=upcoming,NSMaxRange(r)<=text.string.utf16.count {
            text.layoutManager?.removeTemporaryAttribute(.underlineStyle,forCharacterRange:r)
            text.layoutManager?.removeTemporaryAttribute(.underlineColor,forCharacterRange:r)
        }
        upcoming=nil
    }
    func clearFollow() {
        clearCue()
        lastMatchTime=0
        pace=5
        cursor.reset()
        if let r=spokenRange, NSMaxRange(r) <= text.string.utf16.count {
            text.layoutManager?.removeTemporaryAttribute(.backgroundColor,forCharacterRange:r)
            text.layoutManager?.removeTemporaryAttribute(.foregroundColor,forCharacterRange:r)
        }
        spokenRange=nil
    }
    @discardableResult func follow(_ phrase:String) -> Bool {
        guard let r=cursor.locate(phrase), NSMaxRange(r)<=text.string.utf16.count,
              let lm=text.layoutManager, let box=text.textContainer else { return false }
        let now=ProcessInfo.processInfo.systemUptime
        let elapsed=now-lastMatchTime
        lastMatchTime=now
        clearCue()
        if let old=spokenRange {
            let delta=NSMaxRange(r)-NSMaxRange(old)
            if delta>0 && delta<7 && elapsed>0.06 && elapsed<0.85 {
                pace=pace*0.62+min(9.0,Double(delta)/elapsed)*0.38
            } else if delta<0 || delta>=7 { pace=5 }
            lm.removeTemporaryAttribute(.backgroundColor,forCharacterRange:old)
            lm.removeTemporaryAttribute(.foregroundColor,forCharacterRange:old)
        }
        lm.addTemporaryAttributes([.backgroundColor:mint,.foregroundColor:charcoal],forCharacterRange:r)
        spokenRange=r
        upcoming=cursor.lookAhead(pace>=5.4 ? 2 : 1)
        if let cue=upcoming {
            lm.addTemporaryAttributes([.underlineColor:mint,.underlineStyle:NSUnderlineStyle.thick.rawValue],forCharacterRange:cue)
        }
        let last=lm.glyphRange(forCharacterRange:NSRange(location:NSMaxRange(upcoming ?? r)-1,length:1),actualCharacterRange:nil)
        let line=lm.boundingRect(forGlyphRange:last,in:box)
        let visible=scroll.contentView.bounds
        if line.maxY>visible.minY+visible.height*0.53 || line.minY<visible.minY+visible.height*0.1 {
            move(line.minY-visible.height*0.28)
        }
        return true
    }
    var atBottom: Bool { scroll.contentView.bounds.maxY >= text.frame.height-1 }
    func advance(seconds: Double, rate: Int) {
        let actual = scroll.contentView.bounds.minY
        if abs(lastPosition-actual)>1 { offset=actual; lead=0 }
        let distance = runHeight*CGFloat(seconds)*CGFloat(rate)/CGFloat(60*glyphCount)
        let remaining = lead ?? min(120,bounds.height*0.24)
        lead = max(0,remaining-distance)
        if distance > remaining { move(offset + distance - remaining) }
    }
}
