import Foundation
import AVFoundation

enum SegmentTests {
    static func run(in root: URL,script:Manuscript) throws {
        let source=URL(fileURLWithPath:"稿件/人人开发之后.txt")
        let plan=ReadingPlan(script:script,source:source,recordings:root)
        precondition(plan.usesCues && plan.parts.count==14)
        precondition(plan.parts.map{$0.script.text}.joined(separator:"\n\n")==script.text)
        let edited=Manuscript(title:script.title,text:script.text+"，另起一句。")
        let revision=ReadingPlan(script:edited,source:source,recordings:root)
        precondition(plan.folder != revision.folder)
        let other=Manuscript(title:"中文测试",text:"开始读。\n\n"+String(repeating:"我们测试自动分段。",count:35))
        let auto=ReadingPlan(script:other,source:root.appendingPathComponent("新稿.txt"),recordings:root)
        precondition(!auto.usesCues && auto.parts.count>2)
        precondition(auto.parts.map{$0.script.text}.joined()==other.text.replacingOccurrences(of:"\n\n",with:""))
        try testFollow(script)
        try testJoin(plan,root)
        try testCapture(root)
    }

    private static func testFollow(_ script:Manuscript) throws {
        let cursor=SpeechCursor()
        let main=script.text as NSString
        cursor.load(script.text)
        func hit(_ phrase:String, _ match:String) {
            let r=cursor.locate(phrase)
            precondition(r != nil && main.substring(with:r!).hasSuffix(match),"Did not find \(match)")
        }
        hit("当你","当你")
        precondition(cursor.lookAhead(2)?.length==2)
        hit("当你们公司的每一个人都能独立开发应用","开发应用")
        precondition(cursor.locate("好天气适合散步")==nil)
        hit("跳过开头了600块看板同时刷新","六百块看板同时刷新")
        hit("出库单优先，第一工人查工资","工人查工资")
        hit("车间误报了100件","一百件")
        hit("那企业的治理能力跟上了吗","治理能力跟上了吗")
        hit("对我来说，最成功的一天","最成功的一天")
        hit("车间里一位师父每天把一张表里的数字","里的数字")
        precondition(cursor.locate("车间里一位师父每天把一张表里的数字")==nil)
        cursor.reset()
        hit("当你们公司的每一个人都能独立开发应用","开发应用")
        precondition(cursor.lookAhead(2)==nil)
        hit("当你们公司的每一个人都能独立开发应用，工资表只能","工资表只能")
        hit("当你们公司的每一个人都能独立开发应用，工资表只能，那企业的治理能力","治理能力")
        hit("第一工人查工资","工人查工资")
        cursor.load("甲乙丙丁戊。隔开很多个字之后，甲乙丙丁戊。")
        precondition(cursor.locate("乙") == nil)
        cursor.load("🍀 现场 600 块看板。")
        let r=cursor.locate("现场六百块看板")!
        precondition(NSMaxRange(r)==("🍀 现场 600 块看板" as NSString).length)
        print("PASS 14 exact sections, revision isolation, auto-split, speech jump, backtrack, numbers, UTF-16 and pauses")
    }
    private static func makeClip(_ url:URL,_ amplitude:Float) throws {
        let f=try AVAudioFile(forWriting:url,settings:LocalAudio.recordingSettings)
        let b=AVAudioPCMBuffer(pcmFormat:f.processingFormat,frameCapacity:48_000)!
        b.frameLength=b.frameCapacity
        let pcm=b.floatChannelData![0]
        for i in 0..<48_000 {
            pcm[i] = (12_000..<16_000).contains(i) || (32_000..<36_000).contains(i) ? amplitude : 0
        }
        try f.write(from:b)
    }
    private static func contents(_ url:URL) throws -> [Float] {
        let file=try AVAudioFile(forReading:url)
        let b=AVAudioPCMBuffer(pcmFormat:file.processingFormat,frameCapacity:AVAudioFrameCount(file.length))!
        try file.read(into:b)
        return Array(UnsafeBufferPointer(start:b.floatChannelData![0],count:Int(b.frameLength)))
    }
    private static func testJoin(_ plan:ReadingPlan,_ root:URL) throws {
        var originals=[URL]()
        for (i,p) in plan.parts.enumerated() {
            let t=try Take.new(in:p.folder,text:p.script)
            try makeClip(t.raw,Float(i+1)/30)
            originals.append(t.raw)
            if i != 5 { try t.select(t.raw,root:p.folder) }
        }
        do {
            _ = try Stitch.export(plan,into:root,trim:true)
            preconditionFailure("Missing section should have stopped export")
        } catch is StudioIssue {}
        precondition(Take.all(in:root).isEmpty)
        let p=plan.parts[5]
        let replacement=try Take.new(in:p.folder,text:p.script)
        try makeClip(replacement.raw,0.66)
        let chosen=replacement.track(SoundStyle(color:2,clean:1))
        try makeClip(chosen,0.71)
        try replacement.select(chosen,root:p.folder)
        let before=try originals.map {try Data(contentsOf:$0)}
        let rawSelected=try Data(contentsOf:chosen)
        let a=try Stitch.export(plan,into:root,trim:false)
        let b=try Stitch.export(plan,into:root,trim:true)
        precondition(a.dir != b.dir && Take.all(in:root).count==2)
        let whole=try contents(a.joined)
        let plain=try contents(b.raw)
        let mixed=try contents(b.joined)
        precondition(whole.count==48_000*14)
        let frames=24_000+5760+7200
        precondition(mixed.count==frames*14+3840*13 && plain.count==mixed.count)
        for i in 0..<14 {
            let offset=i*(frames+3840)
            let expected:Float = i==5 ? 0.71 : Float(i+1)/30
            precondition(abs(whole[i*48_000+12_000]-expected)<0.000001)
            precondition(abs(mixed[offset+5760]-expected)<0.000001)
            precondition(abs(mixed[offset+5760+23_999]-expected)<0.000001)
            precondition(mixed[offset+5760+12_000]==0)
            if i>0 { precondition(mixed[offset-1500]==0) }
        }
        precondition(abs(plain[5*(frames+3840)+5760]-0.66)<0.000001)
        let after=try originals.map {try Data(contentsOf:$0)}
        let check=try Data(contentsOf:chosen)
        precondition(before==after && rawSelected==check)
        let json=try Data(contentsOf:b.dir.appendingPathComponent("分段时间轴.json"))
        let map=try JSONSerialization.jsonObject(with:json) as! [String:Any]
        precondition(map["总帧数"] as? Int==mixed.count && (map["段落"] as? [[String:Any]])?.count==14)
        print("PASS stitch raw + chosen, missing-section rejection, two exports, timing map, all boundaries, internal pauses, \(mixed.count) frames")
    }
    private static func testCapture(_ root:URL) throws {
        for (rate,ch) in [(48_000,1),(44_100,2),(16_000,1)] {
            let format=AVAudioFormat(standardFormatWithSampleRate:Double(rate),channels:AVAudioChannelCount(ch))!
            let file=root.appendingPathComponent("mic-\(rate).wav")
            let writer=try MicWriter(url:file,format:format)
            let b=AVAudioPCMBuffer(pcmFormat:format,frameCapacity:AVAudioFrameCount(rate/20))!
            b.frameLength=b.frameCapacity
            for c in 0..<ch {
                for i in 0..<Int(b.frameLength) { b.floatChannelData![c][i]=0.2*sin(Float(i)*0.13) }
            }
            for _ in 0..<20 { precondition(writer.append(b)); usleep(2_000) }
            precondition(writer.peak > -15 && writer.average > -19 && writer.close())
            let f=try AVAudioFile(forReading:file)
            print("Mic simulation",rate,ch,f.length)
            precondition(abs(f.length-48_000)<=2 && f.fileFormat.streamDescription.pointee.mBitsPerChannel==24)
        }
        print("PASS offline microphone writer, sample rates and meters")
    }
}
