"""Match adjacent 3D camera tracks and retain the stone-column reverse cut."""
import bpy
from mathutils import Quaternion, Vector


scene=bpy.context.scene
rig=bpy.data.objects['刘大胆 · 三维像素骨架']
cameras={marker.camera.name[0]:marker.camera for marker in scene.timeline_markers if marker.camera}


def smooth(a,b,frame):
    t=max(0,min(1,(frame-a)/(b-a)))
    return t*t*(3-2*t)


def project(camera,point):
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get()
    matrix=camera.calc_matrix_camera(graph,x=1920,y=1080)
    projected=matrix@camera.matrix_world.inverted()@point.to_4d()
    return Vector((.5+.5*projected.x/projected.w,.5+.5*projected.y/projected.w))


def frame_actor(camera,point,target):
    pixel=project(camera,point)
    camera.data.shift_x+=pixel.x-target.x
    camera.data.shift_y+=(pixel.y-target.y)*9/16


def key(obj,fields,frame):
    for field in fields:
        obj.keyframe_insert(field,frame=frame)


scene.frame_set(53)
anchor=cameras['B']
base=rig.matrix_world.translation.copy()
match=project(anchor,base)
head_height=project(anchor,base+Vector((0,0,.57))).y-match.y
# Delay the reach of B's strong vertical motion by one screen frame. The cut then
# crosses the continuous world-space rider before continuing down the same flight.
match+=Vector((.001,.006))
camera=cameras['A']
marks=[]
for f in range(36,53):
    scene.frame_set(f)
    p=rig.matrix_world.translation.copy()
    original=project(camera,p)
    scale=project(camera,p+Vector((0,0,.57))).y-original.y
    marks.append((f,p,original,scale,camera.location.copy(),camera.data.lens,camera.data.shift_x,camera.data.shift_y))
for f,p,original,scale,location,lens,x,y in marks:
    scene.frame_set(f)
    u=smooth(36,52,f)
    optical=lens*(1+u*(head_height/scale-1))
    camera.data.lens=max(.80*lens,optical)
    camera.location=p+(location-p)*(camera.data.lens/optical)
    camera.data.shift_x=x
    camera.data.shift_y=y
    frame_actor(camera,p,original.lerp(match,u))
    key(camera,('location',),f)
    key(camera.data,('lens','shift_x','shift_y'),f)


def sample(camera,frame):
    scene.frame_set(frame)
    return (camera.location.copy(),camera.matrix_world.to_quaternion(),camera.data.lens,
            camera.data.shift_x,camera.data.shift_y)


before=sample(cameras['B'],109)
outgoing=sample(cameras['B'],110)
camera=cameras['C']
incoming=sample(camera,111)
carry=outgoing[0]-incoming[0]+(outgoing[0]-before[0])*.78
rotation=outgoing[1]@incoming[1].inverted()
marks=[(f,sample(camera,f)) for f in range(111,129)]
for f,(location,orientation,lens,x,y) in marks:
    scene.frame_set(f)
    u=1-smooth(111,128,f)
    camera.location=location+carry*u
    camera.rotation_quaternion=Quaternion().slerp(rotation,u)@orientation
    camera.data.lens=lens+(outgoing[2]-incoming[2])*u
    camera.data.shift_x=x+(outgoing[3]-incoming[3])*u
    camera.data.shift_y=y+(outgoing[4]-incoming[4])*u
    key(camera,('location','rotation_quaternion'),f)
    key(camera.data,('lens','shift_x','shift_y'),f)


camera=cameras['D']
board=bpy.data.objects['飞剑 · Atlas 八秒航线']
marks=[]
for f in range(181,193):
    scene.frame_set(f)
    p=rig.matrix_world.translation.copy()
    y=project(camera,p).y
    dz_per_unit=(project(camera,p+Vector((0,0,.13))).y-y)/.13
    # Tracking higher exposes the edge of the reconstructed RGB-D set. Ease the
    # connected rider and sword through the original safe camera instead.
    clipped=max(0,y-.62)*smooth(181,192,f)
    marks.append((f,rig.location.copy(),board.location.copy(),clipped/dz_per_unit))
for f,rider_pos,sword_pos,drop in marks:
    scene.frame_set(f)
    rig.location=rider_pos-Vector((0,0,drop))
    board.location=sword_pos-Vector((0,0,drop))
    key(rig,('location',),f)
    key(board,('location',),f)

scene.frame_set(1)
