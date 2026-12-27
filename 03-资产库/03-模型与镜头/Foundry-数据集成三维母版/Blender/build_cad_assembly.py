from pathlib import Path
import bpy
from mathutils import Matrix, Quaternion, Vector

scene = bpy.context.scene
scene.frame_set(55)
for root_name in ('Tier | 01   外部数据源', 'Tier | 02   数据接入与加工', 'Tier | 03   下游项目 / 本体', 'Source perimeter | sockets and branch conduits'):
    root = scene.objects[root_name]
    settled = root.matrix_basis.copy()
    root.animation_data_clear()
    root.matrix_basis = settled
camera = scene.camera
arrival = (camera.location.copy(), camera.rotation_quaternion.copy(), camera.data.lens, camera.data.shift_x)
camera.animation_data_clear()
camera.data.animation_data_clear()

def key_camera(frame):
    camera.keyframe_insert('location', frame=frame)
    camera.keyframe_insert('rotation_quaternion', frame=frame)
    camera.data.keyframe_insert('lens', frame=frame)
    camera.data.keyframe_insert('shift_x', frame=frame)

def camera_view(frame, target, offset, width, shift):
    direction = Vector(offset)
    back = direction.normalized()
    right = Vector((-direction.y, direction.x, 0)).normalized()
    up = back.cross(right)
    camera.location = Vector(target) + direction
    camera.rotation_quaternion = Matrix((right, up, back)).transposed().to_quaternion()
    camera.data.lens = camera.data.sensor_width * direction.length / width
    camera.data.shift_x = shift
    key_camera(frame)
    return right, up, back

target = Vector((.12, -.16, 3.15))
camera_view(1, target, (17.2, -25.6, 24.2), 25.8, 0)
right, up, back = camera_view(14, target, (17.2, -25.6, 24.2), 32.0, 0)
camera_view(33, (-.35, -.64, 3.22), (12.3, -18.25, 15.8), 25.3, -.021)
camera_view(46, (-.85, -1.04, 2.96), (8.55, -14.1, 10.85), 19.9, -.041)
camera.location, camera.rotation_quaternion, camera.data.lens, camera.data.shift_x = arrival
key_camera(55)

def material_is_print(obj):
    return any(mat.name.startswith('Print | ') for mat in obj.data.materials if mat)

def point_center(obj):
    points = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return sum(points, Vector((0, 0, 0))) / len(points)

def footprint(obj):
    points = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return max(p.dot(right) for p in points) - min(p.dot(right) for p in points), max(p.dot(up) for p in points) - min(p.dot(up) for p in points)

def sort_area(record):
    return record[2] * record[3]

def trim_name(name):
    base, dot, suffix = name.rpartition('.')
    if dot and suffix.isdigit():
        return base + ' | outline.' + suffix
    return name + ' | outline'

scene.frame_set(55)
all_objects = list(scene.objects)
shop = bpy.data.collections.get('CAD assembly | independent parts')
if shop is None:
    shop = bpy.data.collections.new('CAD assembly | independent parts')
    scene.collection.children.link(shop)

parts = []
for obj in all_objects:
    if obj.type != 'MESH' or obj.hide_render or material_is_print(obj):
        continue
    if sorted(obj.dimensions)[1] < .08 or max(obj.dimensions) >= 25:
        continue
    width, height = footprint(obj)
    parts.append((obj, point_center(obj), width, height))
parts.sort(key=sort_area, reverse=True)

# Lay actual pieces out in the first camera plane before they travel into their sockets.
RES = 7
XMAX = 108
YMAX = 59
plane = [0] * (2 * YMAX + 1)
title_width = 129
for row in range(YMAX + round(5.45 * RES), len(plane)):
    plane[row] = (1 << title_width) - 1

def cross(a, b, c):
    return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])

def hull(points):
    vertices = sorted(set(points))
    lower, upper = [], []
    for point in vertices:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], point) <= 0:
            lower.pop()
        lower.append(point)
    for point in reversed(vertices):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], point) <= 0:
            upper.pop()
        upper.append(point)
    return lower[:-1] + upper[:-1]

def footprint_rows(obj, centre):
    offsets = [obj.matrix_world @ Vector(corner) - centre for corner in obj.bound_box]
    points = [(1.025 * p.dot(right) * RES, 1.025 * p.dot(up) * RES) for p in offsets]
    shape = hull(points)
    edges = []
    for i, a in enumerate(shape):
        b = shape[(i+1) % len(shape)]
        margin = .65 * ((a[0]-b[0])**2 + (a[1]-b[1])**2)**.5
        edges.append((a,b,margin))
    rows = []
    for y in range(int(min(p[1] for p in shape))-2, int(max(p[1] for p in shape))+3):
        xs = []
        for x in range(int(min(p[0] for p in shape))-2, int(max(p[0] for p in shape))+3):
            if all(cross(a,b,(x,y)) >= -margin for a,b,margin in edges):
                xs.append(x)
        if xs:
            rows.append((y,min(xs),max(xs)))
    return rows

