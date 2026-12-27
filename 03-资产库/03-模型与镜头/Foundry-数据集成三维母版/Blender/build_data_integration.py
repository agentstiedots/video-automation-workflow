"""Build the detailed Foundry integration model and its sectional cameras."""
from math import cos, pi, sin, tau
from pathlib import Path
import bpy
from mathutils import Matrix, Vector

OUT = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene
s.name = "Foundry | Data integration · Board traces"
s.render.engine = "BLENDER_EEVEE"
s.eevee.taa_render_samples = 24
s.render.resolution_x = 1920
s.render.resolution_y = 1080
s.render.fps = 24
s.frame_end = 288
s.render.image_settings.file_format = 'PNG'
s.view_settings.view_transform = 'Standard'
s.view_settings.exposure = -.18
s.world = bpy.data.worlds.new("Soft white studio")
s.world.use_nodes = True
s.world.node_tree.nodes.get("Background").inputs[0].default_value = (.72,.78,.91,1)
s.world.node_tree.nodes.get("Background").inputs[1].default_value = .30

def rgb(hexcode):
    values = [int(hexcode[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(t/12.92 if t < .04045 else ((t+.055)/1.055)**2.4 for t in values)

def mat(name, color, metal=0, rough=.46, emission=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb(color),1)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs["Base Color"].default_value = m.diffuse_color
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rough
    p.inputs["Emission Color"].default_value = m.diffuse_color
    p.inputs["Emission Strength"].default_value = emission
    return m

mist = mat("Milled grid", "D6DFEA", .10, .62)
ink = mat("Carbon ink", "182139", 0, .62, .10)
slate = mat("Secondary printing", "55627B", 0, .65, .13)
blue = mat("01 Sync blue", "265AD0", .12, .43, .25)
pale_blue = mat("Sync substrate", "DCE7FB", .07, .5)
violet = mat("02 Project reference violet", "7454CD", .13, .4, .23)
pale_violet = mat("Project substrate", "EBE6F8", .07, .5)
orange = mat("Fault amber", "D97334", .1, .46, .22)
pale_orange = mat("Fault substrate", "FAE7DB", .02, .6)
teal = mat("Committed teal", "1F896F", .13, .4, .18)
mint = mat("Committed substrate", "DBF0EB", .02, .62)
font_path = Path("/System/Library/Fonts/STHeiti Medium.ttc")
font = bpy.data.fonts.load(str(font_path))
print_materials = {}

def flat_material(name, color):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color,1)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    nodes.clear()
    out = nodes.new('ShaderNodeOutputMaterial')
    emission = nodes.new('ShaderNodeEmission')
    emission.inputs[0].default_value = m.diffuse_color
    m.node_tree.links.new(emission.outputs[0], out.inputs['Surface'])
    return m

legend_paper = flat_material("Camera legend paper", rgb("F4F7FB"))

def group(name):
    c = bpy.data.collections.new(name)
    s.collection.children.link(c)
    return c

stage = group("00 | Studio and assembly")
source = group("01 | Source and network")
sync = group("02 | Sync and raw dataset")
handoff = group("03 | Clean output and project reference")
investigation = group("04 | Versions and investigation")
options = group("05 | External table and streaming")
rigs = group("06 | Cameras and lighting")

def link(obj, collection, xyz=(0,0,0), parent=None):
    collection.objects.link(obj)
    obj.parent = parent
    obj.location = xyz
    return obj

def root(name, collection, xyz=(0,0,0)):
    return link(bpy.data.objects.new(name, None), collection, xyz)

def boxes(name, items, material, collection, parent=None, bevel=.04):
    vertices, faces = [], []
    for (x,y,z),(w,d,h) in items:
        offset = len(vertices)
        for a,b,c in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
            vertices.append((x+a*w/2,y+b*d/2,z+c*h/2))
        for face in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
            faces.append(tuple(offset+i for i in face))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(material)
    ob = link(bpy.data.objects.new(name,mesh),collection,parent=parent)
    if bevel:
        mod = ob.modifiers.new("Soft machined edges","BEVEL")
        mod.width = bevel
        mod.segments = 3
        ob.modifiers.new("Stable face normals","WEIGHTED_NORMAL")
    return ob

def box(name, xyz, dims, material, collection, parent=None, bevel=.04):
    return boxes(name,[(xyz,dims)],material,collection,parent,bevel)

def path(name, lines, material, collection, parent=None, width=.024):
    c = bpy.data.curves.new(name,"CURVE")
    c.dimensions = '3D'
    c.bevel_depth = width
    c.bevel_resolution = 2
    c.materials.append(material)
    for points in lines:
        spline = c.splines.new('POLY')
        spline.points.add(len(points)-1)
        for point, xyz in zip(spline.points,points):
            point.co = (*xyz, 1)
    return link(bpy.data.objects.new(name,c),collection,parent=parent)

def label(text, xyz, size, material, collection, parent=None, align="LEFT"):
    data = bpy.data.curves.new(text,"FONT")
    data.body = text
    data.font = font
    data.size = size
    data.align_x = align
    data.align_y = 'CENTER'
    if material.name not in print_materials:
        color = tuple(c*.80 for c in material.diffuse_color[:3])
        print_materials[material.name] = flat_material("Print | "+material.name,color)
    data.materials.append(print_materials[material.name])
    return link(bpy.data.objects.new(text,data),collection,xyz,parent)

def mark_motion(name, coords, frames, material, collection, reverse=False):
    if reverse:
        coords = list(reversed(coords))
    m = box(name,(0,0,0),(.125,.090,.071),material,collection,bevel=.014)
    distance = sum((b-a).length for a,b in zip(coords,coords[1:]))
    traveled = 0
    for i,xyz in enumerate(coords):
        if i:
            traveled += (xyz-coords[i-1]).length
        m.location = xyz + Vector((0,0,.045))
        m.keyframe_insert(data_path="location",frame=round(frames[0]+traveled/distance*(frames[1]-frames[0])))
    for frame, visible in [(1,False),(frames[0]-1,False),(frames[0],True),(frames[1],True),(frames[1]+1,False)]:
        m.hide_render = not visible
        m.hide_viewport = not visible
        m.keyframe_insert(data_path="hide_render",frame=frame)
        m.keyframe_insert(data_path="hide_viewport",frame=frame)
    return m

def lift(panel, cues):
    for frame,z in cues:
        panel.location.z=z
        panel.keyframe_insert("location",frame=frame)

# Architecture is staged vertically, with the useful front edge of every level exposed.
edges = flat_material("Axonometric ink",rgb("313A50"))
litho = flat_material("Technical hatching",rgb("909BB1"))
paper_white = flat_material("White porcelain printing field",rgb("FAFBFD"))
top = mat("White ceramic faces","FFFFFF",0,.66)
white = mat("White node faces","F4F7FC",.04,.51)
floor = flat_material("Background paper",rgb("F6F7FA"))

def trim(name, center, dims, collection, parent=None, radius=.009):
    x,y,z = center
    w,d,h = dims
    a,b,c = w/2,d/2,h/2
    bottom = [(x-a,y-b,z-c),(x+a,y-b,z-c),(x+a,y+b,z-c),(x-a,y+b,z-c)]
    upper = [(u,v,z+c) for u,v,_ in bottom]
    return path(name,[bottom+[bottom[0]],upper+[upper[0]],*zip(bottom,upper)],edges,
                collection,parent,width=radius)

def panel_block(name, xyz, dims, material, collection, parent=None, outline=.009):
    box(name,xyz,dims,material,collection,parent,bevel=0)
    trim(name+" | outline",xyz,dims,collection,parent,radius=outline)

def platform(name, xy, span, level, bays=()):
    x,y = xy
    w,d = span
    p = root("Tier | "+name,stage,(x,y,level))
    if bays:
        # Separate local decks expose air, the framing and the wiring below.
        for x,width in bays:
            panel_block("Individual bay deck",(x,.25,-.114),(width,d-.89,.226),
                        top,stage,p,outline=.013)
        for y in (-d/2+.15,d/2-.15):
            panel_block("Open chassis cross beam",(0,y,-.23),(w,.28,.29),
                        white,stage,p,outline=.013)
        for x in (-w/2+.17,w/2-.17):
            panel_block("Open chassis stringer",(x,0,-.23),(.28,d-.30,.29),
                        white,stage,p,outline=.013)
        for i,(x,_) in enumerate(bays):
            panel_block("Rear equipment bracket",(x,d/2-.40,-.44),(.36,.38,.46),
                        white,stage,p,outline=.009)
        box("Recessed name strip",(-w/2+1.68,-d/2+.01,-.20),(3.33,.054,.30),
            white,stage,p,0)
    else:
        panel_block("Straight-cut technical deck",(0,0,-.17),(w,d,.34),
                    top,stage,p,outline=.019)
        trim("Printing seam",(0,0,-.34),(w,d,.025),stage,p,.010)
    grid=[]
    spans=bays or [(0,w)]
    near,far=(-d/2+.75,d/2-.34) if bays else (-d/2+.07,d/2-.07)
    for x,width in spans:
        lo,hi=x-width/2+.06,x+width/2-.06
        for i in range(1,round(width/.42)):
            u=lo+i*.42
            if u<hi:
                grid.append([(u,near,.006),(u,far,.006)])
        for i in range(1,round((far-near)/.42)):
            v=near+i*.42
            if v<far:
                grid.append([(lo,v,.006),(hi,v,.006)])
    path("Fine modular grid",grid,mist,stage,p,width=.005)
    side = label(name,(-w/2+.33,-d/2-.025,-.21),.255,ink,stage,p)
    side.rotation_euler.x=pi/2
    box("Tier color index",(-w/2+.16,-d/2-.026,-.22),(.12,.05,.23),blue if level<3 else violet,stage,p,0)
    return p

def node(title, sub, x,y, w,d, col, use, details):
    r=root(title,col,(x,y,0))
    r.parent=use
    trim("Machined socket",(0,0,.03),(w+.14,d+.14,.04),col,r)
    panel_block("Module housing",(0,0,.16),(w,d,.24),white,col,r)
    box("Color edge micro-stripe",(-w/2+.015,0,.246),(.04,d-.04,.076),details,col,r,0)
    label(title,(-w/2+.17,d/2-.23,.291),.245,ink,col,r)
    if sub:
        label(sub,(-w/2+.17,d/2-.54,.291),.175,details,col,r)
    return r

def tile(name,x,y,w,col,use,accent):
    p=root(name,col,(x,y,0))
    p.parent=use
    panel_block("Solid external block",(0,0,.23),(w,1.1,.46),white,col,p)
    panel_block("External source inlay",(0,0,.47),(w-.008,1.1,.045),accent,col,p)
    label(name,(0,0,.503),.212,ink,col,p,align="CENTER")
    return p

def diagram_rail(name, points, material, collection, dashed=False):
    coords = [Vector(p) for p in points]
    lines=[]
    for a,b in zip(coords,coords[1:]):
        length=(b-a).length
        v=(b-a).normalized()
        if dashed:
            step=0
            while step<length:
                lines.append([a+v*step,a+v*min(step+.20,length)])
                step+=.30
        else:
            lines.append([a,b])
    return coords,path(name,lines,material,collection,width=.026)

def reveal(ob, frame):
    for f,state in [(1,True),(frame-1,True),(frame,False)]:
        ob.hide_render=state
        ob.keyframe_insert("hide_render",frame=f)

def panel_stamp(text,xy,loc,material,size=.19):
    ob=label(text,(*xy,.016),size,material,stage,loc)
    return ob

box("Paper stage",(0,0,-.16),(200,200,.10),floor,stage,bevel=0)
bottom=platform("01   外部数据源",(-.30,-1.72),(13.6,7.00),.44)
middle=platform("02   数据接入与加工",(-.35,.59),(11.95,6.64),2.60,
                bays=((-4.0,3.62),(-.17,3.60),(3.66,3.60)))
upper=platform("03   下游项目 / 本体",(.22,2.82),(10.05,4.84),4.85,
               bays=((-3.25,2.99),(0,2.99),(3.25,2.99)))
def section_travel(tier, cues):
    origin=tier.location.copy()
    for frame,shift in cues:
        tier.location=origin+Vector((0,shift,0))
        tier.keyframe_insert("location",frame=frame)

section_travel(upper,[(1,0),(76,0),(94,5.4),(141,5.4),(161,0),(288,0)])
section_travel(bottom,[(1,0),(80,0),(96,-4.15),(141,-4.15),(160,0),(288,0)])

# External blocks preserve the distinction between systems and connection modes.
postgres=node("PostgreSQL","public.plants",-4.56,-.70,3.20,2.32,source,bottom,blue)
for i in range(3):
    z=.43+.17*i
    panel_block("Rack unit",(-.73,-.24,z),(1.26,.72,.15),white,source,postgres)
    box("Rack front",(-.73,-.608,z),(1.24,.033,.108),edges,source,postgres,0)
    box("Rack status LED",(-.30,-.634,z),(.11,.044,.048),blue,source,postgres,0)
for i in range(6):
    x=-.15+i*.12
    box("Connector pin",(x,.04,.34),(.048,.34,.10),blue,source,postgres,0)
for i,(name,color) in enumerate((("SAP / ERP",pale_violet),("时序库",pale_blue),("Excel",pale_blue),("Kafka",pale_violet),("BigQuery",pale_blue))):
    tile(name,-3.77+1.84*i,-2.11,1.58,source,bottom,color)
proxy=node("私网代理","出站连接 · 平台 Worker 执行",-.68,-.62,3.48,1.63,source,bottom,blue)
box("Private connection gateway symbol",(0,-.30,.35),(.52,.25,.10),blue,source,proxy,0)
events=node("事件 / 变更","持续写入 Stream",2.28,-.64,2.23,1.58,options,bottom,blue)
warehouse=node("外部数仓","虚拟表引用",4.81,-.64,2.40,1.58,options,bottom,violet)
for parent,col,c in ((events,options,blue),(warehouse,options,violet)):
    for i in range(3):
        box("Port",(i*.17-.17,-.30,.31),(.10,.20,.04),c,col,parent,0)

config=node("连接与同步",None,-3.95,.28,3.33,2.63,sync,middle,blue)
for i,(k,v) in enumerate([("源连接","网络 · 读取权限"),("读取对象","public.plants"),("输出 / 触发","plants_raw · 手动或定时")]):
    y=.48-.66*i
    box(k,(0,y-.075,.297),(3.03,.50,.023),pale_blue,sync,config,0)
    label(k,(-1.45,y+.025,.312),.17,slate,sync,config)
    label(v,(-1.45,y-.167,.313),.182,ink,sync,config)

def dataset_stack(title,name,x,accent,light,col):
    q=node(title,name,x,.26,2.84,2.63,col,middle,accent)
    for i in range(5):
        h=.294+i*.046
        panel_block("Version or output sheet",(.013*i,-.52+.020*i,h),(2.36,1.0,.039),
                    light if i==4 else paper_white,col,q)
    for i,item in enumerate(("名称","类别","颜色")):
        u=-.98+.73*i
        label(item,(u,-.11,.518),.155,ink,col,q)
        for row in range(3):
            box("Example cell",(u+.20,-.35-row*.18,.52),(.46-.08*((row+i)%3),.026,.02),
                accent,col,q,0)
    return q
raw=dataset_stack("原始数据集","plants_raw",-.65,blue,pale_blue,sync)
clean=dataset_stack("清洗输出","plants_clean",2.55,violet,pale_violet,handoff)
for n in range(6):
    box("Upper rail terminal",(4.39+n*.18,1.08,.13),(.082,.34,.19),violet,handoff, middle,0)

history=node("运行记录 / 数据版本",None,.08,-1.83,6.58,1.34,investigation,middle,teal)
for i,(line,bg,fc) in enumerate([
    ("上次 · 已提交 · 100 行",mint,teal),
    ("本次 · 读到 60 行时失败",pale_orange,orange),
]):
    y=.05-i*.34
    box("Run status strip",(0,y,.30),(6.18,.29,.024),bg,investigation,history,0)
    label(line,(-2.96,y,.317),.20,fc,investigation,history)

def output_node(name,note,x,variant):
    p=node(name,note,x,.08,2.70,1.97,handoff,upper,violet)
    if variant=="object":
        for i in range(3):
            panel_block("Object package",(.95,-.47,.36+.085*i),(.41,.48,.06),
                        pale_violet,handoff,p)
        for i in range(3):
            box("Object property",(-.59,-.19-i*.17,.302),(.62,.030,.028),violet,handoff,p,0)
    else:
        for i,height in enumerate((.23,.36,.18,.46,.33)):
            box("Chart bar",(-.91+i*.18,-.62+height*.54,.311),(.105,height,.04),
                violet if variant=="category" else blue,handoff,p,0)
        path("Chart axis",[[(-.81,-.65,.32),(1.04,-.65,.32)]],edges,handoff,p,width=.007)
    return p

one=output_node("分析项目","按类别统计",-3.25,"category")
two=output_node("统计项目","按颜色统计",0.0,"color")
three=output_node("本体供数","生产工单",3.24,"object")

# Source seams, two official roles, and the version diagnostic are independently editable.
source_trace=[(-4.86,-3.56,.73),(-4.86,-3.78,.469),(-4.86,-4.22,.469),
              (-5.11,-4.47,.469),(-5.52,-4.47,.469)]
source_jump=[(-5.52,-4.47,.469),(-5.68,-4.31,.54),(-5.76,-3.91,.85),
             (-5.76,-3.54,1.59),(-5.76,-3.08,2.37),(-5.73,-2.73,2.628)]
sync_trace=[(-5.73,-2.73,2.628),(-5.73,-1.01,2.628),(-5.73,-.59,2.628),
            (-5.60,-.38,2.91),(-5.48,-.34,2.98)]
clean_trace=[(3.62,.84,2.92),(4.03,.84,2.628),(4.89,.84,2.628),
             (5.12,.62,2.628),(5.58,.62,2.628)]
project_jump=[(5.58,.62,2.628),(5.70,.68,2.78),(5.74,.85,3.23),
              (5.59,1.01,3.85),(5.32,1.14,4.52),(5.18,1.31,4.87)]
project_trace=[(5.18,1.31,4.87),(4.96,1.56,4.87),(4.65,1.62,4.87),
               (.22,1.62,4.87),(.22,1.92,5.03)]
sync_rise=source_trace+source_jump[1:]+sync_trace[1:]
reference_rise=clean_trace+project_jump[1:]+project_trace[1:]
port_lines = [
    ("Private network alternative",[(-3.30,-2.20,.95),(-2.10,-2.20,.95),(-2.10,-2.34,.95)],slate,source,True),
    ("Sync | read to raw",[(-2.64,.84,2.91),(-2.41,.84,2.91)],blue,sync,True),
    ("Transform | raw to clean",[(.43,.84,2.91),(.78,.84,2.91)],ink,handoff,False),
    ("Project Reference | other project",[(.22,1.62,4.87),(-3.03,1.62,4.87),(-3.03,1.92,5.03)],violet,handoff,True),
    ("Ontology datasets",[(4.65,1.62,4.87),(3.46,1.62,4.87),(3.46,1.92,5.03)],slate,handoff,False),
    ("Match committed raw version",[(-1.0,-.47,2.94),(-1.0,-.57,2.94)],teal,investigation,False),
    ("Failed task history",[(-4.30,-.45,2.93),(-4.30,-1.29,2.93),(-3.56,-1.29,2.93)],orange,investigation,True),
]
for name,points,color,col,dashed in port_lines:
    _,ob=diagram_rail(name,points,color,col,dashed)
    reveal(ob,1)

panel_stamp("批同步",(-5.43,-2.03),middle,blue)
panel_stamp("项目引用",(4.02,-1.00),middle,violet)
panel_stamp("外部数据与可选接法",(-5.75,2.57),bottom,slate)
panel_stamp("已授权的下游",(-4.70,1.33),upper,violet)
lift(config,[(1,0),(67,0),(84,.19),(109,.19),(130,0)])
lift(raw,[(1,0),(109,0),(123,.25),(141,0)])
lift(clean,[(1,0),(132,0),(147,.15),(180,.15),(190,0)])
lift(one,[(1,0),(157,0),(166,.13),(183,0)])
lift(two,[(1,0),(168,0),(177,.13),(189,0)])
lift(history,[(1,0),(214,0),(229,.25),(260,.25),(271,0)])

# Engineering detail follows the same topology as the wide and sectional shots.
signal_blue = flat_material("Cobalt signal seam", rgb("437BFA"))
signal_violet = flat_material("Lilac signal seam", rgb("9766EA"))
gray_fill = flat_material("Screen substrate", rgb("E9EDF5"))
silver = mat("Machined chassis accents","CCD4E2",.22,.42)
soft_edge = flat_material("Peripheral technical ink",rgb("808CA3"))
charcoal = mat("Electronics fascia","2C364B",.15,.46)

def ring(name, x,y,z, radius, material, col, parent, width=.008, start=0, end=tau):
    points = [(x+radius*cos(start+(end-start)*i/40),
               y+radius*sin(start+(end-start)*i/40),z) for i in range(41)]
    return path(name,[points],material,col,parent,width=width)

def vents(name, x,y,z,n, dx, depth, col,parent):
    return boxes(name,[((x+i*dx,y,z),(.033,depth,.017)) for i in range(n)],
                 edges,col,parent,0)

def icon(kind,x,y,z, size, material, col, parent):
    outlines = {
        "ERP":[[(-1,-.7),(-1,.6),(-.30,.6),(-.30,-.7),(1,-.7),(1,.13),(-.3,.13)],
               [(-.8,.84),(-.8,1),(-.55,1),(-.55,.61)],[(.22,-.7),(.22,-.21),(.61,-.21),(.61,-.7)]],
        "时序库":[[(-1,-.7),(-1,.82)], [(-1,-.7),(1,-.7)],
                 [(-.87,-.45),(-.53,-.17),(-.24,-.28),(.04,.48),(.33,.21),(.61,.47),(.94,.26)]],
        "Excel":[[(-.93,-.74),(-.93,.74),(.93,.74),(.93,-.74),(-.93,-.74)],
                 [(-.93,.28),(.93,.28)], [(-.30,-.74),(-.30,.74)],[(.30,-.74),(.30,.74)],
                 [(-.93,-.22),(.93,-.22)]],
        "Kafka":[[(-1,.56),(0,0),(1,.63)],[(-1,-.62),(0,0),(1,-.62)]],
        "BigQuery":[[(-.92,-.66),(-.92,.67),(.50,.67),(.50,-.12)],
                    [(-.92,-.66),(.15,-.66)], [(-.92,.20),(.5,.20)], [(-.28,.20),(-.28,-.66)],
                    [(.62,-.27),(1,-.68)]],
        "Postgres":[[(-.76,-.49),(-.76,.53),(.76,.53),(.76,-.49),(-.76,-.49)],
                    [(-.76,.23),(.76,.23)],[(-.76,-.17),(.76,-.17)]],
    }
    lines=[[(x+u*size,y+v*size,z) for u,v in stroke] for stroke in outlines[kind]]
    path("Source symbol | "+kind,lines,material,col,parent,width=.012)
    if kind=="Kafka":
        for u,v in ((-1,.56),(-1,-.62),(0,0),(1,.63),(1,-.62)):
            ring("Event endpoint",x+u*size,y+v*size,z,.040,material,col,parent)
    if kind=="BigQuery":
        ring("Warehouse query glyph",x+.42*size,y-.04*size,z,size*.39,material,col,parent)

# Recessed slots, cooling slats, and a readable hardware status on the source rack.
for y in (-.45,-.23,-.01):
    vents("PostgreSQL rack cooling", -1.23,y,.86,11,.089,.10,source,postgres)
for x,y in ((-1.43,-.92),(1.42,-.92),(-1.43,.87),(1.42,.87)):
    ring("Rack mounting ferrule",x,y,.298,.042,soft_edge,source,postgres)
label("JDBC  /  SOURCE",(.38,-.38,.304),.116,slate,source,postgres)
path("Local rack wiring",[[(-.03,.01,.30),(.83,.01,.30),(.83,-.79,.30),(1.58,-.79,.30)]],
     signal_blue,source,postgres,width=.010)
panel_block("Private proxy enclosure",(-.39,-.27,.39),(1.20,.45,.17),silver,source,proxy)
vents("Proxy intake",-.84,-.27,.485,12,.082,.30,source,proxy)
for px in (.48,.76,1.04):
    panel_block("Proxy physical socket",(px,-.38,.351),(.19,.19,.10),charcoal,source,proxy)
    box("Proxy socket contact",(px,-.38,.409),(.082,.10,.021),signal_blue,source,proxy,0)
for parent,col,kind,c in ((events,options,"时序库",signal_blue),(warehouse,options,"BigQuery",signal_violet)):
    panel_block("I/O daughterboard",(.62,-.26,.335),(.60,.45,.086),silver,col,parent)
    icon(kind,.62,-.26,.385,.18,c,col,parent)
    path("I/O board fine trace",[[(-.75,-.50,.303),(-.07,-.50,.303),
                                  (-.07,-.33,.303),(.24,-.33,.303)]],c,col,parent,width=.010)

# Labelled sockets wrap the front edge and both sides of the source plane.
perimeter = root("Source perimeter | sockets and branch conduits",source)
def connector(name, kind, xy, color):
    x,y=xy
    p=root(name,source,(x,y,.12))
    p.parent=perimeter
    panel_block("Perimeter connector body",(0,0,.20),(.99,.89,.44),white,source,p)
    panel_block("Coded connector crown",(0,0,.435),(.984,.883,.045),color,source,p)
    icon(kind,0,.09,.469,.19,edges,source,p)
    panel_block("Connector front nameplate",(0,-.455,.229),(.77,.026,.23),paper_white,source,p)
    ob=label(name,(0,-.474,.229),.112,ink,source,p,align="CENTER")
    ob.rotation_euler.x=pi/2
    for xx in (-.32,.32):
        ring("Connector fastener",xx,-.29,.47,.032,edges,source,p)
    return p

sources_display=[("PostgreSQL","Postgres",pale_blue),("SAP / ERP","ERP",pale_violet),
                 ("时序库","时序库",pale_blue),("Excel","Excel",pale_blue),
                 ("Kafka","Kafka",pale_violet),("BigQuery","BigQuery",pale_blue)]
for i,(name,kind,color) in enumerate(sources_display):
    x=-5.04+i*1.78
    p=connector(name,kind,(x,-5.43-(i%2)*.26),color)
    panel_block("Recessed identification band",(0,-.24,.471),(.72,.177,.021),
                paper_white,source,p)
    label(name,(0,-.24,.486),.102,ink,source,p,align="CENTER")
    path("Short source matrix traces",[[(x,-5.02-(i%2)*.26,.244),(x,-4.73,.244),
                                       (x+.22,-4.57,.244),(x+.22,-4.37,.244)]],
         signal_violet if color==pale_violet else signal_blue,source,perimeter,width=.014)
for i,(name,kind,color) in enumerate((("业务库","Postgres",pale_blue),("业务系统","ERP",pale_violet),
                                     ("消息队列","Kafka",pale_violet),("云数仓","BigQuery",pale_blue))):
    side=-1 if i<2 else 1
    x=side*(7.75 if i%2==0 else 8.45)
    y=-4.0+1.82*(i%2)
    connector(name,kind,(x,y),color)
    path("Outboard signal stub",[[(x-side*.51,y,.265),(x-side*.89,y,.265),
                                  (x-side*.89,y+.30,.265),(x-side*1.56,y+.30,.265)]],
         soft_edge,source,perimeter,width=.012)
for i in range(4):
    side= -1 if i%2==0 else 1
    y=-3.4+1.15*(i//2)
    path("Peripheral grounding rails",[[(side*6.75,y-.28,-.101),(side*8.75,y-.28,-.101),
                                       (side*9.04,y-.60,-.101),(side*10.55,y-.60,-.101)]],
         soft_edge,source,perimeter,width=.010)

# Raised schema headers, hairline grids, transaction tabs and configured keys.
for obj, col, accent, tone in ((raw,sync,blue,signal_blue),(clean,handoff,violet,signal_violet)):
    boxes("Schema chip sockets",[ ((.75+i*.14,.64,.298),(.053,.134,.024)) for i in range(7)],
          accent,col,obj,0)
    label("schema",(.64,.88,.329),.098,slate,col,obj)
    for i in range(4):
        x=-1.08+i*.72
        path("Fine column ruling",[[(x,-.96,.525),(x,-.20,.525)]],soft_edge,col,obj,width=.004)
    for i in range(3):
        y=-.25-i*.18
        path("Fine row ruling",[[(-1.08,y,.525),(1.10,y,.525)]],soft_edge,col,obj,width=.004)
    for i in range(4):
        panel_block("Version tab",(1.17,-.72+.17*i,.461-i*.031),(.16,.098,.023),tone,col,obj)
    path("Dataset foot solder points",[[(-1.43,.39,.19),(-1.31,.39,.29),(-1.05,.39,.294)]],
         tone,col,obj,width=.013)
for i in range(3):
    y=.41-.66*i
    panel_block("Configuration key",(1.19,y,.347),(.28,.28,.064),gray_fill,sync,config)
    box("Configuration key LED",(1.19,y,.39),(.14,.065,.016),signal_blue,sync,config,0)
    for dy in (-.10,.10):
        path("Config print rule",[[(.69,y+dy,.315),(1.01,y+dy,.315)]],soft_edge,sync,config,width=.004)
vents("Sync panel heat sink",.25,.85,.304,13,.083,.14,sync,config)

def auxiliary(title,x,y,w,kind,col,parent,c):
    p=node(title,None,x,y,w,.88,col,parent,c)
    panel_block("Subsystem socket",(-w*.25,-.16,.32),(.46,.20,.07),silver,col,p)
    icon(kind,-w*.25,-.16,.369,.071,edges,col,p)
    for i in range(4):
        box("Monitored check indicator",(-w*.05+i*.16,-.18,.31),(.088,.12,.035),c,col,p,0)
    return p

audit = auxiliary("结构校验",-.72,2.33,2.52,"Excel",investigation,middle,teal)
fresh = auxiliary("数据新鲜度",2.09,2.33,2.63,"时序库",investigation,middle,teal)
schedule = auxiliary("运行计划",-3.79,2.33,2.77,"ERP",sync,middle,blue)
for px, col, material in ((-4.14,sync,signal_blue),(-1.06,investigation,teal),(1.75,investigation,teal)):
    path("Inspection bus tap",[[(px,1.62,.02),(px,1.81,.02),(px+.30,1.81,.02),(px+.30,1.92,.02)]],
         material,col,middle,width=.014)
for i in range(2):
    path("Inspection backbone",[ [(-5.29,1.83+i*.10,.018),(4.65,1.83+i*.10,.018)]],
         soft_edge,investigation,middle,width=.006)

# Raised surface instruments and trace density distinguish the consumer projects.
def faceted_drum(name,x,y,z,r,h,mat,col,parent,n=8):
    points=[(x+r*cos(tau*i/n),y+r*sin(tau*i/n),z+j*h) for j in range(2) for i in range(n)]
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    me=bpy.data.meshes.new(name)
    me.from_pydata(points,[],faces)
    me.materials.append(mat)
    ob=link(bpy.data.objects.new(name,me),col,parent=parent)
    ring(name+" foot",x,y,z+.004,r,edges,col,parent,width=.009)
    return ob

def console(parent,near_x,mode):
    col=handoff
    panel_block("Front instrument bezel",(near_x,-.27,.345),(.90,.65,.111),silver,col,parent)
    panel_block("White chart field",(near_x,-.27,.408),(.822,.566,.043),paper_white,col,parent)
    if mode=="line":
        for y in (-.42,-.28,-.14):
            path("Screen graph ruling",[[(near_x-.34,y,.433),(near_x+.34,y,.433)]],
                 soft_edge,col,parent,width=.004)
        path("Category trend", [[(near_x+u,-.25+v,.44) for u,v in
                                  ((-.33,-.12),(-.21,-.08),(-.13,.05),(-.02,-.034),(.066,.10),(.18,.05),(.33,.16))]],
             signal_violet,col,parent,width=.012)
    else:
        ring("Mix breakdown ring",near_x,-.25,.437,.16,edges,col,parent,width=.010)
        ring("Mix breakdown active slice",near_x,-.25,.439,.16,signal_violet,col,parent,width=.026,start=.52,end=3.63)
        ring("Mix breakdown hub",near_x,-.25,.436,.083,soft_edge,col,parent,width=.007)
    vents("Project instrument control marks",near_x-.27,-.51,.438,9,.062,.020,col,parent)

console(one,.68,"line")
console(two,.68,"ring")
for p in (one,two):
    for i in range(4):
        x=-.99+.25*i
        panel_block("Project source input pad",(x,-.78,.322),(.17,.12,.049),pale_violet,handoff,p)
        path("Project fan-in trace",[[(x,-.73,.307),(x,-.62,.307),(x+.06,-.56,.307)]],
             signal_violet,handoff,p,width=.010)
for i,(x,y) in enumerate(((-.75,-.46),(-.17,-.25),(.42,-.48),(.86,-.14))):
    faceted_drum("Object type node",x,y,.32,.108,.12,pale_violet if i!=1 else violet,handoff,three)
path("Work order object links", [[(-.75,-.46,.362),(-.17,-.25,.362),(.42,-.48,.362),(.86,-.14,.362)],
                                 [(-.17,-.25,.362),(.86,-.14,.362)]],signal_violet,handoff,three,width=.014)

# The work-order object reads as an entity with its own physical silhouette.
ox,oy,oz,r=.15,-.38,.67,.33
v=[(ox,oy,oz+r*1.12),(ox,oy,oz-r)]
v.extend((ox+r*cos(i*tau/5),oy+r*sin(i*tau/5),oz) for i in range(5))
triangles=[(tip,2+i,2+(i+1)%5) for i in range(5) for tip in (0,1)]
mesh=bpy.data.meshes.new("Work order entity facets")
mesh.from_pydata(v,[],triangles)
for color in (pale_violet,signal_violet,violet):
    mesh.materials.append(color)
for i,polygon in enumerate(mesh.polygons):
    polygon.material_index=(i+i//2)%3
link(bpy.data.objects.new("Production work order · object",mesh),handoff,parent=three)
lines={tuple(sorted((a,b))) for face in triangles for a,b in zip(face,face[1:]+face[:1])}
path("Object type facets",[[v[a],v[b]] for a,b in sorted(lines)],edges,handoff,three,width=.008)
ring("Object device landing",ox,oy,.303,.39,signal_violet,handoff,three,width=.01)

panel_block("Transform processor",(.63,.25,.17),(.25,.62,.26),silver,handoff,middle)
for y in (.03,.15,.28,.41):
    box("Transform processor lane",(.63,y,.313),(.175,.067,.024),
        signal_violet,handoff,middle,0)
for i,(title,kind) in enumerate((("类别汇总","Excel"),("颜色分布","时序库"),("工单关系","ERP"))):
    p=auxiliary(title,-3.24+i*3.24,1.61,2.70,kind,handoff,upper,violet)
    path("Consumer project rear bus",[[(-.70,-.47,.10),(-.70,-.61,.10),
                                      (-.24,-.61,.10),(-.24,-.85,.10)]],
         signal_violet,handoff,p,width=.013)

# Functional front row rather than repeated blank housings.
for i,(name,mode) in enumerate((("聚合输出","bars"),("颜色分布","matrix"),("对象映射","tree"))):
    x=-3.24+i*3.24
    p=root("Project instrument | "+name,handoff,(x,-1.58,0))
    p.parent=upper
    panel_block("Instrument cantilever",(-.65,.0,.17),(.20,.44,.31),charcoal,handoff,p)
    panel_block("Instrument cantilever",(.65,.0,.17),(.20,.44,.31),charcoal,handoff,p)
    panel_block("Low profile inspection slab",(0,0,.365),(2.18,.81,.135),gray_fill,handoff,p)
    panel_block("Inset face",(0,0,.445),(2.10,.747,.027),paper_white,handoff,p)
    label(name,(-.91,.242,.468),.157,ink,handoff,p)
    path("Instrument face divider",[[(.27,-.27,.47),(.27,.28,.47)]],soft_edge,handoff,p,width=.005)
    path("Instrument data rows",[[(-.92,.065-v*.127,.47),(.08-.1*(v%2),.065-v*.127,.47)]
         for v in range(3)],edges,handoff,p,width=.005)
    if mode=="bars":
        for k,h in enumerate((.13,.21,.17,.31,.25)):
            box("Micro bar",(.42+k*.106,-.24+h/2,.474),(.062,h,.013),
                signal_violet,handoff,p,0)
    elif mode=="matrix":
        for row in range(3):
            for col in range(4):
                box("Color bin",(.40+.133*col,-.22+.128*row,.474),(.072,.068,.013),
                    signal_violet if (row+col)%3 else blue,handoff,p,0)
    else:
        path("Mapping mini graph",[[(.45,-.20,.472),(.67,-.20,.472),(.67,.17,.472)],
                                    [(.67,-.11,.472),(.93,-.11,.472)],
                                    [(.67,.11,.472),(.92,.11,.472)]],signal_violet,handoff,p,width=.013)
    path("Instrument feeds its project",[[(-.64,.45,.025),(-.64,.57,.025),(-.90,.57,.025),(-.90,.68,.025)]],
         signal_violet,handoff,p,width=.013)

for i,(title,x,color) in enumerate((("整批提交",-4.11,blue),("已提交版本",-.53,teal),("下游交付",3.23,violet))):
    trace=[(x-.82,-2.64,.024),(x-.52,-2.64,.024),(x-.32,-2.91,.024),
           (x+.16,-2.91,.024),(x+.38,-2.66,.024),(x+.80,-2.66,.024)]
    path("Data plane forward conductor",[trace],color,stage,middle,width=.010)
    for u,v,z in (trace[1],trace[-2]):
        ring("Printed conductor terminal",u,v,z,.060,color,stage,middle,width=.012)
    label(title,(x,-3.15,.027),.137,slate,stage,middle,align="CENTER")

# Long-layer outlines get a second thin section mark and a connected landing.
for p,width,depth in ((bottom,13.6,7.00),(middle,11.95,6.64),(upper,10.05,4.84)):
    for y in (-depth/2+.30, depth/2-.30):
        pts=[(-width/2+.25,y,.011),(-width/2+.58,y,.011),(-width/2+.70,y+.11,.011),
             (width/2-.67,y+.11,.011),(width/2-.49,y,.011),(width/2-.25,y,.011)]
        path("Deck conductor outline",[pts],soft_edge,stage,p,width=.007)
for x,y,z,w in ((-5.43,-.34,2.99,.12),(3.63,.84,2.93,.11),(4.65,1.62,5.03,.12)):
    ring("Explicit route landing ring",x,y,z,w,signal_blue if x<0 else signal_violet,stage,None,width=.013)

# Depth cues: raised instruments, visible underside systems and anchored cable drops.
raised_middle=root("Midlayer vertical hardware",sync)
raised_middle.parent=middle
lift(raised_middle,[(1,0),(83,0),(94,-.77),(141,-.77),(157,0),(288,0)])
raised_upper=root("Top-layer raised instruments",handoff)
raised_upper.parent=upper
cables=root("Interlayer sockets and flat traces",stage)
cobalt_glass=mat("Cobalt illuminated cable","407EF8",.08,.31,.56)
lilac_glass=mat("Lilac illuminated cable","986BF5",.08,.31,.48)
wire_jacket=mat("Cable socket enamel","DCE3F0",.24,.35)
trace_blue=mat("Satin blue conductor","567AB6",.09,.61,.09)
trace_violet=mat("Satin violet conductor","8566B0",.09,.61,.09)
light_panel=flat_material("Backlit instrument paper",rgb("F8FAFE"))

def bent_polyline(vertices, bend):
    verts=[Vector(p) for p in vertices]
    result=[verts[0]]
    for a,b,c in zip(verts,verts[1:],verts[2:]):
        radius=min(bend,(b-a).length*.44,(c-b).length*.44)
        enter=b+(a-b).normalized()*radius
        leave=b+(c-b).normalized()*radius
        for i in range(9):
            t=i/8
            result.append((1-t)**2*enter+2*(1-t)*t*b+t*t*leave)
    return [*result,verts[-1]]

def trace_segment(name, points, color):
    path(name+" | printed trace", [bent_polyline(points,.07)], color,stage,cables,width=.016)

def short_jump(name, points, color, foot_long):
    path(name+" | interlayer link", [bent_polyline(points,.16)], color,stage,cables,width=.026)
    for x,y,z in (points[0],points[-1]):
        dims=(.26,.19,.091) if foot_long=="x" else (.19,.26,.091)
        panel_block(name+" | keyed socket",(x,y,z+.027),dims,wire_jacket,stage,cables,outline=.008)
        box(name+" | narrow color key",(x,y,z+.077),(.094,.073,.010),color,stage,cables,0)

trace_segment("Sync | source engraving",source_trace,trace_blue)
trace_segment("Sync | route on middle deck",sync_trace,trace_blue)
trace_segment("Reference | output engraving",clean_trace,trace_violet)
trace_segment("Reference | route on upper deck",project_trace,trace_violet)
short_jump("Sync",source_jump,trace_blue,"x")
short_jump("Reference",project_jump,trace_violet,"y")
for name,center,dims in (
    ("Sync | socket landing",(-5.73,-2.379,2.596),(.25,.823,.039)),
    ("Reference | output socket landing",(5.29,.62,2.606),(.75,.26,.039)),
    ("Reference | upper socket landing",(5.05,1.31,4.846),(.35,.26,.033)),
):
    panel_block(name,center,dims,white,stage,cables,outline=.007)

# A small moving contact identifies each route only during its own camera move.
mark_motion("Sync contact along the deck",[Vector(p) for p in sync_rise],(20,62),trace_blue,sync)
mark_motion("Project reference contact",[Vector(p) for p in reference_rise],(163,185),trace_violet,handoff)
mark_motion("Trace the used dataset",[Vector(p) for p in reference_rise],(193,215),orange,
            investigation,reverse=True)

def front_text(value,x,y,z,size,col,parent,accent=ink):
    word=label(value,(x,y,z),size,accent,col,parent)
    word.rotation_euler.x=pi/2
    return word

def standing_screen(name,x,y,z,w,h,mode,accent):
    assembly=root(name,handoff,(x,y,z))
    assembly.parent=raised_upper
    for offset in (-w*.33,w*.33):
        panel_block("Screen foot",(offset,0,.10),(.24,.42,.20),silver,handoff,assembly)
        panel_block("Device stanchion",(offset,.05,.27),(.12,.16,.4),charcoal,handoff,assembly)
    face=root("Tilted screen panel",handoff,(0,.049,.39+h/2))
    face.parent=assembly
    face.rotation_euler.x=.95
    panel_block("Cast instrument back",(0,0,-.025),(w,h,.13),silver,handoff,face,outline=.014)
    panel_block("Front instrument face",(0,0,.048),(w-.075,h-.075,.045),light_panel,handoff,face)
    path("Screen header rule",[[(-w*.43,h*.18,.073),(w*.43,h*.18,.073)]],
         edges,handoff,face,width=.006)
    label(name,(-w*.42,h*.342,.074),.141,ink,handoff,face)
    if mode=="trend":
        for j in range(4):
            a=-h*.31+j*h*.115
            path("Instrument graph grid",[[(-w*.42,a,.076),(w*.19,a,.076)]],
                 soft_edge,handoff,face,width=.005)
        path("Category trend trace",[[(w*u,h*v,.079) for u,v in
             ((-.41,-.18),(-.32,-.08),(-.23,-.16),(-.15,.05),(-.06,-.03),(.02,.08),(.18,.14))]],
             accent,handoff,face,width=.016)
        for j in range(4):
            box("Screen summary rows",(w*.31,h*(.08-j*.11),.078),
                (w*.18-.02*(j%2),.027,.015),slate,handoff,face,0)
    else:
        for j,hh in enumerate((.16,.27,.38,.31,.48)):
            x=-w*.37+j*w*.146
            box("Vertical histogram bar",(x,-h*.33+hh*h/2,.079),(.073,hh*h,.011),
                accent if j%2 else blue,handoff,face,0)
        ring("Category donut",w*.29,-h*.08,.079,h*.139,accent,handoff,face,
             width=.017,start=.22,end=4.61)
        ring("Category donut remainder",w*.29,-h*.08,.079,h*.139,slate,handoff,face,
             width=.012,start=4.76,end=6.40)
    return assembly

# Foreground-facing panels overlap their plots and their smaller instrument slabs.
standing_screen("类别汇总",-3.48,.89,.17,1.79,.97,"trend",lilac_glass)
standing_screen("颜色分布",-.04,.75,.15,1.57,.86,"distribution",lilac_glass)
stack_stand=root("Object mapping pedestal",handoff,(3.16,.81,0))
stack_stand.parent=raised_upper
for i in range(3):
    panel_block("Object mapping precision plinth",(0,0,.435+i*.135),
                (1.48-i*.18,.96-i*.13,.105),silver if i%2 else paper_white,handoff,stack_stand)
for x,y in ((-.56,-.38),(.58,-.38),(-.56,.37),(.57,.37)):
    faceted_drum("Entity mapping linked nodes",x,y,.62,.09,.28,pale_violet,handoff,stack_stand)
    path("Entity mapping physical link",[[(x,y,.89),(x*.56,y*.50,1.09),(0,0,1.14)]],
         lilac_glass,handoff,stack_stand,width=.029)
faceted_drum("Central work-order entity",0,0,.28,.27,.46,lilac_glass,handoff,stack_stand,n=6)
front_text("工单对象",-.42,-.527,.47,.155,handoff,stack_stand)
gem=bpy.data.objects["Production work order · object"]
gem_outline=bpy.data.objects["Object type facets"]
for obj in (gem,gem_outline):
    obj.parent=stack_stand
    obj.location.z=.58
    obj.scale=(1.19,1.19,1.19)

# A pair of rack faces under the upper chassis show the path through the midlayer.
gateway=root("Raised source gateway",sync,(-4.30,-.91,.15))
gateway.parent=raised_middle
for i in range(3):
    z=.27+i*.275
    panel_block("Gateway cartridge",(0,0,z),(1.43,.79,.22),white,sync,gateway,outline=.013)
    panel_block("Recessed gateway face",(0,-.403,z),(1.35,.028,.153),charcoal,sync,gateway)
    for j in range(7):
        box("Gateway front sockets",(-.53+j*.143,-.429,z),(.062,.034,.062),
            silver if j%3 else cobalt_glass,sync,gateway,0)
    vents("Gateway heat-transfer fins",-.58,.05,z+.119,12,.098,.45,sync,gateway)
panel_block("Gateway front identification",(-.22,-.439,1.09),(1.22,.034,.233),
            paper_white,sync,gateway)
front_text("同步执行",-.71,-.465,1.09,.157,sync,gateway)

cassette=root("Version cassette bank",sync,(-.77,.24,0))
cassette.parent=raised_middle
panel_block("Version cassette base",(0,0,.33),(1.87,.82,.19),silver,sync,cassette)
for i in range(6):
    x=-.77+i*.31
    panel_block("Upright dataset cassette",(x,.07,.80),(.197,.65,.84+.05*(i%2)),
                white,sync,cassette,outline=.012)
    box("Cassette data spine",(x,-.266,.78),(.133,.018,.56),
        pale_blue if i!=5 else cobalt_glass,sync,cassette,0)
    for j in range(4):
        box("Cassette front marking",(x,-.279,.54+j*.095),(.093,.014,.030),
            slate if i!=5 else paper_white,sync,cassette,0)
    trim("Cassette indexed spine",(x,-.273,.80),(.177,.03,.77),sync,cassette,radius=.006)
front_text("原始表版本",-.67,-.433,.32,.146,sync,cassette)

transform_rack=root("Cleaning and transforms hardware",handoff,(3.36,-.24,0))
transform_rack.parent=raised_middle
panel_block("Transform mounting base",(0,0,.305),(1.72,1.28,.18),silver,handoff,transform_rack)
panel_block("Clean dataset processor",(0,.08,.78),(1.10,.71,.70),white,handoff,transform_rack,
            outline=.016)
vents("Processor fin ridges",-.47,.12,1.155,11,.093,.51,handoff,transform_rack)
panel_block("Processor front plate",(0,-.289,.72),(.92,.038,.305),charcoal,handoff,transform_rack)
front_text("清洗 / 转换",-.38,-.318,.75,.132,handoff,transform_rack,pale_violet)
for k in range(4):
    y=-.48+k*.25
    faceted_drum("Transform manifold mounts",.69,y,.41,.082,.13,violet,handoff,transform_rack)
    path("Transform manifold bends",[[(.68,y,.54),(.68,y,.73),(.68,y+.12,.91),(.48,y+.12,1.04)]],
         lilac_glass,handoff,transform_rack,width=.030)
for i in range(4):
    x=-.60+i*.235
    box("Output patch LED",(x,-.545,.41),(.105,.081,.057),lilac_glass,handoff,transform_rack,0)

# Remove the non-section tiers from the two orthographic inspection cuts.
def cutaway(objects, intervals):
    for ob in objects:
        for start,end in intervals:
            for frame,hidden in [(start-1,False),(start,True),(end,True),(end+1,False)]:
                ob.hide_render=hidden
                ob.hide_viewport=hidden
                ob.keyframe_insert("hide_render",frame=frame)
                ob.keyframe_insert("hide_viewport",frame=frame)

section_intervals = [(94,141),(226,260)]
cutaway(bottom.children_recursive + upper.children_recursive + perimeter.children_recursive,section_intervals)
cutaway(raised_middle.children_recursive,[(92,141),(226,260)])
cutaway(cables.children_recursive,[(80,158),(226,260)])
field_traces = [ob for ob in bpy.data.objects if ob.name.startswith((
    "Private network alternative", "Sync | source to worker",
    "Project Reference | ", "Ontology datasets", "Matrix edge connector",
    "Matrix terminal cap", "Floor extension", "Explicit route landing ring",
))]
cutaway(field_traces,[(80,159),(226,260)])
cutaway(history.children_recursive,[(94,141)])
cutaway([ob for ob in bpy.data.objects if ob.name.startswith((
    "Match committed raw version","Failed task history",
))],[(94,141)])

for name,xyz,power,size in [
    ("Key softbox",(-8,-8,14),2480,9),
    ("Side bounce",(10,-2,11),1180,8.5),
    ("Back rim",(3,9,12),1690,10),
]:
    data=bpy.data.lights.new(name,'AREA')
    data.energy=power
    data.shape='DISK'
    data.size=size
    if hasattr(data,"use_shadow_jitter"):
        data.use_shadow_jitter=False
    obj=link(bpy.data.objects.new(name,data),rigs,xyz)
    obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()

# Four sets of inserts share a fixed board; screen legends follow each camera.
def cam(name,cues,head,sub,perspective=False,compact=False):
    data=bpy.data.cameras.new(name)
    data.type='PERSP' if perspective else 'ORTHO'
    data.lens=58
    camera=link(bpy.data.objects.new(name,data),rigs)
    camera.rotation_mode="QUATERNION"
    last_orientation=None
    for frame,target,direction,scale in cues:
        direction=Vector(direction)
        camera.location=Vector(target)+direction
        # Derive screen-right from the plan azimuth through the near-vertical view.
        back=direction.normalized()
        right=Vector((-direction.y,direction.x,0)).normalized()
        up=back.cross(right)
        orientation=Matrix((right,up,back)).transposed().to_quaternion()
        if last_orientation:
            orientation.make_compatible(last_orientation)
        camera.rotation_quaternion=orientation
        last_orientation=orientation
        data.ortho_scale=scale
        if perspective:
            data.lens=data.sensor_width*Vector(direction).length/scale
            data.keyframe_insert("lens",frame=frame)
        camera.keyframe_insert("location",frame=frame)
        camera.keyframe_insert("rotation_quaternion",frame=frame)
        data.keyframe_insert("ortho_scale",frame=frame)
    marker=s.timeline_markers.new(name,frame=cues[0][0])
    marker.camera=camera
    # The camera overlays scale with the orthographic frame.
    overlay=root("Camera heading | "+head,rigs)
    overlay.parent=camera
    overlay.location=(0,0,-4)
    if perspective or compact:
        legend = box("Legend background",(-.340,.259,-.023),(.34,.065,.012),legend_paper,rigs,overlay,0)
        indicator = box("Diagram indicator",(.442,.254,-.023),(.126,.034,.012),legend_paper,rigs,overlay,0)
        plates=(legend,indicator)
    else:
        legend = box("Legend background",(0,.259,-.023),(1.02,.065,.012),legend_paper,rigs,overlay,0)
        plates=(legend,)
    if perspective:
        for axis in (0,1):
            driver=overlay.driver_add("scale",axis).driver
            variable=driver.variables.new()
            variable.name="focal_length"
            variable.type="SINGLE_PROP"
            variable.targets[0].id_type="CAMERA"
            variable.targets[0].id=data
            variable.targets[0].data_path="lens"
            driver.expression=str(4*data.sensor_width)+"/focal_length"
    else:
        for frame,_,_,scale in cues:
            overlay.scale=(scale,scale,1)
            overlay.keyframe_insert("scale",frame=frame)
    visibility = [(0,False),(cues[0][0],True),(cues[-1][0]+1,False)]
    for item in plates:
        for frame,visible in visibility:
            item.hide_render=not visible
            item.hide_viewport=not visible
            item.keyframe_insert("hide_render",frame=frame)
            item.keyframe_insert("hide_viewport",frame=frame)
    for ob in (label(head,(-.465,.263,0),.026,ink,rigs,overlay),
               label(sub,(-.463,.235,0),.012,slate,rigs,overlay),
               label("架构示意",(.465,.254,0),.011,slate,rigs,overlay,align="RIGHT")):
        for frame,visible in visibility:
            ob.hide_render=not visible
            ob.hide_viewport=not visible
            ob.keyframe_insert("hide_render",frame=frame)
            ob.keyframe_insert("hide_viewport",frame=frame)
    return camera

incoming_pose=((-2.13,-.54,2.91),(5.18,-10.20,10.20),13.55)
plan_in=((-1.98,.55,2.91),(.0001,-.01,70),11.78)
plan_out=((-1.34,.54,2.91),(.0001,-.01,70),11.51)
s.camera=cam("A  总图 · 顺蓝线进入",[
    (1,(.08,-.66,3.14),(9.8,-12.85,8.72),18.95),
    (20,(-.20,-.72,3.18),(8.45,-11.95,8.78),17.75),
    (43,(-1.26,-.76,2.86),(6.70,-10.94,9.4),15.44),
    (66,*incoming_pose),
],"Foundry 数据集成","数据源 → 同步配置 → 下游项目",perspective=True)
cam("B  同步 · 抬升至剖面",[
    (67,*incoming_pose),
    (78,(-2.22,-.16,2.90),(3.35,-6.45,14.2),13.04),
    (90,(-2.02,.46,2.91),(1.15,-2.40,25.1),12.14),
    (100,*plan_in),
],"第一条线 · 数据同步","源连接 → 同步任务 → 原始数据集",perspective=True)
cam("B2  同步 · 正投影细读",[
    (101,*plan_in),
    (110,*plan_in),
    (130,*plan_out),
],"第一条线 · 数据同步","源连接 → 同步任务 → 原始数据集",compact=True)
cam("C  项目引用 · 从清洗表转出",[
    (131,*plan_out),
    (140,(-.81,.62,3.0),(.45,-1.22,41),11.65),
    (153,(.58,1.20,3.51),(3.75,-6.75,15.1),12.28),
    (167,(1.53,1.42,3.98),(6.06,-8.92,9.2),12.85),
    (190,(1.78,1.61,4.24),(6.2,-8.8,7.39),12.17),
],"第二条线 · 项目引用","清洗输出 → 有权限的下游项目",perspective=True)
cam("D  故障回查与数据版本",[
    (191,(1.76,.15,3.43),(5.5,-15,21),14.0),
    (214,(.75,-.15,3.24),(4.5,-13,23),13.1),
    (243,(-.35,-.38,2.90),(.0001,-.01,26),11.65),
    (260,(-.27,-.48,2.90),(.0001,-.01,26),11.50),
],"沿血缘回查","看本次使用的版本，再查这版的任务")
cam("E  其他接法",[
    (261,(2.65,-2.56,.58),(5,-15,19),11.9),
    (288,(2.85,-2.45,.68),(4,-14,20),11.4),
],"流式与虚拟表","可按来源和下游需求选择接法")
s.timeline_markers.new("配置层 · 相邻层让开",frame=94)
s.timeline_markers.new("配置层 · 同位切换正投影",frame=101)
s.timeline_markers.new("运行记录 · 剖面进入",frame=226)
s.timeline_markers.new("运行记录 · 正俯视",frame=243)

# Pack geometry for the lettering so the delivered blend does not depend on a font.
for ob in list(bpy.data.objects):
    if ob.type=='FONT':
        was_hidden=ob.hide_viewport
        ob.hide_viewport=False
        bpy.context.view_layer.update()
        bpy.ops.object.select_all(action='DESELECT')
        ob.select_set(True)
        bpy.context.view_layer.objects.active=ob
        bpy.ops.object.convert(target='MESH')
        ob.hide_viewport=was_hidden
s.frame_set(28)
s.render.filepath='//render/data-'
bpy.ops.object.select_all(action='DESELECT')
bpy.context.preferences.filepaths.save_version=0
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=="VIEW_3D":
            area.spaces.active.region_3d.view_perspective="CAMERA"
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"Foundry-数据集成-贴板走线版.blend"))
