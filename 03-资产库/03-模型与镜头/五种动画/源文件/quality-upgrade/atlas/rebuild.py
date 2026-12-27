"""Detail the real canyon scene and reframe the flight using its existing 3D rig."""
from math import cos, exp, sin, tau
from random import Random

import bpy
from mathutils import Quaternion, Vector


scene = bpy.context.scene
scene.frame_set(1)
rig = bpy.data.objects['刘大胆 · 三维像素骨架']
board = bpy.data.objects['飞剑 · Atlas 八秒航线']
upstream = next(c for c in scene.collection.children if c.name.startswith('上游'))
rng = Random(13493)


def smooth(a,b,f):
    u=max(0,min(1,(f-a)/(b-a)))
    return u*u*(3-2*u)


def material(name,color,roughness):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*color,1)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Roughness'].default_value=roughness
    return m


def link_mesh(name, vertices, faces, indices, materials):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    for m in materials:
        mesh.materials.append(m)
    for f,i in zip(mesh.polygons,indices):
        f.material_index=i
    obj=bpy.data.objects.new(name,mesh)
    upstream.objects.link(obj)
    for f,visible in ((1,True),(52,True),(53,False)):
        obj.hide_render=not visible
        obj.keyframe_insert('hide_render',frame=f)
    return obj


for obj in upstream.objects:
    if not obj.name.startswith('峡谷外侧高地'):
        continue
    # Mesh coordinates are in the authored canyon scale, before the Atlas alignment.
    for v in obj.data.vertices:
        x,y=v.co.x,v.co.y
        v.co.z += 1.8*sin(x*.19+y*.13)+1.1*cos(x*.32-y*.067)+.45*sin(x*.81+y*.48)
    obj.data.update()

for name in ('深靛岩','青灰岩','淡灰岩','暖灰断面','页岩上苔','松绿苔'):
    mat=bpy.data.materials.get(name)
    if not mat or not mat.node_tree:
        continue
    nodes,links=mat.node_tree.nodes,mat.node_tree.links
    p=next(node for node in nodes if node.type=='BSDF_PRINCIPLED')
    coords=nodes.new('ShaderNodeNewGeometry')
    anisotropy=nodes.new('ShaderNodeVectorMath')
    anisotropy.operation='MULTIPLY'
    anisotropy.inputs[1].default_value=(1.4,1.16,5.7)
    links.new(coords.outputs['Position'],anisotropy.inputs[0])
    grains=nodes.new('ShaderNodeTexNoise')
    grains.inputs['Scale'].default_value=10.4
    grains.inputs['Detail'].default_value=4.3
    grains.inputs['Roughness'].default_value=.69
    links.new(anisotropy.outputs[0],grains.inputs['Vector'])
    fine=nodes.new('ShaderNodeBump')
    fine.inputs['Distance'].default_value=.11
    fine.inputs['Strength'].default_value=.42
    links.new(grains.outputs['Fac'],fine.inputs['Height'])
    if p.inputs['Normal'].is_linked:
        links.new(p.inputs['Normal'].links[0].from_socket,fine.inputs['Normal'])
    links.new(fine.outputs[0],p.inputs['Normal'])
    p.inputs['Emission Strength'].default_value=.07

pine=[material('崖松树皮 · 烟褐',(.13,.070,.041),.94),
      material('崖松鳞片 · 墨绿',(.028,.086,.081),.93),
      material('崖松鳞片 · 墨青',(.055,.153,.138),.89),
      material('崖松鳞片 · 褪金',(.128,.237,.142),.78),
      material('落石断面 · 冷灰',(.22,.26,.29),.9),
      material('落石断面 · 赤褐',(.26,.188,.127),.92)]
vertices,faces,indices=[],[],[]


