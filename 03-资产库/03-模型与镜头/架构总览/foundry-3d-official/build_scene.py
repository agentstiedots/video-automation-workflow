"""Rebuild the documented Foundry + AIP architecture as an editable Blender scene."""
import argparse
import json
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


def material(name, color, roughness=.34, metallic=0, emission=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = next(node for node in mat.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    if emission:
        shader.inputs["Emission Color"].default_value = (*color, 1)
        shader.inputs["Emission Strength"].default_value = emission
    return mat


def finish(obj, name, mat, parent, bevel):
    obj.name = name
    obj.parent = parent
    obj.data.materials.append(mat)
    if bevel:
        edge = obj.modifiers.new("Machined bevel", "BEVEL")
        edge.width = bevel
        edge.segments = 3
        edge.affect = "EDGES"
        normal = obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
        normal.keep_sharp = True
    return obj


def group(name, point, parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = point
    obj.empty_display_size = .14
    return obj


def block(name, at, dimensions, mat, parent=None, bevel=.045):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    obj = bpy.context.object
    for vertex in obj.data.vertices:
        vertex.co = [axis * dimension for axis, dimension in zip(vertex.co, dimensions)]
    return finish(obj, name, mat, parent, bevel)


def disc(name, at, radius, depth, mat, parent, bevel=.024):
    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=radius, depth=depth, location=at)
    return finish(bpy.context.object, name, mat, parent, bevel)


def trace(name, points, mat, parent=None, radius=.026):
    data = bpy.data.curves.new(name, "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = radius
    data.bevel_resolution = 2
    spline = data.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for vertex, point in zip(spline.points, points):
        vertex.co = (*point, 1)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    data.materials.append(mat)
    return obj


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def light(name, position, target, color, power, size):
    data = bpy.data.lights.new(name, "AREA")
    data.color = color
    data.energy = power
    data.shape = "DISK"
    data.size = size
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = position
    aim(obj, target)


def camera_key(frame, position, target, zoom):
    camera.location = position
    aim(camera, target)
    camera.data.ortho_scale = zoom
    camera.keyframe_insert("location", frame=frame)
    camera.keyframe_insert("rotation_euler", frame=frame)
    camera.data.keyframe_insert("ortho_scale", frame=frame)


def rail(name, a, b, openings, mat, radius):
    obj = trace(name, [(a[0], a[1], 0), (a[0], a[1], .21),
                       (b[0], b[1], .79), (b[0], b[1], 1)], mat, radius=radius)
    for frame, amount in openings:
        start_z = a[2] + (a[3] - a[2]) * amount
        end_z = b[2] + (b[3] - b[2]) * amount
        obj.location.z = start_z
        obj.scale.z = end_z - start_z
        obj.keyframe_insert("location", frame=frame)
        obj.keyframe_insert("scale", frame=frame)


parser = argparse.ArgumentParser()
parser.add_argument("--out", type=Path, default=Path(__file__).parent)
options = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
out = options.out.resolve()
out.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
pearl = material("Porcelain / mineral white", (.77, .82, .90), .29, .07)
white = material("Marking / ice", (.94, .95, .99), .36)
alloy = material("Edges / blue silver", (.39, .48, .67), .31, .41)
navy = material("Engravings / indigo black", (.045, .062, .108), .30, .36)
pale = material("Logic / translucent color field", (.39, .44, .91), .31, .12)
violet = material("Ontology / violet", (.26, .16, .70), .3, .16)
blue = material("Connections / sapphire", (.13, .31, .88), .32, .20, .12)
muted_blue = material("Circuit paths / desaturated blue", (.21, .32, .65), .4, .22)
signal = material("Exclusive focus / blue-violet light", (.12, .12, .96), .25, .2, 1.55)
amber = material("Action / copper", (.68, .24, .09), .33, .34)

cols = (-3.03, 0, 3.03)
rows = {
    "applications": (1.05, 3.94, 6.92),
    "ontology": (.25, 2.49, 4.65),
    "services": (-.49, 1.12, 2.37),
}
keys = {
    "applications": ("analytics", "automation", "delivery"),
    "ontology": ("language", "engine", "toolchain"),
    "services": ("data", "logic", "workflow"),
}
titles = {
    "analytics": "Analytics & Applications", "automation": "Agents & Automations",
    "delivery": "Product Delivery", "language": "Ontology Language",
    "engine": "Ontology Engine", "toolchain": "Ontology Toolchain",
    "data": "Data Services", "logic": "Logic Services", "workflow": "Workflow Services",
}
coordinates = {}
module_groups = {}
highlights = {}
openings = ((1, 0), (16, .055), (51, .87), (71, 1), (256, 1))
base = group("Apollo / continuous delivery", (0, -.06, .42))
block("Continuous delivery platform", (0, 0, 0), (9.87, 4.0, .43), pearl, base, .105)
block("Foundation rim", (0, 0, -.24), (9.80, 3.91, .13), navy, base, .045)
block("Apollo fascia", (0, -1.97, .018), (2.86, .11, .23), navy, base, .038)
coordinates["apollo"] = group("Text anchor / Apollo", (0, -2.038, .024), base)
for x in (-4.12, -3.57, -3.02, 3.02, 3.57, 4.12):
    block("Deployment chassis slot", (x, -1.999, .038), (.37, .047, .061), alloy, base, .012)

for lane, (y, closed, opened) in rows.items():
    tier = group(f"Capability row / {lane}", (0, y, opened))
    for frame, amount in openings:
        tier.location.z = closed + (opened - closed) * amount
        tier.keyframe_insert("location", frame=frame)
    core = lane == "ontology"
    if core:
        block("Shared Ontology chassis", (0, 0, -.04), (9.50, 3.67, .29), violet, tier, .09)
        block("Ontology surface", (0, 0, .103), (9.36, 3.55, .09), pale, tier, .037)
        for x in (-1.515, 1.515):
            trace("Shared Ontology connection", [(x-.50, .51, .163), (x+.50, .51, .163)],
                  white, tier, .027)
    coordinates[lane] = group(f"Text anchor / {lane}", (-4.56, -1.55, .035), tier)
    for x, key in zip(cols, keys[lane]):
        unit = group(titles[key], (x, 0, 0), tier)
        module_groups[key] = unit
        width = 2.78 if core else 2.83
        block(f"{titles[key]} module", (0, -.03, .12), (width, 3.05, .255), pearl, unit, .081)
        block("Mounting interface", (0, -.015, -.036), (width-.10, 2.96, .093), alloy, unit, .045)
        block("Nameplate", (0, -1.532, .129), (width-.15, .12, .176), white, unit, .036)
        coordinates[key] = group(f"Text anchor / {key}", (0, -1.603, .124), unit)
        coordinates[f"focus_{key}"] = group(f"Leader anchor / {key}", (-1.38, -.85, .27), unit)
        bx, by = width/2-.05, 1.43
        points = [(-bx, -by, .255), (bx, -by, .255), (bx, by, .255),
                  (-bx, by, .255), (-bx, -by, .255)]
        highlights[key] = trace(f"Highlight / {titles[key]}", points, signal, unit, .045)

# The common buses depict group-level relationships without pairing columns.
for low, high in (("services", "ontology"), ("ontology", "applications")):
    ly, lclosed, lopen = rows[low]
    hy, hclosed, hopen = rows[high]
    bus_y = (ly+hy)/2 + .93
    bus_closed = (lclosed+hclosed)/2
    bus_open = (lopen+hopen)/2
    shared = trace(f"Shared {low} to {high} bus", [(-3.03, bus_y, 0), (3.03, bus_y, 0)], blue, radius=.032)
    for frame, amount in openings:
        shared.location.z = bus_closed + (bus_open-bus_closed)*amount
        shared.keyframe_insert("location", frame=frame)
    for x in (cols if low == "services" else (0,)):
        rail("Connection to common bus", (x, ly+1.32, lclosed+.17, lopen+.17),
             (x, bus_y, bus_closed, bus_open), openings, muted_blue, .026)
    for x in (cols if high == "applications" else (0,)):
        rail("Connection above common bus", (x, bus_y, bus_closed, bus_open),
             (x, hy+.62, hclosed-.15, hopen-.15), openings, muted_blue, .026)

# Six mesh-wide components run across the three rows.
for side, labels in ((-1, ("Storage", "Compute", "Networking")),
                     (1, ("Workspace", "Security", "Governance"))):
    for i, title in enumerate(labels):
        x = side * (5.10+i*.145)
        y = .94+i*.125
        rail(title, (x, y-.30, .55, .55), (x, y+.66, 4.18, 7.17),
             openings, alloy if side < 0 else blue, .016)
    for lane, (y, closed, opened) in rows.items():
        for i, offset in enumerate((0, .10, .20)):
            x = side * (5.10+i*.145)
            rail("Shared mesh interface", (side*4.44, y+.73+offset, closed+.035, opened+.035),
                 (x, 1.02+offset, closed+.05, opened+.05), openings,
                 alloy if side < 0 else muted_blue, .011)
coordinates["left_rails"] = group("Text anchor / infrastructure rails", (-5.37, 1.03, 3.48))
coordinates["right_rails"] = group("Text anchor / collaboration and policy rails", (5.37, 1.03, 3.48))


def dashboard(unit, mode):
    for x, y, width, depth in ((0, .20, 2.10, 1.58), (-.67, -.89, .68, .35), (.49, -.89, 1.06, .35)):
        block(f"{mode} UI surface", (x, y, .310), (width, depth, .11), white, unit, .04)
    block("Header line", (0, .84, .379), (1.85, .064, .026), alloy, unit, .012)
    for i, height in enumerate((.20, .40, .31, .64, .52)):
        x = -.70+i*.30
        block("Chart series", (x, -.18+height/2, .379), (.17, height, .045), violet if i == 3 else blue, unit, .022)
    for x in (-.82, -.51, .19, .49, .79):
        disc("UI status", (x, -.90, .378), .036, .020, alloy, unit, .007)


def flow(unit, points, edges, name):
    for a, b, mat in edges:
        ax, ay = points[a]
        bx, by = points[b]
        trace(f"{name} / connection", [(ax, ay, .330), ((ax+bx)/2, ay, .330),
              ((ax+bx)/2, by, .330), (bx, by, .330)], mat, unit, .030)
    for i, (x, y) in enumerate(points):
        mat = amber if name == "Ontology object graph" and i == len(points)-1 else (violet if i % 2 else blue)
        disc(f"{name} / node {i+1}", (x, y, .376), .217, .13, white, unit, .032)
        disc(f"{name} / node cap {i+1}", (x, y, .459), .115, .043, mat, unit, .018)


dashboard(module_groups["analytics"], "Analytics and application")
flow(module_groups["automation"], [(-.91, 0), (-.22, .73), (-.14, -.58), (.72, .37), (.82, -.70)],
     [(0, 1, blue), (0, 2, blue), (1, 3, violet), (2, 3, violet), (2, 4, blue)], "Event and automation")
delivery = module_groups["delivery"]
for i, (x, y) in enumerate(((-.72, .12), (0, -.25), (.72, .12))):
    for j in range(3):
        block("Packaged deliverable", (x, y, .32+j*.11), (.54, .94, .105),
              blue if j == 1 else white, delivery, .044)
    block("Package seal", (x, y-.475, .53), (.22, .025, .16), violet if i == 1 else alloy, delivery, .008)

flow(module_groups["language"], [(-.72, .62), (.11, .78), (-.20, -.12), (.71, .14), (-.65, -.82), (.58, -.74)],
     [(0, 1, blue), (0, 2, blue), (1, 3, violet), (2, 3, violet), (2, 4, blue), (3, 5, amber)],
     "Ontology object graph")
engine = module_groups["engine"]
block("Ontology read-write engine", (0, .05, .346), (1.50, 1.48, .22), pale, engine, .075)
for x in (-.46, 0, .46):
    for y in (-.37, .05, .47):
        disc("Read and write execution cell", (x, y, .478), .139, .091, navy if x == 0 else white, engine, .027)
for x in (-.87, .87):
    for y in (-.515, -.145, .225, .595):
        block("Ontology engine bus", (x, y, .303), (.28, .075, .046), blue, engine, .018)

toolchain = module_groups["toolchain"]
for i, (x, y) in enumerate(((-.22, -.61), (0, .03), (.22, .61))):
    block("Toolchain authoring plane", (x, y, .346+i*.10), (1.55, .63, .101), white, toolchain, .046)
    for j in range(3):
        block("Toolchain structured field", (x-.48+j*.48, y, .409+i*.10),
              (.30, .16, .03), violet if i == 2 else blue, toolchain, .019)

data = module_groups["data"]
for x, y, radius in ((-.59, -.02, .55), (.58, .26, .41)):
    for i in range(3):
        disc("Data source stack", (x, y, .313+i*.166), radius, .129, blue if i == 1 else white, data, .033)
for i in range(6):
    block("Dataset cells", (-.90+i*.36, -.86, .314), (.23, .22, .074), pale, data, .025)

flow(module_groups["logic"], [(-.85, -.02), (-.27, .47), (-.27, -.49), (.64, .03), (.59, .87)],
     [(0, 1, blue), (0, 2, blue), (1, 3, violet), (2, 3, violet), (3, 4, blue)],
     "Rules and models")
flow(module_groups["workflow"], [(-.87, .44), (-.33, -.18), (.42, -.18), (.84, .48)],
     [(0, 1, blue), (1, 2, violet), (2, 3, blue)], "Workflow execution")

focus_windows = {"data": (88, 129), "language": (136, 182), "analytics": (189, 224)}
for key, obj in highlights.items():
    windows = [(1, False), (256, False)]
    if key in focus_windows:
        start, end = focus_windows[key]
        windows += [(start, True), (end, False)]
    for frame, enabled in windows:
        obj.hide_render = not enabled
        obj.hide_viewport = not enabled
        obj.keyframe_insert("hide_render", frame=frame)
        obj.keyframe_insert("hide_viewport", frame=frame)

block("Studio cyclorama", (0, 0, -.093), (160, 160, .12),
      material("Backdrop / cool paper", (.74, .78, .84), .77), bevel=0)
world = bpy.data.worlds.new("Soft studio")
scene.world = world
world.use_nodes = True
background = next(node for node in world.node_tree.nodes if node.type == "BACKGROUND")
background.inputs["Color"].default_value = (.80, .86, .99, 1)
background.inputs["Strength"].default_value = .46
light("Warm soft box", (-6, -10, 15), (0, 0, 3), (1, .93, .85), 2600, 10)
light("Blue fill", (7, -4, 10), (0, 0, 3), (.77, .84, 1), 2300, 10)
light("White rim", (1, 7, 13), (0, 0, 4), (.97, .97, 1), 2800, 8)

camera = bpy.data.objects.new("Assembly camera", bpy.data.cameras.new("Assembly camera"))
bpy.context.collection.objects.link(camera)
camera.data.type = "ORTHO"
scene.camera = camera
for frame, position, target, zoom in [
    (1, (8.90, -22.0, 11.15), (0, 0, 2.70), 15.1),
    (29, (8.12, -22.0, 12.70), (0, 0, 3.10), 17.6),
    (71, (7.50, -23.0, 12.80), (0, 0, 4.18), 19.4),
    (103, (5.74, -22.0, 10.70), (-1.48, 0, 2.75), 14.9),
    (121, (5.74, -22.0, 10.70), (-1.48, 0, 2.75), 14.9),
    (154, (5.95, -21.8, 13.0), (-1.43, 0, 4.85), 14.7),
    (174, (5.95, -21.8, 13.0), (-1.43, 0, 4.85), 14.7),
    (206, (6.21, -21.55, 15.3), (-1.41, 0, 7.07), 14.6),
    (218, (6.21, -21.55, 15.3), (-1.41, 0, 7.07), 14.6),
    (246, (7.50, -23.0, 12.80), (0, 0, 4.18), 19.4),
    (256, (7.50, -23.0, 12.80), (0, 0, 4.18), 19.4),
]:
    camera_key(frame, position, target, zoom)

scene.frame_end = 256
scene.render.fps = 24
scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.engine = "BLENDER_EEVEE"
scene.eevee.taa_render_samples = 32
scene.render.filepath = "//architecture-raw.png"
scene.view_settings.view_transform = "AgX"
for frame, label in ((1, "Assembly"), (71, "Architecture overview"),
                     (103, "Data Services"), (154, "Ontology Language"),
                     (206, "Analytics & Applications"), (246, "Architecture overview")):
    scene.timeline_markers.new(label, frame=frame)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            view = area.spaces.active
            view.region_3d.view_perspective = "CAMERA"
            view.region_3d.view_camera_zoom = 12
            view.shading.color_type = "MATERIAL"
            view.overlay.show_overlays = False

projected = {}
for frame in range(1, scene.frame_end+1):
    scene.frame_set(frame)
    projected[frame] = {}
    for label, obj in coordinates.items():
        point = world_to_camera_view(scene, camera, obj.matrix_world.translation)
        projected[frame][label] = [round(point.x, 6), round(1-point.y, 6)]

(out / "projection.json").write_text(json.dumps(projected, separators=(",", ":")))
scene.frame_set(scene.frame_end)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out / "foundry-architecture.blend"))
