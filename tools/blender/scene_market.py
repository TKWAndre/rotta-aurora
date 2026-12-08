"""5. Il Mercato delle Lanterne: bazar galleggiante su piattaforme di legno, pagode, fili di lanterne, lanterne volanti, cielo magenta."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from buildings import *

sc = reset(55)
sc.eevee.volumetric_end = 500

cam = camera((52, -70, 20), (0, 4, 8), lens=34)
bpy.context.view_layer.update()
world_sky(zenith=(0.03, 0.005, 0.06), horizon=(0.45, 0.06, 0.32), low=(0.6, 0.15, 0.3), stars=0.8,
          volume_density=0.0004, volume_color=(1.0, 0.5, 0.8), volume_aniso=0.4, volume_size=1200,
          glow_dir=(-0.3, 1, 0.1), glow_col=(1.0, 0.3, 0.5), glow_pow=4, glow_str=0.5)
sun((60, 0, 200), color=(0.8, 0.5, 1.0), strength=0.5)

wood = mat_basic("Wood", (0.2, 0.09, 0.05), 0.8, attr_var="rnd", var_amt=0.35)
roofm = mat_basic("Roof", (0.25, 0.04, 0.05), 0.5, attr_var="rnd", var_amt=0.4)
win = mat_emit_var("Win", (1.0, 0.4, 0.12), (1.0, 0.65, 0.3), strength=4, off_frac=0.1)
trim = mat_basic("Trim", (0.6, 0.4, 0.12), 0.4, metal=0.6)
lampm = mat_emit_var("Lamp", (1.0, 0.25, 0.3), (1.0, 0.75, 0.25), strength=12,
                     palette=[(1, 0.08, 0.1), (1, 0.45, 0.05), (1, 0.8, 0.2), (0.2, 0.9, 1.0), (1, 0.2, 0.7), (0.5, 1, 0.3)])
mats = [wood, roofm, win, trim, lampm]
mb = MB()

# platforms: (x, y, z, w, d)
plats = [(0, 0, 0, 30, 22), (-28, 14, 5, 18, 16), (24, 18, -3, 20, 14), (-8, 32, 9, 16, 14), (30, -10, 6, 12, 10),
         (-30, -14, -4, 14, 12)]
for (x, y, z, w, d) in plats:
    mb.box((x, y, z - 1.2), w, d, 1.2, 0, 0)
    # support struts and hanging posts
    for sx in (-1, 1):
        for sy in (-1, 1):
            mb.cyl((x + sx * (w / 2 - 1), y + sy * (d / 2 - 1), z - 10), 0.35, 9, 6, 0)
            lamps_hang = (x + sx * (w / 2 - 1), y + sy * (d / 2 - 1), z - 10.5)
            mb.ico(lamps_hang, 0.5, 4, rnd=random.random())
    mb.frustum((x, y, z - 10), w * 0.3, d * 0.3, w * 0.9, d * 0.9, 8.8, 0, 0, top=False, bottom=True)
    # railing posts
    for k in range(int(w / 2)):
        for sy in (-1, 1):
            mb.cyl((x - w / 2 + 1 + k * 2, y + sy * d / 2, z), 0.08, 1.0, 4, 0)
    # stalls / pagodas on each platform
    n = max(2, int(w * d / 70))
    for k in range(n):
        px = x + random.uniform(-w / 2 + 3, w / 2 - 3)
        py = y + random.uniform(-d / 2 + 3, d / 2 - 3)
        if random.random() < 0.35:
            pagoda(mb, (px, py, z), random.uniform(3, 4.5), random.uniform(3, 4.5), random.randint(2, 3), 2.6,
                   random.uniform(-.3, .3), lit=0.8, lantern_mat=4)
        else:
            sw, sd = random.uniform(2.5, 4), random.uniform(2.5, 3.5)
            rz = random.uniform(-.3, .3)
            mb.box((px, py, z), sw, sd, 2.2, rz, 0)
            add_windows(mb, (px, py, z), sw, sd, 2.2, rz, 2, floors=1, per=2, lit=0.9, wsize=(0.9, 1.0))
            pagoda_roof(mb, (px, py, z + 2.2), sw, sd, 1.6, rz, over=0.8)
# tall central pagoda tower
pagoda(mb, (0, 6, 0), 8, 8, 5, 3.4, 0.2, lit=0.9, lantern_mat=4)
# bridges between platforms
def bridge(a, b):
    a, b = Vector(a), Vector(b)
    pts = catenary(a, b, 2.0, 14)
    for i in range(len(pts) - 1):
        p0, p1 = pts[i], pts[i + 1]
        d = p1 - p0
        mid = (p0 + p1) / 2
        mb.box(mid, d.length + 0.1, 1.8, 0.2, math.atan2(d.y, d.x), 0, base_z=False, ry=-math.atan2(d.z, d.xy.length))
bridge((-14, 6, 0), (-20, 10, 5))
bridge((14, 6, 0), (16, 14, -3))
bridge((-4, 11, 0), (-6, 25, 9))
bridge((14, -6, 0), (24, -8, 6))
bridge((-14, -6, 0), (-24, -12, -4))

# lantern strings
lines = []
poles = []
for (x, y, z, w, d) in plats:
    for k in range(4):
        p = Vector((x + random.uniform(-w / 2, w / 2), y + random.uniform(-d / 2, d / 2), z))
        h = random.uniform(5, 9)
        mb.cyl(p, 0.12, h, 6, 0)
        poles.append(p + Vector((0, 0, h)))
poles.append(Vector((0, 6, 26)))
random.shuffle(poles)
for i in range(len(poles)):
    a = poles[i]
    others = sorted(poles, key=lambda q: (q - a).length)[1:3]
    for b in others:
        if (b - a).length > 30:
            continue
        pts = catenary(a, b, random.uniform(1.0, 3.0), 18)
        curve_line("str", pts, mats[3], 0.02)
        for p in pts[1:-1]:
            mb.ico(p - Vector((0, 0, 0.3)), random.uniform(0.22, 0.32), 4, rnd=random.random())
ob = mb.build("Market", mats)

# colored light pools
cols = [(1, 0.3, 0.4), (1, 0.6, 0.2), (1, 0.8, 0.4), (0.9, 0.3, 0.9)]
for (x, y, z, w, d) in plats:
    for k in range(3):
        point((x + random.uniform(-w / 3, w / 3), y + random.uniform(-d / 3, d / 3), z + 4), random.choice(cols), 2500, 2, volume=0.6)
    point((x, y, z - 8), (1, 0.4, 0.3), 2500, 2, volume=0.6)

# sky lanterns rising
sl = MB()
for k in range(260):
    t = random.random()
    x = random.gauss(0, 30) + t * -20
    y = random.gauss(20, 30) + t * 60
    z = 8 + t * 110 + random.uniform(-5, 5)
    s = random.uniform(0.5, 1.0)
    rz = random.uniform(0, 6)
    sl.frustum((x, y, z), 0.7 * s, 0.7 * s, 1.0 * s, 1.0 * s, 1.3 * s, rz, 0, rnd=random.uniform(0.5, 1))
for k in range(14):  # a few close to camera, big & soft
    p = Vector((random.uniform(15, 40), random.uniform(-45, -20), random.uniform(10, 40)))
    sl.frustum(p, 0.8, 0.8, 1.1, 1.1, 1.4, random.uniform(0, 6), 0, rnd=random.uniform(0.3, 0.8))
sl.build("SkyLanterns", [mat_emit_var("SkyLantern", (1.0, 0.12, 0.02), (1.0, 0.4, 0.06), 4)])

cmat = mat_cloud_surface("Clouds", base=(0.06, 0.01, 0.06), top=(0.55, 0.2, 0.45), glow=(0.8, 0.3, 0.6), glow_str=0.5, z0=-55, z1=-30)
cloud_sea(size=3000, z=-45, res=260, amp=15, scale=0.008, mat=cmat, seed=12, octaves=3, gain=0.5)

compositor(bloom=1.0, bloom_size=0.7, threshold=0.75, vignette=0.45, saturation=1.15, contrast=5, fog_glow=0.12)
look("AgX - Punchy", exposure=-0.1)
render("market.jpg")
