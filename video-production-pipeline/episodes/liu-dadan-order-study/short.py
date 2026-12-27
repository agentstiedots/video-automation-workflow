"""A story edit. Start with the paradox, cut to the example, pause before confirmation."""

import json
import numpy as np
import soundfile as sf
import film as base
from film import P, M, OUTPUT, PLAN, FPS

# Frame ranges in the continuous V4 excerpt. VO gaps protect breaths across the new edits.
EDITS = [(247, 365, 247, 351), (15, 230, 29, 230), (394, 610, 394, 610)]
indices = [f for a, b, *_ in EDITS for f in range(a, b)] + [609] * 10


def adjusted(index):
    if 247 <= index < 302:
        im = base.split(index, opening=True)
        base.over(im, base.design_tag(False), 64, 29)
        return im
    if 394 <= index < 424:
        t = base.ease(index, 394, 424)
        im = base.studio(True).copy()
        raw = base.device("B", index, count=6 if index < 408 else -1)
        base.place(im, raw, round(1920 - 712 * t), 960 + 305 * t, 541)
        base.sheet(im, -370 + 723 * t, 500, 473, -4)
        im = base.camera(im, 1 + 0.82 * (1 - t), 960 - 22 * (1 - t), 540 - 202 * (1 - t))
        base.over(im, base.design_tag(True), 64, 29)
        return im
    return base.frame(index)


def assemble():
    original = base.cues()
    sfreq = 48000
    step = sfreq // FPS
    voice, rate = sf.read(
        base.MEDIA["voice"], start=base.ORIGIN * step, frames=base.N * step, dtype="float32"
    )
    fx, fxrate = sf.read(M / "foley.wav", dtype="float32")
    assert rate == fxrate == sfreq
    mix = np.zeros((len(indices) * step, 2), "f")
    pos = 0
    for start, stop, vi, vo in EDITS:
        part = voice[vi * step : vo * step].copy()
        part[:240] *= np.linspace(0, 1, 240)
        part[-240:] *= np.linspace(1, 0, 240)
        shift = pos - start
        mix[(shift + vi) * step : (shift + vo) * step] = part[:, None]
        mix[pos * step : (pos + stop - start) * step] += fx[start * step : stop * step]
        pos += stop - start
    assert np.max(abs(mix)) < 0.94
    sf.write(M / "story.wav", mix, rate, "PCM_24")

    def ms(f):
        return round(f * 1000 / FPS)

    def tc(t):
        return f"00:00:{t // 1000:02},{t % 1000:03}"

    subs = [(0, ms(18), "一张订单，")]
    for i, offset in [
        (6, -247),
        (7, -247),
        *[(n, 103) for n in range(1, 5)],
        *[(n, -61) for n in range(9, 13)],
    ]:
        a, b, c = original[i]
        subs.append((max(a + ms(offset), subs[-1][1]), b + ms(offset), c))
    (OUTPUT / "一张订单.srt").write_text(
        "\n\n".join(f"{i}\n{tc(a)} --> {tc(b)}\n{c}" for i, (a, b, c) in enumerate(subs, 1)) + "\n"
    )
    beats = []
    pos = 0
    for start, stop, *_ in EDITS:
        for beat in PLAN["beats"]:
            a, b = max(start, beat["start"]), min(stop, beat["end"])
            if a < b:
                beats.append(beat | dict(start=pos + a - start, end=pos + b - start))
        pos += stop - start
    beats[-1]["end"] = len(indices)
    beats[0]["action"] = "开头跟着 321456 退开，露出两台等待录入的设备。"
    beats[6]["action"] = "从上一次输入结果退回同一台 B 设备，显示「改用 AI 读单」，光标移向文件。"
    story = PLAN | dict(frames=len(indices), beats=beats, sourceEdits=EDITS)
    story["sources"]["voice"]["scope"] = (
        "V4 原声节选重排。sourceEdits 各列为同声样片画面入、出帧和人声入、出帧，末尾加 10 帧留白。"
    )
    (P / "story.json").write_text(json.dumps(story, indent=2, ensure_ascii=False) + "\n")
    return subs


if __name__ == "__main__":
    import sys

    subs = assemble()
    if "render" in sys.argv:
        base.render(indices, subs, "story.wav", "一张订单-净画", "一张订单", adjusted)
