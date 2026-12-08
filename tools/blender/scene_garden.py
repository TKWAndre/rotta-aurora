"""4. Il Giardino dei Giganti: rovine, testa di pietra semisepolta con occhio verde acqua, nebbia teal, lucciole."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

sc = reset(44)
sc.eevee.volumetric_end = 300

TEAL = (0.1, 1.0, 0.85)
cam = camera((12, -44, 7), (-1, 0, 11), lens=30)
bpy.context.view_layer.update()
world_sky(zenith=(0.003, 0.015, 0.03), horizon=(0.02, 0.09, 0.12), low=(0.03, 0.12, 0.14), stars=1.0,
          volume_density=0.0012, volume_color=(0.4, 0.9, 0.85), volume_aniso=0.3, volume_size=400)
moon(cam, -0.3, 0.3, frac=0.035, dist=500, strength=5, colA=(0.7, 0.9, 0.9), colB=(0.95, 1, 0.95),
     light_col=(0.5, 0.8, 0.9), light_str=1.0)

isl = Island((0, 10, 0), R=60, top_h=3.0, depth=60, seed=21, plateau=0.6)
moss = mat_rock("Moss", (0.015, 0.05, 0.03), (0.05, 0.12, 0.06), scale=0.4, bump=0.3)
rock = mat_rock("Rock", (0.04, 0.05, 0.05), (0.15, 0.16, 0.15), scale=0.05)
isl.build(moss, rock)
stone = mat_rock("Stone", (0.2, 0.21, 0.2), (0.45, 0.45, 0.42), scale=0.08, bump=0.6,
                 top_col=(0.06, 0.16, 0.06), top_thresh=0.45)

# ---- giant head ----
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=64, radius=1.0)
def sstep(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)

for v in bm.verts:
    n = v.co.normalized()
    p_ = 3.2
    k = (abs(n.x) ** p_ + abs(n.y) ** p_ + abs(n.z) ** p_) ** (1 / p_)
    q = n / k
    x, y, z = q
    front = sstep(0.55, 0.9, -y)
    d = 0.0
    # nose: wedge growing downward from brow to tip
    nz_ = sstep(0.18, 0.05, z) * sstep(-0.32, -0.2, z)
    d += 0.45 * nz_ * (1 - sstep(0.06, 0.16 + 0.1 * sstep(0.1, -0.3, z), abs(x))) * (0.35 + 0.65 * sstep(0.15, -0.25, z))
    # brow ridge
    d += 0.16 * sstep(0.12, 0.2, z) * sstep(0.4, 0.3, z) * (1 - sstep(0.55, 0.7, abs(x)))
    # eye sockets (deep)
    for ex in (-0.3, 0.3):
        r = math.hypot((x - ex) / 1.4, (z - 0.06) / 1.0)
        d -= 0.22 * (1 - sstep(0.08, 0.17, r))
    # cheekbones
    d += 0.06 * sstep(-0.05, -0.15, z) * sstep(-0.35, -0.2, z) * sstep(0.2, 0.4, abs(x)) * (1 - sstep(0.5, 0.7, abs(x)))
    # lips + mouth
    mw = 1 - sstep(0.2, 0.3, abs(x))
    d += 0.08 * mw * sstep(-0.32, -0.36, z) * sstep(-0.48, -0.4, z)
    d -= 0.06 * mw * (1 - sstep(0.0, 0.02, abs(z + 0.4)))
    # chin
    d += 0.07 * sstep(-0.55, -0.62, z) * sstep(-0.85, -0.75, z) * (1 - sstep(0.2, 0.32, abs(x)))
    q = Vector((x, y - d * front, z))
    q += n * (0.05 * noise.noise(n * 5) + 0.02 * noise.noise(n * 15))
    q.x *= 0.78
    q.z *= 1.15
    v.co = q
for f in bm.faces:
    f.smooth = True
me = bpy.data.meshes.new("Head")
bm.to_mesh(me)
bm.free()
me.materials.append(stone)
head = bpy.data.objects.new("Head", me)
sc.collection.objects.link(head)
HS = 12.5
head.scale = (HS, HS, HS)
head.location = (-4, 8, isl.height(-4, 8) + 8.5)
head.rotation_euler = (math.radians(-4), math.radians(-14), math.radians(-2))
bpy.context.view_layer.update()
eye_world = head.matrix_world @ Vector((-0.3 * 0.78, -0.85, 0.06 * 1.15))
eye2_world = head.matrix_world @ Vector((0.3 * 0.78, -0.85, 0.06 * 1.15))
if (eye2_world - cam.location).length < (eye_world - cam.location).length:
    eye_world, eye2_world = eye2_world, eye_world
eyem = mat_emit("Eye", TEAL, 18)
sphere("Eye", eye_world, 0.9, eyem)
point(eye_world + Vector((0, -3.5, 0)), TEAL, 2500, 0.8, volume=3.0)
spot(eye_world + Vector((-1, -1, 0)), eye_world + Vector((-30, -30, -8)), TEAL, 30000, 14, 0.6, volume=2.0)

sun((65, 0, -60), color=(0.6, 0.85, 1.0), strength=2.0)
# ---- ruins ----
mb = MB()
def column(c, r, h, broken=False, tilt=(0, 0)):
    c = Vector(c)
    mb.box(c - Vector((0, 0, 0.5)), r * 2.6, r * 2.6, 0.8, 0, 0, rx=tilt[0], ry=tilt[1])
    hh = h * (random.uniform(0.4, 0.8) if broken else 1)
    mb.cyl(c + Vector((0, 0, 0.3)), r, hh, 12, 0, r2=r * 0.9, rx=tilt[0], ry=tilt[1])
    if not broken:
        mb.box(c + Vector((0, 0, h + 0.3)), r * 2.8, r * 2.8, 0.7, 0, 0)
    return hh

# colonnade arc behind the head
for k in range(11):
    a = math.radians(40 + k * 10)
    x, y = math.cos(a) * 26, math.sin(a) * 18 + 16
    z = isl.height(x, y)
    br = random.random() < 0.45
    column((x, y, z), 0.9, 11, broken=br, tilt=(random.uniform(-.05, .05), random.uniform(-.05, .05)))
    if not br and k < 10 and random.random() < 0.6:
        a2 = math.radians(40 + (k + 1) * 10)
        x2, y2 = math.cos(a2) * 26, math.sin(a2) * 18 + 16
        mid = Vector(((x + x2) / 2, (y + y2) / 2, z + 12))
        mb.box(mid, math.hypot(x2 - x, y2 - y) + 1.5, 1.6, 1.2, math.atan2(y2 - y, x2 - x), 0)
# fallen columns + blocks in foreground
for k in range(14):
    x, y = random.uniform(-30, 30), random.uniform(-25, 0)
    if abs(x) < 6 and y > -12:
        continue
    z = isl.height(x, y)
    if random.random() < 0.5:
        mb.cyl((x, y, z + 0.6), 0.8, random.uniform(3, 7), 12, 0, rx=math.pi / 2, rz=random.uniform(0, 6))
    else:
        mb.box((x, y, z - 0.3), random.uniform(1, 3), random.uniform(1, 3), random.uniform(0.8, 2), random.uniform(0, 6), 0,
               rx=random.uniform(-.2, .2), ry=random.uniform(-.2, .2))
# great arch on the right
ax, ay = 22, 4
az = isl.height(ax, ay)
for s in (-1, 1):
    mb.box((ax + s * 4.5, ay, az - 1), 2.2, 2.2, 14, 0.4, 0)
for k in range(9):
    a = math.pi * k / 8
    p = Vector((ax, ay, az + 13)) + Euler((0, 0, 0.4)).to_matrix() @ Vector((math.cos(a) * 4.5, 0, math.sin(a) * 4.5))
    if k != 6:
        mb.box(p, 1.8, 2.2, 1.8, 0.4, 0, base_z=False, ry=-a + math.pi / 2)
# steps leading to the head
for k in range(6):
    mb.box((-2, -14 + k * 1.6, isl.height(-2, -14) - 0.5 + k * 0.45), 10 - k * 0.6, 1.6, 0.9, 0.05, 0)
ruins = mb.build("Ruins", [stone])

# ---- vegetation ----
leaf = mat_basic("Leaf", (0.02, 0.1, 0.05), 0.8, attr_var="rnd", var_amt=0.5)
trunk = mat_basic("Trunk", (0.05, 0.035, 0.025), 0.9)
vm = MB()
def tree(c, h, r):
    c = Vector(c)
    vm.cyl(c - Vector((0, 0, 1)), r * 0.12, h + 1, 7, 1, r2=r * 0.06)
    for k in range(int(6 + r * 2)):
        p = c + Vector((random.gauss(0, r * 0.45), random.gauss(0, r * 0.45), h + random.gauss(0, r * 0.3)))
        vm.ico(p, r * random.uniform(0.35, 0.6), 0)
for k in range(28):
    a = random.uniform(0, 2 * math.pi)
    rr = random.uniform(28, 52)
    x, y = math.cos(a) * rr, math.sin(a) * rr * 0.8 + 18
    if y < -5:
        continue
    if not isl.inside(x, y, 0.9):
        continue
    tree((x, y, isl.height(x, y)), random.uniform(8, 18), random.uniform(3, 6))
# bushes / grass clumps everywhere, including on the head
for k in range(320):
    x, y = random.uniform(-45, 45), random.uniform(-22, 40)
    if not isl.inside(x, y, 0.92):
        continue
    vm.ico((x, y, isl.height(x, y) - 0.1), random.uniform(0.3, 1.0), 0)
veg = vm.build("Veg", [leaf, trunk])
# moss/vines draping from the head
vines = bpy.data.curves.new("Vines", "CURVE")
vines.dimensions = "3D"
vines.bevel_depth = 0.08
for k in range(40):
    u = random.uniform(-0.7, 0.7)
    top = head.matrix_world @ (Vector((u * 0.8, random.uniform(-0.6, 0.6), 1.15)).normalized() * 1.12)
    sp = vines.splines.new("POLY")
    L = random.uniform(4, 12)
    sp.points.add(4)
    for i in range(5):
        p = top + Vector((random.gauss(0, 0.3), -i * 0.6, -L * i / 4))
        sp.points[i].co = (*p, 1)
vines.materials.append(leaf)
vo = bpy.data.objects.new("Vines", vines)
sc.collection.objects.link(vo)

# ---- teal ground fog + fireflies ----
fog = mat_volume("Fog", color=(0.3, 0.95, 0.85), density=0.05, anisotropy=0.4, noise_scale=0.08, noise_amt=0.8,
                 soft=True)
volume_box("FogLow", (0, 0, isl.height(0, 0) + 1), (120, 90, 10), fog, unit=True)
volume_box("FogLow2", (0, 30, isl.height(0, 25) + 2), (100, 50, 12), fog, unit=True)
ff = MB()
for k in range(140):
    x, y = random.uniform(-35, 35), random.uniform(-20, 30)
    z = isl.height(x, y) + random.uniform(0.5, 14)
    ff.ico((x, y, z), random.uniform(0.03, 0.08), 0, rnd=random.random())
ff.build("Fireflies", [mat_emit_var("Firefly", (0.6, 1.0, 0.3), (1.0, 0.95, 0.5), 40)])
for k in range(10):
    point((random.uniform(-25, 25), random.uniform(-20, 20), isl.height(0, 0) + random.uniform(2, 8)), (0.7, 1.0, 0.4), 300, 0.5)

cmat = mat_cloud_surface("Clouds", base=(0.01, 0.04, 0.05), top=(0.15, 0.35, 0.4), glow=(0.1, 0.5, 0.5), glow_str=0.3, z0=-95, z1=-70)
cloud_sea(size=3000, z=-85, res=200, amp=16, scale=0.006, mat=cmat, seed=4, octaves=3, gain=0.5)

compositor(bloom=1.0, bloom_size=0.7, threshold=0.75, vignette=0.5, saturation=1.15, contrast=5, fog_glow=0.15)
look("AgX - Punchy", exposure=0.4)
render("garden.jpg")
