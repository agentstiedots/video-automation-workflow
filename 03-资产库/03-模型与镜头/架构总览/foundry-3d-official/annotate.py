"""Typeset the architecture captions using anchors projected by Blender."""
import argparse
from functools import lru_cache
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent
INK = (19, 28, 49)
MUTED = (52, 65, 88)
INDIGO = (41, 49, 156)
RULE = (55, 73, 111)
CAPABILITIES = {
    "analytics": "分析与应用",
    "automation": "智能体与自动化",
    "delivery": "产品交付",
    "language": "本体语言",
    "engine": "本体引擎",
    "toolchain": "本体工具链",
    "data": "数据服务",
    "logic": "逻辑服务",
    "workflow": "工作流服务",
}
TIERS = (
    ("applications", 234, "业务与交付", "人和智能体的使用入口"),
    ("ontology", 470, "Ontology 本体", "对象、关系、逻辑与动作"),
    ("services", 706, "基础服务", "准备数据、逻辑和工作流"),
)
FOCUSES = (
    (88, 129, "data", "数据服务", "接入工单与库存"),
    (136, 182, "language", "本体语言", "让工单、物料、库存关联"),
    (189, 224, "analytics", "分析与应用", "查工单、提交调拨"),
)


@lru_cache(maxsize=96)
def font(size, bold, latin):
    path = "/System/Library/Fonts/HelveticaNeue.ttc" if latin else "/System/Library/Fonts/Hiragino Sans GB.ttc"
    return ImageFont.truetype(path, size, (10 if latin else 2) if bold else 0)


def fade(frame, start, duration):
    x = max(0, min(1, (frame-start)/duration))
    return x*x*(3-2*x)


class Composition:
    def __init__(self, frame, anchors):
        self.frame = frame.convert("RGBA")
        self.layer = Image.new("RGBA", frame.size)
        self.draw = ImageDraw.Draw(self.layer)
        self.scale = frame.width/1920
        self.anchors = {key: (x*1920, y*1080) for key, (x, y) in anchors.items()}

    def point(self, x, y):
        return round(x*self.scale), round(y*self.scale)

    def text(self, x, y, body, size, color=INK, bold=False, latin=False, opacity=1, anchor="lt"):
        self.draw.text(self.point(x, y), body, font=font(max(1, round(size*self.scale)), bold, latin),
                       fill=(*color, round(opacity*255)), anchor=anchor)

    def leader(self, key, x, y, direction, opacity=1, active=False):
        ax, ay = self.anchors[key]
        self.draw.line([self.point(x, y), self.point(x+direction*16, y),
                        self.point(ax-direction*13, ay), self.point(ax, ay)],
                       width=max(1, round((2.2 if active else 1.34)*self.scale)),
                       fill=(*(INDIGO if active else RULE), round(175*opacity)))
        radius = 5 if active else 3.3
        self.draw.ellipse([self.point(ax-radius, ay-radius), self.point(ax+radius, ay+radius)],
                          fill=(*(INDIGO if active else RULE), round(245*opacity)))

    def image(self):
        return Image.alpha_composite(self.frame, self.layer).convert("RGB")


def typeset(image, anchors, frame, still):
    c = Composition(image, anchors)
    heading = 1 if still else 1-fade(frame, 73, 13)+fade(frame, 229, 20)
    overview = 1 if still else fade(frame, 50, 19)*(1-fade(frame, 73, 13))+fade(frame, 227, 23)
    if heading:
        c.text(94, 42, "刘大胆   /   Palantir Foundry 全解", 22, MUTED, opacity=heading)
        c.text(89, 69, "Foundry", 77, INK, True, True, heading)
        c.text(421, 94, "架构拆解", 48, INK, True, opacity=heading)
        c.text(1570, 56, "FOUNDRY + AIP", 26, INK, True, True, heading)
        c.text(1570, 91, "共享能力架构", 24, MUTED, opacity=heading)
    if overview:
        for key, y, title, detail in TIERS:
            c.text(94, y, title, 41, INDIGO if key == "ontology" else INK, True, opacity=overview)
            if still:
                c.text(94, y+53, detail, 25, MUTED, opacity=overview)
            c.leader(key, 414 if key == "ontology" else 370, y+16, 1, overview)
        for key, label in CAPABILITIES.items():
            x, y = c.anchors[key]
            c.text(x, y+14, label, 25, INK, True, opacity=overview, anchor="mt")
        x, y = c.anchors["apollo"]
        c.text(x, y-2, "Apollo", 23, (255, 255, 255), True, True, overview, anchor="mm")
        c.text(1570, 547, "跨层共用", 41, INK, True, opacity=overview)
        c.leader("right_rails", 1550, 562, -1, overview)
        c.text(1570, 605, "存储 · 计算 · 网络", 26, MUTED, opacity=overview)
        c.text(1570, 649, "工作空间 · 安全 · 治理", 26, MUTED, opacity=overview)
        c.text(1570, 895, "持续交付", 34, INK, True, opacity=overview)
        c.text(1570, 944, "部署与更新两套平台", 24, MUTED, opacity=overview)
        if still:
            c.text(94, 1015, "依据 Palantir Architecture Center · 九组能力 / 六项跨层组件", 20, MUTED)
    if not still:
        for start, end, key, title, detail in FOCUSES:
            opacity = fade(frame, start, 8)*(1-fade(frame, end-9, 9))
            if opacity:
                c.text(94, 414, title, 65, INDIGO, True, opacity=opacity)
                c.text(94, 502, detail, 39, INK, opacity=opacity)
                c.leader(f"focus_{key}", 98, 567, 1, opacity, True)
    return c.image()


def main():
    parser = argparse.ArgumentParser()
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--still", type=Path)
    source.add_argument("--frames", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    frames = json.loads((ROOT/"projection.json").read_text())
    if args.still:
        with Image.open(args.still) as image:
            typeset(image, frames["256"], 256, True).save(args.output)
    else:
        args.output.mkdir(parents=True, exist_ok=True)
        for path in sorted(args.frames.glob("frame-*.png")):
            frame = int(path.stem.rsplit("-", 1)[1])
            with Image.open(path) as image:
                typeset(image, frames[str(frame)], frame, False).save(args.output/f"{frame:04d}.png")


if __name__ == "__main__":
    main()
