"""Build the caption-led pilot using local browser captures and synchronized project foley."""

from pathlib import Path
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont
import numpy as np
import soundfile as sf
import json
import subprocess
import sys

P = Path(__file__).resolve().parent
ROOT = P.parents[2]
OUTPUT = ROOT / "output/liu-dadan-work-habits"
D = ROOT / "output/liu-dadan-work-habits-archive"
M = D / "04-motion"
R = D / "06-review"
W, H, FPS = 1080, 1920, 24
ink = "#192e50"
red = "#bd321f"
blue = "#193b79"
mint = "#006953"
gold = "#ffdb78"
paper = "#fffdf5"
sky = "#e2ecf8"
# End frame, heading, change, sound, material, supers.
beats = [
    (
        72,
        "第 81 个人",
        "从八张满桌变成九桌，最后一桌只坐一人",
        "第九桌出现时落键",
        "hall",
        "年会还剩 600 元",
        "能再请一个人吗？",
    ),
    (144, "试算起点", "看清人数、桌数、餐标和总预算", "翻页", "bill", "原方案 80 人", "每桌 10 人，刚好坐满"),
    (
        207,
        "修改人数",
        "光标点击加号，80 变 81",
        "第 182 帧按下",
        "bill",
        "我让 AI 做了个网页",
        "开会时，人数能改",
    ),
    (267, "越过预算", "看清 9 桌费用与超支额", "停下读数字", "extra", "从 8 桌变成 9 桌", "多开一桌，超支了"),
    (337, "谁来坐", "回到第九桌，已有一席，余九席", "落键后留白", "extra", "人都请了", "还能不加预算吗？"),
    (
        416,
        "调整餐标",
        "选 1600 元的菜单，所有桌一起换价",
        "第 382 帧点击",
        "new",
        "换个菜单试试",
        "每桌少 200 元",
    ),
    (480, "回到原价", "相同的位置，对齐总价", "确认卡扣", "new", "9 桌省下 1,800 元", "刚好抵掉新增的一桌"),
    (552, "保存方案", "出现已导出的真实方案文本", "纸声", "note", "81 人都能来", "总价还是 19,400 元"),
    (
        684,
        "如何复用",
        "展示普通人可以交给 AI 的要求与模拟条件",
        "打字声，停下留读",
        "page",
        "想做自己的版本？",
        "把条件告诉 AI",
    ),
    (
        768,
        "留下问题",
        "81 人加到 86 人。席位增加，总价不变",
        "翻页后留白",
        "again",
        "“再来 5 个人呢？”",
        "现场改给你看",
    ),
]


