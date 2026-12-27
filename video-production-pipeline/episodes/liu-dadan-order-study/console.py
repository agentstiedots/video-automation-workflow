"""Build and light the two physical keypads. Run with Blender, in background mode."""

import bpy
import sys
import json
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

out = Path(__file__).resolve().parents[3] / "output/liu-dadan-order-study-archive/04-motion"
out.mkdir(exist_ok=True, parents=True)
args = sys.argv[sys.argv.index("--") + 1 :]
side = args[0]
draft = "draft" in args
dark = side == "B"
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.samples = 4 if draft else 9
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 5
sc.cycles.use_animated_seed = False
sc.render.threads_mode = "FIXED"
sc.render.threads = 4 if args[1] == "macro" else 6
sc.render.resolution_x, sc.render.resolution_y = (960, 540) if draft else (2080, 1170)
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = "PNG"
sc.render.use_persistent_data = True
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.world = bpy.data.worlds.new("Ambient")
sc.world.color = (0.32, 0.35, 0.41)


def finish(hexcolor, rough=0.4, metal=0.0, grain=False):
    m = bpy.data.materials.new(hexcolor)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    bs = nodes.get("Principled BSDF")
    rgb = [(x / 255.0) ** 2.2 for x in bytes.fromhex(hexcolor)]
    bs.inputs["Base Color"].default_value = (*rgb, 1.0)
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Metallic"].default_value = metal
    if grain:
        tex = nodes.new("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = 118
        tex.inputs["Detail"].default_value = 2
        coord = nodes.new("ShaderNodeTexCoord")
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.24
        bump.inputs["Distance"].default_value = 0.0024
        for src, target in [
            (coord.outputs["Object"], tex.inputs["Vector"]),
            (tex.outputs["Fac"], bump.inputs["Height"]),
            (bump.outputs["Normal"], bs.inputs["Normal"]),
        ]:
            m.node_tree.links.new(src, target)
    return m


def block(name, x, y, z, w, h, d, r, m):
    bpy.ops.mesh.primitive_cube_add(location=(x, y, z))
    ob = bpy.context.object
    ob.name = name
    ob.dimensions = (w, h, d)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(m)
    if r:
        b = ob.modifiers.new("Edge", "BEVEL")
        b.width = r
        b.segments = 8
        b.harden_normals = True
        ob.modifiers.new("Finish", "WEIGHTED_NORMAL")
    return ob


bold = bpy.data.fonts.load(str(Path.home() / "Library/Fonts/SourceHanSansCN-Bold.otf"))


def label(t, x, y, z, size, m):
    bpy.ops.object.text_add(location=(x, y, z))
    ob = bpy.context.object
    ob.data.body = t
    ob.data.align_x = "CENTER"
    ob.data.align_y = "CENTER"
    ob.data.font = bold
    ob.data.size = size
    ob.data.extrude = 0.0006
    ob.data.materials.append(m)
    return ob


def disc(x, y, z, r, h, mat):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r, depth=h, location=(x, y, z))
    ob = bpy.context.object
    ob.data.materials.append(mat)
    b = ob.modifiers.new("Edge", "BEVEL")
    b.width = 0.005
    b.segments = 3


body = finish("253954" if dark else "DEDCD1", 0.43, 0.08, True)
plastic = finish("324866" if dark else "FAF8F0", 0.36, 0, True)
ink = finish("FBFAEB" if dark else "162641", 0.5)
accent = finish("FE521A", 0.28, 0.03, True)
alloy = finish("9DA5AB", 0.29, 0.92)
trough = finish("111921", 0.5)
glass = finish("081321", 0.23, 0.18)
gray = finish("7088A1" if dark else "C1BFB4", 0.47, 0.1, True)
desk = finish("152236" if dark else "BBB9AD", 0.58, 0, True)
white = finish("FEFDF8")

block("Table", 0, 0, -0.47, 70, 70, 0.1, 0, desk)
block("Back", 0, -0.45, -0.22, 10.76, 5.39, 0.38, 0.15, trough)
block("Extrusion", 0, -0.45, 0.016, 10.8, 5.4, 0.45, 0.17, body)
block("Gasket", 0, 0.925, 0.244, 9.64, 1.942, 0.13, 0.062, trough)
block("Bezel", 0, 0.925, 0.286, 9.575, 1.872, 0.10, 0.048, alloy)
block("Glass", 0, 0.925, 0.321, 9.498, 1.802, 0.095, 0.046, glass)
block("Key well", 0, -1.44, 0.239, 9.65, 2.25, 0.06, 0.027, trough)
for j in range(36):
    block("Grille", -1.66 + j * 0.095, 2.047, 0.240, 0.05, 0.189, 0.012, 0.006, trough)
