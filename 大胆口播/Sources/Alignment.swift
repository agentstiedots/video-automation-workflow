import Foundation

// Ranges are UTF-16 offsets in the displayed NSTextView. The spoken form can differ in punctuation and digits.
final class SpeechCursor {
    private struct Symbol {
        let value: UInt32
        let range: NSRange
    }
    private var text: NSString = ""
    private var script: [Symbol] = []
    private var byLast: [UInt32:[Int]] = [:]
    private var position: Int?
    private var previous = ""
    private var confirmed: [UInt32] = []
    private let numbers: NumberFormatter = {
        let format = NumberFormatter()
        format.locale = Locale(identifier:"zh_CN")
        format.numberStyle = .spellOut
        return format
    }()

    private func normalized(_ source: String) -> [Symbol] {
        let input = source as NSString
        var result: [Symbol] = []
        var i = 0
        while i < input.length {
            var span = input.rangeOfComposedCharacterSequence(at:i)
            var part = input.substring(with:span)
            if let c = part.first, c.isASCII && c.isNumber {
                var end = i+1
                while end < input.length && (48...57).contains(input.character(at:end)) { end += 1 }
                span.length = end-i
                part = input.substring(with:span)
                if part.count < 10, let n = Int(part) { part = numbers.string(from:NSNumber(value:n)) ?? part }
            }
            for s in part.lowercased().unicodeScalars where CharacterSet.alphanumerics.contains(s) {
                result.append(Symbol(value:s.value,range:span))
            }
            i += span.length
        }
        return result
    }

    func load(_ visibleText:String) {
        text = visibleText as NSString
        script = normalized(visibleText)
        byLast = Dictionary(grouping:script.indices, by:{ script[$0].value })
        reset()
    }
    func reset() {
        position = nil
        previous = ""
        confirmed=[]
    }

    // A short reading cue can extend the display without altering the matched position or
    // consuming words for subsequent alignment. Never predict over a punctuation break.
    func lookAhead(_ width:Int) -> NSRange? {
        guard let pos=position, width>0, pos+1<script.count else { return nil }
        let start=NSMaxRange(script[pos].range)
        var limit=start
        for i in (pos+1)...min(script.count-1,pos+width) {
            if script[i].range.location != limit { break }
            limit=NSMaxRange(script[i].range)
        }
        return limit>start ? NSRange(location:start,length:limit-start) : nil
    }

    // Match the end of a partial transcript. Fresh context can move either way. Single common words
    // should not move the page to a distant paragraph when a recognizer revises a partial result.
    func locate(_ transcription:String) -> NSRange? {
        let tail = String(transcription.suffix(44))
        guard tail != previous, !script.isEmpty else { return nil }
        previous = tail
        let sequence = normalized(tail).map(\.value)
        var words = Array(sequence.suffix(13))
        // A recognizer may keep the preceding sentence and append the newly read line.
        // At a discontinuity do not construct a false phrase by joining the two.
        if let pos=position, !confirmed.isEmpty, sequence.count>=confirmed.count+1 {
            for count in 1...min(sequence.count-confirmed.count,12) {
                guard sequence.dropLast(count).suffix(confirmed.count).elementsEqual(confirmed) else { continue }
                let fresh=sequence.suffix(count)
                if pos+1>=script.count || fresh.first != script[pos+1].value {
                    if count<3 {
                        // An isolated recognition error may be followed by the correct next character.
                        if count==2, pos+2<script.count, script[pos+2].value==fresh.last {
                            let matches = byLast[script[pos+2].value,default:[]].contains { $0>0 && script[$0-1].value==fresh.first }
                            if !matches { return mark(pos+2,tail:sequence) }
                        }
                        return nil
                    }
                    words=Array(fresh)
                }
                break
            }
        }
        guard words.count >= 2, let final = words.last else { return nil }
        let here = position ?? -1
        let ends=byLast[final] ?? []
        // Old transcript text can still be in the hypothesis after a skip. A unique fresh suffix
        // carries more information than a long, stale alignment near the previous paragraph.
        if words.count >= 3 {
            var only:Int?, length=2
            for end in ends where end>=2 {
                var k=1
                while k<min(words.count,end+1) && script[end-k].value==words[words.count-1-k] { k+=1 }
                if k>length { length=k; only=end }
                else if k==length { only=nil }
            }
            if let unique=only {
                return mark(unique,tail:sequence)
            }
        }
        var best = -1, highest = 0, tied = false
        for end in ends {
            let distance = abs(end-here)
            let near = distance <= 14
            var same = 0
            for k in 0..<min(words.count,end+1) {
                guard script[end-k].value == words[words.count-1-k] else { break }
                same += 1
            }
            var score = same*3
            // Accept one or two recognition mistakes, but require support from the newest syllables.
            if same < 6 && words.count >= 4 && end >= 3 {
                let length = min(end+1,words.count+2)
                var last = Array(repeating:0,count:length+1), row = last
                for word in words {
                    for j in 1...length {
                        let hit = script[end-length+j].value == word
                        row[j] = max(0,last[j-1]+(hit ? 3 : -3),last[j]-3,row[j-1]-3)
                    }
                    swap(&last,&row)
                }
                score = max(score, last[length])
            }
            let follow = near && end >= here-2
            if same == words.count && same <= 4 && distance > 5 { continue }
            let required = follow ? (end <= 3 || distance <= 4 ? 6 : 9) : 15
            guard score >= required else { continue }
            if same < 2 && (!follow || score < 12) { continue }
            if follow { score += distance <= 5 ? 4 : 2 }
            if score > highest { best = end; highest = score; tied = false }
            else if score == highest { tied = true }
        }
        guard best >= 0, !tied else { return nil }
        return mark(best,tail:sequence)
    }
    private func mark(_ best:Int, tail:[UInt32]) -> NSRange? {
        guard best != position else { return nil }
        if let p=position, best < p && p-best <= 2 { return nil }
        position = best
        confirmed=Array(tail.suffix(7))
        let end = NSMaxRange(script[best].range)
        var start = script[best].range.location
        let punctuation = CharacterSet(charactersIn:"。？！?!，；：,、. \n")
        for _ in 0..<22 where start > 0 {
            let prev = text.rangeOfComposedCharacterSequence(at:start-1)
            if text.substring(with:prev).rangeOfCharacter(from:punctuation) != nil { break }
            start = prev.location
        }
        return NSRange(location:start,length:end-start)
    }
}