def files():
    src = {}
    for key, name, desc in [
        ("hall", "full80.png", "年会预算单 80 人，舞台及席位"),
        ("bill", "full80.png", "80 人成本对照"),
        ("extra", "full81.png", "同一页增加一人"),
        ("new", "save81.png", "81 人改为每桌 1600"),
        ("again", "save86.png", "86 人九桌，每桌1600"),
        ("note", "年会方案-81人.txt", "保存方案真实导出"),
    ]:
        src[key] = {
            "file": str(Path("../../../output/liu-dadan-work-habits-archive/04-motion") / name),
            "scope": "本期模拟报价，离线 Chrome 实测。" + desc,
        }
    src["page"] = dict(
        file="../../../output/liu-dadan-work-habits/年会预算.html",
        scope="本期用 AI 制作的单文件试算，展示提示词是复现示例，非聊天记录",
    )
    src["engine"] = dict(
        file="vangle/tangle.js", scope="vangle 0.4.0，MIT，见 vangle/LICENSE，用于数字与结果联动"
    )
    src["keys"] = dict(
        file="../../../03-资产库/04-配乐与音效/纸声与按键.wav",
        scope="项目既有按键与纸声，不含音乐",
    )
    src["click"] = dict(
        file="../../../03-资产库/04-配乐与音效/企业软件拟音/原时码音效库.flac",
        scope="项目既有卡扣与滑动声",
    )
    t = 0
    shots = []
    for end, name, action, sound, material, *_ in beats:
        shots.append(dict(start=t, end=end, name=name, action=action, sound=sound, source=material))
        t = end
    meta = dict(
        title="年会还剩 600 元，能再请一个人吗？",
        question="多一个人要加一桌，原预算够用吗？",
        answer="换到 1600 元每桌，81 人仍是 19400 元。",
        anchor="第九桌与 19400 元",
        width=W,
        height=H,
        fps=FPS,
        frames=t,
        beats=shots,
        sources=src,
    )
    (P / "plan.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    return src


@lru_cache(None)
def font(px, weight="Bold"):
    return ImageFont.truetype(str(Path.home() / "Library/Fonts" / ("SourceHanSansCN-" + weight + ".otf")), px)


def label(draw, x, y, s, size, color, weight="Bold", anchor="mm", maxw=943):
    while draw.textlength(s, font=font(size, weight)) > maxw:
        size -= 1
    draw.text((x, y), s, font=font(size, weight), fill=color, anchor=anchor)


def ease(f, a, b):
    x = max(0, min(1, (f - a) / (b - a)))
    return x * x * x * (10 + x * (-15 + x * 6))


def interp(a, b, u):
    return a + (b - a) * u


@lru_cache(4)
def capture(key):
    return Image.open(M / (key + ".png")).convert("RGB")


def cut(im, key, box, x, y, w, r=28):
    rect = tuple(round(v * 4) for v in box)
    pic = capture(key).crop(rect)
    w = round(w)
    h = round(w * pic.height / pic.width)
    pic = pic.resize((w, h), Image.Resampling.BILINEAR)
    mask = Image.new("L", (w, h))
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255)
    im.paste(pic, (round(x), round(y)), mask)
    return w, h


def pointer(im, x, y, f, hit):
    u = ease(f, hit - 3, hit) - ease(f, hit + 1, hit + 6)
    draw = ImageDraw.Draw(im)
    if hit <= f < hit + 11:
        v = (f - hit) / 11
        r = round(24 + v * 62)
        draw.ellipse((x - r, y - r, x + r, y + r), outline="#ff9440", width=max(1, round(10 * (1 - v))))
    points = [
        (x + a * (1 - 0.18 * u), y + b * (1 - 0.18 * u))
        for a, b in [(0, 0), (3, 105), (32, 80), (54, 128), (79, 115), (56, 70), (95, 68), (0, 0)]
    ]
    draw.polygon(points, fill=ink)
    draw.line(points, fill="white", width=6, joint="curve")


