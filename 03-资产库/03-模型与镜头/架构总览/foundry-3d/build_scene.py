"""Build the Foundry exploded assembly in a clean Blender scene."""
import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


def args():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=Path(__file__).parent)
    parser.add_argument("--draft", action="store_true")
    parser.add_argument("--skip-still", action="store_true")
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])


def material(name, color, roughness=.35, metal=0, coat=0, transmission=0, texture=False):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    shader = next(node for node in nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Coat Weight"].default_value = coat
    shader.inputs["Coat Roughness"].default_value = .26
    shader.inputs["Transmission Weight"].default_value = transmission
    if texture:
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 165
        noise.inputs["Detail"].default_value = 2
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = .1
        bump.inputs["Distance"].default_value = .014
        mat.node_tree.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        mat.node_tree.links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    return mat


def details(obj, name, mat, parent):
    obj.name = name
    if parent:
        obj.parent = parent
    if mat:
        obj.data.materials.append(mat)
    return obj


def bevel(obj, width, segments=5):
    modifier = obj.modifiers.new("Machined bevel", "BEVEL")
    modifier.width = width
    modifier.segments = segments
    modifier.harden_normals = True
    normals = obj.modifiers.new("Face-weighted normals", "WEIGHTED_NORMAL")
    normals.keep_sharp = True


def block(name, position, size, mat, parent=None, radius=.045):
    bpy.ops.mesh.primitive_cube_add(size=1, location=position)
    obj = bpy.context.object
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel(obj, radius)
    return details(obj, name, mat, parent)


def disc(name, position, radius, height, mat, parent=None, rim=.024):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=radius, depth=height, location=position)
    obj = bpy.context.object
    for poly in obj.data.polygons:
        poly.use_smooth = len(poly.vertices) == 4
    bevel(obj, rim, 3)
    return details(obj, name, mat, parent)


def wire(name, points, mat, parent=None, radius=.025, close=False):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = 4
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for point, position in zip(spline.points, points):
        point.co = (*position, 1)
    spline.use_cyclic_u = close
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    return details(obj, name, mat, parent)


def rounded_outline(width, depth, radius, z):
    result = []
    for sign_x, sign_y, offset in [(1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)]:
        for step in range(9):
            a = math.radians(offset + step * 90 / 8)
            result.append((
                (width / 2 - radius) * sign_x + radius * math.cos(a),
                (depth / 2 - radius) * sign_y + radius * math.sin(a),
                z,
            ))
    return result


