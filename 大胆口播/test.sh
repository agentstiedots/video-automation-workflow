#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
work="$(mktemp -d "${TMPDIR:-/private/tmp}/BoldVoice.tests.XXXXXXXX")"
trap 'rm -rf -- "$work"' EXIT
cache="${SWIFT_MODULE_CACHE_PATH:-$work/cache}"
opts=(-swift-version 5 -module-cache-path "$cache" -target arm64-apple-macosx13.0)
/usr/bin/swiftc "${opts[@]}" -D STUDIO_CHECK Sources/{AudioCore,Passages,Stitch,Alignment,LiveSpeech,Acoustics}.swift Tests/{AudioTests,SegmentTests}.swift -o "$work/AudioTests"
"$work/AudioTests" "$work"
/usr/bin/swiftc "${opts[@]}" Sources/{AudioCore,Passages,Alignment}.swift Tests/FollowBench.swift -o "$work/FollowBench"
"$work/FollowBench"
if [[ "${1:-}" == "--ui" ]]; then
    mkdir -p "$work/ui/稿件"
    cp '稿件/人人开发之后.txt' '稿件/人人开发之后.分段.json' "$work/ui/稿件/"
    cp "$work/测试信号.wav" "$work/ui/"
    /usr/bin/swiftc "${opts[@]}" -D STUDIO_CHECK Sources/*.swift Tests/UIProbe.swift -o "$work/GUIProbe"
    "$work/GUIProbe" "$work/ui"
fi
