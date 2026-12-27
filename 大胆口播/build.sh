#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
work="$(mktemp -d "${TMPDIR:-/private/tmp}/BoldVoice.make.XXXXXXXX")"
trap 'rm -rf -- "$work"' EXIT
app="$work/大胆口播.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources" "$work/Voice.iconset"
cache="${SWIFT_MODULE_CACHE_PATH:-$work/cache}"
/usr/bin/swiftc -swift-version 5 -module-cache-path "$cache" -target arm64-apple-macosx13.0 -Osize -whole-module-optimization \
    Sources/*.swift -o "$app/Contents/MacOS/BoldVoice"
/usr/bin/swiftc -module-cache-path "$cache" Icon.swift -o "$work/mkicon"
"$work/mkicon" "$work/Voice.iconset"
/usr/bin/iconutil -c icns "$work/Voice.iconset" -o "$app/Contents/Resources/Voice.icns"
cp '稿件/人人开发之后.txt' '稿件/人人开发之后.分段.json' "$app/Contents/Resources/"
cp Info.plist "$app/Contents/"
/usr/bin/plutil -lint "$app/Contents/Info.plist"
/usr/bin/codesign --sign - --force --timestamp=none "$app"
/usr/bin/codesign --verify --strict --verbose=2 "$app"
if [[ -e 大胆口播.app ]]; then
    mv 大胆口播.app "大胆口播-备份-$(date +%Y%m%d-%H%M%S)-$$.app"
fi
mv "$app" .
du -sh 大胆口播.app
