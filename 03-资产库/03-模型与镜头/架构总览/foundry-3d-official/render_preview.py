"""Render the approved camera sequence as numbered PNGs."""
import sys
from pathlib import Path

import bpy


output = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
output.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
scene.render.resolution_percentage = 55
scene.eevee.taa_render_samples = 8
scene.render.filepath = str(output / "frame-")
bpy.ops.render.render(animation=True)
