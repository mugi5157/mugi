"""くるくるバス 3D – builds the whole Blender scene from code and bakes all animation.

Run:  blender -b -P build_scene.py -- <timeline.json> <out.blend>

Everything (models, materials, town, camera moves, character animation) is generated here,
driven by the same timeline.json as the 2D version, so music and picture stay in sync.
"""
import bisect
import json
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TL_PATH = argv[0] if len(argv) > 0 else os.path.join(ROOT, "out", "timeline.json")
BLEND_OUT = argv[1] if len(argv) > 1 else os.path.join(ROOT, "out", "kurukuru_bus_3d.blend")
FONT_PATH = os.path.join(ROOT, "assets", "fonts", "MPLUSRounded1c-ExtraBold.ttf")

TL = json.load(open(TL_PATH, encoding="utf-8"))
FPS = 24
BEAT = TL["beat"]
NFRAMES = int(math.ceil(TL["duration"] * FPS))
FRAMES = list(range(1, NFRAMES + 1))
T = [(f - 1) / FPS for f in FRAMES]
V = TL["verses"]
random.seed(7)

# ------------------------------------------------------------------ math helpers
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def lerp(a, b, k):
    return a + (b - a) * k


def smooth(a, b, x):
    k = clamp((x - a) / (b - a))
    return k * k * (3 - 2 * k)


def ease_out(k):
    return 1 - (1 - clamp(k)) ** 3


def ease_in(k):
    return clamp(k) ** 2


def bounce(t):
    return abs(math.sin(math.pi * ((t / BEAT) % 1)))


def vlerp(a, b, k):
    return tuple(lerp(x, y, k) for x, y in zip(a, b))


# pops: onomatopoeia notes (same as 2D)
POPS = []
for vi, v in enumerate(V):
    n = 0
    for ln in v["lines"]:
        for c in ln["chunks"]:
            if c["pop"]:
                POPS.append(dict(t=c["t"], d=c["d"], verse=vi, n=n))
                n += 1
POP_T = [p["t"] for p in POPS]


def last_pop(t, verse=None, window=1.0):
    """most recent pop (optionally of one verse) within window seconds"""
    i = bisect.bisect_right(POP_T, t) - 1
    while i >= 0 and t - POPS[i]["t"] < window:
        if verse is None or POPS[i]["verse"] == verse:
            return POPS[i], t - POPS[i]["t"]
        i -= 1
    return None, None


def happy_in(t, verse):
    p, age = last_pop(t, verse, 0.6)
    return p is not None and age < p["d"] + 0.1


# ------------------------------------------------------------------ bus kinematics
BASE_SPEED = 5.5  # m/s
BUS_Y = -1.9  # bus drives in the near lane


def stop_factor(t, a, b, c, d):
    if t < a:
        return 1
    if t < b:
        return 1 - smooth(a, b, t)
    if t < c:
        return 0
    if t < d:
        return smooth(c, d, t)
    return 1


IE = TL["intro_end"]
OS = TL["outro_start"]


def speed_at(t):
    s = BASE_SPEED * smooth(IE - 2.6, IE - 0.2, t)
    d, g = V[3], V[4]
    s *= stop_factor(t, d["start"] - 1.8, d["bar1"] + 4 * BEAT, d["lines"][4]["t0"] - 0.2, d["lines"][4]["t0"] + 1.6)
    s *= stop_factor(t, g["start"] - 1.2, g["bar1"] + 4 * BEAT, g["lines"][4]["t0"], g["lines"][4]["t0"] + 1.6)
    return s


DT = 1 / 480
_pos = [0.0]
for i in range(1, int(TL["duration"] / DT) + 3):
    _pos.append(_pos[-1] + speed_at((i - 0.5) * DT) * DT)


def travel(t):
    f = clamp(t / DT, 0, len(_pos) - 2)
    i = int(f)
    return lerp(_pos[i], _pos[i + 1], f - i)


def bus_x(t):
    if t < 3.6:
        return lerp(-42, 0, ease_out((t - 0.3) / 3.3))
    x = travel(t)
    o = OS + 1.8
    if t > o:
        x += 40 * ease_in((t - o) / 4.2)
    return x


def bus_moving(t):
    return speed_at(t) > 0.3 or 0.3 < t < 3.5 or t > OS + 1.8


T_DOOR_STOP = V[3]["bar1"] + 4 * BEAT
T_SIG_STOP = V[4]["bar1"] + 4 * BEAT
X_DOOR_STOP = bus_x(T_DOOR_STOP)
X_SIG_STOP = bus_x(T_SIG_STOP)
X_END = bus_x(TL["duration"]) + 80

# ------------------------------------------------------------------ scene reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = FPS
scene.frame_start, scene.frame_end = 1, NFRAMES
FONT = bpy.data.fonts.load(FONT_PATH)


def new_coll(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or scene.collection).children.link(c)
    return c


C_BUS = new_coll("Bus")
C_CHARS = new_coll("Characters")
C_WORLD = new_coll("Town")
C_PROTO = new_coll("Prototypes")
C_FX = new_coll("FX")
C_CUT = new_coll("Cutters")

# ------------------------------------------------------------------ materials
_MATS = {}


def mat(name, rgb, rough=0.45, emit=0.0, spec=0.35, sheen=0.0):
    key = (name,)
    if key in _MATS:
        return _MATS[key]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = spec
    if sheen:
        b.inputs["Sheen Weight"].default_value = sheen
    if emit:
        b.inputs["Emission Color"].default_value = (*rgb, 1)
        b.inputs["Emission Strength"].default_value = emit
    m.diffuse_color = (*rgb, 1)
    _MATS[key] = m
    return m


def srgb(h):
    """hex -> linear rgb"""
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


M = dict(
    mint=mat("BusMint", srgb("#3ec6b5"), 0.35),
    mint_dark=mat("BusMintDark", srgb("#23897d"), 0.5),
    coral=mat("Coral", srgb("#ff8a5b"), 0.45),
    yellow=mat("Yellow", srgb("#ffd166"), 0.45),
    cream=mat("Cream", srgb("#fff6e0"), 0.5),
    white=mat("White", srgb("#ffffff"), 0.35),
    ink=mat("Ink", srgb("#3a2f2a"), 0.25, spec=0.6),
    tire=mat("Tire", srgb("#33333d"), 0.7),
    grey=mat("Grey", srgb("#c9d1d9"), 0.3, spec=0.6),
    blush=mat("Blush", srgb("#ff8fa3"), 0.6),
    red=mat("RedMouth", srgb("#e8505b"), 0.4),
    head_light=mat("HeadLight", srgb("#fff3b0"), 0.2, emit=2.0),
    road=mat("Road", srgb("#6f7786"), 0.85, spec=0.2),
    line=mat("RoadLine", srgb("#ffffff"), 0.6),
    walk=mat("Sidewalk", srgb("#f1dfbf"), 0.8),
    curb=mat("Curb", srgb("#dcc59c"), 0.8),
    grass=mat("Grass", srgb("#86d17f"), 0.9, spec=0.1),
    trunk=mat("Trunk", srgb("#9a6b45"), 0.8),
    pole=mat("Pole", srgb("#8a94a6"), 0.35, spec=0.6),
    cloud=mat("Cloud", srgb("#ffffff"), 0.9, spec=0.05),
    sunball=mat("SunBall", srgb("#ffd84d"), 0.5, emit=3.0),
    # characters
    rabbit=mat("RabbitFur", srgb("#fbf8f6"), 0.7, sheen=0.4),
    pink_in=mat("PinkInner", srgb("#ffb3c6"), 0.6),
    chick=mat("ChickFeather", srgb("#ffd93d"), 0.65, sheen=0.4),
    beak=mat("Beak", srgb("#ff8c2b"), 0.4),
    cat=mat("CatFur", srgb("#ffae5e"), 0.65, sheen=0.4),
    cat_light=mat("CatLight", srgb("#ffe0c2"), 0.65),
    pig=mat("PigSkin", srgb("#ffb8cf"), 0.55, sheen=0.3),
    snout=mat("Snout", srgb("#ff8fb1"), 0.5),
    bear=mat("BearFur", srgb("#a8693f"), 0.7, sheen=0.4),
    muzzle=mat("Muzzle", srgb("#e7c29a"), 0.65),
    cap=mat("CapBlue", srgb("#2f6fde"), 0.45),
    shirt=mat("ShirtBlue", srgb("#7cc6ff"), 0.6),
)
GLASS = None

# ------------------------------------------------------------------ object helpers


def link(o, coll):
    coll.objects.link(o)
    return o


