# WakeKorea 3D — Blender 5.3 build of the three campus buildings (gate, flagship showroom pavilion, help-desk pavilion).
# Blender Z-up → glTF/three Y-up: Blender (x, y, z) == three (x, z, -y). Visitors stand at three +z == Blender -y.
import bpy, bmesh, math, os, random
from mathutils import Vector

OUT = r"c:\Users\이소영\OneDrive\바탕 화면\winekorea\web3d\wake\assets\models"
random.seed(7)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

MATS = {}
def mat(name, color, metal=0.0, rough=0.5, emit=None, strength=0.0, alpha=1.0, coat=0.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    if coat: b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = strength
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: m.blend_method = 'BLEND'
    MATS[name] = m; return m

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

def put(obj, m, name=None):
    if m: obj.data.materials.clear(); obj.data.materials.append(m)
    if name: obj.name = name
    return obj

def cube(size, loc, m=None, bevel=0.0, seg=3, name=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object; o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        bv = o.modifiers.new("bevel", 'BEVEL'); bv.width = bevel; bv.segments = seg; bv.limit_method = 'ANGLE'
        o.modifiers.new("wn", 'WEIGHTED_NORMAL')
    return put(o, m, name)

def cylinder(r, depth, loc, m=None, verts=32, rot=(0, 0, 0), bevel=0.0, name=None, r2=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    if bevel:
        bv = o.modifiers.new("bevel", 'BEVEL'); bv.width = bevel; bv.segments = 2; bv.limit_method = 'ANGLE'
    bpy.ops.object.shade_smooth_by_angle() if hasattr(bpy.ops.object, 'shade_smooth_by_angle') else bpy.ops.object.shade_smooth()
    return put(o, m, name)

def sphere(r, loc, m=None, seg=24, name=None, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc)
    o = bpy.context.active_object; o.scale = scale; bpy.ops.object.shade_smooth(); return put(o, m, name)

def torus(R, r, loc, m=None, rot=(0, 0, 0), major=48, minor=12):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot, major_segments=major, minor_segments=minor)
    o = bpy.context.active_object; bpy.ops.object.shade_smooth(); return put(o, m)

def text3d(body, size, loc, rot, m, extrude=.04, bevel=.006, align='CENTER'):
    bpy.ops.object.text_add(location=loc, rotation=rot)
    t = bpy.context.active_object; t.data.body = body; t.data.size = size; t.data.extrude = extrude
    t.data.bevel_depth = bevel; t.data.align_x = align; t.data.align_y = 'CENTER'; t.data.space_character = 1.12
    bpy.ops.object.convert(target='MESH'); return put(t, m)

def hedge(size, loc, m):
    o = cube(size, loc, m)
    ss = o.modifiers.new("ss", 'SUBSURF'); ss.levels = 3; ss.render_levels = 3
    tex = bpy.data.textures.new("hedgeNoise", 'CLOUDS'); tex.noise_scale = .18
    d = o.modifiers.new("disp", 'DISPLACE'); d.texture = tex; d.strength = .3; d.mid_level = .5
    return o

def parent_all(root, objs):
    for o in objs: o.parent = root

def export(name, objs=None):
    path = os.path.join(OUT, name)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_yup=True, use_selection=True, export_materials='EXPORT')
    print("EXPORTED", name, os.path.getsize(path) // 1024, "KB")

# ---------------------------------------------------------------- palette
STONE = lambda: mat("Stone", srgb('#c9bca4'), 0, .86)
STONE_D = lambda: mat("StoneDark", srgb('#8f8270'), 0, .9)
GOLD = lambda: mat("Gold", srgb('#d8ad55'), 1, .26)
IRON = lambda: mat("Iron", srgb('#1b1a1d'), .8, .38)
CRIMSON = lambda: mat("Crimson", srgb('#9e0f28'), .1, .38, coat=.4)
HEDGE = lambda: mat("Hedge", srgb('#2f6a24'), 0, .95)
LAMP = lambda: mat("LampGlass", srgb('#fff2d6'), 0, .2, emit=srgb('#ffcf8a'), strength=6)
GLASS = lambda: mat("Glass", srgb('#dfe9f0'), .1, .05, alpha=.28)
MULLION = lambda: mat("Mullion", srgb('#2a1a1e'), .7, .35)
WHITE = lambda: mat("WhiteStone", srgb('#f3efe8'), 0, .4)
WARM = lambda: mat("WarmGlow", srgb('#f6e1c8'), 0, .6, emit=srgb('#ffe2bd'), strength=1.6)
NICHE = lambda: mat("NicheLight", srgb('#fff4e2'), 0, .5, emit=srgb('#fff1dc'), strength=4)
OAK = lambda: mat("Oak", srgb('#b98a5c'), 0, .55)
LAV = lambda: mat("LavGlow", srgb('#c9b8ff'), 0, .3, emit=srgb('#b9a4ff'), strength=8)
LAVGLASS = lambda: mat("LavGlass", srgb('#ece6ff'), .1, .05, alpha=.3)
PEARL = lambda: mat("Pearl", srgb('#f5f2fb'), .15, .3)

# ================================================================ 1. WAKEKOREA main gate
def build_gate():
    reset(); MATS.clear()
    for s in (-1, 1):
        x = s * 4.7
        cube((2.0, 2.0, .55), (x, 0, .275), STONE_D(), .03)
        cube((1.5, 1.5, 4.5), (x, 0, 2.8), STONE(), .04)
        for z in (1.2, 2.1, 3.0, 3.9):  # rusticated joints
            cube((1.56, 1.56, .07), (x, 0, z), STONE_D(), .01)
        cube((1.75, 1.75, .22), (x, 0, 5.16), STONE(), .03)
        cube((1.95, 1.95, .16), (x, 0, 5.35), GOLD(), .02)
        # lantern
        cylinder(.09, .35, (x, 0, 5.6), IRON(), 12)
        cube((.42, .42, .55), (x, 0, 6.02), LAMP(), .03)
        for dx in (-.22, .22):
            for dy in (-.22, .22): cube((.05, .05, .6), (x + dx, dy, 6.02), IRON())
        cylinder(.34, .22, (x, 0, 6.38), IRON(), 4, r2=.02, rot=(0, 0, math.pi / 4))
        sphere(.06, (x, 0, 6.55), GOLD())
        # side wall + stone balustrade posts + rhythmic individual boxwood topiaries (no stretched hedge!)
        wl = 10.4; cx = s * (5.45 + wl / 2)
        cube((wl, .82, 1.3), (cx, 0, .65), STONE(), .03)
        cube((wl + .1, .98, .15), (cx, 0, 1.38), STONE_D(), .02)
        for p_idx in range(4):
            px = s * (6.4 + p_idx * 2.8)
            cube((.52, .96, 1.65), (px, 0, .825), STONE_D(), .02)
            sphere(.68, (px, .02, 2.05), HEDGE(), 18, scale=(1.0, 1.0, 1.08))
            sphere(.44, (px, .02, 2.75), HEDGE(), 16)
        for k in (-1, 1):
            px = cx + k * 3.2
            cylinder(.42, .55, (px, -.95, .28), STONE_D(), 24, bevel=.02)
            sphere(.48, (px, -.95, .92), HEDGE(), 16, scale=(1, 1, 1.12))
    # lintel: crimson beam with gold trims and raised 3D lettering on both faces
    cube((11.6, 1.0, 1.25), (0, 0, 6.65), CRIMSON(), .1, 4)
    for z in (5.98, 7.32): cube((11.8, 1.1, .12), (0, 0, z), GOLD(), .03)
    for face, rz in ((-1, 0), (1, math.pi)):
        text3d("WAKEKOREA", .82, (0, face * .54, 6.62), (math.pi / 2, 0, rz), mat("GoldLetter", srgb('#ffd77a'), 1, .2, emit=srgb('#ffcf6a'), strength=1.2), .06, .01)
    # crest
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.42, location=(0, 0, 7.85)); c = bpy.context.active_object; c.scale = (.8, .8, 1.25); put(c, GOLD())
    torus(.62, .045, (0, 0, 7.85), GOLD(), rot=(math.pi / 2, 0, 0))
    # double gate leaves (origins at the hinges so they can swing in three.js)
    for s, nm in ((-1, "GateLeaf_L"), (1, "GateLeaf_R")):
        bpy.ops.object.empty_add(location=(s * 3.95, 0, 0)); root = bpy.context.active_object; root.name = nm
        parts = []
        cx = s * 3.95 - s * 1.975
        for z in (.35, 1.8, 3.15): parts.append(cube((3.95, .09, .1), (cx, 0, z), IRON(), .01))
        parts.append(cube((.12, .12, 3.4), (s * 3.95 - s * .06, 0, 1.75), IRON(), .01))
        parts.append(cube((.12, .12, 3.6), (s * .03, 0, 1.85), IRON(), .01))
        for i in range(12):
            x = s * 3.95 - s * (.33 + i * .3)
            t = 1 - abs((i - 11) / 11)  # bars rise toward the centre
            h = 3.25 + .55 * math.sin(t * math.pi / 2)
            parts.append(cylinder(.024, h, (x, 0, h / 2 + .1), IRON(), 8))
            parts.append(cylinder(.06, .2, (x, 0, h + .2), GOLD(), 8, r2=0))
        for z in (.9, 2.5):  # scroll rings
            for i in range(5):
                parts.append(torus(.13, .018, (s * 3.95 - s * (.6 + i * .7), 0, z), IRON(), rot=(math.pi / 2, 0, 0), major=24, minor=6))
        parts.append(torus(.42, .05, (cx + s * .2, 0, 1.85), GOLD(), rot=(math.pi / 2, 0, 0)))
        parts.append(text3d("W", .45, (cx + s * .2, -.06, 1.85), (math.pi / 2, 0, 0), GOLD(), .03, .004))
        for p in parts:
            p.parent = root; p.matrix_parent_inverse = root.matrix_world.inverted()
    export("wake_gate.glb")

# ================================================================ 2. WAKE flagship showroom pavilion (entrance faces -x)
def build_showroom():
    reset(); MATS.clear()
    W, D, H = 18, 13, 6.2
    cube((W + 1.2, D + 1.2, .45), (0, 0, .225), WHITE(), .03)
    for i in range(3): cube((1.4 - i * .45, 6, .15), (-W / 2 - 1.1 + i * .45, 0, .075 + i * .15), WHITE(), .01)  # entrance steps
    # warm interior volume: back + side walls with backlit arched niches and product silhouettes
    cube((.3, D - .8, H - .3), (W / 2 - .7, 0, .45 + (H - .3) / 2), OAK())
    for side in (-1, 1): cube((W - 1.4, .3, H - .3), (0, side * (D / 2 - .7), .45 + (H - .3) / 2), OAK())
    cube((W - 1.2, D - 1.2, .2), (0, 0, H + .3), WARM())  # glowing ceiling
    for wall in range(3):
        for i in range(5):
            if wall == 0: pos = (W / 2 - .9, -4.8 + i * 2.4, 0); rot = (0, 0, math.pi / 2)
            else:
                side = -1 if wall == 1 else 1
                pos = (-6.4 + i * 3.2, side * (D / 2 - .9), 0); rot = (0, 0, 0)
            n = cube((1.7, .06, 3.2), (pos[0], pos[1], 2.2), NICHE(), rot=rot)
            a = torus(.85, .09, (pos[0], pos[1], 3.8), WHITE(), rot=(math.pi / 2, 0, rot[2]))
            for sh in range(3):
                z = 1.2 + sh * .9
                cube((1.6, .4, .04), (pos[0], pos[1], z), GLASS(), rot=rot)
                for k in range(3):
                    off = (-.5 + k * .5)
                    px = pos[0] + (off if wall else 0); py = pos[1] + (0 if wall else off)
                    cube((.26, .12, .34), (px, py, z + .19), CRIMSON() if (k + sh) % 2 else WHITE(), .01, rot=rot)
    # central island glow
    cube((5.4, 2.2, .95), (0, 0, .92), WHITE(), .1, 4)
    # glass curtain wall with mullions
    for side in (-1, 1):
        cube((W, .06, H), (0, side * D / 2, .45 + H / 2), GLASS())
        cube((.06, D, H), (side * W / 2, 0, .45 + H / 2), GLASS())
    for i in range(7):
        x = -W / 2 + i * 3
        for side in (-1, 1): cube((.14, .18, H), (x, side * D / 2, .45 + H / 2), MULLION())
    for j in range(5):
        y = -D / 2 + j * 3.25
        for side in (-1, 1): cube((.18, .14, H), (side * W / 2, y, .45 + H / 2), MULLION())
    for side in (-1, 1): cube((W, .2, .14), (0, side * D / 2, .45 + 2.9), MULLION()); cube((.2, D, .14), (side * W / 2, 0, .45 + 2.9), MULLION())
    # floating roof slab, gold fascia, entrance canopy and crimson portal
    cube((W + 3, D + 3, .45), (0, 0, H + .9), WHITE(), .06)
    cube((W + 3.1, D + 3.1, .2), (0, 0, H + .58), GOLD(), .02)
    cube((4, 7.2, .3), (-W / 2 - 2, 0, 5.2), WHITE(), .05)
    for y in (-2.25, 2.25): cube((.9, .9, 5.3), (-W / 2 - .25, y, .45 + 2.65), CRIMSON(), .12, 4)
    cube((1.1, 5.4, .95), (-W / 2 - .25, 0, 5.65), CRIMSON(), .12, 4)
    for y in (-2.25, 2.25): cube((.96, .96, .1), (-W / 2 - .25, y, .5), GOLD(), .02)
    # glass entrance doors
    for y in (-1.05, 1.05): cube((.08, 1.95, 3.2), (-W / 2 + .02, y, .45 + 1.6), GLASS())
    for y in (-.2, .2): cylinder(.03, 1.2, (-W / 2 - .06, y, 1.6), GOLD(), 12)
    # topiary planters and light poles
    for y in (-3.6, 3.6):
        cube((1.2, 1.2, .8), (-W / 2 - 1.6, y, .4 + .45), WHITE(), .06)
        sphere(.62, (-W / 2 - 1.6, y, 1.9), HEDGE(), 18)
        sphere(.42, (-W / 2 - 1.6, y, 2.75), HEDGE(), 16)
    for y in (-6, 6):
        cylinder(.06, 3.6, (-W / 2 - 3, y, 1.8), IRON(), 12)
        sphere(.22, (-W / 2 - 3, y, 3.7), LAMP())
    export("showroom_pavilion.glb")

# ================================================================ 3. Help-desk pavilion (round, entrance faces -x)
def build_cs():
    reset(); MATS.clear()
    cylinder(5.0, .3, (0, 0, .15), PEARL(), 64, bevel=.04)
    cylinder(4.6, .12, (0, 0, .36), WHITE(), 64)
    # glass drum with vertical fins
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=4.3, depth=4, location=(0, 0, 2.4), end_fill_type='NOTHING'); put(bpy.context.active_object, LAVGLASS())
    for i in range(24):
        a = i / 24 * math.tau
        if abs(math.atan2(math.sin(a - math.pi), math.cos(a - math.pi))) < .35: continue  # door gap on -x
        cube((.12, .3, 4), (math.cos(a) * 4.32, math.sin(a) * 4.32, 2.4), PEARL(), .02, rot=(0, 0, a))
    # door frame on -x
    for y in (-1.2, 1.2): cube((.3, .2, 3.4), (-4.35, y, 2.1), PEARL(), .03)
    cube((.32, 2.6, .3), (-4.35, 0, 3.9), PEARL(), .03)
    # roof: two discs, glowing ring, crown spire
    cylinder(5.3, .35, (0, 0, 4.6), WHITE(), 64, bevel=.05)
    cylinder(4.4, .3, (0, 0, 4.95), PEARL(), 64, bevel=.05)
    torus(5.3, .1, (0, 0, 4.42), LAV(), major=96, minor=12)
    torus(4.4, .07, (0, 0, 5.12), LAV(), major=96, minor=10)
    cylinder(.5, 1.2, (0, 0, 5.7), PEARL(), 32, r2=.05)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.3, location=(0, 0, 6.5)); c = bpy.context.active_object; c.scale = (.8, .8, 1.3); put(c, LAV())
    # interior: curved reception counter and hologram pedestal ring
    bpy.ops.mesh.primitive_torus_add(major_radius=2.6, minor_radius=.45, location=(0, 0, .9), major_segments=64, minor_segments=12)
    tr = bpy.context.active_object; tr.scale = (1, 1, 1.3); put(tr, CRIMSON())
    bpy.ops.object.mode_set(mode='EDIT'); bm = bmesh.from_edit_mesh(tr.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x < -0.8], context='VERTS')
    bmesh.update_edit_mesh(tr.data); bpy.ops.object.mode_set(mode='OBJECT')
    cylinder(1.0, .3, (0, 0, .55), PEARL(), 48, bevel=.03)
    torus(1.02, .05, (0, 0, .72), LAV())
    # entrance planters
    for y in (-2.2, 2.2):
        cylinder(.42, .6, (-5.4, y, .3), PEARL(), 24, bevel=.03)
        sphere(.5, (-5.4, y, 1.0), HEDGE(), 16, scale=(1, 1, 1.3))
    export("cs_pavilion.glb")

build_gate(); build_showroom(); build_cs()
print("WAKE_BUILDINGS_DONE")