def find_space(rows, desired_x, desired_y):
    def dist(slot):
        return (slot[0] - desired_x)**2 + (slot[1] - desired_y)**2
    slots.sort(key=dist)
    for x,y in slots:
        if any(abs(y+v)>YMAX or x+l< -XMAX or x+r>XMAX for v,l,r in rows):
            continue
        candidate = [(y+v+YMAX, ((1 << (r-l+1))-1) << (x+l+XMAX)) for v,l,r in rows]
        if any(plane[i] & strip for i,strip in candidate):
            continue
        for i,strip in candidate:
            plane[i] |= strip
        return x/RES,y/RES
    return None

slots = [(x,y) for x in range(-XMAX,XMAX+1) for y in range(-YMAX,YMAX+1)]
related = set()
poses = []
for index, (obj, centre, width, height) in enumerate(parts):
    delta = centre - target
    desired_x = delta.dot(right) * 1.7 + (index % 5 - 2) * .13
    desired_y = delta.dot(up) * 1.68 + (index % 7 - 3) * .15
    if index == 0:
        desired_x, desired_y = 1.8, -3.6
    rows = footprint_rows(obj, centre)
    slot = find_space(rows, desired_x*RES, desired_y*RES)
    if slot is None:
        continue
    x,y = slot
    depth = .04 + .058 * (index % 13)
    exploded = target + x * right + y * up + depth * back
    family = obj.parent
    outline = scene.objects.get(trim_name(obj.name))
    pieces = [obj]
    if outline is not None and outline.parent == family:
        pieces.append(outline)
    for item in pieces:
        related.add(item)
    poses.append((index, obj, centre, exploded, pieces, width, height))

assert len(poses) >= 220, len(poses)

# Separate real object pivots carry each mesh and its fine outline into place.
moves = []
for index, obj, centre, exploded, pieces, width, height in poses:
    pivot = bpy.data.objects.new('CAD | ' + obj.name, None)
    shop.objects.link(pivot)
    pivot.rotation_mode = 'QUATERNION'
    original = Matrix.Translation(centre)
    pivot.matrix_world = original
    for item in pieces:
        transform = item.matrix_world.copy()
        item.animation_data_clear()
        item.parent = pivot
        item.matrix_parent_inverse = Matrix.Identity(4)
        item.matrix_basis = original.inverted() @ transform

    size = max(width, height)
    burst = 10 + index % 5
    start = 16 + index % 5
    close = (32 if size > 4 else 42 if size > 1.1 else 51) + index % 4
    direction = exploded - centre
    shift = .19 * up + .24 * back
    spin = .04 + (index % 7) * .018
    sign = 1 if index % 2 else -1
    for frame, xyz, angle in [
        (1, centre, 0), (burst, exploded, 0), (start, exploded+shift, sign*spin*.2),
        (round((start+close)/2), centre+direction*.48+shift*.8, sign*spin),
        (close-4, centre+direction*.045, sign*spin*.08), (close, centre, 0),
    ]:
        pivot.location = xyz
        pivot.rotation_quaternion = Quaternion(back, angle)
        pivot.keyframe_insert('location',frame=frame)
        pivot.keyframe_insert('rotation_quaternion',frame=frame)
    moves.append((obj.name, start, close))

# Fine lettering, surface grids and etched traces become legible once the hardware seats.
for index, obj in enumerate(all_objects):
    if obj in related or obj.type not in {'MESH', 'CURVE'} or obj.name == 'Paper stage':
        continue
    if obj.hide_render:
        continue
    obj.animation_data_clear()
    obj.hide_render = False
    obj.keyframe_insert('hide_render', frame=1)
    obj.hide_render = True
    obj.keyframe_insert('hide_render', frame=4)
    obj.hide_render = False
    obj.keyframe_insert('hide_render', frame=44 + index % 8)

scene.frame_end = 55
scene.frame_set(1)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).resolve().with_name('Foundry-CAD零件归位.blend')))
print('CAD independent hardware', len(moves), 'of', len(parts))
print('Exploded formations populated', len(poses))
print('Latest landing frame', max(item[2] for item in moves))
