import Foundation
import CryptoKit

struct Passage {
    let name: String
    let script: Manuscript
    let folder: URL
    var selection: URL? { Take.selected(in: folder) }
}

struct ReadingPlan {
    let full: Manuscript
    let folder: URL
    let parts: [Passage]
    let usesCues: Bool
    private struct Cue: Decodable { let title: String; let start: String }

    init(script: Manuscript, source: URL, recordings: URL) {
        let markers = source.deletingPathExtension().appendingPathExtension("分段.json")
        let custom = Self.marked(script.text, at: markers)
        let chunks = custom ?? Self.automatic(script.text)
        // Never mix takes from two revisions with the same file name.
        let data = Data(([script.title, script.text] + chunks.map { $0.1 }).joined(separator: "\u{0}").utf8)
        let id = SHA256.hash(data: data).prefix(10).map { String(format:"%02x", $0) }.joined()
        let root = recordings.appendingPathComponent("分段", isDirectory:true)
            .appendingPathComponent(String(script.title.prefix(26)) + "-" + id, isDirectory:true)
        full = script
        folder = root
        usesCues = custom != nil
        parts = chunks.enumerated().map { index, pair in
            let number = String(format:"%02d",index+1)
            return Passage(name:pair.0, script:Manuscript(title:number + " " + pair.0, text:pair.1),
                           folder:root.appendingPathComponent(number,isDirectory:true))
        }
    }

    private static func marked(_ text: String, at url: URL) -> [(String,String)]? {
        guard let data = try? Data(contentsOf:url),
              let cues = try? JSONDecoder().decode([Cue].self,from:data), !cues.isEmpty else { return nil }
        var positions:[String.Index] = []
        var cursor = text.startIndex
        for cue in cues {
            guard !cue.title.isEmpty, !cue.start.isEmpty,
                  let match = text.range(of:cue.start, range:cursor..<text.endIndex),
                  match.lowerBound == text.startIndex || text[text.index(before:match.lowerBound)] == "\n"
            else { return nil }
            positions.append(match.lowerBound)
            cursor = match.upperBound
        }
        guard positions.first == text.startIndex else { return nil }
        positions.append(text.endIndex)
        return cues.enumerated().map { i, cue in
            (cue.title, String(text[positions[i]..<positions[i+1]]).trimmingCharacters(in:.whitespacesAndNewlines))
        }
    }

    // Keep deliberate paragraph breaks. Break very long paragraphs at a sentence or clause.
    private static func automatic(_ text: String) -> [(String,String)] {
        var result: [(String,String)] = []
        for raw in text.components(separatedBy:"\n\n") {
            let p = raw.trimmingCharacters(in:.whitespacesAndNewlines)
            guard !p.isEmpty else { continue }
            var line = "", count = 0
            func flush() {
                let body = line.trimmingCharacters(in:.whitespacesAndNewlines)
                if !body.isEmpty {
                    let name = String(body.replacingOccurrences(of:"\n",with:" ").prefix(12))
                    result.append((name, body))
                }
                count = 0
                line = ""
            }
            for c in p {
                let sentence = line.last.map { "。？！?!；;.\n".contains($0) } ?? false
                let clause = line.last.map { "，、,：: ".contains($0) } ?? false
                if !("」』”’）】》…！？".contains(c)) &&
                    ((count >= 45 && sentence) || (count >= 76 && clause) || count >= 110) { flush() }
                line.append(c)
                if c.isLetter || c.isNumber { count += 1 }
            }
            flush()
        }
        return result
    }
}

extension SoundStyle {
    static func matching(_ file: String) -> SoundStyle? {
        for i in colors.indices {
            for j in noise.indices {
                let style = SoundStyle(color:i,clean:j)
                if style.active && style.fileName == file { return style }
            }
        }
        return nil
    }
}
