"""9. Akatsuki, la citta dell'alba spenta: isola enorme, pagode laccate di rosso, palazzo centrale, cielo rosso cupo, petali scuri."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from buildings import *

sc = reset(99)
sc.eevee.volumetric_end = 1200

cam = camera((150, -175, 70), (0, 10, 6), lens=36, shift_y=0.04)
bpy.context.view_layer.update()
world_sky(zenith=(0.008, 0.001, 0.004), horizon=(0.16, 0.01, 0.015), low=(0.25, 0.03, 0.02), stars=0.4,
          volume_density=0.0, glow_dir=(-0.5, 1, 0.02), glow_col=(1.0, 0.08, 0.03), glow_pow=6, glow_str=0.6)
hz = mat_volume("Haze", color=(0.9, 0.3, 0.3), density=0.0005, anisotropy=0.5, falloff_z=(-120, 120))
volume_box("Haze", (0, 100, 0), (1400, 1400, 300), hz)
sun((80, 0, 210), color=(1.0, 0.2, 0.12), strength=0.6)   # low dim red light from the dead dawn

isl = Island((0, 0, 0), R=70, top_h=4, depth=95, seed=51, rim_var=0.2, plateau=0.7, cliff=5)
ground = mat_rock("Ground", (0.05, 0.02, 0.02), (0.12, 0.05, 0.04), scale=0.2, bump=0.3)
rock = mat_rock("Rock", (0.03, 0.015, 0.015), (0.14, 0.06, 0.05), scale=0.04, bump=0.6)
isl.build(ground, rock)
isl.roots(mat_basic("Root", (0.04, 0.015, 0.012), 0.9), n=60, length=(15, 55), thick=0.8)

lac = mat_basic("Lacquer", (0.45, 0.03, 0.02), 0.3, attr_var="rnd", var_amt=0.3)
roof = mat_basic("RoofTile", (0.03, 0.02, 0.025), 0.4, metal=0.3, attr_var="rnd", var_amt=0.4)
win = mat_emit_var("Win", (1.0, 0.35, 0.08), (1.0, 0.6, 0.25), strength=8, off_frac=0.15)
gold = mat_basic("Gold", (0.9, 0.55, 0.15), 0.3, metal=1.0)
lamp = mat_emit_var("Lamp", (1.0, 0.25, 0.05), (1.0, 0.55, 0.15), strength=25)
mats = [lac, roof, win, gold, lamp]
mb = MB()

# palace compound at centre: terraces + big 7-tier pagoda + side halls
cz = isl.height(0, 0)
for k, (w, h) in enumerate([(52, 2.5), (40, 2.5), (30, 2.5)]):
    mb.box((0, 0, cz - 1 + k * 2.5), w, w * 0.8, h + (1 if k == 0 else 0), 0.1, 3 if k == 2 else 0)
top = cz - 1 + 7.5
pagoda(mb, (0, 0, top), 14, 14, 7, 4.2, 0.1, lit=0.95, shrink=0.84, lantern_mat=4)
for s in (-1, 1):
    pagoda(mb, (s * 13, -8, top), 7, 5, 2, 3.4, 0.1, lit=0.9, lantern_mat=4)
    pagoda(mb, (s * 13, 8, top), 7, 5, 2, 3.4, 0.1, lit=0.9, lantern_mat=4)
# compound wall + gates
for k in range(64):
    a = 2 * math.pi * k / 64
    x, y = math.cos(a) * 34, math.sin(a) * 28
    mb.box((x, y, isl.height(x, y) - 1), 3.6, 1.2, 4, a + math.pi / 2, 0)
    pagoda_roof(mb, (x, y, isl.height(x, y) + 3), 3.4, 1.0, 1.0, a + math.pi / 2, over=0.5)
for a in (math.radians(-80), math.radians(100), math.radians(10), math.radians(190)):
    x, y = math.cos(a) * 34, math.sin(a) * 28
    z = isl.height(x, y)
    for s in (-1, 1):
        mb.box((x + s * 3 * math.sin(a), y - s * 3 * math.cos(a), z - 1), 1.4, 1.4, 11, 0, 0)
    mb.box((x, y, z + 9), 9, 1.6, 1.0, a + math.pi / 2, 0)
    pagoda_roof(mb, (x, y, z + 10), 9, 2, 2.2, a + math.pi / 2, over=1.0)
# city of pagodas around
for k in range(420):
    a = random.uniform(0, 2 * math.pi)
    r = random.uniform(38, 66)
    x, y = math.cos(a) * r, math.sin(a) * r
    if not isl.inside(x, y, 0.88):
        continue
    if (r % 9) < 1.6:  # ring streets
        continue
    z = isl.height(x, y)
    rz = a + random.uniform(-0.1, 0.1)
    if random.random() < 0.12:
        pagoda(mb, (x, y, z), random.uniform(3.5, 5), random.uniform(3.5, 5), random.randint(3, 5), 3.0, rz, lit=0.8, lantern_mat=4)
    else:
        w, d = random.uniform(3, 5), random.uniform(2.5, 4)
        h = random.uniform(2.2, 3.5)
        mb.box((x, y, z - 1), w, d, h + 1, rz, 0)
        add_windows(mb, (x, y, z), w, d, h, rz, 2, floors=1, lit=0.6, wsize=(0.5, 0.8))
        pagoda_roof(mb, (x, y, z + h), w, d, 1.6, rz, over=0.7)
# street lanterns
for k in range(500):
    a = random.uniform(0, 6.28); r = random.uniform(10, 66)
    x, y = math.cos(a) * r, math.sin(a) * r
    if isl.inside(x, y, 0.9):
        mb.ico((x, y, isl.height(x, y) + 1.2), 0.3, 4, rnd=random.random())
city = mb.build("Akatsuki", mats)

# dark blossom trees
leaf = mat_basic("Blossom", (0.18, 0.01, 0.03), 0.8, attr_var="rnd", var_amt=0.5)
tm = MB()
for k in range(90):
    a = random.uniform(0, 6.28); r = random.uniform(20, 66)
    x, y = math.cos(a) * r, math.sin(a) * r
    if not isl.inside(x, y, 0.92):
        continue
    z = isl.height(x, y)
    tm.cyl((x, y, z - 0.5), 0.3, 4, 6, 1)
    for q in range(6):
        tm.ico((x + random.gauss(0, 1.5), y + random.gauss(0, 1.5), z + 4 + random.gauss(0, 0.8)), random.uniform(1.2, 2.2), 0)
tm.build("Trees", [leaf, mat_basic("Bark", (0.03, 0.01, 0.01), 0.9)], smooth=False)

# lights
for k in range(40):
    a = random.uniform(0, 6.28); r = random.uniform(0, 60)
    x, y = math.cos(a) * r, math.sin(a) * r
    point((x, y, isl.height(x, y) + 5), (1.0, 0.35, 0.1), random.uniform(2000, 5000), 2, volume=0.3)
point((0, 0, top + 40), (1.0, 0.4, 0.1), 40000, 4, volume=0.8)

# drifting dark petals
pm = MB()
for k in range(2500):
    p = Vector((random.uniform(-120, 160), random.uniform(-170, 120), random.uniform(-40, 110)))
    s = random.uniform(0.25, 0.6)
    q = Euler((random.uniform(0, 6), random.uniform(0, 6), random.uniform(0, 6))).to_matrix()
    pm.poly([p + q @ Vector(v) for v in [(0, 0, 0), (s, s * 0.35, 0), (s * 1.3, 0, 0), (s, -s * 0.35, 0)]], [(0, 1, 2, 3)], 0, rnd=random.random())
pm.build("Petals", [mat_basic("Petal", (0.12, 0.0, 0.02), 0.6, emit=(0.6, 0.02, 0.05), emit_str=0.25, attr_var="rnd", var_amt=0.6)])

cmat = mat_cloud_surface("Clouds", base=(0.04, 0.005, 0.01), top=(0.2, 0.03, 0.04), glow=(0.6, 0.06, 0.05), glow_str=0.3, z0=-140, z1=-110)
cloud_sea(size=5000, z=-125, res=240, amp=22, scale=0.004, mat=cmat, seed=19, octaves=3, gain=0.5)

compositor(bloom=1.0, bloom_size=0.7, threshold=0.8, vignette=0.5, saturation=1.1, contrast=6, fog_glow=0.12)
look("AgX - Punchy", exposure=-0.1)
render("akatsuki.jpg")
