#!/usr/bin/env bash
# 录音 + 电平自检（macOS / ffmpeg avfoundation）
#
#   ./voice/record.sh list              # 列出音频设备
#   ./voice/record.sh ivc               # 录 IVC 试音（目标 90–150 秒）
#   ./voice/record.sh pvc [n]           # 录 PVC 第 n 段（默认 1），目标 ≥7 分钟
#   ./voice/record.sh check <file.wav>  # 只查电平
#   ./voice/record.sh analyze <file>    # 同上，兼容旧写法
#
# 环境变量：DEV=:2 指定输入设备（默认 :2 = 内置麦克风）
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEV="${DEV:-:2}"

# 目标区间（语音）：整体响度 -24 ~ -16 LUFS，真峰值 ≤ -2 dBTP
LO=-24
HI=-16
PEAK_MAX=-2

die() { echo "✗ $*" >&2; exit 1; }

need_ffmpeg() {
  command -v ffmpeg >/dev/null || die "没装 ffmpeg"
  command -v ffprobe >/dev/null || die "没装 ffprobe"
}

list() {
  need_ffmpeg
  ffmpeg -hide_banner -f avfoundation -list_devices true -i "" 2>&1 \
    | sed -n '/audio devices/,$p' | sed 's/^\[[^]]*\] //'
}

check() {
  local f="$1"
  [ -f "$f" ] || die "文件不存在：$f"
  need_ffmpeg

  local dur
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  local int lufs peak

  # 整体响度 + 真峰值
  int=$(ffmpeg -hide_banner -nostats -i "$f" -af ebur128=peak=true -f null - 2>&1 \
        | awk '/Integrated loudness/{f=1} f&&/I:/{print $2; exit}')
  peak=$(ffmpeg -hide_banner -nostats -i "$f" -af ebur128=peak=true -f null - 2>&1 \
        | awk '/True peak/{f=1} f&&/Peak:/{print $2; exit}')
  [ -n "$peak" ] || peak=-99

  printf '\n文件   %s\n时长   %.1f 秒\n响度   %s LUFS\n峰值   %s dBTP\n\n' \
    "$f" "$dur" "${int:-?}" "$peak"

  local ok=0
  # 时长
  if awk -v d="$dur" 'BEGIN{exit !(d>=60)}'; then
    echo "✓ 时长够（≥60 秒）"
  else
    echo "· 时长 ${dur}s，不足 60 秒（IVC 至少要 90 秒才稳）"; ok=1
  fi
  # 响度
  if [ -n "$int" ] && awk -v v="$int" -v lo="$LO" -v hi="$HI" 'BEGIN{exit !(v<=hi && v>=lo)}'; then
    echo "✓ 响度落在 $LO ~ $HI LUFS"
  else
    echo "✗ 响度 ${int} LUFS 不在 $LO ~ $HI，$([ -n "$int" ] && awk -v v="$int" -v lo="$LO" 'BEGIN{print (v<lo)?"太小声，靠近一点或调增益":"太大声，离远一点"}' || echo "读不出来")"
    ok=1
  fi
  # 峰值
  if awk -v p="$peak" -v m="$PEAK_MAX" 'BEGIN{exit !(p<=m)}'; then
    echo "✓ 峰值 $peak dBTP，没爆音"
  else
    echo "✗ 峰值 $peak dBTP 超过 $PEAK_MAX，会削波——离麦远一点重录"
    ok=1
  fi

  if [ "$ok" -eq 0 ]; then
    echo -e "\n结论：可以上传"
  else
    echo -e "\n结论：先别上传，按上面 ✗ 的项调一下重录"
  fi
  return "$ok"
}

record() {
  local kind="${1:-ivc}"
  local seg="${2:-1}"
  need_ffmpeg
  mkdir -p "$ROOT/voice/takes"

  local out min
  case "$kind" in
    ivc) out="$ROOT/voice/takes/ivc-$(date +%Y%m%d-%H%M%S).wav"; min=90 ;;
    pvc) out="$ROOT/voice/takes/pvc-$(printf '%02d' "$seg")-$(date +%Y%m%d-%H%M%S).wav"; min=420 ;;
    *)   die "用法：record.sh ivc | pvc [n] | list | check <file>" ;;
  esac

  echo "设备 $DEV → $out"
  echo "目标：至少 ${min} 秒。念完按 Ctrl+C 停。"
  echo

  ffmpeg -hide_banner -loglevel error -stats \
    -f avfoundation -i "$DEV" \
    -ar 48000 -ac 1 -c:a pcm_s24le "$out" || die "录音失败：检查「系统设置 › 隐私与安全性 › 麦克风」是否允许当前终端"

  echo
  check "$out"
}

cmd="${1:-help}"
case "$cmd" in
  list)    list ;;
  check|analyze) check "${2:-}" ;;
  help|-h|--help) sed -n '2,14p' "$0" | sed 's/^# \{0,1\}//' ;;
  *)       record "$cmd" "${2:-1}" ;;
esac
