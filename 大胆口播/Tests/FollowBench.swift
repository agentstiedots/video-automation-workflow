import Foundation

// Deterministic comparison of the prompter with identical partial-transcript streams. No microphone or online ASR.
@main struct FollowBench {
    static func main() throws {
        let url=URL(fileURLWithPath:"稿件/人人开发之后.txt")
        let full=try Manuscript(at:url)
        let p=ReadingPlan(script:full,source:url,recordings:url.deletingLastPathComponent())
        let text=full.text as NSString
        let cursor=SpeechCursor()
        cursor.load(full.text)
        var latencies=[Int](), wrong=0, total=0, failed=0
        let samples=p.parts.map { $0.script.text }
        for (old,prev) in samples.enumerated() {
            for (idx,dest) in samples.enumerated() where idx != old && idx != old+1 {
                cursor.reset()
                _=cursor.locate(prev)
                let left=text.range(of:dest).location
                let lead=String(prev.suffix(24))
                var heard="", n=0, found=false, offPage=false
                for c in dest.prefix(32) {
                    heard.append(c)
                    if !c.isLetter && !c.isNumber {continue}
                    n += 1
                    if let r=cursor.locate(lead+heard) {
                        let pos=NSMaxRange(r)
                        let actual=left+heard.utf16.count
                        if pos==actual { latencies.append(n); found=true; break }
                        if abs(pos-NSMaxRange(text.range(of:prev)))>8 && abs(pos-actual)>6 { offPage=true }
                    }
                    if n>=14 { break }
                }
                if !found { failed+=1; latencies.append(15) }
                if offPage { wrong+=1 }
                total+=1
            }
        }
        latencies.sort()
        print("Jump tests",total,"median",latencies[total/2],"p90",latencies[Int(Double(total)*0.9)],"mean",Double(latencies.reduce(0,+))/Double(total),"miss",failed,"false jumps before match",wrong)
        cursor.reset()
        var transcript="", matched=0, miss=0, falsePositive=0
        for c in full.text {
            transcript.append(c)
            if !c.isLetter && !c.isNumber {continue}
            guard let r=cursor.locate(transcript) else { miss+=1;continue }
            if NSMaxRange(r) == transcript.utf16.count {matched+=1} else { falsePositive+=1 }
        }
        print("Continuous read: correct",matched,"hold",miss,"wrong",falsePositive)
        for arg in CommandLine.arguments.dropFirst() {
            let pieces=try String(contentsOfFile:arg).components(separatedBy:"\n")
            cursor.reset()
            let positions=pieces.compactMap{cursor.locate($0)}.map{NSMaxRange($0)}
            print("Recorded partials",pieces.count,"positions",positions)
        }
    }
}
