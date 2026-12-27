"""Cross-renderer film inspection. Requires Python 3.11+, NumPy, FFmpeg and ffprobe."""

import argparse
from fractions import Fraction
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess

import numpy as np


def require(valid, message):
    if not valid:
        raise ValueError(message)


def inspect_plan(path, fps, width, height):
    plan = json.loads(path.read_text(encoding="utf-8-sig"))
    require(type(plan.get("fps")) in (float, int) and abs(plan["fps"] - fps) < 0.001, "计划帧率与成片不符")
    require((plan.get("width", width), plan.get("height", height)) == (width, height), "计划画幅与成片不符")
    require(type(plan.get("frames")) is int and plan["frames"] > 0, "计划帧数无效")
    beats = plan.get("beats")
    require(isinstance(beats, list) and beats, "计划缺少 beats")
    cursor = 0
    for i, beat in enumerate(beats, 1):
        start, end = beat.get("start"), beat.get("end")
        require(
            type(start) is type(end) is int and start == cursor and end > start,
            f"第 {i} 段须为连续整帧区间，期望从 {cursor} 开始",
        )
        if "watch" in beat:
            box = beat["watch"]
            require(
                isinstance(box, list) and len(box) == 4 and all(type(n) is int for n in box),
                f"第 {i} 段 watch 须为整数 [x,y,w,h]",
            )
            x, y, w, h = box
            require(
                x >= 0 and y >= 0 and w > 0 and h > 0 and x + w <= width and y + h <= height,
                f"第 {i} 段 watch 超出画面或为空",
            )
        cursor = end
    require(cursor == plan["frames"], "计划与分段总帧数不符")
    return beats


STAMP = r"(\d{2}:[0-5]\d:[0-5]\d[,.]\d{3})"


def captions(path, duration):
    def ms(stamp):
        h, m, s, part = map(int, re.split("[:,.]", stamp))
        return (3600 * h + 60 * m + s) * 1000 + part

    cues = re.split(r"\n\s*\n", path.read_text(encoding="utf-8-sig").strip())
    last = 0
    for i, block in enumerate(cues, 1):
        lines = block.splitlines()
        require(
            len(lines) >= 3
            and lines[0].strip().isdigit()
            and not any(re.match(rf"{STAMP}\s*-->", line.strip()) for line in lines[2:]),
            f"第 {i} 条 SRT 格式、内容或分隔无效",
        )
        match = re.fullmatch(rf"{STAMP}\s*-->\s*{STAMP}", lines[1].strip())
        require(match, f"第 {i} 条 SRT 时间格式无效")
        start, end = map(ms, match.groups())
        require(last <= start < end <= duration * 1000 + 1, f"第 {i} 条 SRT 倒序、重叠或越界")
        last = end
    return len(cues)


def sound(video, stream, report):
    filters = "silencedetect=n=-50dB:d=0.5,ebur128=peak=true:framelog=verbose"
    run = subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-hide_banner",
            "-nostats",
            "-xerror",
            "-i",
            video,
            "-map",
            "0:a:0",
            "-af",
            filters,
            "-progress",
            "pipe:1",
            "-f",
            "null",
            "-",
        ],
        check=True,
        text=True,
        capture_output=True,
    )
    log = run.stderr
    summary = log.rsplit("Summary:", 1)[-1]
    loud = re.search(r"I:\s+(\S+) LUFS", summary)
    peak = re.search(r"Peak:\s+(\S+) dBFS", summary)
    times = re.findall(r"out_time_us=(\d+)", run.stdout)
    require(loud and peak and times, "无法测量音轨")
    # Prefer container duration: the AAC decoder may emit a final padded packet.
    duration = float(stream.get("duration", int(times[-1]) / 1e6))
    starts = re.findall(r"silence_start: (\S+)", log)
    ends = re.findall(r"silence_end: (\S+)", log)
    intervals = [[float(a), float(b)] for a, b in zip(starts, ends)]
    db = float(peak[1])
    report.update(
        audio_duration=duration,
        lufs=float(loud[1]),
        true_peak_dbtp=db if math.isfinite(db) else None,
        silence=intervals,
    )
    if not math.isfinite(db):
        report["errors"].append("音轨完全静音")
    elif db > -1:
        report["warnings"].append("真峰高于 −1 dBTP，复听峰值段落")
    if intervals:
        report["warnings"].append("有持续至少 0.5 秒低于 −50 dB 的段落，复核留白")


def motion(start, end, box, diffs, report):
    # Absolute luma differences locate holds and isolated jumps, including deliberate edits.
    run = longest = 0
    at = start
    jumps = []
    for j, d in enumerate(diffs):
        run = run + 1 if d == 0 else 0
        if run > longest:
            longest, at = run, start + j + 1 - run
        if 0 < j < len(diffs) - 1 and d > max(4, 6 * max(diffs[j - 1], diffs[j + 1])):
            jumps.append(start + j + 1)
    static = bool(diffs) and max(diffs) < 0.05
    report["motion"].append(
        dict(
            start=start,
            end=end,
            watch=box,
            static=static,
            longest_repeat=[at, at + longest + 1] if longest else None,
            jumps=jumps,
            mean_delta=round(sum(diffs) / max(1, len(diffs)), 4),
        )
    )
    if static or longest >= report["fps"] * 0.25 or jumps:
        report["warnings"].append(f"复看帧区间 [{start},{end}) 的静止、重复或突跳，详见 motion")


