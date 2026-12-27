"""Typeset camera-tracked editorial annotations over the Blender renders."""
import argparse
import json
import re
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent
WIDTH, HEIGHT = 1920, 1080
INK = (19, 36, 33)
BODY = (37, 62, 56)
MUTED = (54, 78, 70)
JADE = (19, 86, 67)
RULE = (79, 109, 99)


@lru_cache(maxsize=128)
def font(px, bold=False, latin=False):
    if latin:
        return ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", px, 10 if bold else 0)
    return ImageFont.truetype("/System/Library/Fonts/Hiragino Sans GB.ttc", px, 2 if bold else 0)


class Annotations:
    def __init__(self, picture, anchors):
        self.picture = picture.convert("RGBA")
        self.overlay = Image.new("RGBA", self.picture.size)
        self.draw = ImageDraw.Draw(self.overlay)
        self.scale = self.picture.width / WIDTH
        self.anchors = {key: (v[0] * WIDTH, v[1] * HEIGHT) for key, v in anchors.items()}

    def point(self, x, y):
        return round(x * self.scale), round(y * self.scale)

    def text(self, x, y, text, size, color=INK, bold=False, latin=False, opacity=1):
        self.draw.text(
            self.point(x, y), text,
            font=font(round(size * self.scale), bold, latin),
            fill=(*color, round(255 * opacity)),
            anchor="lt",
        )

    def line(self, points, color=RULE, opacity=.55, width=1.4):
        self.draw.line(
            [self.point(*point) for point in points],
            fill=(*color, round(255 * opacity)),
            width=max(1, round(self.scale * width)),
        )

    def leader(self, key, x, y, side, opacity=1):
        ax, ay = self.anchors[key]
        sign = 1 if side == "left" else -1
        horizontal = sign * (ax - x)
        first = x + sign * min(21, max(3, horizontal / 4))
        last = ax - sign * min(18, max(3, horizontal / 4))
        is_focus = key.startswith("focus_")
        color = JADE if is_focus or key == "ontology" else RULE
        self.line([(x, y), (first, y), (last, ay), (ax, ay)], color, .73 * opacity, 1.8 if is_focus else 1.4)
        dot = 6 if is_focus else 4.3
        self.draw.ellipse([self.point(ax - dot, ay - dot), self.point(ax + dot, ay + dot)],
                          fill=(*color, round(opacity * 250)))

    def group(self, x, y, title, items, key=None, side="left", opacity=1, highlight=False):
        if opacity <= 0:
            return
        color = JADE if highlight else INK
        self.text(x, y, title, 40, color, True, opacity=opacity)
        if key:
            self.leader(key, x + 350 if side == "left" else x - 20, y + 16, side, opacity)
        if highlight:
            for i, item in enumerate(items):
                self.text(x, y + 55 + i * 35, item, 26, BODY, opacity=opacity)
            return
        for i, (label, meaning) in enumerate(items):
            baseline = y + 55 + i * 56
            self.text(x, baseline, label, 27, BODY, True, opacity=opacity)
            self.text(x, baseline + 29, meaning, 22, MUTED, opacity=opacity)

    def finished(self):
        return Image.alpha_composite(self.picture, self.overlay).convert("RGB")


def fade(frame, start, length):
    t = max(0.0, min(1.0, (frame - start) / length))
    return t * t * (3 - 2 * t)


