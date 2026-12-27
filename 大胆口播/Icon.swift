import Foundation
import CoreGraphics
import ImageIO

let dest=URL(fileURLWithPath:CommandLine.arguments[1])
for unit in [16,32,128,256,512] {
    for scale in 1...2 {
        let dim=unit*scale
        let color=CGColorSpaceCreateDeviceRGB()
        let ctx=CGContext(data:nil,width:dim,height:dim,bitsPerComponent:8,bytesPerRow:0,space:color,bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)!
        ctx.scaleBy(x:CGFloat(dim)/1024,y:CGFloat(dim)/1024)
        func rounded(_ x:CGFloat,_ y:CGFloat,_ w:CGFloat,_ h:CGFloat,_ r:CGFloat) {
            ctx.addPath(CGPath(roundedRect:.init(x:x,y:y,width:w,height:h),cornerWidth:r,cornerHeight:r,transform:nil))
        }
        ctx.saveGState()
        ctx.setShadow(offset:CGSize(width:0,height:-16),blur:34,color:CGColor(gray:0,alpha:0.26))
        rounded(91,91,842,842,200)
        ctx.setFillColor(red:0.88,green:0.25,blue:0.18,alpha:1)
        ctx.fillPath()
        ctx.restoreGState()
        ctx.setFillColor(gray:1,alpha:1)
        for (i,x) in [190,381,610,355,180].enumerated() {
            let h=CGFloat(x)
            rounded(CGFloat(212+i*129),512-h/2,84,h,42)
            ctx.fillPath()
        }
        let suffix=scale==2 ? "@2x":""
        let url=dest.appendingPathComponent("icon_\(unit)x\(unit)\(suffix).png")
        let out=CGImageDestinationCreateWithURL(url as CFURL,"public.png" as CFString,1,nil)!
        CGImageDestinationAddImage(out,ctx.makeImage()!,nil)
        precondition(CGImageDestinationFinalize(out))
    }
}
