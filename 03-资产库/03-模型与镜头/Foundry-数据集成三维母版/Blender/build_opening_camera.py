from pathlib import Path
from mathutils import Vector, Matrix
import bpy

scene = bpy.context.scene
scene.frame_set(1)

# Keep the assembled model fixed while the opening moves past the source deck.
for item in scene.objects:
    if item.type == 'CAMERA':
        continue
    if item.animation_data:
        item.animation_data_clear()
    parent = item.parent
    while parent:
        if parent.name.startswith('Camera heading | '):
            item.hide_render = True
            break
        parent = parent.parent

data = bpy.data.cameras.new('Opening camera')
camera = bpy.data.objects.new('Opening camera', data)
scene.collection.objects.link(camera)
scene.timeline_markers.clear()
scene.camera = camera
camera.rotation_mode = 'QUATERNION'
scene.frame_end = 324

# A small sideways drift introduces the stack, then the camera descends toward its source deck.
cues = [
    (1,   (-.32, -.52, 3.13), (9.65, -13.76, 9.95), 19.8, -.068),
    (66,  (-.43, -.59, 3.09), (9.42, -14.03, 9.88), 19.5, -.064),
    (100, (-.74, -.97, 2.98), (8.84, -13.92, 10.13), 18.85, -.056),
    (124, (-1.11, -1.56, 2.67), (7.90, -13.47, 10.58), 17.7, -.037),
    (168, (-1.62, -2.67, 2.08), (6.33, -11.94, 10.23), 15.5, -.004),
    (223, (-1.66, -3.20, 1.87), (5.89, -10.76, 9.63), 14.45, .016),
    (277, (-1.46, -3.31, 1.84), (5.84, -10.70, 9.63), 14.22, .018),
    (324, (-1.38, -3.33, 1.84), (5.81, -10.68, 9.63), 14.12, .018),
]
for frame, target, offset, width, shift in cues:
    offset = Vector(offset)
    back = offset.normalized()
    right = Vector((-offset.y, offset.x, 0)).normalized()
    up = back.cross(right)
    camera.location = Vector(target) + offset
    camera.rotation_quaternion = Matrix((right, up, back)).transposed().to_quaternion()
    data.lens = data.sensor_width * offset.length / width
    data.shift_x = shift
    for name in ('location', 'rotation_quaternion'):
        camera.keyframe_insert(data_path=name, frame=frame)
    for name in ('lens', 'shift_x'):
        data.keyframe_insert(data_path=name, frame=frame)

scene.frame_set(1)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).resolve().with_name('Foundry-片头相机.blend')))
print('Opening camera saved to', bpy.data.filepath)
