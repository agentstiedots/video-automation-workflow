"""Continue the speed and facing of the rider as he clears the stone gate."""
from math import atan2, degrees, radians

import bpy
from mathutils import Quaternion, Vector


scene=bpy.context.scene
board=bpy.data.objects['飞剑 · Atlas 八秒航线']
rider=bpy.data.objects['刘大胆 · 三维像素骨架']
FIRST,LAST=175,192
DURATION=LAST-FIRST
FORWARD=Vector((1,0,0))


def pitch(rotation):
    front=rotation@FORWARD
    return atan2(front.z,front.xy.length)


scene.frame_set(FIRST-1)
previous=board.location.copy()
previous_pitch=pitch(board.rotation_quaternion)
scene.frame_set(FIRST)
start=board.location.copy()
speed=start-previous
start_pitch=pitch(board.rotation_quaternion)
pitch_tangent=start_pitch-previous_pitch
# A soft increase in vertical velocity gives a lift that continues through the
# last frame. The fixed reverse-camera view stays inside the valid Atlas set.
end=Vector((-10.23,14.250,5.06))
speed_change=2*((end-start)/DURATION-speed)
end_pitch=radians(43)
end_pitch_tangent=radians(.30)
marks=[]
for f in range(FIRST+1,LAST+1):
    scene.frame_set(f)
    marks.append((f,board.location.copy(),board.rotation_quaternion.copy(),
                  rider.location.copy(),rider.rotation_quaternion.copy()))

for f,board_position,board_rotation,rider_position,rider_rotation in marks:
    scene.frame_set(f)
    step=f-FIRST
    u=step/DURATION
    position=start+step*speed+DURATION*speed_change*(u**3-.5*u**4)
    grade=((2*u**3-3*u**2+1)*start_pitch +(u**3-2*u**2+u)*pitch_tangent*DURATION
           +(-2*u**3+3*u**2)*end_pitch+(u**3-u*u)*end_pitch_tangent*DURATION)
    forward=board_rotation@FORWARD
    axis=Vector((forward.y,-forward.x,0)).normalized()
    orient=Quaternion(axis,grade-pitch(board_rotation))
    board.location=position
    board.rotation_quaternion=orient@board_rotation
    rider.location=position+orient@(rider_position-board_position)
    rider.rotation_quaternion=orient@rider_rotation
    for obj in (board,rider):
        for name in ('location','rotation_quaternion'):
            obj.keyframe_insert(name,frame=f)
    velocity=speed+speed_change*u*u*(3-2*u)
    print(f'ASCENT {f:03} speed={velocity.length:.4f} rise={velocity.z:.4f} pitch={degrees(grade):.2f}')

scene.frame_set(FIRST)