def mesh_obj(name, bm, coll, material=None, smooth_shade=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth_shade:
        for p in me.polygons:
            p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    if material:
        me.materials.append(material)
    return link(o, coll)


def sphere(name, coll, r, loc, mat_, scale=(1, 1, 1), parent=None, seg=32, rings=16):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    o = mesh_obj(name, bm, coll, mat_)
    o.location = loc
    o.scale = scale
    if parent:
        o.parent = parent
    return o


def box(name, coll, size, loc, mat_, bevel=0.0, seg=4, parent=None, smooth_shade=False):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    o = mesh_obj(name, bm, coll, mat_, smooth_shade)
    o.location = loc
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL")
        b.width = bevel
        b.segments = seg
        b.harden_normals = True
        for p in o.data.polygons:
            p.use_smooth = True
    if parent:
        o.parent = parent
    return o


def cylinder(name, coll, r, depth, loc, mat_, rot=(0, 0, 0), seg=40, parent=None, r2=None, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r,
                          radius2=r if r2 is None else r2, depth=depth)
    o = mesh_obj(name, bm, coll, mat_, smooth_shade=True)
    o.location = loc
    o.rotation_euler = rot
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL")
        b.width = bevel
        b.segments = 3
        b.harden_normals = True
    if parent:
        o.parent = parent
    return o


def torus(name, coll, R, r, loc, mat_, rot=(0, 0, 0), parent=None, arc=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=64, minor_segments=12)
    o = bpy.context.active_object
    for c in o.users_collection:
        c.objects.unlink(o)
    coll.objects.link(o)
    o.name = name
    o.data.materials.append(mat_)
    o.location = loc
    o.rotation_euler = rot
    bpy.ops.object.select_all(action="DESELECT")
    if arc is not None:
        # keep only the part of the ring with angle inside arc=(a0, a1) (radians, in torus plane)
        bm = bmesh.new()
        bm.from_mesh(o.data)
        kill = [v for v in bm.verts if not (arc[0] <= math.atan2(v.co.y, v.co.x) <= arc[1])]
        bmesh.ops.delete(bm, geom=kill, context="VERTS")
        bm.to_mesh(o.data)
        bm.free()
    for p in o.data.polygons:
        p.use_smooth = True
    if parent:
        o.parent = parent
    return o


def empty(name, coll, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None)
    o.location = loc
    o.empty_display_size = 0.3
    if parent:
        o.parent = parent
    return link(o, coll)


def text(name, coll, body, size, loc, mat_, rot=(math.pi / 2, 0, 0), extrude=0.02, parent=None):
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body
    cu.font = FONT
    cu.size = size
    cu.extrude = extrude
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    o = bpy.data.objects.new(name, cu)
    o.data.materials.append(mat_)
    o.location = loc
    o.rotation_euler = rot
    if parent:
        o.parent = parent
    return link(o, coll)


def poly_curve(name, coll, pts, depth, mat_, parent=None):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = depth
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (*c, 1)
    o = bpy.data.objects.new(name, cu)
    o.data.materials.append(mat_)
    if parent:
        o.parent = parent
    return link(o, coll)


def rounded_prism(name, coll, w, d, r, z0, z1, mat_, segs=8, loc=(0, 0, 0), parent=None):
    """extruded rounded rectangle (w × d footprint, corner radius r) from z0 to z1"""
    pts = []
    for cx, cy, a0 in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
        for i in range(segs + 1):
            a = math.radians(a0 + 90 * i / segs)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    bm = bmesh.new()
    bot = [bm.verts.new((x, y, z0)) for x, y in pts]
    top = [bm.verts.new((x, y, z1)) for x, y in pts]
    bm.faces.new(list(reversed(bot)))
    bm.faces.new(top)
    n = len(pts)
    for i in range(n):
        bm.faces.new((bot[i], bot[(i + 1) % n], top[(i + 1) % n], top[i]))
    o = mesh_obj(name, bm, coll, mat_, smooth_shade=False)
    o.location = loc
    if parent:
        o.parent = parent
    return o


# ------------------------------------------------------------------ face features on a head
def on_sphere(r, az, el, out=0.0):
    """point on a head of radius r; az=0 faces -Y (towards camera), +az to the character's left (+X)."""
    rr = r + out
    return (rr * math.sin(az) * math.cos(el), -rr * math.cos(az) * math.cos(el), rr * math.sin(el))


def add_face(head, coll, r, eye_el=0.08, mouth_el=-0.32, eye_az=0.36, mouth=True, prefix=""):
    eyes = []
    for s in (-1, 1):
        e = sphere(f"{prefix}Eye{s}", coll, r * 0.105, on_sphere(r, s * eye_az, eye_el, -r * 0.02), M["ink"],
                   scale=(1, 0.6, 1.25), parent=head, seg=20, rings=10)
        e.rotation_euler = (0, 0, s * eye_az)
        sphere(f"{prefix}EyeHi{s}", coll, r * 0.035, (r * 0.04, -r * 0.09, r * 0.05), M["white"], parent=e, seg=12, rings=6)
        eyes.append(e)
        b = sphere(f"{prefix}Blush{s}", coll, r * 0.14, on_sphere(r, s * 0.62, -0.2, -r * 0.03), M["blush"],
                   scale=(1, 0.35, 0.65), parent=head, seg=16, rings=8)
        b.rotation_euler = (0, 0, s * 0.62)
    if mouth:
        pts = []
        for i in range(9):
            a = lerp(-0.2, 0.2, i / 8)
            el = mouth_el - 0.07 * math.cos(math.pi * (i / 8 - 0.5))
            pts.append(on_sphere(r, a, el, r * 0.005))
        poly_curve(f"{prefix}Mouth", coll, pts, r * 0.028, M["ink"], parent=head)
    return eyes


# ------------------------------------------------------------------ characters
CHAR = {}  # name -> dict(root, head, eyes, extra)


def char_root(name, coll, loc, parent=None):
    root = empty(name, coll, loc, parent)
    return root


def make_rabbit(name, coll, loc, parent=None, body=True):
    root = char_root(name, coll, loc, parent)
    r = 0.3
    head = sphere(name + "Head", coll, r, (0, 0, 0), M["rabbit"], parent=root)
    for s in (-1, 1):
        ear = sphere(name + f"Ear{s}", coll, r * 0.28, (s * r * 0.38, 0, r * 1.25), M["rabbit"], scale=(0.8, 0.55, 2.4), parent=head)
        ear.rotation_euler = (0, s * 0.2, 0)
        sphere(name + f"EarIn{s}", coll, r * 0.16, (0, -r * 0.1, 0), M["pink_in"], scale=(0.8, 0.5, 0.85), parent=ear)
    sphere(name + "Nose", coll, r * 0.07, on_sphere(r, 0, -0.12), M["pink_in"], parent=head)
    eyes = add_face(head, coll, r, prefix=name)
    if body:
        sphere(name + "Body", coll, r * 0.95, (0, 0.05, -r * 1.25), M["rabbit"], scale=(1, 0.85, 0.9), parent=root)
    return dict(root=root, head=head, eyes=eyes)


def make_chick(name, coll, loc, parent=None, body=True):
    root = char_root(name, coll, loc, parent)
    r = 0.28
    head = sphere(name + "Head", coll, r, (0, 0, 0), M["chick"], parent=root)
    for i, a in enumerate((-0.35, 0, 0.35)):
        t = sphere(name + f"Tuft{i}", coll, r * 0.12, (a * r * 0.6, 0, r * 1.08), M["chick"], scale=(0.7, 0.7, 1.6), parent=head)
        t.rotation_euler = (0, a, 0)
    beak = cylinder(name + "Beak", coll, r * 0.16, r * 0.3, on_sphere(r, 0, -0.18, r * 0.08), M["beak"], rot=(-math.pi / 2, 0, 0), r2=0.0, seg=16, parent=head)
    eyes = add_face(head, coll, r, mouth=False, prefix=name)
    if body:
        sphere(name + "Body", coll, r * 1.0, (0, 0.05, -r * 1.2), M["chick"], scale=(1, 0.9, 0.9), parent=root)
    return dict(root=root, head=head, eyes=eyes, beak=beak)


def make_cat(name, coll, loc, parent=None, body=True):
    root = char_root(name, coll, loc, parent)
    r = 0.3
    head = sphere(name + "Head", coll, r, (0, 0, 0), M["cat"], scale=(1.08, 1, 0.95), parent=root)
    for s in (-1, 1):
        ear = cylinder(name + f"Ear{s}", coll, r * 0.32, r * 0.5, (s * r * 0.58, 0, r * 0.82), M["cat"], rot=(0, s * 0.45, 0), r2=0.02, seg=16, parent=head)
        cylinder(name + f"EarIn{s}", coll, r * 0.2, r * 0.32, (0, -r * 0.12, -r * 0.04), M["pink_in"], r2=0.01, seg=16, parent=ear)
    sphere(name + "Muzzle", coll, r * 0.3, on_sphere(r, 0, -0.25, -r * 0.12), M["cat_light"], scale=(1.2, 0.6, 0.8), parent=head)
    sphere(name + "Nose", coll, r * 0.06, on_sphere(r, 0, -0.12, r * 0.02), M["pink_in"], parent=head)
    for s in (-1, 1):  # stripes on the forehead
        st = sphere(name + f"Stripe{s}", coll, r * 0.08, on_sphere(r, s * 0.18, 0.62, -0.01), srgb_mat("#e98a35"), scale=(0.6, 0.5, 1.6), parent=head)
    eyes = add_face(head, coll, r, mouth_el=-0.38, prefix=name)
    if body:
        sphere(name + "Body", coll, r * 0.95, (0, 0.05, -r * 1.25), M["cat"], scale=(1, 0.85, 0.9), parent=root)
    return dict(root=root, head=head, eyes=eyes)


def srgb_mat(h):
    return mat("C" + h, srgb(h), 0.6)


def make_pig(name, coll, loc, parent=None, body=True):
    root = char_root(name, coll, loc, parent)
    r = 0.31
    head = sphere(name + "Head", coll, r, (0, 0, 0), M["pig"], scale=(1.08, 1, 0.97), parent=root)
    for s in (-1, 1):
        ear = cylinder(name + f"Ear{s}", coll, r * 0.28, r * 0.35, (s * r * 0.62, 0, r * 0.78), M["pig"], rot=(0.3, s * 0.7, 0), r2=0.03, seg=16, parent=head)
    sn = cylinder(name + "Snout", coll, r * 0.3, r * 0.2, on_sphere(r, 0, -0.18, r * 0.02), M["snout"], rot=(math.pi / 2, 0, 0), seg=24, parent=head, bevel=0.02)
    sn.scale = (1.15, 0.8, 1)
    for s in (-1, 1):
        sphere(name + f"Nostril{s}", coll, r * 0.05, (s * r * 0.1, 0, -r * 0.1), srgb_mat("#c4587d"), scale=(0.8, 1.3, 0.5), parent=sn)
    eyes = add_face(head, coll, r, eye_el=0.18, mouth_el=-0.5, prefix=name)
    if body:
        sphere(name + "Body", coll, r * 0.95, (0, 0.05, -r * 1.25), M["pig"], scale=(1, 0.85, 0.9), parent=root)
    return dict(root=root, head=head, eyes=eyes)


def make_bear(name, coll, loc, parent=None):
    root = char_root(name, coll, loc, parent)
    r = 0.33
    head = sphere(name + "Head", coll, r, (0, 0, 0), M["bear"], parent=root)
    for s in (-1, 1):
        ear = sphere(name + f"Ear{s}", coll, r * 0.3, (s * r * 0.72, 0.02, r * 0.72), M["bear"], scale=(1, 0.6, 1), parent=head)
        sphere(name + f"EarIn{s}", coll, r * 0.16, (0, -r * 0.12, 0), M["muzzle"], scale=(1, 0.5, 1), parent=ear)
    sphere(name + "Muzzle", coll, r * 0.42, on_sphere(r, 0, -0.3, -r * 0.22), M["muzzle"], scale=(1.1, 0.8, 0.75), parent=head)
    sphere(name + "Nose", coll, r * 0.11, on_sphere(r, 0, -0.18, r * 0.12), M["ink"], scale=(1.3, 1, 0.8), parent=head)
    eyes = add_face(head, coll, r, eye_el=0.12, mouth_el=-0.5, prefix=name)
    # cap
    capc = sphere(name + "Cap", coll, r * 1.02, (0, 0.02, r * 0.18), M["cap"], scale=(1, 1, 0.75), parent=head)
    # cut the lower half of the cap
    bm = bmesh.new(); bm.from_mesh(capc.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < r * 0.25], context="VERTS")
    bm.to_mesh(capc.data); bm.free()
    capc.modifiers.new("solid", "SOLIDIFY").thickness = 0.02
    brim = cylinder(name + "Brim", coll, r * 0.55, 0.03, (0, -r * 0.72, r * 0.42), M["cap"], rot=(0.15, 0, 0), seg=32, parent=head)
    brim.scale = (1.3, 0.75, 1)
    sphere(name + "Badge", coll, r * 0.13, on_sphere(r * 1.02, 0, 0.62, 0.0), M["yellow"], scale=(1, 0.4, 1), parent=head)
    body = sphere(name + "Body", coll, r * 1.05, (0, 0.05, -r * 1.35), M["shirt"], scale=(1.1, 0.85, 0.9), parent=root)
    shoulder = empty(name + "Shoulder", coll, (r * 0.9, -0.05, -r * 0.95), parent=root)
    arm = sphere(name + "Arm", coll, r * 0.26, (0, 0, r * 0.45), M["bear"], scale=(0.8, 0.8, 1.9), parent=shoulder)
    sphere(name + "Paw", coll, r * 0.2, (0, 0, r * 0.95), M["muzzle"], parent=shoulder)
    return dict(root=root, head=head, eyes=eyes, shoulder=shoulder)


