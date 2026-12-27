"""Lay out the two platform cover ratios from a clean render of the release shot."""
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont

source = Image.open(sys.argv[1]).convert("RGB")
output = Path(sys.argv[2])
fonts = Path("/System/Library/Fonts")
sans = fonts / "Hiragino Sans GB.ttc"
if not sans.is_file():
    sans = fonts / "STHeiti Medium.ttc"


def crop_as(box, width):
    part = source.crop(box)
    return part.resize((width, round(part.height * width / part.width)), Image.Resampling.NEAREST)


def cover(size, portrait):
    width, height = size
    frame = Image.new("RGB", size, "#33483f")
    if portrait:
        image = crop_as((145, 326, 1804, 1080), width)
        art_y = 601
    else:
        image = crop_as((145, 266, 1804, 1080), width)
        art_y = height - image.height
    frame.paste(image, (0, art_y))
    fill = "#3b3025"
    if portrait:
        ImageDraw.Draw(frame).rectangle((0, art_y + image.height, width, height), fill=fill)
    mask = Image.new("RGBA", size)
    wash = ImageDraw.Draw(mask)
    for y in range(art_y + 115):
        a = max(0, 190 - max(0, y - art_y + 6) * 1.53)
        wash.line((0, y, width, y), fill=(25, 37, 31, int(a)))
    frame = Image.alpha_composite(frame.convert("RGBA"), mask).convert("RGB")
    draw = ImageDraw.Draw(frame)
    scale = width / 1080
    x = round(width * .085)
    small = ImageFont.truetype(str(sans), round(34 * scale))
    headline = ImageFont.truetype(str(sans), round((123 if portrait else 98) * scale), index=1)
    y = round(height * (.088 if portrait else .065))
    draw.text((x,y), "新领域入门 02 · 书籍装帧", font=small, fill="#e3bc85")
    y += round((90 if portrait else 57) * scale)
    draw.text((x,y),"同一张纸",font=headline,fill="#fbf0d6",stroke_width=1)
    y += round((145 if portrait else 108) * scale)
    draw.text((x,y),"为什么会翘？",font=headline,fill="#ffca87",stroke_width=1)
    suffix = "竖封面-3比4" if portrait else "横封面-4比3"
    frame.save(output / f"Pixelcore-{suffix}.jpg",quality=96,subsampling=0)


cover((1440,1080), False)
cover((1080,1440), True)
