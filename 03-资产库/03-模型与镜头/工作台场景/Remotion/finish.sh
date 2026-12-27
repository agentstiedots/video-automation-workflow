#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
base='刘大胆｜把有意思的 AI 跑一遍-整片审看.mp4'
out='刘大胆｜把有意思的 AI 跑一遍-视觉精修.mp4'
ffmpeg -nostdin -v error -n -i "$base" -i '审片/精修-开场与关系.mp4' -i '审片/精修-工具与交接.mp4' -i 'Remotion/public/master.wav' \
  -filter_complex '[0:v]split=3[l][m][r];[l]trim=end_frame=77,setpts=PTS-STARTPTS[v0];[1:v]setpts=PTS-STARTPTS[v1];[m]trim=start_frame=868:end_frame=1459,setpts=PTS-STARTPTS[v2];[2:v]setpts=PTS-STARTPTS[v3];[r]trim=start_frame=2010:end_frame=2672,setpts=PTS-STARTPTS[v4];[v0][v1][v2][v3][v4]concat=n=5:v=1:a=0[v];[3:a]aresample=192000,alimiter=limit=0.74:attack=5:release=55:level=false:latency=true,aresample=48000[a]' \
  -map '[v]' -map '[a]' -c:v libx264 -preset fast -crf 16 -r 24 -pix_fmt yuv420p -c:a aac -b:a 256k -movflags +faststart "$out"
