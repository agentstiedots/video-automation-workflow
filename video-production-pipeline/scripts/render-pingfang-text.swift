import AppKit
import CoreText

let args = CommandLine.arguments
let supportedFaces = Set(["PingFangSC-Regular", "PingFangSC-Medium", "PingFangSC-Semibold"])
guard args.count == 6, supportedFaces.contains(args[1]), let size = Double(args[2]),
    size.isFinite, size > 0, args[3].count == 6, let hex = UInt32(args[3], radix: 16),
    !args[5].isEmpty else {
    fputs("Usage: swift render-pingfang-text.swift PingFangSC-Semibold 72 221C1A output.png text\n", stderr)
    exit(1)
}
let name = args[1]
let value = args[5]
let font = CTFontCreateWithName(name as CFString, size, nil)
guard CTFontCopyPostScriptName(font) as String == name else {
    fputs("Font did not resolve to \(name)\n", stderr)
    exit(2)
}
let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!
let color = CGColor(colorSpace: colorSpace, components: [CGFloat((hex >> 16) & 255)/255, CGFloat((hex >> 8) & 255)/255, CGFloat(hex & 255)/255, 1])!
let attributes: [NSAttributedString.Key: Any] = [
    NSAttributedString.Key(rawValue: kCTFontAttributeName as String): font,
    NSAttributedString.Key(rawValue: kCTForegroundColorAttributeName as String): color
]
let text = NSAttributedString(string: value, attributes: attributes)
let line = CTLineCreateWithAttributedString(text)
let runs = CTLineGetGlyphRuns(line) as! [CTRun]
for run in runs {
    let attr = CTRunGetAttributes(run) as NSDictionary
    guard let face = attr[kCTFontAttributeName as String], CFGetTypeID(face as CFTypeRef) == CTFontGetTypeID() else { exit(3) }
    let actual = CTFontCopyPostScriptName(face as! CTFont) as String
    guard actual == name else {
        fputs("Unexpected font in \(value): \(actual)\n", stderr)
        exit(4)
    }
}
var ascent: CGFloat = 0
var descent: CGFloat = 0
let width = CTLineGetTypographicBounds(line, &ascent, &descent, nil)
let bounds = CTLineGetBoundsWithOptions(line, [.useGlyphPathBounds])
let left = min(0, bounds.minX)
let bottom = min(-descent, bounds.minY)
let pad: CGFloat = 2
let canvasW = max(1, Int(ceil(max(width, bounds.maxX) - left + 2 * pad)))
let canvasH = max(1, Int(ceil(max(ascent, bounds.maxY) - bottom + 2 * pad)))
let ctx = CGContext(data: nil, width: canvasW, height: canvasH, bitsPerComponent: 8, bytesPerRow: 0, space: colorSpace, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
ctx.setAllowsFontSubpixelPositioning(true)
ctx.textPosition = CGPoint(x: pad-left, y: pad-bottom)
CTLineDraw(line, ctx)
let image = NSBitmapImageRep(cgImage: ctx.makeImage()!)
let data = image.representation(using: .png, properties: [:])!
try data.write(to: URL(fileURLWithPath: args[4]))