def rings(layers,sides,tints):
    start=len(vertices)
    skew=rng.uniform(0,tau)
    for x,y,z,rx,ry in layers:
        for i in range(sides):
            a=skew+i*tau/sides
            distortion=rng.uniform(.86,1.13)
            vertices.append((x+rx*cos(a)*distortion,y+ry*sin(a)*distortion,z+rng.uniform(-.04,.04)*rx))
    faces.append(tuple(start+i for i in reversed(range(sides))))
    indices.append(tints[0])
    for row in range(len(layers)-1):
        for i in range(sides):
            a=start+row*sides+i
            b=start+row*sides+(i+1)%sides
            faces.append((a,b,b+sides,a+sides))
            indices.append(tints[(row+i)%len(tints)])
    faces.append(tuple(start+(len(layers)-1)*sides+i for i in range(sides)))
    indices.append(tints[-1])


bpy.context.view_layer.update()
graph=bpy.context.evaluated_depsgraph_get()
for stamp in range(420):
    x=rng.uniform(-24.0,-2.4)
    y=rng.uniform(-7,19)
    hit, point, normal, index, obj, matrix = scene.ray_cast(graph,Vector((x,y,28)),Vector((0,0,-1)),distance=29)
    if not hit or obj.name.startswith(('青碧','水面','范围外','瀑布','近处')) or normal.z<.44 or point.z<.59:
        continue
    if abs(x-(-11.5+.49*y)) < .64 and y < 8.8:
        continue
    z=point.z-.045
    if stamp%4==0:
        h=rng.uniform(.26,1.36)
        w=rng.uniform(.12,.43)
        bend=rng.uniform(-.17,.23)*h
        rings([(x,y,z,w*.14,w*.14),(x+bend,y+.08*h,z+.66*h,w*.057,w*.06),(x+bend,y+.12*h,z+h*.97,.01,.01)],7,[0])
        for k in range(4):
            a=(.34+.145*k)*h
            r=w*(1.01-.18*k)
            xx=x+bend*(.41+.15*k)
            yy=y+.1*h+(k%2)*.12*w
            rings([(xx,yy,z+a,r*.38,r*.50),(xx+.1*r,yy,z+a+.07*h,r*1.12,r*.82),
                   (xx-.3*r,yy,z+a+.17*h,r*.35,r*.38)],8,[1,2,2,3,1,2,3])
    else:
        h=rng.uniform(.024,.31)
        r=rng.uniform(.04,.52)
        rings([(x,y,z,r*.72,r*.49),(x+.17*r,y,z+h*.35,r,r*.60),
               (x+.28*r,y-.15*r,z+h,r*.54,r*.34)],6,[4,5,4,5])

link_mesh('坡面细节 · 崖松簇与断层碎岩',vertices,faces,indices,pine)


def new_key(obj,frame,*fields):
    for field in fields:
        obj.keyframe_insert(field,frame=frame)


cam=next(o for o in scene.objects if o.type=='CAMERA' and o.name.startswith('A ·'))
cam.animation_data_clear()
cam.data.animation_data_clear()
cam.rotation_mode='QUATERNION'
for f in range(1,53):
    scene.frame_set(f)
    center=rig.matrix_world.translation.copy()
    h=smooth(1,34,f)
    plummet=smooth(24,52,f)
    tight=smooth(1,25,f)*(1-smooth(29,51,f))
    loc=center+Vector((-3.43+2.1*h,-5.62+1.43*h,2.23-1.65*plummet))
    look=center+Vector((.54,.58+.33*h,.35-.11*plummet))
    cam.location=loc
    rot=(look-loc).to_track_quat('-Z','Y')
    cam.rotation_quaternion=rot@Quaternion((0,0,1),-.025+ .115*plummet-.05*tight)
    cam.data.lens=24.5+6.7*tight-1.6*plummet
    new_key(cam,f,'location','rotation_quaternion')
    new_key(cam.data,f,'lens')