def render_labels(source, coordinates, frame, still):
    drawing = Annotations(source, coordinates)
    heading = 1 if still else 1 - fade(frame, 74, 12) + fade(frame, 231, 18)
    if heading:
        drawing.text(92, 44, "刘大胆   /   Palantir Foundry 全解", 23, BODY, opacity=heading)
        drawing.text(88, 71, "Foundry", 83, INK, True, latin=True, opacity=heading)
        drawing.text(431, 97, "架构拆解", 49, INK, True, opacity=heading)
        drawing.text(1476, 61, "据 Palantir 官方文档", 26, BODY, True, opacity=heading)
        drawing.text(1476, 91, "缺料工单场景示意", 21, MUTED, opacity=heading)
        drawing.line([(93, 170), (1827, 170)], opacity=.31 * heading)

    reveal = 1 if still else fade(frame, 53, 17) * (1 - fade(frame, 73, 13)) + fade(frame, 226, 24)
    if not still:
        sentences = [
            (88, 129, "focus_data", "数据连接与集成", "对齐 ERP 工单与库存"),
            (136, 182, "focus_ontology", "本体构建", "连接工单、物料和库存"),
            (189, 224, "focus_application", "业务用例开发", "查工单、提交调拨"),
        ]
        for start, end, key, title, detail in sentences:
            weight = fade(frame, start, 8) * (1 - fade(frame, end - 9, 9))
            if weight:
                drawing.text(94, 408, title, 66, JADE, True, opacity=weight)
                drawing.text(94, 494, detail, 42, BODY, opacity=weight)
                drawing.leader(key, 97, 574, "left", weight)
        if reveal:
            for key, x, y, title, side in (
                ("ontology", 94, 323, "本体构建", "left"),
                ("data", 94, 546, "数据与模型", "left"),
                ("delivery", 94, 794, "开发与交付", "left"),
                ("applications", 1476, 218, "业务使用入口", "right"),
                ("management", 1476, 521, "安全与治理", "right"),
                ("runtime", 1476, 823, "运行与部署", "right"),
            ):
                drawing.text(x, y, title, 54, JADE if key == "ontology" else INK, True, opacity=reveal)
                drawing.leader(key, x + 350 if side == "left" else x - 20, y + 21, side, reveal)
        return drawing.finished()

    drawing.group(94, 323, "本体构建", [
        "工单、物料、库存建立关系",
        "Function 算缺料 · Action 提交调拨",
        "写回接口查 ERP 的实际回执",
    ], "ontology", opacity=reveal, highlight=True)
    drawing.group(94, 546, "数据与模型", [
        ("数据连接与集成", "接入、清洗、对齐源系统数据"),
        ("模型连接与开发", "接入、训练并发布预测模型"),
    ], "data", opacity=reveal)
    drawing.group(94, 794, "开发与交付", [
        ("开发工具链", "OSDK 和 API 接进自建软件"),
        ("产品交付", "打包、发布及安装业务应用"),
    ], "delivery", opacity=reveal)
    drawing.group(1476, 218, "业务使用入口", [
        ("分析", "定位缺料及影响"),
        ("业务用例开发", "搭工作台、运行流程"),
        ("AIP", "让 Agent 解释原因、提出建议"),
    ], "applications", "right", reveal)
    drawing.group(1476, 521, "贯穿各层", [
        ("安全与治理", "控制谁能读写和提交"),
        ("可观测性", "追踪管道、流程和动作"),
        ("平台管理与支持", "配置账号、组织与环境"),
    ], "management", "right", reveal)
    drawing.group(1476, 823, "运行与部署", [
        ("Rubix", "提供运行底座"),
        ("Apollo", "持续部署和更新平台软件"),
    ], "runtime", "right", reveal)
    return drawing.finished()


def main():
    parser = argparse.ArgumentParser()
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--still", type=Path)
    action.add_argument("--frames", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    options = parser.parse_args()
    frames = json.loads((ROOT / "projection.json").read_text())
    if options.still:
        last = max(int(frame) for frame in frames)
        with Image.open(options.still) as image:
            render_labels(image, frames[str(last)], last, True).save(options.output)
        return
    options.output.mkdir(parents=True, exist_ok=True)
    for image_path in sorted(options.frames.glob("*.png")):
        frame = int(re.search(r"(\d+)\.png$", image_path.name).group(1))
        with Image.open(image_path) as image:
            render_labels(image, frames[str(frame)], frame, False).save(options.output / f"{frame:04d}.png")


if __name__ == "__main__":
    main()