def empty(name, xyz=(0, 0, 0), parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = xyz
    obj.empty_display_size = .16
    return obj


def chassis(name, parent, width, depth, mat, seam, inset):
    block(name + " shell", (0, 0, 0), (width, depth, .34), mat, parent, .13)
    block(name + " lower lip", (0, 0, -.164), (width - .20, depth - .20, .095), seam, parent, .039)
    wire(name + " sealed joint", rounded_outline(width - .25, depth - .25, .13, .165), inset, parent, .012, True)


def aim(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat("-Z", "Y").to_euler()


def lamp(name, position, aim_at, energy, color, shape, size, size_y=None):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.color = color
    data.shape = shape
    data.size = size
    if size_y is not None:
        data.size_y = size_y
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = position
    aim(obj, aim_at)


def animate_z(obj, standing_height, stages):
    for frame, offset in stages:
        obj.location.z = standing_height + offset
        obj.keyframe_insert("location", frame=frame)


options = args()
output = options.output.resolve()
output.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
END_FRAME = 256

graphite = material("Anodized graphite", (.075, .104, .112), .31, .66, .15, texture=True)
black = material("Graphite at contact", (.026, .039, .039), .32, .16)
steel = material("Satin platinum alloy", (.46, .52, .54), .3, .78, .12, texture=True)
ceramic = material("Warm limestone ceramic", (.55, .54, .49), .3, .14, .24, texture=True)
porcelain = material("Satin porcelain", (.68, .70, .65), .33, .04, .18)
soft_green = material("Verdigris circuit enamel", (.077, .245, .188), .35, .32, .22)
jade = material("Cast smoked jade hyaline", (.068, .245, .178), .23, .14, .27, .22)
teal = material("Polished jade insert", (.063, .36, .24), .27, .27, .3)
mint = material("Pale optical guide", (.28, .56, .43), .26, .33, .22)
copper = material("Warm brass contacts", (.56, .29, .125), .31, .73, .18)

base = empty("04 / RUNTIME AND DEPLOYMENT", (0, 0, .37))
data = empty("03 / DATA AND MODELS", (0, 0, 1.84))
core = empty("02 / ONTOLOGY", (0, 0, 3.92))
apps = empty("01 / INTERFACES", (0, 0, 5.84))

chassis("Rubix and Apollo base", base, 8.36, 4.46, graphite, black, steel)
block("Runtime plinth footing", (0, 0, -.24), (8.02, 4.13, .19), black, base, .091)
for x in (-3.36, 3.36):
    for y in (-1.63, 1.63):
        disc("Isolation mount", (x, y, -.337), .27, .066, black, base, .02)
for i in range(24):
    block("Machined front vent", (-3.42 + i * .174, -2.231, -.017), (.079, .018, .077), black, base, .007)
for x in (1.8, 2.27, 2.74, 3.21):
    block("Deployment port", (x, -2.226, -.014), (.31, .065, .14), steel, base, .024)
    block("Port cavity", (x, -2.266, -.014), (.21, .021, .056), black, base, .012)

chassis("MMDP board", data, 8.0, 4.1, graphite, black, steel)
for x, role, housing in [(-1.92, "Data integration", porcelain), (1.82, "Model development", steel)]:
    block(role + " mount", (x, -.05, .21), (2.74, 2.35, .115), black, data, .075)
    block(role + " enclosure", (x, -.05, .35), (2.51, 2.11, .25), housing, data, .084)
    for i in range(11):
        xx = x - 1.08 + .216 * i
        for sign in (-1, 1):
            block(role + " gold contact", (xx, -.05 + sign * 1.125, .244), (.069, .244, .028), copper, data, .013)
for i in range(4):
    block("Storage tier", (-1.92, -.72 + i * .47, .497), (1.62, .131, .052), steel, data, .032)
for i in range(8):
    block("Model heat spreader fin", (1.14 + i * .188, -.05, .538), (.08, 1.58, .127), graphite, data, .030)
for i in range(6):
    y = -.75 + .27 * i
    start = -.51 if i % 2 == 0 else .46
    wire("Curved signal trace", [(start, y, .181), (start * .54, y, .181), (0, y + .15, .181),
         (0, y + .36, .181)], copper, data, .016)

chassis("Ontology lens", core, 8.02, 4.13, jade, soft_green, mint)
block("Ontology substrate", (0, 0, .176), (7.68, 3.81, .047), soft_green, core, .085)
for i in range(7):
    y = -1.41 + .47 * i
    wire("Precision engraving", [(-3.48, y, .206), (3.48, y, .206)], jade, core, .010)
for x, name in [(-2.42, "Work order"), (0, "Material"), (2.42, "Inventory")]:
    disc(name + " threaded seat", (x, .29, .255), .64, .14, graphite, core)
    disc(name + " link ring", (x, .29, .353), .565, .10, steel, core, .016)
    disc(name + " object", (x, .29, .443), .49, .115, porcelain, core, .025)
    disc(name + " raised insert", (x, .29, .514), .305, .074, teal, core, .020)
for x1, x2 in [(-1.79, -.65), (.65, 1.79)]:
    wire("Object relationship", [(x1, .29, .32), (x2, .29, .32)], mint, core, .06)
for i, accent in [(-1, steel), (1, copper)]:
    x = i * 1.07
    block("Function" if i < 0 else "Action", (x, -1.14, .287), (1.38, .57, .175), graphite, core, .052)
    block("Operation bar", (x, -1.40, .391), (1.02, .08, .023), accent, core, .01)
    wire("Governed business logic", [(x, -.81, .225), (x, -.58, .225), (i * 1.33, -.33, .225), (i * 1.33, .29, .255)], copper, core, .027)

chassis("Application panel", apps, 8.0, 3.88, ceramic, graphite, porcelain)
for x, role in [(-2.48, "Analytics"), (0, "Applications"), (2.48, "AIP")]:
    block(role + " ceramic housing", (x, .003, .236), (2.19, 2.73, .152), porcelain, apps, .084)
    block(role + " polished front nameplate", (x, -1.25, .324), (1.58, .203, .061), steel, apps, .037)
for i, height in enumerate((.25, .39, .52, .67)):
    x = -3.11 + i * .41
    block("Analytics histogram bar", (x, .026, .31 + height / 2), (.253, .73, height), teal, apps, .055)
for x in (-.59, .58):
    for y in (-.37, .52):
        block("Workflow node", (x, y, .407), (.5, .43, .18), graphite, apps, .071)
for a, b in [((-.59, -.13), (-.59, .29)), ((-.33, .51), (.33, .51)), ((.58, -.14), (.58, .29))]:
    wire("Workflow channel", [(*a, .357), (*b, .357)], copper, apps, .045)
for ring, radius, z, material_ in [("Seat", .88, .346, graphite), ("Polished ring", .791, .434, steel),
                                   ("Optical shell", .678, .524, teal), ("Light guide", .49, .613, mint)]:
    disc("AIP " + ring, (2.48, .086, z), radius, .12, material_, apps, .036)
disc("AIP core", (2.48, .086, .697), .342, .12, jade, apps, .044)

for layer, width, depth in ((apps, 8, 3.88), (core, 8.02, 4.13), (data, 8, 4.1), (base, 8.36, 4.46)):
    for x in (-width / 2 + .26, width / 2 - .26):
        for y in (-depth / 2 + .26, depth / 2 - .26):
            disc("Flush mounting head", (x, y, .187), .088, .031, steel, layer, .007)
            block("Screw drive", (x, y, .205), (.072, .015, .009), black, layer, .005)

for x in (-3.54, 3.54):
    for y in (1.56,):
        guide = block("Telescoping alignment rail", (x, y, .39), (.087, .087, 1.0), steel, radius=.035)
        for frame, height in [(1, 3.0), (47, 4.47), (102, 5.50), (168, 5.50)]:
            guide.scale.z = height
            guide.location.z = .60 + height / 2
            guide.keyframe_insert("scale", frame=frame)
            guide.keyframe_insert("location", frame=frame)
for parent in (data, core, apps):
    for x in (-3.54, 3.54):
        disc("Locator collar", (x, 1.56, .171), .148, .097, steel, parent, .021)

services = empty("Sidecar / governance", (4.31, -.05, 2.51))
block("Governance service enclosure", (0, 0, 0), (.53, 1.18, 2.84), graphite, services, .10)
for z, name in [(-.93, "Administration"), (0, "Observability"), (.93, "Security")]:
    block(name + " service face", (.274, -.04, z), (.059, .79, .46), porcelain, services, .03)
    block(name + " status indicator", (.31, -.22, z), (.015, .29, .089), teal, services, .012)
for i, z in enumerate((-.91, -.71, .12, .32, 1.00, 1.20)):
    block("Service inlet", (0, -.593, z), (.22, .024, .073), steel if i % 2 else black, services, .013)
for py, role in [(-1.22, "Developer toolchain"), (.28, "Product delivery")]:
    block(role + " release sled", (-4.17, py, -.02), (.72, .94, .195), steel, base, .06)
    block(role + " etched contact", (-4.50, py, .078), (.064, .44, .023), copper, base, .013)

focus_material = material("Active module / emerald edge", (.13, .58, .34), .25, .1, .12)
focus_shader = next(node for node in focus_material.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
focus_shader.inputs["Emission Color"].default_value = (.15, .93, .46, 1)
focus_shader.inputs["Emission Strength"].default_value = 1.25
outlines = {}
for name, parent, center, size in [
    ("数据连接与集成", data, (-1.92, -.05, .484), (2.48, 2.08, .08)),
    ("模型连接与开发", data, (1.82, -.05, .484), (2.48, 2.08, .08)),
    ("本体构建", core, (0, 0, .206), (7.65, 3.79, .10)),
    ("分析", apps, (-2.48, .003, .321), (2.16, 2.68, .08)),
    ("业务用例开发", apps, (0, .003, .321), (2.16, 2.68, .08)),
    ("AIP", apps, (2.48, .003, .321), (2.16, 2.68, .08)),
    ("开发工具链", base, (-4.17, -1.22, .083), (.63, .85, .06)),
    ("产品交付", base, (-4.17, .28, .083), (.63, .85, .06)),
]:
    x, y, z = center
    points = [(a + x, b + y, c) for a, b, c in rounded_outline(*size, z)]
    outlines[name] = wire("Highlight / " + name, points, focus_material, parent, .028, True)
for name, z in [("安全与治理", .93), ("可观测性", 0), ("平台管理与支持", -.93)]:
    points = [(.312, a - .04, b + z) for a, b, _ in rounded_outline(.78, .45, .06, 0)]
    outlines[name] = wire("Highlight / " + name, points, focus_material, services, .021, True)

focus_windows = {"数据连接与集成": (88, 129), "本体构建": (136, 182), "业务用例开发": (189, 224)}
for name, outline in outlines.items():
    for frame in (1, END_FRAME):
        outline.hide_render = True
        outline.hide_viewport = True
        outline.keyframe_insert("hide_render", frame=frame)
        outline.keyframe_insert("hide_viewport", frame=frame)
    if name in focus_windows:
        start, end = focus_windows[name]
        for frame, visible in ((start, True), (end, False)):
            outline.hide_render = not visible
            outline.hide_viewport = not visible
            outline.keyframe_insert("hide_render", frame=frame)
            outline.keyframe_insert("hide_viewport", frame=frame)

anchors = {
    "ontology": empty("Annotation / Ontology", (-3.92, -1.68, .09), core),
    "data": empty("Annotation / Data", (-3.92, -1.68, .09), data),
    "applications": empty("Annotation / Applications", (3.95, .80, .10), apps),
    "management": empty("Annotation / Cross-cutting", (.3, -.08, .29), services),
    "delivery": empty("Annotation / Product delivery", (-4.43, -1.23, .04), base),
    "runtime": empty("Annotation / Runtime", (2.76, -2.24, -.13), base),
    "focus_data": empty("Annotation / Data focus", (-3.12, -1.02, .49), data),
    "focus_ontology": empty("Annotation / Ontology focus", (-3.74, -1.81, .21), core),
    "focus_application": empty("Annotation / Application focus", (-1.02, -1.27, .32), apps),
}

bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.015))
bpy.context.object.name = "Limestone cyclorama"
bpy.context.object.data.materials.append(material("Neutral pearl backdrop", (.74, .75, .71), .71))
scene.world = bpy.data.worlds.new("Studio ambience")
scene.world.use_nodes = True
world = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
world.inputs["Color"].default_value = (.74, .82, .87, 1)
world.inputs["Strength"].default_value = .29
lamp("Large softbox", (-6, -8, 12), (0, 0, 2.2), 2100, (1, .92, .82), "DISK", 8)
lamp("Long silver fill", (5, -6, 8), (0, 0, 2.8), 1150, (.79, .89, 1), "RECTANGLE", 6, 9)
lamp("Back edge", (2, 7, 7.5), (0, 0, 2.6), 2200, (1, .96, .84), "RECTANGLE", 8, 4)

camera_data = bpy.data.cameras.new("Assembly camera")
camera = bpy.data.objects.new("Assembly camera", camera_data)
bpy.context.collection.objects.link(camera)
camera_data.type = "ORTHO"
scene.camera = camera
for frame, xyz, target, scale in [
    (1, (10.6, -17.2, 10.0), (0, 0, 1.9), 15.1),
    (29, (10.0, -17.2, 10.3), (0, 0, 2.4), 16.1),
    (71, (7.6, -18.4, 10.5), (0, 0, 3.18), 19.6),
    (103, (5.20, -17.8, 8.35), (-1.38, 0, 1.95), 14.5),
    (121, (5.20, -17.8, 8.35), (-1.38, 0, 1.95), 14.5),
    (154, (5.65, -17.5, 10.45), (-1.25, 0, 3.83), 14.25),
    (174, (5.65, -17.5, 10.45), (-1.25, 0, 3.83), 14.25),
    (206, (6.30, -17.21, 12.40), (-1.19, 0, 5.67), 14.15),
    (218, (6.30, -17.21, 12.40), (-1.19, 0, 5.67), 14.15),
    (246, (7.6, -18.4, 10.5), (0, 0, 3.18), 19.6),
    (END_FRAME, (7.6, -18.4, 10.5), (0, 0, 3.18), 19.6),
]:
    camera.location = xyz
    aim(camera, target)
    camera_data.ortho_scale = scale
    camera.keyframe_insert("location", frame=frame)
    camera.keyframe_insert("rotation_euler", frame=frame)
    camera_data.keyframe_insert("ortho_scale", frame=frame)
animate_z(apps, 5.84, [(1, -2.52), (17, -2.41), (44, -1.03), (71, 0), (END_FRAME, 0)])
animate_z(core, 3.92, [(1, -1.79), (19, -1.57), (46, -.53), (70, 0), (END_FRAME, 0)])
animate_z(data, 1.84, [(1, -.83), (14, -.75), (44, -.13), (60, 0), (END_FRAME, 0)])
animate_z(services, 2.51, [(1, -.58), (22, -.38), (71, 0), (END_FRAME, 0)])

scene.frame_start = 1
scene.frame_end = END_FRAME
for frame, label in [
    (1, "装配状态"), (71, "完整架构"), (103, "数据连接与集成"), (154, "本体构建"),
    (206, "业务用例开发"), (246, "回到完整架构"),
]:
    scene.timeline_markers.new(label, frame=frame)
scene.render.fps = 24
scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 55 if options.draft else 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.view_settings.view_transform = "AgX"
scene.render.engine = "CYCLES"
scene.cycles.samples = 20 if options.draft else 52
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 7
scene.cycles.transmission_bounces = 4
scene.cycles.diffuse_bounces = 2
scene.cycles.glossy_bounces = 3

projection = {}
for frame in range(scene.frame_start, scene.frame_end + 1):
    scene.frame_set(frame)
    projection[frame] = {}
    for label, anchor in anchors.items():
        coordinate = world_to_camera_view(scene, camera, anchor.matrix_world.translation)
        projection[frame][label] = (round(coordinate.x, 6), round(1 - coordinate.y, 6))
(output / "projection.json").write_text(json.dumps(projection, separators=(",", ":")))
scene.frame_set(END_FRAME)
scene.render.filepath = "//assembly.png"
if not options.draft:
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.region_3d.view_perspective = "CAMERA"
                view.region_3d.view_camera_zoom = 12
                view.shading.color_type = "MATERIAL"
                view.overlay.show_overlays = False
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / "foundry-exploded.blend"))
if not options.skip_still:
    scene.render.filepath = str(output / ("draft.png" if options.draft else "assembly.png"))
    bpy.ops.render.render(write_still=True)