def decode(video, beats, report):
    width, height = report["width"], report["height"]
    scale = min(1, 480 / width, 480 / height)
    w, h = round(width * scale), round(height * scale)
    cmd = [
        "ffmpeg",
        "-nostdin",
        "-v",
        "error",
        "-xerror",
        "-noautorotate",
        "-i",
        video,
        "-map",
        "0:v:0",
        "-vf",
        f"scale={w}:{h}:flags=area,format=gray",
        "-fps_mode",
        "passthrough",
        "-f",
        "rawvideo",
        "-",
    ]
    n = index = start = 0
    diffs = []
    previous = None
    # Do not compare across planned cuts. Use the full image if no watch was supplied.
    with subprocess.Popen(cmd, stdout=subprocess.PIPE) as proc:
        while data := proc.stdout.read(w * h):
            require(len(data) == w * h, "解码得到不完整帧")
            if n == start:
                beat = beats[index] if index < len(beats) else {}
                box = beat.get("watch", [0, 0, width, height])
                x, y, bw, bh = box
                roi = np.s_[
                    y * h // height : math.ceil((y + bh) * h / height),
                    x * w // width : math.ceil((x + bw) * w / width),
                ]
            frame = np.frombuffer(data, np.uint8).reshape(h, w)[roi].astype(np.int16)
            if previous is not None:
                diffs.append(float(np.abs(frame - previous).mean()))
            previous = frame
            n += 1
            if n == beat.get("end"):
                motion(start, n, box, diffs, report)
                index += 1
                start, previous, diffs = n, None, []
        require(proc.wait() == 0 and n, "视频帧解码失败")
    if n > start:
        motion(start, n, box, diffs, report)
    return n


def inspect(args, report):
    video = args.video.resolve()
    with video.open("rb") as file:
        report["sha256"] = hashlib.file_digest(file, "sha256").hexdigest()
    streams = json.loads(
        subprocess.check_output(["ffprobe", "-v", "error", "-show_streams", "-of", "json", video])
    )["streams"]
    v = next((s for s in streams if s["codec_type"] == "video"), None)
    a = next((s for s in streams if s["codec_type"] == "audio"), None)
    require(v and not v["disposition"]["attached_pic"], "缺视频轨")
    require(a, "缺音轨")
    fps = float(Fraction(v["avg_frame_rate"]))
    require(fps > 0, "帧率无效")
    width, height = v["width"], v["height"]
    report.update(width=width, height=height, fps=fps)
    beats = inspect_plan(args.plan, fps, width, height) if args.plan else []
    frames = decode(video, beats, report)
    duration = float(v.get("duration", frames / fps))
    report.update(frames=frames, duration=duration)
    require(int(v.get("nb_frames", frames)) == frames, "容器与解码帧数不符")
    require(not beats or frames == beats[-1]["end"], "计划与解码帧数不符")
    tolerance = 1 / fps + 1e-6
    require(abs(frames / fps - duration) <= tolerance, "视频时长与帧数不符")
    if args.srt:
        report["subtitle_count"] = captions(args.srt, duration)
    sound(video, a, report)
    offset = float(a.get("start_time", 0)) - float(v.get("start_time", 0))
    delta = report["audio_duration"] - duration
    require(max(abs(offset), abs(delta), abs(offset + delta)) <= tolerance, "音画起止时间偏差超过一帧")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description="成片技术复核。运动提示只用于定位，不代表审美结论。")
    cli.add_argument("video", type=Path)
    cli.add_argument("--report", type=Path, required=True, help="输出 JSON，失败时退出码为 1")
    cli.add_argument("--srt", type=Path, help="UTF-8 字幕文件")
    cli.add_argument("--plan", type=Path, help="JSON，含 fps、frames、beats，按 [start,end) 帧连续覆盖")
    args = cli.parse_args()
    if args.report.resolve() in [p.resolve() for p in (args.video, args.srt, args.plan) if p]:
        cli.error("报告不能覆盖输入文件")
    report = dict(
        video=args.video.name,
        errors=[],
        warnings=[],
        motion=[],
        motion_note="长边最多 480 像素，灰度帧差。帧号从 0 起，区间不含出点。仅供复看。",
    )
    try:
        inspect(args, report)
    except subprocess.CalledProcessError as exc:
        report["errors"].append(f"{exc.cmd[0]} 读取或解码失败，退出码 {exc.returncode}")
    except (OSError, ValueError, TypeError, KeyError, AttributeError, ZeroDivisionError) as exc:
        report["errors"].append(str(exc))
    report["ok"] = not report["errors"]
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(
        json.dumps(report, indent=2, ensure_ascii=False, allow_nan=False) + "\n", encoding="utf-8"
    )
    print("技术复核通过" if report["ok"] else "技术复核失败", *report["errors"], args.report)
    raise SystemExit(0 if report["ok"] else 1)