def draw_frame(f):
    ix = next(i for i, b in enumerate(beats) if b[0] > f)
    e, _, _, _, _, line1, line2 = beats[ix]
    t = f - (beats[ix - 1][0] if ix else 0)
    dark = ix in (4, 7, 8)
    fg = paper if dark else ink
    accent = gold if dark else red if ix in (0, 3) else mint if ix in (6, 9) else blue
    im = Image.new("RGB", (W, H), blue if dark else sky)
    g = ImageDraw.Draw(im)
    label(g, 76, 112, "刘大胆   /   AI 来了，换个做法", 35, fg, "Bold", "lm")
    label(g, 993, 112, "第 1 期", 32, fg, "Medium", "rm")
    label(g, 520, 270 + 16 * (1 - ease(t, 0, 6)), line1, 83, fg, "Heavy")
    label(g, 520, 391 + 22 * (1 - ease(t, 0, 7)), line2, 88, accent, "Heavy")
    if ix in (0, 4, 9):
        u = ease(f, 33, 70) if ix == 0 else ease(t, 0, 36) if ix == 4 else 0
        key = "full80" if f < 43 else "full81" if ix != 9 else ("save81" if f < 717 else "save86")
        if ix == 4:
            # Focus on the only occupied place at the final table.
            cut(im, key, (242 + u * 5, 272 + u * 4, 336 - u * 5, 366 - u * 4), 122, 535, 812, 52)
        else:
            w = 940 + 42 * u
            x = (1040 - w) / 2
            cut(im, key, (12, 56.5, 378, 398.5), x, 536, w)
        if ix == 0:
            s = "80 人，8 桌坐满" if f < 43 else "81 人，得加一整桌"
        elif ix == 4:
            s = "第 9 桌，只坐了 1 个人。"
        else:
            s = "81 人，19,400 元" if f < 717 else "86 人，还是 19,400 元。"
        label(g, 520, 1510, s, 53, fg)
    elif ix in (1, 2, 3, 5, 6):
        hit = 182 if ix in (1, 2, 3) else 382
        key = "full80" if f < 182 else "full81" if f < 382 else "save81"
        box = (12, 470, 378, 766)
        w = 954
        x = 43
        y = 558
        if ix in (3, 6):
            u = ease(t, 0, 15)
            box = (12 + u * 9, 589 + u * 4, 378 - u * 9, 766)
            y += 78 + 26 * u
        cut(im, key, box, x, y, w)
        if ix in (2, 5):
            x0, y0 = (338, 506) if ix == 2 else (298, 567)
            u = ease(f, hit - 25, hit - 3)
            px = interp(195, x + (x0 - 12) * w / 366, u)
            py = interp(1615, y + (y0 - 470) * w / 366, u) - 73 * np.sin(u * np.pi)
            if hit - 25 <= f < hit + 16:
                pointer(im, px, py, f, hit)
        hint = {
            1: "总预算 2 万，餐费按桌算。",
            2: "点一下「＋」，80 变 81。",
            3: "加一桌 1,800 元，超支 1,200 元。",
            5: "每桌从 1,800 元换到 1,600 元。",
            6: "9 × 1,600 ＋ 5,000 ＝ 19,400",
        }
        label(g, 520, 1498, hint[ix], 48, fg)
    elif ix == 7:
        x = 72
        y = 570 + 180 * (1 - ease(t, 0, 10))
        g.rounded_rectangle((x, y, 970, y + 709), radius=24, fill=paper)
        for i in range(16):
            g.ellipse((x + 14 + 55 * i, y + 685, x + 44 + 55 * i, y + 721), fill=blue)
        lines = (M / "年会方案-81人.txt").read_text(encoding="utf-8-sig").splitlines()
        for i, d in enumerate(
            [
                lines[0],
                lines[1],
                lines[2].split("，合计")[0],
                "合计 " + lines[2].split("，合计")[1],
                lines[3],
                lines[4],
            ]
        ):
            label(
                g,
                125,
                y + [87, 213, 310, 410, 512, 604][i],
                d,
                [50, 44, 40, 66, 46, 35][i],
                mint if i == 3 else ink,
                "Bold" if i != 5 else "Medium",
                "lm",
                786,
            )
        g.line((124, y + 151, 912, y + 151), fill=ink, width=2)
        label(g, 520, 1444, "会一开完，直接存下方案。", 51, paper)
    elif ix == 8:
        g.rounded_rectangle((56, 528, 982, 1455), radius=36, fill=paper)
        label(g, 113, 618, "给 AI 的要求", 40, blue, "Bold", "lm")
        g.line((112, 681, 920, 681), fill="#bec7d4", width=3)
        for j, s in enumerate(
            [
                "做一个离线 HTML 预算页。",
                "预算 2 万，场地 5 千。",
                "每桌 10 人，按整桌收费。",
                "餐标 1,800 或 1,600 元。",
                "人数和餐标都能改，",
                "桌数、总价和余额跟着变。",
            ]
        ):
            if t >= j * 4:
                label(g, 113, 772 + 103 * j, s, 53, red if j >= 4 else ink, "Bold", "lm", 811)
        label(g, 520, 1536, "生成后，先拿 80 人和 81 人验算。", 42, paper)
    tail = "工具  vangle    /    模拟年会报价" if ix != 9 else "把追问里的条件，做成能改的数。"
    label(g, 520, 1652, tail, 36 if ix != 9 else 45, ("#e2ebff" if dark else "#485e7e"))
    g.rounded_rectangle((78, 1745, 960, 1754), radius=4, fill="#6580a6" if dark else "#c2d1e4")
    g.rounded_rectangle(
        (78, 1745, 78 + max(9, 882 * (f + 1) / beats[-1][0]), 1754), radius=4, fill=gold if dark else blue
    )
    return im


