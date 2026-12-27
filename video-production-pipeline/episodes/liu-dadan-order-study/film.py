"""A single 321456 across purchase, sale and the actual extraction. See plan.json."""

from functools import lru_cache
from pathlib import Path
import json
import re
import subprocess
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import soundfile as sf

P = Path(__file__).resolve().parent
ROOT = P.parents[2]
OUTPUT = ROOT / "output/liu-dadan-order-study"
D = ROOT / "output/liu-dadan-order-study-archive"
M, R = D / "04-motion", D / "06-review"
PLAN = json.loads((P / "plan.json").read_text())
MEDIA = {k: P / v["file"] for k, v in PLAN["sources"].items()}
W, H, FPS, N = [PLAN[k] for k in ("width", "height", "fps", "frames")]
ORIGIN = 909
NUMBER = "321456"
HITS = {"A": [30, 38, 44, 51, 56, 62], "B": [174, 182, 188, 195, 200, 206]}
ECHO = {"A": [311, 315, 319, 323, 327, 331], "B": [335, 339, 343, 347, 351, 355]}
START_CONFIRM, END_CONFIRM = 73, 596
cv2.setNumThreads(3)


def ease(f, a, b):
    t = min(1, max(0, (f - a) / (b - a)))
    return t * t * t * (10 + t * (-15 + 6 * t))


def lerp(a, b, u):
    return a + (b - a) * u


def finish(i):
    return cv2.cvtColor(np.array(i), cv2.COLOR_RGBA2BGRA)


@lru_cache(None)
def font(size, weight="Bold"):
    return ImageFont.truetype(str(Path.home() / "Library/Fonts" / f"SourceHanSansCN-{weight}.otf"), size)


def camera(im, scale=1, cx=960, cy=540, angle=0):
    mat = cv2.getRotationMatrix2D((cx, cy), angle, scale)
    mat[:, 2] += (960 - cx, 540 - cy)
    return cv2.warpAffine(im, mat, (W, H), borderMode=cv2.BORDER_REPLICATE)


def over(bg, fg, x, y, opacity=1):
    x, y = int(round(x)), int(round(y))
    a, b = max(x, 0), max(y, 0)
    c, d = min(x + fg.shape[1], W), min(y + fg.shape[0], H)
    if a >= c or b >= d:
        return
    crop = fg[b - y : d - y, a - x : c - x]
    old = bg[b:d, a:c]
    mask = cv2.cvtColor(crop[:, :, 3], cv2.COLOR_GRAY2BGR)
    if opacity < 1:
        mask = cv2.convertScaleAbs(mask, alpha=opacity)
    old[:] = cv2.add(
        cv2.multiply(old, 255 - mask, scale=1 / 255), cv2.multiply(crop[:, :, :3], mask, scale=1 / 255)
    )


@lru_cache(30)
def plate(side, k="idle"):
    im = cv2.imread(str(M / (side + k + ".png")))
    if im is None:
        raise FileNotFoundError(side + k)
    return cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)


def stroke(f, event):
    return max(0, min((f - event + 1.35) / 1.35, 1, (event + 3 - f) / 2.1))


def press(side, f, keys):
    im = plate(side).copy()
    for k, event in keys:
        hit = stroke(f, event)
        if hit < 0.5:
            continue
        # Keep the denoiser's tiny variations outside the moving key out of the shot.
        x = round(960 + (int(k) - 5.5) * 167) if k.isdigit() else 1560
        w = 130 if k.isdigit() else 310
        ys = slice(490, 720) if k.isdigit() else slice(640, 930)
        roi = (ys, slice(x - w, x + w))
        im[roi] = plate(side, k)[roi]
    return im