for x in (-5.07, 5.07):
    for y in (1.72, -2.58):
        disc(x, y, 0.245, 0.102, 0.017, trough)
        disc(x, y, 0.254, 0.089, 0.019, alloy)
        a = block("Drive", x, y, 0.265, 0.119, 0.018, 0.005, 0.001, trough)
        a.rotation_euler.z = x * 0.137
for y in (1.35, 0.925, 0.5):
    disc(4.338, y, 0.371, 0.076, 0.009, gray if y != 1.35 else accent)
label(side, -3.95, 0.946, 0.371, 1.20, white)
label("采购方" if not dark else "销售方", -3.94, 0.438, 0.371, 0.495, white)
block("Divider", -3.22, 0.92, 0.370, 0.019, 1.13, 0.003, 0, gray)
label("ERP" if not dark else "SAP", 3.409, 0.954, 0.371, 0.86, white)
for i in range(17):
    block("Index", -4.56 + i * 0.121, -0.162, 0.243, 0.02, 0.085 if i % 4 == 0 else 0.043, 0.007, 0, ink)
label("采购单号" if not dark else "客户参考号", 3.83, -0.157, 0.245, 0.266, ink)
caps = {}


def cap(k, x, y, w, mat, letter, sz):
    z = 0.413
    base = block("Stem " + k, x, y, z, w, 0.908, 0.373, 0.086, mat)
    ob = block("Key " + k, x, y, z + 0.157, w - 0.05, 0.868, 0.27, 0.103, mat)
    txt = label(k, x, y, 0.706, sz, letter)
    caps[k] = [base, ob, txt]


for j, k in enumerate("1234567890"):
    cap(k, (j - 4.5) * 0.948, -0.914, 0.888, plastic, ink, 1.0)
for j in range(7):
    cap("QWERTYU"[j], (j - 4.25) * 0.948, -1.958, 0.883, gray, ink, 0.55)
cap("确认", 3.44, -1.958, 2.55, accent, white, 0.66)


def aim(ob, loc, tgt):
    ob.location = loc
    ob.rotation_euler = (Vector(tgt) - ob.location).to_track_quat("-Z", "Y").to_euler()


def softbox(loc, sz, power, tint):
    bpy.ops.object.light_add(type="AREA")
    ob = bpy.context.object
    aim(ob, loc, (0, 0, 0))
    ob.data.shape = "RECTANGLE"
    ob.data.size = sz[0]
    ob.data.size_y = sz[1]
    ob.data.energy = power
    ob.data.color = tint


softbox((-6, 1.6, 8.4), (5, 3), 1090, (1.0, 0.93, 0.78))
softbox((6, 1, 3.1), (1, 7), 483, (0.58, 0.77, 1.0))
softbox((0.75, -5, 5), (7, 2), 175, (1, 0.96, 0.90))
bpy.ops.object.camera_add()
cam = sc.camera = bpy.context.object
cam.data.lens = 51
aim(cam, (0, -7.25, 14.85), (0, -0.43, 0.34))
bpy.context.view_layer.update()


def proj(x, y, z):
    p = world_to_camera_view(sc, cam, Vector((x, y, z)))
    return [p.x, 1 - p.y]


(out / (side + ".json")).write_text(
    json.dumps(
        [proj(x, y, 0.372) for x, y in [(-2.82, 1.583), (2.505, 1.583), (2.505, 0.257), (-2.82, 0.257)]]
    )
)
if not draft and args[1] != "macro":
    sc.render.filepath = "//preview.png"
    bpy.ops.wm.save_as_mainfile(filepath=str(out / (side + ".blend")), compress=True)
for pose in args[1:]:
    if pose == "macro":
        aim(
            cam,
            (-5.43, -4.35, 2.96) if not dark else (4.17, -5.35, 2.36),
            (-2.27, -0.893, 0.62) if not dark else (3.16, -1.97, 0.613),
        )
        cam.data.dof.use_dof = True
        cam.data.dof.focus_distance = (
            cam.location - Vector((-2.37, -0.91, 0.61) if not dark else (3.38, -1.95, 0.62))
        ).length
        cam.data.dof.aperture_fstop = 0.24
        continue
    if pose == "draft":
        continue
    targets = caps.get(pose, [])
    for ob in targets:
        ob.location.z -= 0.229
    sc.render.filepath = str(
        out / (side + ("macro" if cam.data.dof.use_dof else "") + pose + ("-draft" if draft else "") + ".png")
    )
    bpy.ops.render.render(write_still=True)
    for ob in targets:
        ob.location.z += 0.229