# ------------------------------------------------------------------ the bus
BUS = empty("BusRoot", C_BUS)
BUS_BODY = empty("BusBody", C_BUS, parent=BUS)  # squash/bounce pivot (wheels stay on the road)

L, Wd, ZB, ZT = 6.4, 2.6, 0.66, 3.75  # length, width, body bottom, body top
body = box("BusShell", C_BUS, (L, Wd, ZT - ZB), (0, 0, (ZB + ZT) / 2), M["mint"], bevel=0.0, parent=BUS_BODY)
bev = body.modifiers.new("bevel", "BEVEL")
bev.width = 0.62
bev.segments = 12
bev.harden_normals = True
for p in body.data.polygons:
    p.use_smooth = True

WIN_X = [-2.3, -1.4, -0.5, 0.4]
WIN_Z0, WIN_Z1 = 2.08, 3.22
DOOR_X = 1.33
DRV_X = 2.38
cut_mat = M["mint_dark"]
cutters = []
for i, x in enumerate(WIN_X):
    cutters.append(box(f"CutWin{i}", C_CUT, (0.78, Wd + 1, WIN_Z1 - WIN_Z0), (x, 0, (WIN_Z0 + WIN_Z1) / 2), cut_mat, bevel=0.16, seg=4))
cutters.append(box("CutDriver", C_CUT, (0.86, Wd + 1, 1.14), (DRV_X, 0, 2.65), cut_mat, bevel=0.16, seg=4))
cutters.append(box("CutShield", C_CUT, (1.6, 1.9, 1.1), (3.1, 0, 2.67), cut_mat, bevel=0.2, seg=4))
cutters.append(box("CutDoor", C_CUT, (0.9, 1.0, 2.35), (DOOR_X, -1.2, 0.74 + 2.35 / 2), cut_mat, bevel=0.1, seg=3))
for x in (-1.95, 1.95):
    cutters.append(cylinder(f"CutArch{x}", C_CUT, 0.9, Wd + 1, (x, 0, 0.72), cut_mat, rot=(math.pi / 2, 0, 0), seg=48))
for c in cutters:
    for m_ in c.modifiers:  # apply bevel on cutters so the boolean sees rounded holes
        pass
    c.display_type = "WIRE"
    c.hide_render = True
    if c.name not in [o.name for o in C_CUT.objects]:
        pass
boo = body.modifiers.new("windows", "BOOLEAN")
boo.operation = "DIFFERENCE"
boo.solver = "EXACT"
boo.operand_type = "COLLECTION"
boo.collection = C_CUT
boo.material_mode = "TRANSFER"
w = body.modifiers.new("wn", "WEIGHTED_NORMAL")
w.keep_sharp = True
_dg = bpy.context.evaluated_depsgraph_get()
_baked = bpy.data.meshes.new_from_object(body.evaluated_get(_dg), preserve_all_data_layers=True, depsgraph=_dg)
_old = body.data
body.modifiers.clear()
body.data = _baked
bpy.data.meshes.remove(_old)
for c in list(C_CUT.objects):
    bpy.data.objects.remove(c)
print("SHELL faces", len(body.data.polygons))

# interior floor & back wall colour, seat backs
box("BusFloorInside", C_BUS, (L - 1.2, Wd - 0.3, 0.1), (0, 0, 2.06), M["mint_dark"], parent=BUS_BODY)
for i, x in enumerate(WIN_X):
    box(f"Seat{i}", C_BUS, (0.68, 0.18, 0.95), (x, 0.3, 2.5), M["coral"], bevel=0.08, parent=BUS_BODY)
box("SeatDrv", C_BUS, (0.2, 0.8, 0.9), (DRV_X - 0.45, -0.45, 2.45), M["coral"], bevel=0.08, parent=BUS_BODY)

# stripes (follow the rounded footprint)
rounded_prism("Stripe", C_BUS, L + 0.03, Wd + 0.03, 0.62, 1.72, 1.96, M["coral"], parent=BUS_BODY)
rounded_prism("StripeY", C_BUS, L + 0.03, Wd + 0.03, 0.62, 1.62, 1.68, M["yellow"], parent=BUS_BODY)

