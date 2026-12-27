"""Build a square Ontology matrix, physical separation and a continuous camera move."""
import json
from math import pi
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


ROOT = Path(__file__).resolve().parent
END = 216
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def material(name, color, metallic=0, roughness=.38, emission=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    shader = next(node for node in m.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    if emission:
        shader.inputs["Emission Color"].default_value = (*color, 1)
        shader.inputs["Emission Strength"].default_value = emission
    return m


def attach(obj, parent, at):
    obj.parent = parent
    obj.location = at
    return obj


def new(name, data, parent=None, at=(0, 0, 0)):
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    return attach(obj, parent, at)


def bevel(obj, width):
    if width:
        edge = obj.modifiers.new("Machined edges", "BEVEL")
        edge.width = width
        edge.segments = 3
        obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    return obj


def boxes(name, items, mat, parent=None, edge=0):
    vertices, faces = [], []
    for (x, y, z), (w, d, h) in items:
        index = len(vertices)
        vertices += [(x-w/2,y-d/2,z-h/2),(x+w/2,y-d/2,z-h/2),(x+w/2,y+d/2,z-h/2),(x-w/2,y+d/2,z-h/2),
                     (x-w/2,y-d/2,z+h/2),(x+w/2,y-d/2,z+h/2),(x+w/2,y+d/2,z+h/2),(x-w/2,y+d/2,z+h/2)]
        faces += [tuple(index+i for i in face) for face in
                  ((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    mesh.materials.append(mat)
    return bevel(new(name, mesh, parent), edge)


def box(name, at, dimensions, mat, parent=None, edge=.045):
    return boxes(name, [(at, dimensions)], mat, parent, edge)


def disc(name, at, radius, depth, mat, parent, edge=.020):
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=radius, depth=depth)
    obj = attach(bpy.context.object, parent, at)
    obj.name = name
    obj.data.materials.append(mat)
    return bevel(obj, edge)


def paths(name, lines, mat, parent=None, radius=.023):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = 1
    curve.materials.append(mat)
    for points in lines:
        line = curve.splines.new("POLY")
        line.points.add(len(points)-1)
        for vertex, co in zip(line.points, points):
            vertex.co = (*co, 1)
    return new(name, curve, parent)


def inscription(name, body, at, size, mat, parent, front=False):
    data = bpy.data.curves.new(name, "FONT")
    data.body = body
    data.size = size
    data.align_x = "CENTER"
    data.align_y = "CENTER"
    data.materials.append(mat)
    obj = new(name, data, parent, at)
    if front:
        obj.rotation_euler.x = pi/2
    return obj


def translate(obj, keys):
    for frame, pos in keys:
        obj.location = pos
        obj.keyframe_insert("location", frame=frame)


def animate_scale(obj, keys):
    for frame, size in keys:
        obj.scale = (size,)*3
        obj.keyframe_insert("scale", frame=frame)


def plate(name, width, depth, thickness, mat, parent):
    box(name, (0,0,0), (width,depth,thickness), mat, parent, .075)
    box("Seam", (0,0,-thickness/2-.035), (width-.08,depth-.08,.07), steel, parent, .031)


def channel(points, z):
    return [(x,y,z) for x,y in points]


pearl = material("Warm ceramic", (.84,.87,.90), .07, .31)
white = material("Ice white enamel", (.94,.96,.99), .07, .28)
jacket = material("Finely blasted aluminium", (.47,.55,.67), .62, .31)
steel = material("Graphite insert", (.085,.125,.21), .43, .29)
blue = material("Cobalt routes", (.055,.20,.82), .37, .28, .28)
cyan = material("Read and application path", (.075,.44,.91), .18, .27, .8)
purple = material("Logic and automation", (.29,.16,.72), .26, .28, .37)
mesh_blue = material("Network matrix", (.16,.24,.43), .50, .41)
gold = material("Policy connection", (.60,.31,.062), .52, .38)
ink = material("Physical engraving", (.027,.043,.077), .11, .39)
pulse = material("Active object route", (.025,.20,.96), .12, .28, 1.35)

# The floor connections have terminals and explicit turns into the square assembly.
floor = box("Cyclorama", (0,0,-.11), (180,180,.15), material("Cool paper",(.80,.84,.91),0,.85), edge=0)
floor_routes = []
terminals = []
for sign in (-1,1):
    for i in range(4):
        y = -5.8+i*3.5
        x = sign*(8.4+(i%2)*1.26)
        floor_routes.append([(x,y,-.01),(sign*7.15,y,-.01),(sign*7.15,y+.7,-.01),(sign*4.6,y+.7,-.01)])
        terminals.append(((x,y,.09),(.47,.47,.21)))
        x = -5.4+i*3.2
        y = sign*(7.6+(i%2)*.92)
        floor_routes.append([(x,y,-.01),(x,sign*6.7,-.01),(x+.72,sign*6.7,-.01),(x+.72,sign*4.1,-.01)])
        terminals.append(((x,y,.09),(.43,.43,.20)))
paths("External data route traces", floor_routes, jacket, radius=.018)
boxes("External system terminals", terminals, pearl, edge=.038)

chassis = new("01 / Service chassis", None, at=(0,0,.44))
plate("Square lower chassis",10.95,10.35,.58,pearl,chassis)
box("Service bay liner",(0,0,.308),(10.58,10.0,.08),steel,chassis,.032)
inscription("Runtime base caption","PLATFORM SERVICES",(0,-5.183,.02),.23,ink,chassis,True)
for x in (-4.8,4.8):
    for y in (-4.4,4.4):
        disc("Isolation mount",(x,y,-.31),.36,.22,steel,chassis)


def service_tray(name, origin, offset, start, accent, mode, rotation=0):
    tray = new(name, None)
    tray.rotation_euler.z = rotation
    translate(tray, [(1,origin),(start,origin),
                     (start+13,tuple(a+b*.73 for a,b in zip(origin,offset))),
                     (start+30,tuple(a+b for a,b in zip(origin,offset)))])
    box("Service carrier",(0,0,0),(4.72,2.0,.25),white,tray,.067)
    box("Full-width connector lip",(0,.91,-.065),(4.57,.24,.135),steel,tray,.033)
    for idx in range(4):
        x=-1.65+idx*1.10
        box("Keyed socket",(x,.58,.18),(.82,.95,.155),jacket,tray,.035)
        if mode == "data":
            for layer in range(3):
                disc("Storage stack",(x,.42,.35+layer*.13),.325,.104,accent if layer==1 else white,tray)
        elif mode == "logic":
            box("Logic tile",(x,.41,.38),(.63,.68,.21),accent,tray)
            boxes("Exposed logic pins", [((x+side*.34,.17+j*.157,.445),(.15,.044,.037))
                   for side in (-1,1) for j in range(4)], jacket,tray,.008)
        else:
            for j in range(3):
                box("Workflow step",(x-.26+j*.25,.44,.32),(.19,.54,.166),accent if j==1 else white,tray,.026)
    insulation=[((v*.107-1.99,-.29,.15),(.061,.26,.052)) for v in range(38)]
    boxes("Rack connector contacts",insulation,gold,tray,.006)
    inscription("Service name",name,(0,-1.008,.022),.216,ink,tray,True)
    return tray


data=service_tray("DATA SERVICES",(-2.55,-4.10,.775),(-.43,-1.62,.16),10,blue,"data")
logic=service_tray("LOGIC SERVICES",(2.52,-4.10,.775),(.30,-1.51,.16),17,purple,"logic")
flow=service_tray("WORKFLOW SERVICES",(4.30,.48,.775),(1.73,.12,.16),23,blue,"flow",pi/2)

policy=new("02 / Security and governance matrix",None)
translate(policy,[(1,(0,0,1.20)),(24,(0,0,1.20)),(47,(.23,-.22,1.68)),
                  (66,(.84,-.85,2.13)),(74,(.78,-.76,2.18))])
plate("Governance matrix deck",11.1,10.1,.28,pearl,policy)
box("Security perimeter etching",(0,0,.153),(10.77,9.81,.029),white,policy,.03)
inscription("Policy edge title","SECURITY  /  GOVERNANCE",(0,-5.057,.025),.221,ink,policy,True)
matrix_x=[i*.823 for i in range(-6,7)]
matrix_y=[i*.820 for i in range(-5,6)]
paths("Parallel matrix conductors",
      [[(x,-4.34,.159),(x,4.34,.159)] for x in matrix_x]+[ [(-5.14,y,.159),(5.14,y,.159)] for y in matrix_y],mesh_blue,policy,.012)
for parity,mat in enumerate((jacket,gold)):
    boxes("Policy crossing contact grid", [((x,y,.197),(.155,.155,.100))
          for i,x in enumerate(matrix_x) for j,y in enumerate(matrix_y) if (i+j)%2==parity],mat,policy,.022)
matrix_paths=[]
for index in (-5,-3,3,5):
    x=index*.823
    matrix_paths.append([(x,-5.03,.165),(x,-3.28,.165),(x*.80,-3.28,.165),(x*.80,-2.34,.165)])
paths("Highlighted matrix feed paths",matrix_paths,blue,policy,.026)

board=new("03 / Ontology object network",None)
translate(board,[(1,(0,0,1.63)),(35,(0,0,1.63)),(58,(0,0,2.55)),(89,(0,0,3.73)),(110,(0,0,3.73))])
plate("Square Ontology substrate",10.92,9.87,.35,white,board)
inscription("Ontology fascia","ONTOLOGY  /  OBJECTS + ACTIONS",(0,-4.941,.027),.227,ink,board,True)
trench=[ [(-5.20,-4.50,.190),(5.20,-4.50,.190),(5.20,4.50,.190),(-5.20,4.50,.190),(-5.20,-4.50,.190)] ]
paths("Boundary of object network",trench,mesh_blue,board,.017)
nodes={
    "work_order": (-3.8,-2.7,"WORK ORDER","records"),
    "material": (-1.58,-3.35,"MATERIAL","material"),
    "inventory": (1.27,-3.49,"INVENTORY","inventory"),
    "warehouse": (3.63,-2.75,"WAREHOUSE","warehouse"),
    "supplier": (-4.0,.12,"SUPPLIER","warehouse"),
    "machine": (-2.55,1.67,"EQUIPMENT","machine"),
    "plant": (0,.13,"PLANT","plant"),
    "shipment": (2.9,.43,"SHIPMENT","truck"),
    "transfer": (4.28,1.93,"TRANSFER","action"),
    "purchase": (-3.70,3.46,"PURCHASE","records"),
    "schedule": (-1.31,3.47,"SCHEDULE","records"),
    "quality": (1.05,3.52,"QUALITY","machine"),
    "route": (3.39,3.56,"ROUTE","truck"),
}
pod_roots={}
labels={}
pod_accents={}
for index,(key,(x,y,label,kind)) in enumerate(nodes.items()):
    root=new(label,None,board,(x,y,.184))
    pod_roots[key]=root
    accent=purple if kind=="action" else blue
    pod_accents[key]=disc(f"Highlight / {label}",(0,0,.087),.68 if kind!="plant" else 1.11,.046,accent,root,.014)
    disc("Object island",(0,0,.124),.64 if kind!="plant" else 1.06,.108,pearl,root,.024)
    radius=.64 if kind!="plant" else 1.06
    inscription("Object name",label,(0,-radius+.16,.183),.105 if kind!="plant" else .133,ink,root)
    body=new("Object geometry",None,root)
    if kind=="plant":
        box("Factory main building",(-.07,.20,.43),(1.36,1.08,.51),white,body,.042)
        box("Raised factory wing",(.61,-.02,.32),(.60,.78,.29),jacket,body,.024)
        for i,height in enumerate((.88,1.11,1.34)):
            x=-.58+i*.36
            disc("Factory stack",(x,.55,.72+height/2),.089,height,white,body,.012)
            for dz in (.16,.48):
                disc("Stack band",(x,.55,.72+height-dz),.095,.105,steel,body,.007)
        boxes("Factory windows",[ ((-.55+i*.17,-.349,.47),(.09,.021,.110)) for i in range(6)],blue,body,.007)
    elif kind=="inventory":
        for i in (-1,0,1):
            for j in range(3):
                box("Inventory box",(i*.28,.04+j*.154,.265+j*.048),(.239,.175,.166),
                    accent if j==2 else white,body,.025)
    elif kind=="warehouse":
        box("Warehouse structure",(0,.13,.31),(.83,.57,.26),white,body,.044)
        boxes("Warehouse bays",[ ((x,-.168,.31),(.178,.029,.19)) for x in (-.27,0,.27)],steel,body,.012)
        box("Warehouse roof beam",(0,.13,.454),(.88,.60,.063),accent,body,.018)
    elif kind=="truck":
        box("Vehicle body",(-.09,.12,.326),(.54,.36,.26),white,body,.042)
        box("Cab",(.30,.12,.294),(.23,.34,.20),accent,body,.030)
        boxes("Vehicle wheels",[ ((x,y,.219),(.13,.105,.14)) for x in (-.29,.30) for y in (-.082,.326)],steel,body,.025)
    elif kind=="records":
        for j in range(3):
            box("Source record",(.06*j,.08,.22+j*.09),(.60,.50,.064),white if j<2 else accent,body,.019)
        boxes("Record fields", [((-.108,.21-j*.102,.452),(.26,.034,.028)) for j in range(3)],white,body,.008)
    elif kind=="material":
        for x,y in ((-.28,.12),(.25,.13),(0,.32)):
            disc("Material cylinder",(x,y,.365),.150,.35,white,body)
            disc("Material cap",(x,y,.556),.145,.045,accent,body,.012)
    else:
        box("Industrial fixture",(0,.09,.234),(.70,.58,.087),jacket,body,.024)
        for i in range(3):
            x=-.24+i*.24
            box("Actuator housing",(x,.12,.368),(.143,.24,.23),white,body,.025)
            box("Actuator head",(x,.12,.502),(.136,.20,.082),accent,body,.016)
    reveal=46+index*2
    translate(body,[(1,(0,0,-.24)),(reveal,(0,0,-.24)),(reveal+16,(0,0,.028)),(reveal+25,(0,0,0))])
    labels[key]=new(f"Anchor / {key}",None,root,(0,0,.23))

edges={
    "work_order": ("material","supplier"),"material": ("inventory","machine"),
    "inventory": ("warehouse","plant"),"warehouse": ("shipment","transfer"),
    "supplier": ("machine","purchase"),"machine": ("plant","schedule"),
    "plant": ("quality","shipment"),"shipment": ("route","transfer"),
    "purchase": ("schedule",),"schedule": ("quality",),"quality": ("route",),
}
wire_lines=[]
main_route=[]
for source, ends in edges.items():
    x,y,*_=nodes[source]
    for target in ends:
        tx,ty,*_=nodes[target]
        points=channel([(x,y),((x+tx)/2,y),((x+tx)/2,ty),(tx,ty)],.197)
        wire_lines.append(points)
        if (source,target) in (("work_order","material"),("material","inventory"),("inventory","warehouse")):
            main_route.extend(points if not main_route else points[1:])
paths("Object relationships",wire_lines,blue,board,.024)
current=paths("Active work order to stock route",[main_route],pulse,board,.036)
for frame,value in ((1,0),(67,0),(86,1),(107,1),(124,.52),(154,1)):
    current.data.bevel_factor_end=value
    current.data.keyframe_insert("bevel_factor_end",frame=frame)

app_specs=[
    ("ANALYTICS",(-5.35,-2.02,6.79),"dashboard","work_order",blue),
    ("WORKSHOP",(-4.95,.88,7.88),"dashboard","supplier",blue),
    ("AUTOMATION",(-3.25,3.36,8.88),"automation","machine",purple),
    ("DEVELOPER TOOLS",(-.30,4.25,9.22),"automation","plant",blue),
    ("AGENT STUDIO",(2.75,3.60,8.95),"agent","quality",purple),
    ("AGENT",(4.94,1.77,8.07),"agent","transfer",purple),
    ("PRODUCTS / SDK",(5.50,-.98,7.08),"delivery","warehouse",blue),
]
apps=[]
for index,(name,pos,kind,source,accent) in enumerate(app_specs):
    x,y,z=pos
    begin=80+index*4
    root=new(f"04 / {name}",None)
    # Each application opens over its origin node, then slides out to its own altitude.
    translate(root,[(1,(x*.67,y*.77,4.0)),(begin,(x*.67,y*.77,4.0)),
                    (begin+18,(x*.89,y*.92,z*.91)),(begin+39,pos)])
    animate_scale(root,[(1,.001),(begin,.001),(begin+13,.68),(begin+27,1)])
    box("Thin application sheet",(0,0,0),(2.63,1.73,.091),white,root,.049)
    box("Tinted glass edge",(0,0,-.06),(2.60,1.70,.038),accent,root,.019)
    box("Application menu rail",(-1.08,.077,.058),(.225,1.34,.077),pearl,root,.022)
    boxes("Interface menu marks",[ ((-1.08,.58-j*.198,.105),(.102,.033,.028)) for j in range(6)],jacket,root,.009)
    inscription("Interface label",name,(.02,-.665,.062),.132,ink,root)
    if kind=="dashboard":
        boxes("Dashboard panels", [((-.42,.27,.058),(.79,.89,.035)),((.60,.61,.058),(.93,.25,.036)),((.60,.175,.058),(.93,.48,.036))],
              pearl,root,.022)
        boxes("Operational KPI plot", [((-.74+j*.148,-.01+h*.5,.106),(.083,h,.044)) for j,h in enumerate((.22,.34,.27,.53,.61))],accent,root,.013)
        paths("Time series chart",[channel([(.22,.04),(.39,.19),(.56,.12),(.78,.28),(.99,.31)],.107)],blue,root,.022)
    elif kind=="agent":
        box("Agent context panel",(.13,.20,.062),(1.74,1.02,.050),pearl,root,.038)
        box("Selected context tile",(.40,.22,.144),(.68,.59,.128),purple,root,.060)
        boxes("Agent context fields",[ ((-.54,.50-j*.189,.118),(.31+(.14 if j%2 else 0),.033,.025))
               for j in range(4)],jacket,root,.008)
    else:
        points=[(-.65,.40),(-.03,.57),(-.02,-.04),(.71,.23),(.97,.60)]
        paths("Application pipeline",[channel([points[a],points[b]],.088)
               for a,b in ((0,1),(0,2),(1,3),(2,3),(3,4))],accent,root,.020)
        boxes("Pipeline steps",[ ((x,y,.113),(.22,.17,.086)) for x,y in points],pearl,root,.033)
    wire=paths(f"Tether / {name}",[[(0,0,0),(0,0,1)]],cyan if accent==blue else purple,radius=.031)
    wire.rotation_mode="QUATERNION"
    for frame,value in ((1,0),(begin+5,0),(begin+22,1),(END,1)):
        wire.data.bevel_factor_end=value
        wire.data.keyframe_insert("bevel_factor_end",frame=frame)
    apps.append((name,root,wire,source,begin))

# Tethers are baked to the moving panels and object origins so they stay attached in the editor.
for frame in range(1,END+1,2):
    scene.frame_set(frame)
    for _,root,tether,source,begin in apps:
        if frame < begin+3 or frame > begin+42:
            continue
        origin=pod_roots[source].matrix_world.translation+Vector((0,0,.18))
        destination=root.matrix_world.translation+Vector((0,0,-.05))
        delta=destination-origin
        tether.location=origin
        tether.rotation_quaternion=delta.to_track_quat("Z","Y")
        tether.scale=(1,1,delta.length)
        for prop in ("location","rotation_quaternion","scale"):
            tether.keyframe_insert(prop,frame=frame)

# Three columns of animated pins visually retain the relationship between the layers.
pins=[]
for i,x in enumerate((-4.62,-2.86,-1.38,1.38,2.86,4.62)):
    for y in (-4.02,4.02):
        pin=paths("Layer guide connection",[[(0,0,0),(0,0,1)]],mesh_blue,radius=.021)
        pin.rotation_mode="QUATERNION"
        pins.append((pin,x,y))
for frame in range(1,112,2):
    scene.frame_set(frame)
    for pin,x,y in pins:
        bottom=policy.location+Vector((x,y,.167))
        top=board.location+Vector((x,y,-.18))
        delta=top-bottom
        pin.location=bottom
        pin.rotation_quaternion=delta.to_track_quat("Z","Y")
        pin.scale.z=delta.length
        for prop in ("location","rotation_quaternion","scale"):
            pin.keyframe_insert(prop,frame=frame)

world=bpy.data.worlds.new("Neutral cool studio")
scene.world=world
world.use_nodes=True
bg=next(node for node in world.node_tree.nodes if node.type=="BACKGROUND")
bg.inputs["Color"].default_value=(.83,.89,1,1)
bg.inputs["Strength"].default_value=.48
for name,pos,target,energy,size,color in (
        ("Large front softbox",(-5,-10,17),(0,0,2.7),3950,12,(1,.94,.85)),
        ("Cobalt side fill",(11,-3,12),(0,0,3),2400,10,(.78,.87,1)),
        ("Edge light",(2,9,16),(0,0,4),3450,10,(.90,.95,1))):
    area=bpy.data.lights.new(name,"AREA")
    area.energy=energy
    area.shape="DISK"
    area.size=size
    area.color=color
    lamp=new(name,area,at=pos)
    lamp.rotation_euler=(Vector(target)-lamp.location).to_track_quat("-Z","Y").to_euler()

camera=new("Hero tracking camera",bpy.data.cameras.new("Hero tracking camera"))
scene.camera=camera
aim=new("Animated camera target",None)
lock=camera.constraints.new("TRACK_TO")
lock.target=aim
lock.track_axis="TRACK_NEGATIVE_Z"
lock.up_axis="UP_Y"
for frame,pos,target,lens,shift in (
    (1,(7.7,-14.7,5.05),(-.95,-4.6,1.19),55,0),
    (13,(8.55,-15.5,5.65),(-.90,-4.6,1.32),55,0),
    (32,(10.2,-16.40,7.45),(-.36,-3.69,1.68),58,-.025),
    (57,(20.4,-15.5,12.6),(-.13,-1.76,2.75),48,-.040),
    (78,(22.1,-16.6,17.2),(-.06,-.62,3.50),46,-.072),
    (106,(19.7,-19.6,19.4),(-.04,.06,3.86),42,-.091),
    (142,(14.2,-23.8,18.8),(0,.11,3.83),41,-.103),
    (179,(12.25,-25.0,17.8),(0,.12,3.60),39.5,-.103),
    (216,(11.5,-25.3,17.9),(0,.12,3.60),39.5,-.103),
):
    camera.location=pos
    aim.location=target
    camera.data.lens=lens
    camera.data.shift_x=shift
    camera.keyframe_insert("location",frame=frame)
    aim.keyframe_insert("location",frame=frame)
    camera.data.keyframe_insert("lens",frame=frame)
    camera.data.keyframe_insert("shift_x",frame=frame)

scene.render.engine="BLENDER_EEVEE"
scene.eevee.taa_render_samples=32
scene.render.resolution_x=1920
scene.render.resolution_y=1080
scene.render.resolution_percentage=100
scene.render.fps=24
scene.render.image_settings.file_format="PNG"
scene.render.image_settings.color_mode="RGB"
scene.view_settings.view_transform="AgX"
scene.view_settings.look="AgX - Medium High Contrast"
scene.frame_start=1
scene.frame_end=END
for frame,name in ((1,"Low service-bay pass"),(22,"Trays separate"),(54,"Policy matrix exposed"),
                   (81,"Active object path"),(110,"Apps lift and fan out"),(159,"Full exploded view"),(216,"Hero still")):
    scene.timeline_markers.new(name,frame=frame)

anchors={
    "services":new("Caption / services",None,data,(-1.81,-1.05,.12)),
    "security":new("Caption / security",None,policy,(-4.95,-5.02,.09)),
    "ontology":new("Caption / ontology",None,board,(-5.13,-4.68,.23)),
    "apps":new("Caption / apps",None,apps[0][1],(-1.23,-.33,.09)),
}
projection={}
for frame in range(1,END+1):
    scene.frame_set(frame)
    projection[frame]={}
    for name,obj in anchors.items():
        point=world_to_camera_view(scene,camera,obj.matrix_world.translation)
        projection[frame][name]=[point.x,1-point.y]
(ROOT/"projection.json").write_text(json.dumps(projection,separators=(",",":")))
scene.frame_set(END)
bpy.context.preferences.filepaths.save_version=0
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=="VIEW_3D":
            view=area.spaces.active
            view.region_3d.view_perspective="CAMERA"
            view.shading.color_type="MATERIAL"
            view.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"foundry-matrix.blend"))