def mix(src):
    track = np.zeros((beats[-1][0] * 2000, 2), "f")

    def clip(key, a, b):
        data, sr = sf.read(
            P / src[key]["file"], start=round(a * 48000), stop=round(b * 48000), dtype="float32"
        )
        assert sr == 48000
        return data.mean(1) if data.ndim > 1 else data

    sounds = [
        clip("keys", 0.97, 1.106),
        clip("keys", 1.24, 1.37),
        clip("keys", 1.4, 1.94),
        clip("click", 112.94, 113.118),
        clip("click", 41.69, 42.10),
    ]
    for f, k, db in [
        (0, 2, -16),
        (43, 3, -9),
        (45, 0, -18),
        (71, 4, -16),
        (143, 2, -17),
        (182, 0, -9),
        (184, 3, -16),
        (207, 4, -17),
        (267, 3, -13),
        (337, 2, -17),
        (382, 1, -10),
        (385, 3, -14),
        (416, 4, -16),
        (480, 2, -15),
        (551, 4, -18),
        (685, 2, -15),
        (716, 0, -16),
    ] + [(552 + 4 * j, j % 2, -18) for j in range(6)]:
        s = sounds[k].copy()
        s[:100] *= np.linspace(0, 1, 100)
        s[-200:] *= np.linspace(1, 0, 200)
        s *= 10 ** (db / 20) / max(abs(s))
        track[f * 2000 : f * 2000 + len(s)] += s[:, None]
    sf.write(M / "动作.wav", track, 48000, subtype="PCM_24")


if __name__ == "__main__":
    src = files()
    if "strip" in sys.argv:
        board = Image.new("RGB", (4 * 288, 3 * 512))
        for i, f in enumerate([10, 47, 108, 180, 193, 246, 312, 380, 445, 516, 639, 736]):
            board.paste(draw_frame(f).resize((288, 512)), (i % 4 * 288, i // 4 * 512))
        board.save(R / "样片检查.jpg", quality=91)
    if "alternate" in sys.argv:
        trial = Image.new("RGB", (4 * 288, 512))
        beats[0] = (*beats[0][:5], "年会多来一个人", "怎么贵了 1,800 元？")
        for i, n in enumerate([10, 52, 97, 193]):
            trial.paste(draw_frame(n).resize((288, 512)), (i * 288, 0))
        trial.save(R / "开头备选.jpg", quality=93)
    if "render" in sys.argv:
        mix(src)
        p = subprocess.Popen(
            [
                "ffmpeg",
                "-v",
                "error",
                "-y",
                "-f",
                "rawvideo",
                "-pix_fmt",
                "rgb24",
                "-s",
                "1080x1920",
                "-r",
                "24",
                "-i",
                "-",
                "-i",
                M / "动作.wav",
                "-c:v",
                "libx264",
                "-crf",
                "16",
                "-threads",
                "5",
                "-preset",
                "veryfast",
                "-pix_fmt",
                "yuv420p",
                "-c:a",
                "aac",
                "-b:a",
                "192k",
                "-movflags",
                "+faststart",
                OUTPUT / "01-第81个人.mp4",
            ],
            stdin=subprocess.PIPE,
        )
        for f in range(beats[-1][0]):
            p.stdin.write(draw_frame(f).tobytes())
        p.stdin.close()
        assert p.wait() == 0