# roof sign
sign = box("RoofSign", C_BUS, (2.9, 0.22, 0.62), (-0.4, -0.2, ZT + 0.36), M["cream"], bevel=0.12, parent=BUS_BODY)
box("RoofSignLeg", C_BUS, (1.6, 0.18, 0.2), (-0.4, -0.2, ZT + 0.02), M["mint_dark"], bevel=0.05, parent=BUS_BODY)
text("RoofSignText", C_BUS, "くるくるバス", 0.42, (-0.4, -0.33, ZT + 0.35), mat("SignText", srgb("#ff7a59"), 0.4), parent=BUS_BODY)

# bumpers & headlights
box("BumperF", C_BUS, (0.3, Wd + 0.1, 0.28), (L / 2 + 0.02, 0, 0.82), M["grey"], bevel=0.12, parent=BUS_BODY)
box("BumperR", C_BUS, (0.3, Wd + 0.1, 0.28), (-L / 2 - 0.02, 0, 0.82), M["grey"], bevel=0.12, parent=BUS_BODY)
for s in (-1, 1):
    cylinder(f"TailLight{s}", C_BUS, 0.12, 0.06, (-L / 2 - 0.01, s * 0.95, 1.2), mat("Tail", srgb("#ff4d4d"), 0.3, emit=1.0), rot=(0, math.pi / 2, 0), seg=24, parent=BUS_BODY)

# face on the front: big eyes, smile, blush
FRONT_X = L / 2
BUS_EYES = []
for s in (-1, 1):
    eye_root = empty(f"BusEyeRoot{s}", C_BUS, (FRONT_X - 0.04, s * 0.58, 1.36), parent=BUS_BODY)
    white = sphere(f"BusEyeWhite{s}", C_BUS, 0.44, (0, 0, 0), M["white"], scale=(0.35, 1, 1.1), parent=eye_root)
    pupil = sphere(f"BusPupil{s}", C_BUS, 0.24, (0.12, -s * 0.03, 0.03), M["ink"], scale=(0.35, 1, 1.15), parent=eye_root)
    sphere(f"BusEyeHi{s}", C_BUS, 0.075, (0.2, 0.04, 0.13), M["white"], scale=(0.4, 1, 1), parent=eye_root)
    BUS_EYES.append(eye_root)
    sphere(f"BusBlush{s}", C_BUS, 0.17, (FRONT_X - 0.12, s * 1.0, 0.98), M["blush"], scale=(0.3, 1, 0.6), parent=BUS_BODY)
pts = []
for i in range(13):
    a = math.pi * (1.15 + 0.7 * i / 12)
    pts.append((FRONT_X + 0.02 - 0.02 * abs(math.sin(a)), 0.34 * math.cos(a), 1.06 + 0.2 * math.sin(a)))
poly_curve("BusSmile", C_BUS, pts, 0.045, M["ink"], parent=BUS_BODY)

# wheels
WHEELS = []
WHEEL_R = 0.7
for x in (-1.95, 1.95):
    for s in (-1, 1):
        wr = empty(f"Wheel{x}{s}", C_BUS, (x, s * (Wd / 2 - 0.12), WHEEL_R), parent=BUS)
        t = cylinder(f"Tire{x}{s}", C_BUS, WHEEL_R, 0.42, (0, 0, 0), M["tire"], rot=(math.pi / 2, 0, 0), seg=48, parent=wr, bevel=0.12)
        hub = cylinder(f"Hub{x}{s}", C_BUS, WHEEL_R * 0.6, 0.46, (0, 0, 0), M["white"], rot=(math.pi / 2, 0, 0), seg=48, parent=wr, bevel=0.03)
        cols = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#c77dff"]
        for k, c in enumerate(cols):
            a = k * 2 * math.pi / 5
            sphere(f"HubDot{x}{s}{k}", C_BUS, 0.075, (0.26 * math.cos(a), s * 0.235, 0.26 * math.sin(a)), srgb_mat(c), scale=(1, 0.4, 1), parent=wr, seg=16, rings=8)
        sphere(f"HubCap{x}{s}", C_BUS, 0.09, (0, s * 0.24, 0), M["grey"], scale=(1, 0.5, 1), parent=wr, seg=16, rings=8)
        WHEELS.append(wr)

# door panels (near side, -Y)
DOOR_PANELS = []
for k in (0, 1):
    p = box(f"DoorPanel{k}", C_BUS, (0.44, 0.06, 2.24), (DOOR_X - 0.22 + 0.44 * k, -Wd / 2 - 0.01, 0.78 + 1.12), M["mint"], bevel=0.04, parent=BUS_BODY)
    box(f"DoorGlass{k}", C_BUS, (0.32, 0.02, 1.0), (0, -0.035, 0.45), mat("DoorGlass", srgb("#cfefff"), 0.15), bevel=0.05, parent=p)
    DOOR_PANELS.append(p)
box("DoorStep", C_BUS, (0.86, 0.5, 0.08), (DOOR_X, -0.95, 0.8), M["yellow"], parent=BUS_BODY)

# wipers on the windshield bottom
WIPERS = []
for y in (-0.55, 0.35):
    pv = empty(f"WiperPivot{y}", C_BUS, (FRONT_X - 0.02, y, 2.08), parent=BUS_BODY)
    box(f"WiperArm{y}", C_BUS, (0.04, 0.04, 0.85), (0.02, 0, 0.42), M["ink"], parent=pv)
    box(f"WiperBlade{y}", C_BUS, (0.05, 0.07, 0.75), (0.05, 0.05, 0.5), M["ink"], bevel=0.02, parent=pv)
    WIPERS.append(pv)

# steering wheel
torus("Steering", C_BUS, 0.24, 0.035, (DRV_X + 0.3, -0.45, 2.3), M["ink"], rot=(0, math.radians(60), 0), parent=BUS_BODY)

# ------------------------------------------------------------------ characters in the bus
SEAT_Z = 2.52
CHAR["bear"] = make_bear("Bear", C_CHARS, (DRV_X - 0.05, -0.45, SEAT_Z + 0.05), parent=BUS_BODY)
CHAR["rabbit"] = make_rabbit("Rabbit", C_CHARS, (WIN_X[0], -0.3, SEAT_Z), parent=BUS_BODY)
CHAR["chick"] = make_chick("Chick", C_CHARS, (WIN_X[1], -0.3, SEAT_Z - 0.02), parent=BUS_BODY)
CHAR["cat"] = make_cat("Cat", C_CHARS, (WIN_X[2], -0.3, SEAT_Z), parent=BUS_BODY)
CHAR["pig"] = make_pig("Pig", C_CHARS, (WIN_X[3], -0.3, SEAT_Z), parent=BUS_BODY)
# cat & pig waiting at the bus stop (full bodies, walk in)
CHAR["cat_w"] = make_cat("CatWalk", C_CHARS, (0, 0, 0))
CHAR["pig_w"] = make_pig("PigWalk", C_CHARS, (0, 0, 0))
for k in ("cat_w", "pig_w"):
    root = CHAR[k]["root"]
    for s in (-1, 1):
        sphere(root.name + f"Foot{s}", C_CHARS, 0.11, (s * 0.15, -0.05, -0.72), M["cat" if k == "cat_w" else "pig"], scale=(1, 1.4, 0.6), parent=root)

# interior light so faces inside the bus read clearly
_il = bpy.data.lights.new("BusInterior", "AREA")
_il.shape = "RECTANGLE"; _il.size = 5.6; _il.size_y = 2.0; _il.energy = 420; _il.color = srgb("#fff4e0")
_ilo = bpy.data.objects.new("BusInterior", _il); link(_ilo, C_BUS); _ilo.parent = BUS_BODY
_ilo.location = (0, -0.3, ZT - 0.25)
_fl = bpy.data.lights.new("FaceFill", "AREA")
_fl.size = 6.0; _fl.energy = 450; _fl.color = srgb("#ffffff")
_flo = bpy.data.objects.new("FaceFill", _fl); link(_flo, C_BUS); _flo.parent = BUS_BODY
_flo.location = (1.0, -6.5, 3.0); _flo.rotation_euler = (math.radians(80), 0, 0)
_flo.visible_camera = False
_recv = bpy.data.collections.new("FillReceivers")
_recv.children.link(C_BUS)
_recv.children.link(C_CHARS)
_flo.light_linking.receiver_collection = _recv  # fill only the bus & characters, not the road
# ------------------------------------------------------------------ town
ROAD_LEN0, ROAD_LEN1 = -120, X_END + 120
RL = ROAD_LEN1 - ROAD_LEN0
RC = (ROAD_LEN0 + ROAD_LEN1) / 2
ground = box("Ground", C_WORLD, (RL + 400, 600, 0.2), (RC, 0, -0.1), M["grass"])
box("Road", C_WORLD, (RL, 10, 0.04), (RC, 0, 0.0), M["road"])
for s in (-1, 1):
    box(f"Walk{s}", C_WORLD, (RL, 3.2, 0.18), (RC, s * 6.6, 0.07), M["walk"])
    box(f"Curb{s}", C_WORLD, (RL, 0.25, 0.22), (RC, s * 5.05, 0.09), M["curb"])
