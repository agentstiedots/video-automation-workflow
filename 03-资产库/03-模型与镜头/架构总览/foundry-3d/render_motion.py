"""Render the animated assembly from the authored Blender scene."""
import argparse
import sys
from pathlib import Path

import bpy


parser = argparse.ArgumentParser()
parser.add_argument("frames", type=Path)
parser.add_argument("--start", type=int, default=1)
parser.add_argument("--end", type=int, default=256)
parser.add_argument("--scale", type=int, default=67)
options = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_percentage = options.scale
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.threads_mode = "FIXED"
scene.render.threads = 6
if hasattr(scene.eevee, "taa_render_samples"):
    scene.eevee.taa_render_samples = 16
options.frames.mkdir(parents=True, exist_ok=True)
scene.render.filepath = str(options.frames.resolve() / "frame-")
scene.frame_start = options.start
scene.frame_end = options.end
bpy.ops.render.render(animation=True)
