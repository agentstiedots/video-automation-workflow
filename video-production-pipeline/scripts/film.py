"""刘大胆制作入口。时间以成片帧号为准，来源路径相对 plan.json。"""

import argparse
import json
from pathlib import Path
import runpy
import subprocess
import sys

HERE = Path(__file__).resolve().parent
TEMPLATE = {
    "title": "",
    "question": "",
    "answer": "",
    "anchor": "",
    "fps": 24,
    "frames": 0,
    "width": 1920,
    "height": 1080,
    "sources": {"original": {"file": "", "scope": ""}},
    "beats": [{"start": 0, "end": 0, "name": "", "action": "", "sound": "", "source": "original"}],
}


def validate(path):
    plan = json.loads(path.read_text(encoding="utf-8-sig"))

    def fields(obj, keys, where):
        for key in keys.split():
            if not isinstance(obj.get(key), str) or not obj[key].strip():
                raise ValueError(f"{where} 缺少 {key}")

    fields(plan, "title question answer anchor", "创作计划")
    for key in ("width", "height", "fps"):
        if type(plan.get(key)) is not int or plan[key] <= 0:
            raise ValueError(f"{key} 须为正整数")
    check = runpy.run_path(str(HERE / "film-check.py"))
    beats = check["inspect_plan"](path, plan["fps"], plan["width"], plan["height"])
    sources = plan["sources"]
    for key, source in sources.items():
        fields(source, "file scope", key)
        material = path.parent / source["file"]
        if not material.is_file() or not material.stat().st_size:
            raise ValueError(f"{key} 缺少原件 {material}")
    for i, beat in enumerate(beats, 1):
        fields(beat, "name action sound source", f"第 {i} 镜")
        if beat["source"] not in sources:
            raise ValueError(f"第 {i} 镜的来源没有登记")
    print(
        f"计划完整，{len(beats)} 镜，{plan['frames'] / plan['fps']:.3f} 秒。仍需核对画面与论点。", flush=True
    )
    return plan


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    sub = cli.add_subparsers(required=True, dest="cmd")
    for cmd, help_text in (
        ("new", "新建空白计划"),
        ("plan", "检查计划与素材"),
        ("review", "核验成片并生成审片页"),
    ):
        parser = sub.add_parser(cmd, help=help_text)
        parser.add_argument("plan", type=Path)
    parser.add_argument("video", type=Path)
    parser.add_argument("--out", type=Path, required=True, help="本轮新目录")
    parser.add_argument("--srt", type=Path)
    parser.add_argument("--before", type=Path)
    parser.add_argument("--offset", type=float, default=0)
    args = cli.parse_args()
    if args.cmd == "new":
        args.plan.parent.mkdir(parents=True, exist_ok=True)
        with args.plan.open("x", encoding="utf8") as doc:
            print(json.dumps(TEMPLATE, indent=2, ensure_ascii=False), file=doc)
        print(args.plan)
        print('分镜选动作可用 node video-production-pipeline/scripts/find.mjs "物件和动作"。先与静镜或硬切试剪对照。')
        return
    validate(args.plan)
    if args.cmd == "plan":
        return
    args.out.mkdir(parents=True, exist_ok=False)
    report = args.out / "技术复核.json"
    common = [args.video, "--plan", args.plan]
    subprocess.run(
        [
            sys.executable,
            HERE / "film-check.py",
            *common,
            "--report",
            report,
            *(["--srt", args.srt] if args.srt else []),
        ],
        check=True,
    )
    measured = json.loads(report.read_text())
    subprocess.run(
        [
            sys.executable,
            HERE / "film-review.py",
            *common,
            "--out",
            args.out / "审片.html",
            "--offset",
            str(args.offset),
            *(["--before", args.before] if args.before else []),
        ],
        check=True,
    )
    # Hide editorial hints and sound. Use a clean video if the final carries burned-in titles.
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-n",
            "-i",
            args.video,
            "-map",
            "0:v:0",
            "-map_metadata",
            "-1",
            "-map_chapters",
            "-1",
            "-vf",
            "scale=640:640:force_original_aspect_ratio=decrease:force_divisible_by=2",
            "-pix_fmt",
            "yuv420p",
            "-c:v",
            "libx264",
            "-crf",
            "16",
            "-preset",
            "veryfast",
            args.out / "X.mp4",
        ],
        check=True,
    )
    print(f"已生成静音小屏 X.mp4。技术提示 {len(measured['warnings'])} 项。待独立复看。")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, TypeError, AttributeError, KeyError, subprocess.CalledProcessError) as exc:
        sys.exit(f"制作检查中止。{exc}")
