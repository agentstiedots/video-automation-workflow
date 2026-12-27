"""Compose the two cover ratios with an unaltered Pixelcore comparison frame."""

from pathlib import Path
import sys

from PIL import Image, ImageDraw, ImageFont


FONT = "/System/Library/Fonts/Hiragino Sans GB.ttc"
INK = "#26392f"
PAPER = "#fff0d3"
GOLD = "#ffd293"
MINT = "#cbe6c2"
LIGHT = "#ffe4a9"


def typeface(size, strong=False):
    return ImageFont.truetype(FONT, size, index=int(strong))


def cover(source, destination, portrait):
    size = (1080, 1440) if portrait else (1440, 1080)
    w, h = size
    image = Image.new("RGB", size, INK)
    # Keep the contact point, both books and the raised tip in the same crop.
    stage = source.crop((170, 350, 1796, 920))
    stage = stage.resize((w, round(stage.height * w / stage.width)), Image.Resampling.NEAREST)
    art_y = 679 if portrait else 454
    image.paste(stage, (0, art_y))

    matte = Image.new("RGBA", size)
    shade = ImageDraw.Draw(matte)
    for y in range(124):
        shade.line((0, art_y + y, w, art_y + y), fill=(38, 57, 47, round(255 * (1-y/123)**2)))
    for y in range(53):
        shade.line((0, art_y + stage.height - 53 + y, w, art_y + stage.height - 53 + y),
                   fill=(38, 57, 47, round(255 * (y/52)**2)))
    image = Image.alpha_composite(image.convert("RGBA"), matte).convert("RGB")
    draw = ImageDraw.Draw(image)

    margin = 62 if portrait else 114
    category_y = 134 if portrait else 76
    draw.rectangle((margin, category_y + 10, margin + 16, category_y + 26), fill=GOLD)
    draw.text((margin + 34, category_y), "刘大胆 · 书籍装帧", font=typeface(37), fill=MINT)
    draw.text((margin, 248 if portrait else 151), "同一张纸", font=typeface(123 if portrait else 116, True), fill=PAPER)
    draw.text((margin, 415 if portrait else 266), "怎么只翘一本？", font=typeface(135 if portrait else 151, True), fill=GOLD,
              stroke_width=2, stroke_fill=GOLD)

    # Short pixel rays sit in the clear area above the real page tip.
    x = round((1655-170) * w / 1626)
    y = art_y + round((465-350) * w / 1626)
    for dx, dy, dw, dh in ((0,-49,6,22),(24,-29,6,6),(30,-35,6,6),(36,-41,6,6),(39,-10,22,6)):
        draw.rectangle((x+dx,y+dy,x+dx+dw,y+dy+dh),fill=LIGHT)

    # These two positions share the same source crop as the books above them.
    for source_x, text, color in ((755, "摊平", MINT), (1435, "翘起", GOLD)):
        x = round((source_x-170) * w / 1626)
        y = 1116 if portrait else 968
        draw.line((x-82, y-21, x+82, y-21), fill=color, width=4)
        draw.text((x, y), text, font=typeface(68, True), fill=color, anchor="mt")

    # A fine edge makes the label area read as the bottom of the same cover.
    for x, direction in ((37,1),(w-37,-1)):
        edge_y=h-(124 if portrait else 46)
        draw.line((x,edge_y-32,x,edge_y),fill="#658473",width=4)
        draw.line((x,edge_y,x+direction*32,edge_y),fill="#658473",width=4)

    suffix = "竖封面-3比4" if portrait else "横封面-4比3"
    image.save(destination / f"Pixelcore-v9-{suffix}.jpg", quality=95, subsampling=0)


if __name__ == "__main__":
    source = Image.open(sys.argv[1]).convert("RGB")
    destination = Path(sys.argv[2])
    cover(source, destination, portrait=False)
    cover(source, destination, portrait=True)
