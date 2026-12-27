import AppKit

let sibling=Bundle.main.bundleURL.deletingLastPathComponent()
#if STUDIO_CHECK
let home=URL(fileURLWithPath:CommandLine.arguments[1],isDirectory:true)
#else
let music=fm.urls(for:.musicDirectory,in:.userDomainMask).first ?? fm.homeDirectoryForCurrentUser
let home=fm.fileExists(atPath:sibling.appendingPathComponent("稿件").path) ? sibling : music.appendingPathComponent("大胆口播",isDirectory:true)
#endif
#if !STUDIO_CHECK
// The same local stitcher can be invoked from the editing workflow without opening the mic or the UI.
if CommandLine.arguments.dropFirst().first == "--join" {
    do {
        guard CommandLine.arguments.count == 3 else { throw StudioIssue("请指定一份逐字稿。") }
        let script=URL(fileURLWithPath:CommandLine.arguments[2])
        let root=home.appendingPathComponent("录音",isDirectory:true)
        let p=ReadingPlan(script:try Manuscript(at:script),source:script,recordings:root)
        let full=try Stitch.export(p,into:root,trim:true)
        print(full.joined.path)
        exit(0)
    } catch {
        FileHandle.standardError.write(Data((error.localizedDescription + "\n").utf8))
        exit(1)
    }
}
#endif
let app=NSApplication.shared
app.setActivationPolicy(.regular)
let studio=Studio(home:home)
app.delegate=studio
app.run()
