"""Typeset the matrix breakdown and track leaders to rendered geometry."""
import argparse
import json
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent
INK = (19, 30, 49)
NOTE = (47, 62, 81)
BLUE = (36, 65, 139)
LEAD = (55, 77, 115)
SECTIONS = (
    ("apps", 330, "应用与智能体", "从本体读取对象、发起动作"),
    ("ontology", 580, "Ontology 本体", "工单、物料、库存及其关系"),
    ("security", 748, "安全与治理矩阵", "贯穿对象与工作流的权限"),
    ("services", 865, "基础服务", "数据、逻辑与工作流"),
)
BEATS = (
    (32, 67, "基础服务", "三组抽屉从矩阵底座打开"),
    (72, 105, "本体对象网络", "工单沿关系找到物料和库存"),
    (109, 145, "应用接入本体", "上方工作台与智能体使用同一对象网络"),
)


@lru_cache(maxsize=96)
def fonts(size, bold, english):
    if english:
        return ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", size, 10 if bold else 0)
    return ImageFont.truetype("/System/Library/Fonts/Hiragino Sans GB.ttc", size, 2 if bold else 0)


def smooth(value, start, duration):
    x = max(0, min(1, (value-start)/duration))
    return x*x*(3-2*x)


def annotate(raw, anchors, frame, still):
    source = raw.convert("RGBA")
    layer = Image.new("RGBA", raw.size)
    draw = ImageDraw.Draw(layer)
    scale = raw.width/1920

    def point(x, y):
        return round(x*scale), round(y*scale)

    def label(x, y, value, size, mat=INK, bold=False, latin=False, opacity=1):
        draw.text(point(x,y), value, font=fonts(max(1,round(size*scale)),bold,latin),
                  fill=(*mat,round(opacity*255)), anchor="lt")

    def leader(key, x, y, opacity):
        px, py = anchors[key]
        ax, ay = px*1920, py*1080
        draw.line([point(x,y),point(x+24,y),point(ax-19,ay),point(ax,ay)],
                  fill=(*LEAD,round(155*opacity)),width=max(1,round(1.5*scale)))
        draw.ellipse([point(ax-4.2,ay-4.2),point(ax+4.2,ay+4.2)],
                     fill=(*BLUE,round(255*opacity)))

    if not still:
        for start,end,title,detail in BEATS:
            opacity=smooth(frame,start,7)*(1-smooth(frame,end-8,8))
            if opacity:
                label(96,104,title,58,INK,True,opacity=opacity)
                label(96,182,detail,33,NOTE,opacity=opacity)

    hero=1 if still else smooth(frame,147,22)
    if hero:
        label(96,64,"刘大胆   /   Palantir Foundry 全解",25,NOTE,opacity=hero)
        label(88,99,"Foundry",96,INK,True,True,hero)
        label(96,202,"矩阵爆炸图",55,INK,True,opacity=hero)
        for key,y,title,detail in SECTIONS:
            label(96,y,title,38,BLUE if key=="ontology" else INK,True,opacity=hero)
            if still:
                label(96,y+52,detail,24,NOTE,opacity=hero)
            leader(key,421,y+16,hero)
        label(96,1017,"参考 Palantir Architecture Center · 讲解示意",20,NOTE,opacity=hero)
    return Image.alpha_composite(source,layer).convert("RGB")


def main():
    parser=argparse.ArgumentParser()
    mode=parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--still",type=Path)
    mode.add_argument("--frames",type=Path)
    parser.add_argument("--output",type=Path,required=True)
    args=parser.parse_args()
    positions=json.loads((ROOT/"projection.json").read_text())
    if args.still:
        with Image.open(args.still) as raw:
            annotate(raw,positions["216"],216,True).save(args.output)
    else:
        args.output.mkdir(parents=True,exist_ok=True)
        for image in sorted(args.frames.glob("frame-*.png")):
            frame=int(image.stem.rsplit("-",1)[1])
            with Image.open(image) as raw:
                annotate(raw,positions[str(frame)],frame,False).save(args.output/f"{frame:04d}.png")


if __name__=="__main__":
    main()
