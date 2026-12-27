#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
browser='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
exec ./node_modules/.bin/remotion render main.tsx LiuDadanFilm "${1:-../刘大胆｜把有意思的 AI 跑一遍-整片审看.mp4}" --browser-executable="$browser" --codec=h264 --audio-codec=aac --crf=17 --concurrency=6 "${@:2}"
