"""Use the layout of the earlier 翻收藏夹 cover with this episode's frames."""

from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import sys

from PIL import Image, ImageDraw, ImageOps


EPISODE = Path(__file__).resolve().parents[2]
PUBLISH = EPISODE / '07-publish'
REFERENCE = EPISODE.parent / 'liu-dadan-animation-episode/source/five-once/cover.py'
sys.dont_write_bytecode = True
spec = spec_from_file_location('reference_cover', REFERENCE)
reference = module_from_spec(spec)
spec.loader.exec_module(reference)


def title(sheet, x, y, portrait):
    draw = ImageDraw.Draw(sheet)
    draw.rectangle((x, y+4, x+9, y+40), fill=reference.MINT)
    draw.text((x+27,y), '书籍装帧', font=reference.font(40), fill=reference.MINT, anchor='lt')
    draw.text((x,y+92), '同一张纸', font=reference.font(149, True), fill=reference.CREAM, anchor='lt')
    font = reference.font(119 if portrait else 137, True)
    y += 265
    draw.text((x,y), '怎么', font=font, fill=reference.CREAM, anchor='lt')
    x += draw.textlength('怎么', font=font)
    draw.text((x,y), '只翘一本？', font=font, fill=reference.GOLD, anchor='lt')


def covers():
    film = EPISODE / '05-cut/刘大胆试纸纹-Pixelcore-全片-v9.mp4'
    flat_and_raised = reference.frame(film, 3.75)
    bench = reference.frame(film, 6.42)
    panels = (flat_and_raised.crop((122, 237, 484, 400)),
              flat_and_raised.crop((503, 204, 851, 400)))
    for portrait in (False, True):
        size = (1080,1440) if portrait else (1440,1080)
        sheet = ImageOps.fit(bench, size, Image.Resampling.NEAREST, centering=(.58,.5)).convert('RGBA')
        sheet.alpha_composite(Image.new('RGBA', size, (12,24,40,121)))
        reference.shade(sheet, portrait)
        title(sheet, 86, 140 if portrait else 145, portrait)
        if portrait:
            sheet.alpha_composite(reference.sprite(16), (518,611))
            locations = [(90,1175),(543,1175)]
            panel_size = (410,190)
        else:
            sheet.alpha_composite(reference.sprite(15), (1010,461))
            locations = [(90,712),(490,712)]
            panel_size = (360,190)
        for panel, at, color in zip(panels, locations, (reference.MINT,reference.GOLD)):
            reference.card(sheet,panel,at,panel_size,color)
        variant = '竖封面-3比4' if portrait else '横封面-4比3'
        sheet.convert('RGB').save(PUBLISH / f'Pixelcore-收藏夹风-{variant}.jpg',quality=95,subsampling=0)


if __name__ == '__main__':
    covers()