@lru_cache(32)
def led(side, count, cursor):
    # Circular phosphor dots in a plane projected from the actual Blender camera.
    ft = font(211)
    grid = Image.new("L", (912, 207))
    pen = ImageDraw.Draw(grid)
    if count == -1:
        pen.text((456, 92), "改用 AI 读单", 255, font=font(152), anchor="mm")
    else:
        for i, n in enumerate(NUMBER[:count]):
            pen.text((76 + i * 152, 93), n, 255, font=ft, anchor="mm")
        if cursor and count < 6:
            pen.rectangle((22 + count * 152, 164, 125 + count * 152, 181), fill=255)
    m = np.array(grid)
    y, x = np.indices(m.shape)
    dots = np.clip((4.25 - np.hypot(x % 9 - 4, y % 9 - 4)), 0.0, 1.0)
    if count == -1:
        dots = 0.53 + 0.47 * dots
    fil = (dots * (0.852 * m + 10)).astype("uint8")
    glow = cv2.GaussianBlur(m, (0, 0), 9.0)
    strength = np.minimum(255, fil.astype("f") + 0.17 * m + 0.21 * glow)
    color = [0.22, 0.66, 1.0] if side == "A" else [0.91, 1.0, 0.34]
    display = np.uint8(strength[:, :, None] * color)
    proj = np.float32(json.loads((M / (side + ".json")).read_text())) * np.float32([W, H])
    proj -= np.float32([460, 221])
    warp = cv2.getPerspectiveTransform(np.float32([[0, 0], [912, 0], [912, 207], [0, 207]]), proj)
    return cv2.warpPerspective(display, warp, (930, 240))


def device(side, f, hits=(), count=None, caret=True, confirm=False):
    pairs = list(zip(NUMBER, hits))
    if confirm:
        pairs.append(("确认", START_CONFIRM))
    im = press(side, f, pairs)
    if count is None:
        count = sum(f >= t for t in hits)
    light = led(side, count, caret and (not hits or f < hits[-1]) and f % 22 < 15)
    cv2.add(im[221:461, 460:1390], light, dst=im[221:461, 460:1390])
    return im


def macro(side, f):
    k, event = ("3", HITS["A"][0]) if side == "A" else ("确认", END_CONFIRM)
    u = stroke(f, event) if side == "A" else float(event <= f < event + 4)
    im = plate(side + "macro", k if u >= 0.5 else "idle")
    if side == "A":
        t = ease(f, -8, 33)
        return camera(im, 1.32 - 0.29 * t, 830 + 130 * t, 534 + 6 * t, -5 + 5 * t)
    t = ease(f, 566, 607)
    im = camera(im, 1.09 - 0.075 * t, 902 + 58 * t, 524 + 16 * t, 1.0 - t)
    # Keep the operator's pointer from the drag gesture through the final action.
    travel = ease(f, 578, 594)
    push = ease(f, 594, 596) - ease(f, 599, 602)
    size = 1.28 - 0.18 * push
    pointer = cv2.resize(arrow(), None, fx=size, fy=size)
    over(im, pointer, lerp(1790, 1370, travel), lerp(1100, 538, travel) + 122 * push)
    return im


@lru_cache(None)
def source(sec):
    result = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-ss",
            str(sec),
            "-i",
            MEDIA["demo"],
            "-frames:v",
            "1",
            "-c:v",
            "png",
            "-f",
            "image2pipe",
            "-",
        ]
    )
    return cv2.imdecode(np.frombuffer(result, np.uint8), cv2.IMREAD_COLOR)


@lru_cache(None)
def paper():
    # The oversized order number is typeset. The fine print is from the course PDF.
    canvas = Image.new("RGBA", (1040, 1280))
    pen = ImageDraw.Draw(canvas)
    pen.polygon([(0, 0), (897, 0), (1039, 142), (1039, 1279), (0, 1279)], fill="#fffdf8")
    pen.polygon([(897, 0), (1039, 142), (897, 142)], fill="#c1c7c9")
    pen.rectangle((76, 78, 239, 157), fill="#f24f23")
    pen.text((158, 112), "PDF", fill="white", font=font(53), anchor="mm")
    pen.text((278, 116), "采购单", fill="#172535", font=font(59), anchor="lm")
    pen.line((76, 227, 964, 227), fill="#1d3042", width=6)
    pen.text((73, 286), "Purchase Order No", fill="#58626c", font=font(39), anchor="lm")
    pen.text((518, 434), NUMBER, fill="#102132", font=font(231), anchor="mm")
    pen.line((76, 618, 964, 618), fill="#7b8389", width=2)
    # Preserve the original reference and delivery fields. No fake application chrome.
    raw = source(39)[360:774, 741:1446]
    cut = Image.fromarray(cv2.cvtColor(raw, cv2.COLOR_BGR2RGB)).resize((888, 521), Image.Resampling.LANCZOS)
    canvas.paste(cut, (76, 671))
    pen.line((76, 1222, 964, 1222), fill="#263645", width=5)
    page = finish(canvas)
    noise = np.random.default_rng(123).normal(0, 1.65, page.shape[:2])
    page[:, :, :3] = np.clip(page[:, :, :3].astype("f") + noise[:, :, None], 0, 255)
    return page