dash = box("Dash", C_WORLD, (2.2, 0.22, 0.03), (ROAD_LEN0, 0.6, 0.03), M["line"])
arr = dash.modifiers.new("arr", "ARRAY")
arr.fit_type = "FIT_LENGTH"
arr.fit_length = RL
arr.use_relative_offset = False
arr.use_constant_offset = True
arr.constant_offset_displace = (4.5, 0, 0)

HOUSE_COLS = ["#ffcf56", "#ff8fab", "#8ecae6", "#b8e986", "#ffb4a2", "#cdb4db"]
ROOF_COLS = ["#e85d75", "#4d7cfe", "#ff7b2c", "#7b61ff", "#2ec4b6"]


def proto_house(i):
    c = new_coll(f"House{i}", C_PROTO)
    w, d, h = 5.0 + (i % 3) * 0.8, 4.5, 3.4 + (i % 2) * 1.2
    box(f"H{i}Body", c, (w, d, h), (0, 0, h / 2), srgb_mat(HOUSE_COLS[i % 6]), bevel=0.15)
    bm = bmesh.new()
    rw, rd, rh = w / 2 + 0.45, d / 2 + 0.5, 2.0 + (i % 3) * 0.4
    vs = [bm.verts.new(v) for v in ((-rw, -rd, 0), (-rw, rd, 0), (-rw, 0, rh), (rw, -rd, 0), (rw, rd, 0), (rw, 0, rh))]
    for f in ((0, 2, 1), (3, 4, 5), (0, 3, 5, 2), (1, 2, 5, 4), (0, 1, 4, 3)):
        bm.faces.new([vs[j] for j in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    roof = mesh_obj(f"H{i}Roof", bm, c, srgb_mat(ROOF_COLS[i % 5]), smooth_shade=False)
    roof.location = (0, 0, h - 0.05)
    rb = roof.modifiers.new("bevel", "BEVEL"); rb.width = 0.12; rb.segments = 3
    for wx in (-w / 4, w / 4):
        box(f"H{i}Win{wx}", c, (1.0, 0.1, 1.0), (wx, -d / 2 - 0.02, h * 0.62), M["cream"], bevel=0.12)
    box(f"H{i}Door", c, (0.9, 0.1, 1.7), (0, -d / 2 - 0.02, 0.85), M["trunk"], bevel=0.1)
    return c


def proto_tree(i):
    c = new_coll(f"Tree{i}", C_PROTO)
    h = 2.2 + i * 0.5
    cylinder(f"T{i}Trunk", c, 0.22, h, (0, 0, h / 2), M["trunk"], seg=16)
    greens = ["#5cc46a", "#4fb35f", "#7bd389"]
    g = srgb_mat(greens[i % 3])
    sphere(f"T{i}Top", c, 1.3, (0, 0, h + 0.7), g)
    sphere(f"T{i}L", c, 0.95, (-0.85, 0, h + 0.1), g)
    sphere(f"T{i}R", c, 0.95, (0.85, 0.1, h + 0.15), g)
    return c


def proto_bush(i):
    c = new_coll(f"Bush{i}", C_PROTO)
    g = srgb_mat(["#5cc46a", "#7bd389"][i % 2])
    for k in range(3):
        sphere(f"B{i}_{k}", c, 0.55 - k * 0.08, ((k - 1) * 0.6, 0, 0.35), g)
    flower = srgb_mat(["#ff6b6b", "#ffd93d", "#ff9ff3"][i % 3])
    for k in range(4):
        sphere(f"BF{i}_{k}", c, 0.09, ((k - 1.5) * 0.4, -0.45, 0.55 + 0.1 * (k % 2)), flower, seg=12, rings=6)
    return c


HOUSES = [proto_house(i) for i in range(6)]
TREES = [proto_tree(i) for i in range(3)]
BUSHES = [proto_bush(i) for i in range(2)]


def instance(coll_src, loc, rot_z=0.0, scale=1.0):
    o = bpy.data.objects.new(coll_src.name + "_inst", None)
    o.instance_type = "COLLECTION"
    o.instance_collection = coll_src
    o.location = loc
    o.rotation_euler = (0, 0, rot_z)
    o.scale = (scale, scale, scale)
    return link(o, C_WORLD)


x = ROAD_LEN0
k = 0
while x < ROAD_LEN1:
    r = random.random()
    if r < 0.6:
        instance(HOUSES[k % 6], (x, 12.5 + random.random() * 1.5, 0), 0, 1.0)
        x += 7.5
    else:
        instance(TREES[k % 3], (x, 11 + random.random() * 3, 0), random.random() * 6, 0.9 + random.random() * 0.4)
        x += 4.5
    if random.random() < 0.5:
        instance(TREES[(k + 1) % 3], (x - 2, 17 + random.random() * 4, 0), random.random() * 6, 1.0 + random.random() * 0.5)
    k += 1
x = ROAD_LEN0
while x < ROAD_LEN1:  # near side: low bushes only (camera looks over them)
    instance(BUSHES[int(x) % 2], (x, -9.2 - random.random() * 1.0, 0), 0, 0.8 + random.random() * 0.3)
    x += 6 + random.random() * 6
# distant hills
x = ROAD_LEN0 - 100
while x < ROAD_LEN1 + 100:
    s = 25 + random.random() * 30
    sphere("Hill", C_WORLD, 1, (x, 70 + random.random() * 60, -s * 0.45), srgb_mat(random.choice(["#a6e3a1", "#8fd88a", "#b5e8a8"])),
           scale=(s * 1.6, s, s), seg=32, rings=16)
    x += s * 1.5

# ------------------------------------------------------------------ sky rig (sun, clouds, rainbow) follows the camera loosely
SKY = empty("SkyRig", C_WORLD)
sun_ball = sphere("SunBall", C_WORLD, 5, (40, 160, 55), M["sunball"], parent=SKY)
CLOUDS = []
for i in range(14):
    cg = empty(f"Cloud{i}", C_WORLD, (-150 + i * 26 + random.random() * 10, 120 + random.random() * 60, 28 + random.random() * 22), parent=SKY)
    s = 2.5 + random.random() * 2.5
    for j, (dx, dz, r) in enumerate([(-1.5, 0, 1.2), (0, 0.5, 1.7), (1.6, 0.1, 1.3), (0.6, -0.4, 1.2), (-0.6, -0.4, 1.1)]):
        sphere(f"Cloud{i}_{j}", C_WORLD, r * s, (dx * s, 0, dz * s), M["cloud"], scale=(1, 0.6, 1), parent=cg, seg=24, rings=12)
    CLOUDS.append(cg)
RAINBOW = empty("Rainbow", C_WORLD, (-10, 140, -5), parent=SKY)
for i, c in enumerate(["#ff595e", "#ff924c", "#ffca3a", "#8ac926", "#1982c4", "#6a4c93"]):
    torus(f"RainbowBand{i}", C_WORLD, 60 - i * 2.4, 1.2, (0, 0, 0), mat("RB" + c, srgb(c), 0.6, emit=0.6),
          rot=(math.pi / 2, 0, 0), parent=RAINBOW, arc=(0.0, math.pi))

# ------------------------------------------------------------------ props: bus stop and traffic light
STOP_X = X_DOOR_STOP - 3.2
stop = empty("BusStop", C_WORLD, (STOP_X, -5.6, 0))
cylinder("StopPole", C_WORLD, 0.07, 3.0, (0, 0, 1.5), M["pole"], seg=16, parent=stop)
disc = cylinder("StopSign", C_WORLD, 0.55, 0.08, (0, 0, 3.1), srgb_mat("#ff6b6b"), rot=(math.pi / 2, 0, 0), seg=40, parent=stop, bevel=0.02)
torus("StopRing", C_WORLD, 0.55, 0.05, (0, 0, 3.1), M["white"], rot=(math.pi / 2, 0, 0), parent=stop)
text("StopText1", C_WORLD, "バス", 0.38, (0, -0.06, 3.18), M["white"], parent=stop)
text("StopText2", C_WORLD, "てい", 0.22, (0, -0.06, 2.88), M["white"], parent=stop)
box("Bench", C_WORLD, (1.8, 0.5, 0.1), (-1.6, -0.3, 0.5), M["trunk"], bevel=0.03, parent=stop)
for dx in (-2.3, -0.9):
    box("BenchLeg", C_WORLD, (0.1, 0.4, 0.45), (dx, -0.3, 0.25), M["pole"], parent=stop)

SIG_X = X_SIG_STOP + 3.5 + 4.0
sig = empty("TrafficLight", C_WORLD, (SIG_X, -5.5, 0))
cylinder("SigPole", C_WORLD, 0.09, 4.3, (0, 0, 2.15), M["pole"], seg=16, parent=sig)
box("SigBox", C_WORLD, (0.6, 0.5, 1.7), (0, 0, 4.6), srgb_mat("#39414f"), bevel=0.2, parent=sig)
LAMPS = {}
for i, (n, c) in enumerate((("red", "#ff4d4d"), ("yellow", "#ffd23f"), ("green", "#3ddc84"))):
    m_ = bpy.data.materials.new("Lamp_" + n)
    m_.use_nodes = True
    b = m_.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb("#4a5260"), 1)
    b.inputs["Emission Color"].default_value = (*srgb(c), 1)
    b.inputs["Emission Strength"].default_value = 0.0
    sphere("Lamp" + n, C_WORLD, 0.2, (0, -0.22, 5.1 - i * 0.5), m_, scale=(1, 0.5, 1), parent=sig, seg=24, rings=12)
    LAMPS[n] = m_

# ------------------------------------------------------------------ FX: door puffs, wheel swirl rings
PUFFS = [sphere(f"Puff{i}", C_FX, 0.3, (0, 0, 0), M["cloud"], seg=16, rings=8) for i in range(6)]
SWIRL = []
for i, c in enumerate(["#ff6b6b", "#ffd93d", "#4d96ff"]):
    sw = torus(f"Swirl{i}", C_FX, 0.85 + i * 0.16, 0.045, (0, 0, 0), mat("SW" + c, srgb(c), 0.4, emit=1.2),
               rot=(math.pi / 2, 0, 0), arc=(0.0, 1.9))
    SWIRL.append(sw)

# ------------------------------------------------------------------ particles: rain (wiper verse) and confetti (last verse)
def particle_emitter(name, x0, x1, y0, y1, z, f0, f1, count, life, inst_coll, gravity, vel_z, size, rand_size=0.3):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
    em = mesh_obj(name, bm, C_FX, None, smooth_shade=False)
    em.scale = (x1 - x0, y1 - y0, 1)
    em.location = ((x0 + x1) / 2, (y0 + y1) / 2, z)
    em.rotation_euler = (math.pi, 0, 0)  # emit downward
    ps = em.modifiers.new(name + "PS", "PARTICLE_SYSTEM").particle_system
    st = ps.settings
    st.count = count
    st.frame_start, st.frame_end = f0, f1
    st.lifetime = life
    st.emit_from = "FACE"
    st.normal_factor = vel_z
    st.effector_weights.gravity = gravity
    st.render_type = "COLLECTION"
    st.instance_collection = inst_coll
    st.use_collection_pick_random = True
    st.particle_size = size
    st.size_random = rand_size
    st.use_rotations = True
    st.rotation_mode = "VEL"
    st.phase_factor_random = 2.0
    st.use_dynamic_rotation = True
    st.angular_velocity_mode = "RAND"
    st.angular_velocity_factor = 6.0
    st.brownian_factor = 0.0
    em.show_instancer_for_render = False
    ps.seed = 11
    return em, st


C_RAIN = new_coll("RainDrop", C_PROTO)
drop = sphere("Drop", C_RAIN, 0.5, (0, 0, 0), mat("Drop", srgb("#e8f4ff"), 0.1, emit=0.6), scale=(0.05, 0.05, 1.0), seg=8, rings=6)
v1 = V[1]
f_rain0 = int((v1["start"] - 1.0) * FPS)
f_rain1 = int((v1["end"] + 0.5) * FPS)
rx0, rx1 = bus_x(v1["start"] - 1.0) - 10, bus_x(v1["end"] + 1) + 40
_, rain_st = particle_emitter("RainEmitter", rx0, rx1, -14, 8, 16, f_rain0, f_rain1, 220000, 22, C_RAIN, 1.0, 14.0, 0.35, 0.2)
rain_st.angular_velocity_factor = 0.0
rain_st.use_dynamic_rotation = False
rain_st.rotation_mode = "VEL"

C_CONF = new_coll("Confetti", C_PROTO)
for i, c in enumerate(["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#c77dff", "#ff9ff3"]):
    box(f"Conf{i}", C_CONF, (1.0, 0.6, 0.04), (0, 0, 0), mat("CF" + c, srgb(c), 0.4, emit=0.3))
v7 = V[7]
f_c0 = int((v7["lines"][0]["chunks"][6]["t"] - 0.6) * FPS)
f_c1 = int((OS + 3.0) * FPS)
cx0, cx1 = bus_x(v7["start"]) - 20, bus_x(OS + 2) + 25
_, conf_st = particle_emitter("ConfettiEmitter", cx0, cx1, -9, 6, 11, f_c0, f_c1, 14000, 150, C_CONF, 0.08, 0.5, 0.12, 0.4)
conf_st.brownian_factor = 0.6

# ------------------------------------------------------------------ world (sky gradient: day / rain / sunset)
world = bpy.data.worlds.new("Sky")
scene.world = world
world.use_nodes = True
nt = world.node_tree
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputWorld")
tc = nt.nodes.new("ShaderNodeTexCoord")
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
nt.links.new(tc.outputs["Generated"], sep.inputs[0])


def ramp(c0, c1, c2):
    r = nt.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position = 0.0
    r.color_ramp.elements[0].color = (*srgb(c0), 1)
    r.color_ramp.elements[1].position = 0.55
    r.color_ramp.elements[1].color = (*srgb(c2), 1)
    e = r.color_ramp.elements.new(0.08)
    e.color = (*srgb(c1), 1)
    nt.links.new(sep.outputs["Z"], r.inputs[0])
    return r


day = ramp("#eaf8ff", "#bfe7ff", "#5ab8f5")
rain = ramp("#d5dde8", "#b3c2d6", "#7f93b0")
sunset = ramp("#ffe6a8", "#ffb48a", "#ff8a6a")
mix_rain = nt.nodes.new("ShaderNodeMix"); mix_rain.data_type = "RGBA"; mix_rain.name = "MixRain"
nt.links.new(day.outputs[0], mix_rain.inputs[6]); nt.links.new(rain.outputs[0], mix_rain.inputs[7])
mix_sun = nt.nodes.new("ShaderNodeMix"); mix_sun.data_type = "RGBA"; mix_sun.name = "MixSunset"
nt.links.new(mix_rain.outputs[2], mix_sun.inputs[6]); nt.links.new(sunset.outputs[0], mix_sun.inputs[7])
bg_cam = nt.nodes.new("ShaderNodeBackground"); bg_cam.inputs[1].default_value = 1.0
nt.links.new(mix_sun.outputs[2], bg_cam.inputs[0])
bg_light = nt.nodes.new("ShaderNodeBackground"); bg_light.name = "FillLight"
bg_light.inputs[0].default_value = (*srgb("#cfeaff"), 1)
bg_light.inputs[1].default_value = 0.75
lp = nt.nodes.new("ShaderNodeLightPath")
mixs = nt.nodes.new("ShaderNodeMixShader")
nt.links.new(lp.outputs["Is Camera Ray"], mixs.inputs[0])
nt.links.new(bg_light.outputs[0], mixs.inputs[1])
nt.links.new(bg_cam.outputs[0], mixs.inputs[2])
nt.links.new(mixs.outputs[0], out.inputs[0])

sun_data = bpy.data.lights.new("Sun", "SUN")
sun_data.energy = 3.6
sun_data.angle = math.radians(12)
sun_data.color = srgb("#fff1d6")
sun = bpy.data.objects.new("Sun", sun_data)
link(sun, scene.collection)
sun.rotation_euler = Euler((math.radians(48), math.radians(-12), math.radians(-35)))

# ------------------------------------------------------------------ camera
cam_data = bpy.data.cameras.new("Cam")
cam_data.lens = 35
cam_data.clip_end = 800
cam = bpy.data.objects.new("Cam", cam_data)
link(cam, scene.collection)
scene.camera = cam


def shot_default(bx, t):
    return (bx + 5.0, -17.0, 4.2), (bx + 0.6, 0.0, 2.0), 35


def cam_at(t):
    bx = bus_x(t)
    pos, tgt, lens = shot_default(bx, t)
    # intro: wide, bus low in frame so the title fits above
    iw = 1 - smooth(IE - 1.6, IE - 0.2, t)
    if iw > 0:
        p2, t2, l2 = (2.0, -21.0, 3.2), (0.0, 0.0, 4.6), 32
        p_follow, t_follow, _ = shot_default(bx, t)
        return vlerp(p_follow, p2, iw), vlerp(t_follow, t2, iw), lerp(lens, l2, iw)
    v0, v1, v2, v3, v4, v5, v6 = V[0], V[1], V[2], V[3], V[4], V[5], V[6]
    shots = [
        (v0["lines"][1]["t0"] - 0.2, v0["lines"][2]["t1"] - 0.2, (bx + 4.4, BUS_Y + -6.2, 0.9), (bx + 2.0, BUS_Y + -1.3, 0.85), 30),
        (v1["start"] - 0.45, v1["end"] - 0.45, (bx + 13.0, BUS_Y + -1.2, 2.3), (bx + 3.0, BUS_Y + -0.1, 2.0), 38, True),
        (v2["lines"][1]["t0"] - 0.2, v2["lines"][2]["t1"] - 0.2, (bx + 10.0, BUS_Y + -8.0, 2.0), (bx + 3.2, BUS_Y + -0.4, 1.7), 32),
        (v3["start"] + 0.6, v3["lines"][3]["t1"] - 0.3, (bx - 0.2, BUS_Y + -11.0, 2.4), (bx - 0.4, BUS_Y + -2.8, 1.8), 30),
        (v4["start"] + 0.8, v4["lines"][3]["t1"] - 0.3, (bx + 7.5, BUS_Y + -15.5, 3.0), (bx + 4.5, BUS_Y + -2.0, 2.4), 30),
        (v5["start"] + 0.4, v5["lines"][3]["t1"] - 0.3, (bx + WIN_X[1] + 0.9, BUS_Y + -4.6, 2.8), (bx + WIN_X[1], BUS_Y + 0.0, 2.45), 38),
        (v6["start"] + 0.4, v6["lines"][3]["t1"] - 0.3, (bx + DRV_X + 1.3, BUS_Y + -4.4, 2.9), (bx + DRV_X - 0.1, BUS_Y + -0.4, 2.5), 38),
    ]
    for sh in shots:
        a, b, p2, t2, l2 = sh[:5]
        cut = len(sh) > 5
        if cut:  # hard cut (hidden by the overlay wipe)
            if a <= t < b:
                return p2, t2, l2
            continue
        wgt = smooth(a - 0.7, a, t) * (1 - smooth(b, b + 0.7, t))
        if wgt > 0:
            return vlerp(pos, p2, wgt), vlerp(tgt, t2, wgt), lerp(lens, l2, wgt)
    # last verse: slow push-in and gentle arc
    v7 = V[7]
    k = smooth(v7["start"], v7["end"], t) * (1 - smooth(OS + 0.5, OS + 2.0, t))
    if k > 0:
        ang = 0.25 * k
        pos = (bx + 5.0 + 6 * math.sin(ang), -17.0 + 2.5 * k, 4.2 + 1.0 * k)
    # outro: camera stops, bus drives away
    if t > OS + 1.5:
        bx0 = bus_x(OS + 1.5)
        pos, tgt, lens = shot_default(bx0, t)
        tgt = (lerp(tgt[0], tgt[0] + 6, smooth(OS + 2, OS + 6, t)), tgt[1], lerp(tgt[2], 4.5, smooth(OS + 3, OS + 6, t)))
    return pos, tgt, lens


# ------------------------------------------------------------------ baking helpers
def fc_bake(id_, path, index, values, interp="LINEAR"):
    if id_.animation_data is None:
        id_.animation_data_create()
    if id_.animation_data.action is None:
        id_.animation_data.action = bpy.data.actions.new(id_.name + "Action")
    act = id_.animation_data.action
    fc = act.fcurves.find(path, index=index) or act.fcurves.new(path, index=index)
    # drop redundant runs to keep the file small
    keys = []
    for f, v in zip(FRAMES, values):
        if len(keys) >= 2 and abs(keys[-1][1] - v) < 1e-6 and abs(keys[-2][1] - v) < 1e-6:
            keys[-1] = (f, v)
        else:
            keys.append((f, v))
    fc.keyframe_points.add(len(keys))
    co = [c for kv in keys for c in kv]
    fc.keyframe_points.foreach_set("co", co)
    ip = {"CONSTANT": 0, "LINEAR": 1}[interp]
    fc.keyframe_points.foreach_set("interpolation", [ip] * len(keys))
    fc.update()


def bake_vec(obj, path, fn, n=3, interp="LINEAR"):
    vals = [fn(t) for t in T]
    for i in range(n):
        fc_bake(obj, path, i, [v[i] for v in vals], interp)


# bus root: position
bake_vec(BUS, "location", lambda t: (bus_x(t), BUS_Y, 0))


def body_anim(t):
    hop = 0.07 * bounce(t) if bus_moving(t) else 0.0
    sq = 0.0
    p, age = last_pop(t, None, 0.35)
    if p is not None and p["verse"] in (2, 4, 7):
        sq = math.sin(math.pi * age / 0.35)
    return hop, sq


bake_vec(BUS_BODY, "location", lambda t: (0, 0, body_anim(t)[0]))
bake_vec(BUS_BODY, "scale", lambda t: (1 + 0.04 * body_anim(t)[1], 1 + 0.02 * body_anim(t)[1], 1 - 0.06 * body_anim(t)[1]))
for wr in WHEELS:
    bake_vec(wr, "rotation_euler", lambda t: (0, bus_x(t) / WHEEL_R, 0))


# bus eyes: blink + look around
def bus_eye_scale(t):
    blink = 0.12 if (t % 4.3) < 0.12 else 1.0
    return (1, 1, blink)


for e in BUS_EYES:
    bake_vec(e, "scale", bus_eye_scale)

# door
def door_open(t):
    v = V[3]
    a = v["lines"][0]["chunks"][6]["t"]
    c = v["lines"][3]["chunks"][6]["t"]
    return smooth(a - 0.05, a + 0.35, t) * (1 - smooth(c - 0.05, c + 0.45, t))


for k, p in enumerate(DOOR_PANELS):
    x0 = p.location.x
    s = -1 if k == 0 else 1
    bake_vec(p, "location", lambda t, x0=x0, s=s: (x0 + s * 0.42 * door_open(t), p.location.y, p.location.z))


# wipers: one sweep per beat while it rains
def wiper_angle(t):
    v = V[1]
    on = smooth(v["start"] - 0.6, v["start"], t) * (1 - smooth(v["end"], v["end"] + 0.4, t))
    ph = t / BEAT
    k = (1 - math.cos(math.pi * (ph % 1))) / 2
    sweep = k if int(ph) % 2 == 0 else 1 - k
    return lerp(math.radians(-80), math.radians(65), on * sweep) if on > 0 else math.radians(-80)


for wp in WIPERS:
    bake_vec(wp, "rotation_euler", lambda t: (wiper_angle(t), 0, 0))

# characters: bob on the beat, happy squint on their verse, face the camera / the road
VERSE_OF = {"chick": 5, "bear": 6}


def is_happy(name, t):
    if happy_in(t, 7):
        return True
    if name in VERSE_OF and happy_in(t, VERSE_OF[name]):
        return True
    return False


def in_front_view(t):
    return V[1]["start"] - 0.45 <= t < V[2]["start"] - 0.45


for i, name in enumerate(["rabbit", "chick", "cat", "pig", "bear"]):
    ch = CHAR[name]
    base = ch["root"].location.copy()
    ph = i * 0.13

    def loc_fn(t, base=base, ph=ph, name=name):
        amp = 0.09 if is_happy(name, t) else 0.025
        return (base.x, base.y, base.z + amp * bounce(t + ph * BEAT))

    bake_vec(ch["root"], "location", loc_fn)

    def rot_fn(t, name=name, ph=ph):
        # bear turns to look ahead in the front view; everybody tilts a bit on the beat
        yaw = 0.25
        if name == "bear":
            yaw = lerp(0.3, 1.25, 1.0 if in_front_view(t) else 0.0)
        tilt = 0.08 * math.sin(math.pi * 2 * ((t / BEAT) / 2 + ph))
        return (0, tilt, yaw)

    bake_vec(ch["head"], "rotation_euler", rot_fn)
    for e in ch["eyes"]:
        def eye_fn(t, name=name):
            blink = (t + len(name) * 0.7) % 3.7 < 0.1
            z = 0.28 if is_happy(name, t) else (0.15 if blink else 1.0)
            return (1, 1, z)
        bake_vec(e, "scale", eye_fn)


def bear_wave(t):
    w = 1.0 if happy_in(t, 6) else 0.0
    w = max(w, smooth(V[6]["start"], V[6]["start"] + 0.3, t) * (1 - smooth(V[6]["end"] - 0.5, V[6]["end"], t)) * 0.0)
    a = math.sin(t * 13) * 0.45
    return (0, lerp(0.0, -2.4 + a, w), 0)


bake_vec(CHAR["bear"]["shoulder"], "rotation_euler", bear_wave)


# cat & pig: wait at the stop, hop into the door, then appear in their windows
def boarded(name, t):
    v = V[3]
    return t > (v["lines"][1]["t1"] - 0.2 if name == "cat" else v["lines"][2]["t1"])


for name in ("cat", "pig"):
    bake_vec(CHAR[name]["root"], "hide_render", lambda t, name=name: (0.0 if boarded(name, t) else 1.0,), n=1, interp="CONSTANT")
    for o in CHAR[name]["root"].children_recursive:
        pass

v3 = V[3]
door_world_x = X_DOOR_STOP + DOOR_X
walk_specs = {"cat_w": (STOP_X + 1.0, v3["lines"][1]["t0"] - 0.3, v3["lines"][1]["t1"] - 0.2),
              "pig_w": (STOP_X - 0.2, v3["lines"][2]["t0"] - 0.6, v3["lines"][2]["t1"])}
for key, (home, t_go, t_in) in walk_specs.items():
    root = CHAR[key]["root"]

    def walk_loc(t, home=home, t_go=t_go, t_in=t_in):
        k = smooth(t_go, t_in, t)
        x = lerp(home, door_world_x, k)
        y = lerp(-5.9, -3.3, k)
        hop = abs(math.sin(k * math.pi * 3)) * 0.6 * (1.0 if 0 < k < 1 else 0.0)
        idle = 0.05 * bounce(t)
        z = 0.97 + hop + idle
        return (x, y, z)

    bake_vec(root, "location", walk_loc)
    bake_vec(root, "scale", lambda t, t_go=t_go, t_in=t_in: tuple([1 - 0.5 * smooth(0.75, 1, smooth(t_go, t_in, t))] * 3))
    bake_vec(root, "hide_render", lambda t, t_in=t_in: (1.0 if (t > t_in + 0.05 or t < V[2]["start"] or t > V[4]["start"] + 3) else 0.0,), n=1, interp="CONSTANT")
    bake_vec(root, "rotation_euler", lambda t, t_go=t_go: (0, 0, 0.35 if t < t_go else -0.6))
    # their face looks happy once they start hopping
    for e in CHAR[key]["eyes"]:
        bake_vec(e, "scale", lambda t, t_go=t_go: (1, 1, 0.28 if t > t_go else 1.0))

# hide_render on parents does not hide children in Cycles, so drive every child object too
def propagate_hide(root):
    act = root.animation_data.action
    src = act.fcurves.find("hide_render")
    for ch in root.children_recursive:
        if ch.type in ("MESH", "CURVE", "FONT"):
            if ch.animation_data is None:
                ch.animation_data_create()
            if ch.animation_data.action is None:
                ch.animation_data.action = bpy.data.actions.new(ch.name + "Action")
            fc = ch.animation_data.action.fcurves.new("hide_render")
            n = len(src.keyframe_points)
            fc.keyframe_points.add(n)
            co = [0.0] * (2 * n)
            src.keyframe_points.foreach_get("co", co)
            fc.keyframe_points.foreach_set("co", co)
            fc.keyframe_points.foreach_set("interpolation", [0] * n)
            fc.update()


for key in ("cat", "pig", "cat_w", "pig_w"):
    propagate_hide(CHAR[key]["root"])


# traffic light
def lamp_state(t):
    v = V[4]
    red0, green0 = v["start"] - 1.0, v["lines"][4]["t0"] - 0.1
    if red0 - 1.2 < t < red0:
        return "yellow"
    if red0 <= t < green0:
        return "red"
    return "green"


for n, m_ in LAMPS.items():
    fc_bake(m_.node_tree, 'nodes["Principled BSDF"].inputs["Emission Strength"].default_value', 0,
            [4.0 if lamp_state(t) == n else 0.0 for t in T], "CONSTANT")


# door puffs on the door pops
def puff_state(i, t):
    p, age = last_pop(t, 3, 1.0)
    if p is None:
        return (0, 0, -50), (0.001,) * 3
    bx = bus_x(t)
    x = bx + DOOR_X + (i - 2.5) * 0.35 + age * (i - 2.5) * 0.5
    z = 0.4 + age * 1.2 + (i % 2) * 0.2
    s = (0.5 + age * 1.2) * (1 - age)
    return (x, -3.3, z), (max(s, 0.001),) * 3


for i, pf in enumerate(PUFFS):
    bake_vec(pf, "location", lambda t, i=i: puff_state(i, t)[0])
    bake_vec(pf, "scale", lambda t, i=i: puff_state(i, t)[1])


# wheel swirl (tire verse)
def swirl_k(t):
    v = V[0]
    a = v["lines"][0]["chunks"][6]["t"]
    return smooth(a - 0.2, a, t) * (1 - smooth(v["lines"][3]["t1"], v["lines"][3]["t1"] + 0.4, t))


for i, sw in enumerate(SWIRL):
    bake_vec(sw, "location", lambda t: (bus_x(t) + 1.95, BUS_Y - 1.3, WHEEL_R))
    bake_vec(sw, "rotation_euler", lambda t, i=i: (math.pi / 2, -t * 5 - i * 2.0, 0))
    bake_vec(sw, "scale", lambda t: (max(swirl_k(t), 0.001),) * 3)

# camera
cam_vals = [cam_at(t) for t in T]
prev = None
locs, rots, lenses = [], [], []
for pos, tgt, lens in cam_vals:
    d = Vector(tgt) - Vector(pos)
    q = d.to_track_quat("-Z", "Y")
    e = q.to_euler("XYZ", prev) if prev else q.to_euler("XYZ")
    prev = e
    locs.append(pos)
    rots.append(tuple(e))
    lenses.append(lens)
for i in range(3):
    fc_bake(cam, "location", i, [p[i] for p in locs])
    fc_bake(cam, "rotation_euler", i, [r[i] for r in rots])
fc_bake(cam_data, "lens", 0, lenses)

# sky rig follows the camera (very distant things)
bake_vec(SKY, "location", lambda t: (cam_at(t)[0][0] * 0.97, 0, 0))


def rainbow_k(t):
    return smooth(V[7]["bar1"], V[7]["bar1"] + 3, t) * (1 - smooth(OS + 6, OS + 9, t))


bake_vec(RAINBOW, "scale", lambda t: (max(rainbow_k(t), 0.001),) * 3)
for i, cg in enumerate(CLOUDS):
    x0 = cg.location.x
    bake_vec(cg, "location", lambda t, x0=x0, cg=cg: (x0 + t * 0.6, cg.location.y, cg.location.z))


# light & sky moods
def rain_k(t):
    v = V[1]
    return smooth(v["start"] - 0.6, v["start"] - 0.45, t) * (1 - smooth(v["end"] - 0.5, v["end"] - 0.4, t))


def sunset_k(t):
    return smooth(V[7]["start"] + 4, OS + 4, t)


fc_bake(nt, 'nodes["MixRain"].inputs[0].default_value', 0, [rain_k(t) for t in T])
fc_bake(nt, 'nodes["MixSunset"].inputs[0].default_value', 0, [sunset_k(t) for t in T])
fc_bake(sun_data, "energy", 0, [lerp(lerp(2.8, 1.0, rain_k(t)), 2.2, sunset_k(t)) for t in T])
for i, (a, b) in enumerate(zip(srgb("#fff1d6"), srgb("#ffb07a"))):
    fc_bake(sun_data, "color", i, [lerp(a, b, sunset_k(t)) for t in T])
fc_bake(sun, "rotation_euler", 0, [math.radians(lerp(48, 72, sunset_k(t))) for t in T])
fill = nt.nodes["FillLight"]
for i, (a, b, c) in enumerate(zip(srgb("#cfeaff"), srgb("#c3cfdf"), srgb("#ffd9c2"))):
    fc_bake(nt, 'nodes["FillLight"].inputs[0].default_value', i, [lerp(lerp(a, b, rain_k(t)), c, sunset_k(t)) for t in T])

# ------------------------------------------------------------------ render settings
r = scene.render
r.engine = "CYCLES"
r.resolution_x, r.resolution_y = 960, 540
r.resolution_percentage = 100
r.use_persistent_data = True
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGB"
r.use_overwrite = False
r.use_placeholder = True
cy = scene.cycles
cy.device = "CPU"
cy.samples = 8
cy.adaptive_threshold = 0.08
cy.use_denoising = True
cy.denoiser = "OPENIMAGEDENOISE"
cy.max_bounces = 2
cy.diffuse_bounces = 1
cy.glossy_bounces = 1
cy.transmission_bounces = 1
cy.transparent_max_bounces = 4
cy.caustics_reflective = False
cy.caustics_refractive = False
cy.blur_glossy = 1.0
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.view_settings.exposure = -0.35

bpy.context.view_layer.layer_collection.children['Prototypes'].exclude = True
# emissive props glow visually but must not be sampled as lights (rain/confetti particles would explode the light tree)
for m_ in bpy.data.materials:
    m_.cycles.emission_sampling = "NONE"
bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT, compress=True)
print("SAVED", BLEND_OUT, "frames", NFRAMES, "door_stop_x", round(X_DOOR_STOP, 2), "sig_stop_x", round(X_SIG_STOP, 2))
