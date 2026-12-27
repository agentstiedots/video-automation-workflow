import bpy
import math
from pathlib import Path
from mathutils import Vector

base = Path(__file__).resolve().parent
film = base.parent
window = bpy.context.window
original_scene = window.scene
scene = bpy.data.scenes.new("实测工作台｜光与空间")
window.scene = scene

def material(name, color, roughness=.5, metal=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*color,1)
    m.use_nodes=True
    n=m.node_tree.nodes.get("Principled BSDF")
    n.inputs["Base Color"].default_value=(*color,1)
    n.inputs["Roughness"].default_value=roughness
    n.inputs["Metallic"].default_value=metal
    return m

paper=material("纸白 / 粗糙漫反射",(.77,.81,.73),.78)
shell=material("炭黑阳极氧化铝",(.045,.064,.056),.29,.66)
glass=material("显示器黑边",(.026,.035,.033),.21,.2)
stand=material("暖银",(.42,.49,.45),.32,.55)
green=material("状态灯",(.09,.9,.52),.24,.1)
green.node_tree.nodes.get('Principled BSDF').inputs['Emission Color'].default_value=(.08,.9,.40,1)
green.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=.8

def box(name,loc,dim,mat,bevel=.07):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    o=bpy.context.object; o.name=name; o.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat)
    b=o.modifiers.new('圆角加工','BEVEL'); b.width=bevel; b.segments=4
    o.modifiers.new('面法线','WEIGHTED_NORMAL')
    return o

box("摄影台面",(0,0,-.10),(200,200,.2),paper,.02)
box("屏幕铝壳",(.2,0,3.33),(8,.43,4.64),shell,.12)
box("屏幕前框",(.2,-.249,3.33),(7.78,.125,4.42),glass,.085)
box("支架",(.2,.39,.82),(.49,.65,1.48),stand,.08)
box("支架底座",(.2,.40,.135),(2.60,1.70,.23),stand,.14)
box("状态灯",(3.844,-.322,1.20),(.12,.012,.035),green,.012)
box("键盘",(.16,-2.24,.135),(3.28,.94,.245),shell,.11)
for row in range(4):
    for column in range(12):
        box(f"键位 {row+1}-{column+1}",(-1.24+column*.25,-2.57+row*.21,.277),(.213,.174,.068),stand,.023)

texture=bpy.data.images.load(str(base/'实测屏幕.mp4'))
screen=bpy.data.materials.new("屏幕 / 往期实测原件")
screen.use_nodes=True
ns=screen.node_tree.nodes
ns.clear()
p=ns.new("ShaderNodeTexImage"); p.image=texture
p.image_user.use_auto_refresh=True
p.image_user.frame_duration=100
e=ns.new("ShaderNodeEmission"); e.inputs["Strength"].default_value=.93
out=ns.new("ShaderNodeOutputMaterial")
screen.node_tree.links.new(p.outputs['Color'],e.inputs['Color'])
screen.node_tree.links.new(e.outputs['Emission'],out.inputs['Surface'])
mesh=bpy.data.meshes.new("面板 UV")
mesh.from_pydata([(-3.60,-.318,1.193),(4.00,-.318,1.193),(4.0,-.318,5.468),(-3.60,-.318,5.468)],[],[(0,1,2,3)])
mesh.update()
layer=mesh.uv_layers.new()
for uv,v in zip(layer.data,[(0,0),(1,0),(1,1),(0,1)]): uv.uv=v
display=bpy.data.objects.new("屏幕原件",mesh)
scene.collection.objects.link(display)
display.data.materials.append(screen)

def aim(o,at):
    o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()

def light(name,pos,at,power,diam,color):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=diam;d.color=color
    o=bpy.data.objects.new(name,d); scene.collection.objects.link(o);o.location=pos;aim(o,at)

light("左侧大窗",(-5,-6,11),(0,0,2),2500,7,(1,.92,.80))
light("右侧漫反射",(7,-1,8),(0,0,2),1900,6,(.73,.91,1))
light("后侧轮廓",(-2,5,7),(0,0,2),2000,5,(.8,1,.9))
world=bpy.data.worlds.new("摄影棚环境");world.use_nodes=True
world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.50,.57,.51,1)
world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.35
scene.world=world

camdata=bpy.data.cameras.new("35mm 产品镜头")
cam=bpy.data.objects.new("移动摄影机",camdata);scene.collection.objects.link(cam);scene.camera=cam
camdata.type='ORTHO'
for frame,pos,focus,scale in [
    (1,(6.6,-12.4,7.0),(-2.6,0,2.67),14.1),
    (30,(4.6,-12.9,6.0),(-2.2,0,2.76),13.4),
    (100,(.28,-13.1,3.39),(.20,-.3,3.33),7.58),
]:
    cam.location=pos;aim(cam,focus);camdata.ortho_scale=scale
    cam.keyframe_insert(data_path="location",frame=frame)
    cam.keyframe_insert(data_path="rotation_euler",frame=frame)
    camdata.keyframe_insert(data_path="ortho_scale",frame=frame)

scene.render.engine="BLENDER_EEVEE_NEXT"
scene.view_settings.view_transform='AgX'
scene.render.resolution_x=1440
scene.render.resolution_y=810
scene.render.resolution_percentage=100
scene.render.fps=24
scene.frame_start=1
scene.frame_end=100
scene.render.image_settings.file_format='FFMPEG'
scene.render.ffmpeg.format='MPEG4'
scene.render.ffmpeg.codec='H264'
scene.render.ffmpeg.constant_rate_factor='HIGH'
scene.render.filepath=str(film/'Remotion'/'public'/'blender-desk-action.mp4')
scene.frame_set(1)
bpy.data.libraries.write(str(base/'实测工作台-屏幕实录.blend'), {scene}, fake_user=True, compress=True)
window.scene = original_scene

def render_scene():
    bpy.ops.render.render('INVOKE_DEFAULT', animation=True, scene=scene.name)
    return None

bpy.app.timers.register(render_scene, first_interval=.3)