upper=bpy.data.objects.get('上身 · 蓄势与转肩')
right=bpy.data.objects.get('右肩')
head=bpy.data.objects.get('额头与眼镜 · 三轴')
for f in range(1,193):
    scene.frame_set(f)
    compression=smooth(19,35,f)*(1-smooth(44,55,f))
    stroke=smooth(112,122,f)*(1-smooth(128,139,f))
    recover=smooth(170,179,f)*(1-smooth(187,193,f))
    upper.rotation_euler.y += -.26*compression-.22*stroke
    upper.rotation_euler.z += .29*stroke-.17*recover
    right.rotation_euler.x -= .24*stroke
    head.rotation_euler.z += .16*recover+.06*stroke
    for obj in (upper,right,head):
        new_key(obj,f,'rotation_euler')

for mat in bpy.data.materials:
    if not (mat.name.startswith('万剑 · 暖白刃口') and mat.node_tree):
        continue
    for node in mat.node_tree.nodes:
        if node.type=='EMISSION':
            node.inputs[0].default_value=(.46,.91,.91,1)
            node.inputs[1].default_value=1.2

def mineral_edges():
    stone=bpy.data.materials['青灰岩'].copy()
    stone.name='峡谷 · 连续岩纹与薄苔'
    nodes, links=stone.node_tree.nodes,stone.node_tree.links
    surface=next(node for node in nodes if node.type=='BSDF_PRINCIPLED')
    geom=nodes.new('ShaderNodeNewGeometry')
    separate=nodes.new('ShaderNodeSeparateXYZ')
    links.new(geom.outputs['Normal'],separate.inputs[0])
    slope=nodes.new('ShaderNodeMapRange')
    for k,v in [('From Min',.24),('From Max',.91),('To Max',.63)]:
        slope.inputs[k].default_value=v
    links.new(separate.outputs['Z'],slope.inputs['Value'])
    patch=nodes.new('ShaderNodeTexNoise')
    patch.inputs['Scale'].default_value=2.14
    patch.inputs['Detail'].default_value=3.2
    links.new(geom.outputs['Position'],patch.inputs['Vector'])
    mask=nodes.new('ShaderNodeMath')
    mask.operation='MULTIPLY'
    links.new(slope.outputs[0],mask.inputs[0])
    links.new(patch.outputs['Fac'],mask.inputs[1])
    color=nodes.new('ShaderNodeMixRGB')
    color.inputs[2].default_value=(.125,.216,.128,1)
    links.new(mask.outputs[0],color.inputs[0])
    links.new(surface.inputs['Base Color'].links[0].from_socket,color.inputs[1])
    links.new(color.outputs[0],surface.inputs['Base Color'])
    # A vertex-based opt-in keeps the concave Atlas geometry and historical occluders intact.
    erosion=bpy.data.textures.new('多尺度岩石崩边',type='CLOUDS')
    erosion.noise_scale=2.63
    erosion.noise_depth=2
    for obj in upstream.objects:
        if not obj.name.startswith(('峡谷外侧高地','河岸断层','近处石柱与远峰')):
            continue
        obj.data.materials.clear()
        obj.data.materials.append(stone)
        for polygon in obj.data.polygons:
            polygon.material_index=0
            polygon.use_smooth=True
        subdiv=obj.modifiers.new('小尺度断层密度','SUBSURF')
        subdiv.subdivision_type='SIMPLE'
        subdiv.levels=1
        subdiv.render_levels=1
        rough=obj.modifiers.new('不规则岩角','DISPLACE')
        rough.texture=erosion
        rough.strength=.55


mineral_edges()
for obj in scene.objects:
    if obj.name.startswith('万剑 · 刃'):
        obj.scale.y *= .57
        obj.scale.z *= .64
    if obj.type=='CURVE' and '风痕' in obj.name:
        for spline in obj.data.splines:
            for point in spline.points:
                point.radius *= .40
scene.eevee.taa_render_samples=12
scene.render.image_settings.compression=10
scene.view_settings.exposure=.25
scene.frame_set(1)