@lru_cache(None)
def sheet_with_shadow():
    cut = paper()
    page = np.zeros((1540, 1300, 4), np.uint8)
    page[130:1410, 130:1170] = cut
    mask = np.zeros((385, 325), np.uint8)
    mask[47:367, 36:296] = cv2.resize(cut[:, :, 3], (260, 320))
    shadow = cv2.resize(cv2.GaussianBlur(mask, (0, 0), 10), (1300, 1540))
    page[:, :, 3] = np.maximum(page[:, :, 3], np.uint8(0.38 * shadow))
    return page


def sheet(bg, x, y, w, turn=0, tilt=0, opacity=1):
    if w <= 1 or opacity <= 0:
        return
    img = sheet_with_shadow()
    mat = cv2.getRotationMatrix2D((650, 770), turn, w / 1040)
    mat[:, 2] += (x - 650, y - 770)
    pts = np.float32([[0, 0], [1300, 0], [1300, 1540], [0, 1540]])
    warped = cv2.transform(pts[None], mat)[0]
    warped[[0, 1], 1] += tilt * w
    warped[[0, 3], 0] += tilt * w
    warped[[0, 3], 1] += [tilt * w, -tilt * w]
    lx, ly = np.floor(np.minimum([W, H], np.maximum([0, 0], warped.min(axis=0)))).astype(int)
    ux, uy = np.ceil(np.minimum([W, H], warped.max(axis=0))).astype(int)
    if ux <= lx or uy <= ly:
        return
    proj = cv2.getPerspectiveTransform(pts, np.float32(warped - [lx, ly]))
    layer = cv2.warpPerspective(img, proj, (ux - lx, uy - ly))
    over(bg, layer, lx, ly, opacity)


@lru_cache(None)
def studio(cool):
    y, x = np.mgrid[0:H, 0:W].astype("f")
    if cool:
        b = np.exp(-((x - 1500) ** 2 + (y - 60) ** 2) / 1.35e6)
        col = [42 + 56 * b, 28 + 36 * b, 15 + 22 * b]
    else:
        b = np.exp(-((x - 500) ** 2 + (y + 240) ** 2) / 2e6)
        col = [173 + 59 * b, 187 + 53 * b, 193 + 52 * b]
    im = np.stack(col, -1)
    im += np.random.default_rng(27).normal(0, 1.03, (H, W, 1))
    return np.uint8(np.clip(im, 0, 255))


def transit(f):
    u = ease(f, 86, 119)
    v = ease(f, 114, 151)
    a = ease(f, 145, 169)
    im = studio(False).copy()
    x = int(W * (1 - v))
    im[:, x:] = studio(True)[:, x:]
    if a:
        place(im, device("B", f, count=0), W, 960 + W * (1 - a), 540)
    sheet(
        im,
        960 - 418 * u + 806 * v - 2100 * a,
        902 - 385 * u - 78 * np.sin(v * np.pi),
        1870 - 1270 * u,
        -7 * u + 11 * v - 14 * a,
        0.13 * np.sin(v * np.pi),
    )
    return im


@lru_cache(None)
def outline():
    # The casing is a trapezoid in the front camera. Keep the feet and soft contact shadow.
    mask = np.zeros((H, W), np.uint8)
    pts = np.array(
        [
            (117, 180),
            (1799, 180),
            (1813, 188),
            (1918, 960),
            (1917, 990),
            (1900, 1012),
            (20, 1012),
            (2, 985),
            (0, 954),
            (104, 191),
        ],
        np.int32,
    )
    cv2.fillPoly(mask, [pts], 255, lineType=cv2.LINE_AA)
    return cv2.GaussianBlur(mask, (11, 11), 2.6)


def place(bg, board, width, x, y):
    w = int(width)
    if w < 8:
        return
    h = round(w * 9 / 16)
    left, top = int(x - w / 2), int(y - h / 2)
    layer = cv2.cvtColor(board, cv2.COLOR_BGR2BGRA)
    layer[:, :, 3] = outline()
    small = cv2.resize(layer, (w, h), interpolation=cv2.INTER_AREA)
    sw, sh = max(2, w // 5), max(2, h // 5)
    mask = cv2.resize(small[:, :, 3], (sw, sh), interpolation=cv2.INTER_AREA)
    mask = cv2.copyMakeBorder(mask, 16, 16, 16, 16, cv2.BORDER_CONSTANT)
    shadow = np.zeros((h + 160, w + 160, 4), "uint8")
    shadow[:, :, 3] = cv2.resize(cv2.GaussianBlur(mask, (0, 0), w / 185), (w + 160, h + 160))
    over(bg, shadow, left - 80, top - 80 + round(0.035 * w), 0.41)
    over(bg, small, left, top)


def split(f, opening=False):
    # Hold the order number between the two independent operators.
    u = ease(f, 238, 301)
    im = studio(False).copy()
    im[:, 960:] = studio(True)[:, 960:]
    for side, mid in [("A", 480), ("B", 1440)]:
        if u > 0:
            place(im, device(side, f, ECHO[side], caret=False), 890 * u, mid, 541)
    w = 1220 if opening else 1870
    sheet(im, 960, lerp(853 if opening else 916, 181, u), lerp(w, 215, u), 0)
    return im


@lru_cache(None)
def arrow():
    layer = Image.new("RGBA", (124, 150))
    d = ImageDraw.Draw(layer)
    shape = [(14, 12), (16, 116), (43, 91), (66, 136), (88, 126), (66, 80), (108, 78)]
    d.polygon(shape, "#11171e")
    d.line(shape + shape[:1], "white", width=7, joint="curve")
    return finish(layer)


def drop(f):
    u = ease(f, 393, 424)
    reach = ease(f, 437, 481)
    drag = ease(f, 493, 527)
    gone = ease(f, 524, 535)
    zoom = ease(f, 529, 548)
    raw = device("B", f, count=6 if f < 408 or f >= 531 else -1 if f < 505 else 0, caret=False)
    im = studio(True).copy()
    edge = round(960 * (1 - u))
    im[:, :edge] = studio(False)[:, :edge]
    w = round(890 + 318 * u + 712 * drag)
    cx = 1440 - 175 * u - 305 * drag
    cy = 541 - drag
    place(im, raw, w, cx, cy)
    if u < 1:
        place(im, device("A", f, count=6), 890, 480 - 1000 * u, 541)
    x = 960 - 607 * u + 607 * drag
    y = 181 + 319 * u - 175 * drag - 130 * np.sin(np.pi * drag)
    size = (215 + 258 * u - 227 * drag) * (1 - gone)
    sheet(im, x, y, size, -4 * u + 10 * np.sin(drag * np.pi) + 4 * drag, 0.09 * np.sin(drag * np.pi))
    if f >= 425:
        px = lerp(1640, x + 76, reach)
        py = lerp(1120, y + 52, reach)
        cy = 1 - 0.18 * ease(f, 485, 490) + 0.18 * ease(f, 528, 532)
        pointer = cv2.resize(arrow(), None, fx=cy, fy=cy)
        over(im, pointer, px - 14 + 227 * gone, py - 12 + 365 * gone, 1 - gone)
    return camera(im, 1 + zoom * 0.66, 960, 540 - 185 * zoom)


@lru_cache(None)
def proof():
    img = source(234)
    i = Image.new("RGB", (W, H), "#fbfbfa")
    d = ImageDraw.Draw(i)
    d.text((960, 211), "单号已提取，等人核对", fill="#142438", font=font(79), anchor="mm")
    d.text(
        (960, 814),
        "SAP Learning   /   课程实录 · 同一帧局部",
        fill="#475a70",
        font=font(39, "Medium"),
        anchor="mm",
    )
    for left, box in [(112, (1288, 289, 1459, 336)), (1038, (518, 817, 689, 864))]:
        x, y, r, b = box
        detail = Image.fromarray(cv2.cvtColor(img[y:b, x:r], cv2.COLOR_BGR2RGB)).resize(
            (770, 212), Image.Resampling.LANCZOS
        )
        i.paste(detail, (left, 462))
    for x, t in [(145, "PDF 原单"), (1070, "SAP 提取结果")]:
        d.text((x, 387), t, font=font(57), anchor="lm", fill="#112741")
    return cv2.cvtColor(np.asarray(i), cv2.COLOR_RGB2BGR)


def scene(f):
    if f < 33:
        return macro("A", f)
    if f < 86:
        t = ease(f, 30, 50)
        a = ease(f, 73, 89)
        return camera(
            device("A", f, HITS["A"], confirm=True),
            1.0 + 0.07 * (1 - t) + 0.899 * a,
            940 + t * 20 - 22 * a,
            540 - 202 * a,
        )
    if f < 169:
        return transit(f)
    if f < 230:
        z = ease(f, 210, 235)
        im = studio(True).copy()
        place(im, device("B", f, HITS["B"]), W, 960, 540)
        return camera(im, 1 + 0.92 * z, 960 - 22 * z, 540 - 202 * z)
    if f < 394:
        return split(f)
    if f < 541:
        return drop(f)
    if f < 578:
        im = proof().copy()
        for a, x in [(541, 147), (547, 1073)]:
            width = round(210 * ease(f, a, a + 7))
            if width:
                cv2.rectangle(im, (x, 681), (x + width, 693), (43, 94, 246), -1)
        return im
    return macro("B", f)


def cues():
    def ms(s):
        h, m, s, t = map(int, re.split("[:,]", s))
        return ((3600 * h + 60 * m + s) * 1000 + t) - round(ORIGIN * 1000 / FPS)

    def stamp(x):
        return f"00:00:{x // 1000:02},{x % 1000:03}"

    raw = MEDIA["voice"].with_suffix(".srt").read_text()
    subs = [
        (max(0, ms(a)), min(ms(b), round(N * 1000 / FPS)), c)
        for a, b, c in re.findall(r"([\d:,]{12}) --> ([\d:,]{12})\s*\n(.+)", raw)
        if ms(b) > 0 and ms(a) < round(N * 1000 / FPS)
    ]
    assert len(subs) == 13
    (OUTPUT / "订单.srt").write_text(
        "\n\n".join(f"{i}\n{stamp(a)} --> {stamp(b)}\n{c}" for i, (a, b, c) in enumerate(subs, 1)) + "\n"
    )
    return subs


def sound():
    sr = 48000
    samples = sr // FPS
    voice, rate = sf.read(MEDIA["voice"], start=ORIGIN * samples, frames=N * samples, dtype="float32")
    assert rate == sr and voice.ndim == 1
    fx = np.zeros((len(voice), 2), "f")

    def cut(k, a, b):
        clip, rate = sf.read(MEDIA[k], start=round(a * sr), stop=round(b * sr), dtype="float32")
        assert rate == sr
        if clip.ndim == 2:
            clip = clip.mean(axis=1)
        clip[-240:] *= np.linspace(1, 0, 240)
        return clip

    keys = [cut("keys", 0.97, 1.106), cut("keys", 1.24, 1.37)]
    lock = cut("latch", 112.94, 113.118)
    paper_fx = cut("keys", 1.40, 1.94)
    slide = cut("latch", 41.69, 42.10)

    def hit(t, clip, db, pan=0):
        at = t * samples
        scale = 10 ** (db / 20) / np.max(abs(clip))
        fx[at : at + len(clip)] += clip[:, None] * scale * np.array([1 - max(0, pan), 1 + min(0, pan)])

    for seq in [HITS, ECHO]:
        for side, events in seq.items():
            for i, t in enumerate(events):
                hit(
                    t,
                    keys[i % 2],
                    (-16 if i == 0 else -18) - (2 if seq == ECHO else 0),
                    -0.39 if side == "A" else 0.39,
                )
                hit(t + 2, lock, -31)
    for t in [START_CONFIRM, 488, 531, END_CONFIRM]:
        hit(t, lock, -17 if t == END_CONFIRM else -20)
    for t in [86, 119, 151, 230, 402, 497, 521]:
        hit(t, slide, -24)
    hit(408, lock, -25)
    for t in [99, 261, 510]:
        hit(t, paper_fx, -25)
    mix = voice[:, None] + fx
    assert np.max(abs(mix)) < 0.94
    sf.write(M / "foley.wav", fx, sr, subtype="PCM_24")
    sf.write(M / "mix.wav", mix, sr, subtype="PCM_24")


@lru_cache(20)
def caption(c):
    tile = Image.new("RGBA", (W, 116))
    d = ImageDraw.Draw(tile)
    w = d.textlength(c, font=font(52))
    d.rounded_rectangle((933 - w / 2, 11, 987 + w / 2, 104), radius=18, fill=(8, 15, 24, 223))
    d.text((960, 52), c, font=font(52), fill="white", anchor="mm")
    return finish(tile)


@lru_cache(None)
def design_tag(cool):
    im = Image.new("RGBA", (430, 68))
    d = ImageDraw.Draw(im)
    d.text(
        (1, 29),
        "刘大胆    /    流程示意",
        font=font(32, "Medium"),
        fill="#faf9f7" if cool else "#172536",
        anchor="lm",
        stroke_width=1,
        stroke_fill=(15, 25, 37, 100) if cool else (255, 255, 255, 140),
    )
    return finish(im)


def frame(f):
    im = scene(f)
    if not (541 <= f < 578 or 86 <= f < 109 or 230 <= f < 281):
        over(im, design_tag(141 <= f < 230 or 413 <= f < 541 or f >= 578), 64, 29)
    return im


def strip(fs, name, cols=3, width=512, show_sub=True):
    subs = cues()
    out = []
    for f in fs:
        im = frame(f)
        if show_sub:
            for a, b, c in subs:
                if a <= f * 1000 / FPS < b:
                    over(im, caption(c), 0, 921)
        small = cv2.resize(im, (width, width * 9 // 16), interpolation=cv2.INTER_AREA)
        tile = cv2.copyMakeBorder(small, 0, 27, 0, 0, cv2.BORDER_CONSTANT, value=(20, 20, 20))
        cv2.putText(
            tile, f"{f:03}     {f / FPS:.2f}s", (19, len(tile) - 7), 0, 0.49, (197, 197, 197), 1, cv2.LINE_AA
        )
        out.append(tile)
    while len(out) % cols:
        out.append(np.zeros_like(out[-1]))
    cv2.imwrite(str(R / name), np.vstack([np.hstack(out[i : i + cols]) for i in range(0, len(out), cols)]))


def render(indices, subs, stem, clean, burn, get_frame=frame):
    writers = []
    for name in [clean, burn]:
        writers.append(
            subprocess.Popen(
                [
                    "ffmpeg",
                    "-v",
                    "error",
                    "-y",
                    "-f",
                    "rawvideo",
                    "-pix_fmt",
                    "bgr24",
                    "-s",
                    "1920x1080",
                    "-r",
                    str(FPS),
                    "-i",
                    "-",
                    "-i",
                    M / stem,
                    "-map",
                    "0:v:0",
                    "-map",
                    "1:a:0",
                    "-vf",
                    "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
                    "-colorspace",
                    "bt709",
                    "-color_primaries",
                    "bt709",
                    "-color_trc",
                    "bt709",
                    "-c:v",
                    "libx264",
                    "-preset",
                    "veryfast",
                    "-threads",
                    "4",
                    "-crf",
                    "15",
                    "-c:a",
                    "aac",
                    "-b:a",
                    "256k",
                    "-movflags",
                    "+faststart",
                    OUTPUT / (name + ".mp4"),
                ],
                stdin=subprocess.PIPE,
            )
        )
    try:
        for f, index in enumerate(indices):
            im = get_frame(index)
            writers[0].stdin.write(im.tobytes())
            for a, b, c in subs:
                if round(a * FPS / 1000) <= f < round(b * FPS / 1000):
                    over(im, caption(c), 0, 921)
            writers[1].stdin.write(im.tobytes())
            if f % 100 == 0:
                print(f, flush=True)
    finally:
        for p in writers:
            p.stdin.close()
        for p in writers:
            if p.wait():
                raise RuntimeError("encode")


if __name__ == "__main__":
    for d in (OUTPUT, M, R):
        d.mkdir(parents=True, exist_ok=True)
    if sys.argv[1] == "render":
        sound()
        render(range(N), cues(), "mix.wav", "净画", "两次录入")
    elif sys.argv[1] == "audio":
        sound()
    elif sys.argv[1] == "strip":
        strip(list(map(int, sys.argv[2:])), "试镜.jpg")
