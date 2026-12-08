"""3. Le Officine di Ruggine: isola-discarica, scafi rotti, gru, fumo arancione, scintille, luci rosse."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

sc = reset(33)
sc.eevee.volumetric_end = 500

cam = camera((66, -84, 7), (-3, 6, 9), lens=30)
bpy.context.view_layer.update()
world_sky(zenith=(0.004, 0.012, 0.04), horizon=(0.03, 0.07, 0.15), low=(0.12, 0.1, 0.12), stars=0.6,
          volume_density=0.00025, volume_color=(0.5, 0.6, 0.9), volume_size=1400, glow_dir=(-0.6, 1, 0.05),
          glow_col=(0.9, 0.35, 0.1), glow_pow=6, glow_str=0.25)
sun((55, 0, 150), color=(0.5, 0.6, 0.9), strength=0.5)

ORANGE = (1.0, 0.4, 0.08)
RED = (1.0, 0.05, 0.02)

isl = Island((0, 0, 0), R=46, top_h=2.0, depth=55, seed=12, rim_var=0.3, plateau=0.7, cliff=4)
top = mat_rock("Dirt", (0.06, 0.04, 0.03), (0.16, 0.09, 0.05), scale=0.3, bump=0.5)
rock = mat_rock("Rock", (0.04, 0.03, 0.03), (0.18, 0.1, 0.06), scale=0.05, bump=0.6)
isl.build(top, rock)
isl.roots(mat_basic("Cable", (0.05, 0.04, 0.03), 0.6, metal=0.5), n=40, length=(10, 35), thick=0.35)

rust = mat_rock("Rust", (0.025, 0.02, 0.02), (0.22, 0.08, 0.03), scale=0.25, bump=0.8, rough=0.7)
metal = mat_basic("Iron", (0.08, 0.07, 0.07), 0.5, metal=0.8, attr_var="rnd", var_amt=0.4)
furnace = mat_emit_var("Furnace", (1.0, 0.25, 0.03), (1.0, 0.6, 0.2), strength=25)
redl = mat_emit("RedLamp", RED, 60)
win = mat_emit_var("Win", (1.0, 0.45, 0.1), (1.0, 0.7, 0.3), strength=10, off_frac=0.3)
mats = [rust, metal, furnace, redl, win]
mb = MB()


def hull(c, L, W, D, rz, tilt=0.0, roll=0.0, broken=0.7, ribs=True):
    st = 14
    M = Euler((roll, tilt, rz)).to_matrix()
    c = Vector(c)
    secs = []
    for i in range(st + 1):
        t = i / st
        if t > broken:
            break
        x = -L / 2 + L * t
        hw = W * max(0.05, math.sin(math.pi * t) ** 0.5)
        dd = D * (0.6 + 0.4 * math.sin(math.pi * t))
        ring = []
        for k in range(9):
            a = math.pi * k / 8
            ring.append(c + M @ Vector((x, hw * math.cos(a), D * 0.2 - dd * math.sin(a))))
        secs.append(ring)
    base = len(mb.v)
    for r in secs:
        mb.v.extend(r)
    n = len(secs)
    for i in range(n - 1):
        for k in range(8):
            if random.random() < 0.08:
                continue  # holes
            a = base + i * 9 + k
            b = base + (i + 1) * 9 + k
            mb.f.append([a, b, b + 1, a + 1]); mb.fm.append(0); mb.fr.append(random.random())
    if ribs:
        xb = -L / 2 + L * broken
        for j in range(5):
            x = xb + j * L * 0.05
            t = (x + L / 2) / L
            hw = W * max(0.05, math.sin(math.pi * min(t, 0.99)) ** 0.5)
            dd = D * (0.6 + 0.4 * math.sin(math.pi * min(t, 0.99)))
            for k in range(8):
                if random.random() < 0.25:
                    continue
                a0 = math.pi * k / 8
                a1 = math.pi * (k + 1) / 8
                p0 = c + M @ Vector((x, hw * math.cos(a0), D * 0.2 - dd * math.sin(a0)))
                p1 = c + M @ Vector((x, hw * math.cos(a1), D * 0.2 - dd * math.sin(a1)))
                mid = (p0 + p1) / 2
                d = p1 - p0
                ob_rz = math.atan2(d.y, d.x)
                mb.box(mid, d.length, 0.25, 0.25, 0, 1, base_z=False)
    # portholes
    for k in range(int(L * broken / 2.2)):
        x = -L / 2 + 2 + k * 2.2
        mb.ico(c + M @ Vector((x, -W * 0.98, -D * 0.1)), 0.25, 4, rnd=random.random())


def crane(c, h, boom, rz, lean=0.0):
    c = Vector(c)
    s = 1.6
    M = Euler((0, 0, rz)).to_matrix()
    for sx in (-1, 1):
        for sy in (-1, 1):
            mb.box(c + M @ Vector((sx * s / 2, sy * s / 2, 0)), 0.18, 0.18, h, rz, 1)
    nseg = int(h / 2)
    for i in range(nseg):
        z = i * 2 + 1
        for side in range(4):
            a = rz + side * math.pi / 2
            mm = Euler((0, 0, a)).to_matrix()
            p = c + mm @ Vector((0, -s / 2, z))
            mb.box(p, s * 1.41, 0.08, 0.08, a, 1, base_z=False, ry=math.radians(45 if i % 2 else -45))
            mb.box(p + Vector((0, 0, 1)), s, 0.1, 0.1, a, 1, base_z=False)
    # cab + boom
    top = c + Vector((0, 0, h))
    mb.box(top, 2.2, 2.2, 1.6, rz, 1)
    mb.quad(top + M @ Vector((0, -1.12, 0.9)), 1.4, 0.6, rz, 4, rnd=0.9)
    bdir = M @ Vector((1, 0, 0))
    btip = top + Vector((0, 0, 1.6)) + bdir * boom + Vector((0, 0, boom * 0.25))
    bstart = top + Vector((0, 0, 1.6))
    d = btip - bstart
    nb = int(boom / 1.5)
    for i in range(nb):
        p = bstart + d * ((i + 0.5) / nb)
        mb.box(p, 1.5, 0.7, 0.7, rz, 1, base_z=False, ry=-math.atan2(d.z, d.xy.length))
    # counter boom
    mb.box(top + Vector((0, 0, 1.6)) - bdir * 4, 8, 0.6, 0.6, rz, 1, base_z=False)
    mb.box(top + Vector((0, 0, 0.6)) - bdir * 7.5, 1.8, 1.8, 1.8, rz, 1)
    # mast + red lamps
    mb.box(top + Vector((0, 0, 1.6)), 0.3, 0.3, 4, rz, 1)
    mb.ico(top + Vector((0, 0, 5.8)), 0.35, 3, rnd=1)
    mb.ico(btip, 0.3, 3, rnd=1)
    reds.append(top + Vector((0, 0, 5.8)))
    reds.append(btip)
    # hook cable
    curve_line("cable", [btip, btip - Vector((0, 0, h * 0.7))], mats[1], 0.04)
    mb.box(btip - Vector((0, 0, h * 0.7 + 1.2)), 1.2, 1.2, 1.2, 0.3, 0)


reds = []
# wrecked hulls
hull((-14, 14, isl.height(-14, 14) + 12), 46, 6.5, 7, math.radians(15), tilt=math.radians(-32), roll=math.radians(12), broken=0.7, ribs=False)
hull((14, 22, isl.height(14, 22) + 3), 28, 4, 4.5, math.radians(-40), tilt=math.radians(8), roll=math.radians(-25), broken=0.65, ribs=False)
hull((20, -8, isl.height(20, -8) + 1.5), 18, 3, 3.5, math.radians(80), tilt=math.radians(20), roll=math.radians(35), broken=0.8, ribs=False)
hull((-28, -14, isl.height(-28, -14) + 2), 20, 3.4, 3.8, math.radians(-10), tilt=math.radians(-25), roll=math.radians(-15), broken=0.6, ribs=False)
# cranes
crane((0, 30, isl.height(0, 30)), 26, 20, math.radians(-120))
crane((-30, 18, isl.height(-30, 18)), 20, 15, math.radians(-30))
crane((28, 8, isl.height(28, 8)), 18, 14, math.radians(160))
# factory sheds with sawtooth roofs, chimneys and furnace mouths
smoke_src = []
for (x, y, w, d, h, rz) in [(-6, -8, 14, 9, 6, 0.3), (8, -22, 10, 7, 5, -0.2), (-20, 30, 10, 8, 5, 0.6), (30, 26, 8, 8, 4, 1.0)]:
    z = isl.height(x, y) - 0.5
    mb.box((x, y, z), w, d, h, rz, 1)
    M = Euler((0, 0, rz)).to_matrix()
    for k in range(int(w / 2.5)):
        p = Vector((x, y, z + h)) + M @ Vector((-w / 2 + 1.25 + k * 2.5, 0, 0))
        mb.poly([p + M @ Vector(v) for v in [(-1.25, -d / 2, 0), (1.25, -d / 2, 0), (1.25, d / 2, 0), (-1.25, d / 2, 0), (-1.25, -d / 2, 1.6), (-1.25, d / 2, 1.6)]],
                [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5)], 0)
        mb.quad(p + M @ Vector((-1.2, 0, 0.9)), d * 0.8, 1.0, rz + math.pi / 2, 4, rnd=random.uniform(0.4, 1))
    # furnace door
    mb.quad(Vector((x, y, z + 1.8)) + M @ Vector((0, -d / 2 - 0.05, 0)), w * 0.35, 3.0, rz, 2, rnd=0.8)
    for k in range(int(w / 4)):
        mb.quad(Vector((x, y, z + 3.5)) + M @ Vector((-w / 2 + 2 + k * 4, -d / 2 - 0.05, 0)), 1.6, 1.0, rz, 4, rnd=random.random())
    point(Vector((x, y, z + 1.8)) + M @ Vector((0, -d / 2 - 3, 0)), ORANGE, 6000, 1.5, volume=0.5)
    for k in range(1 if w < 12 else 2):
        cp = Vector((x, y, z + h)) + M @ Vector((-w / 3 + k * w / 2.5, d / 4, 0))
        ch = random.uniform(9, 15)
        mb.cyl(cp, 0.9, ch, 10, 1, r2=0.7)
        mb.cyl(cp + Vector((0, 0, ch - 0.6)), 0.8, 0.5, 10, 2, rnd=1)
        smoke_src.append(cp + Vector((0, 0, ch)))
# junk piles
for k in range(260):
    th = random.uniform(0, 6.28); rr = random.uniform(0, isl.R * 0.85)
    x, y = math.cos(th) * rr, math.sin(th) * rr
    if not isl.inside(x, y, 0.9):
        continue
    z = isl.height(x, y)
    s = random.uniform(0.6, 2.5)
    if random.random() < 0.5:
        mb.box((x, y, z - 0.3), s, s * random.uniform(0.5, 1.5), s * random.uniform(0.3, 1), random.uniform(0, 6), random.choice((0, 1)), rx=random.uniform(-.4, .4), ry=random.uniform(-.4, .4))
    else:
        mb.cyl((x, y, z), s * 0.4, s * 1.2, 8, random.choice((0, 1)), rx=random.uniform(0, 1.5), rz=random.uniform(0, 6))
# scattered work lights
for k in range(70):
    th = random.uniform(0, 6.28); rr = random.uniform(5, isl.R * 0.9)
    x, y = math.cos(th) * rr, math.sin(th) * rr
    if isl.inside(x, y, 0.95):
        mb.ico((x, y, isl.height(x, y) + random.uniform(0.5, 4)), 0.18, 4, rnd=random.uniform(0.5, 1))
for p in reds:
    point(p, RED, 2500, 0.3, volume=2.0)
mb.build("Junk", mats)

# smoke plumes: stacked noisy volume boxes leaning with the wind, lit from below
smk = mat_volume("Smoke", color=(0.2, 0.18, 0.2), density=0.9, anisotropy=0.2, noise_scale=0.15, noise_amt=0.9, soft=True,
                 emission=(1.0, 0.3, 0.05), emission_str=0.0)
smk_glow = mat_volume("SmokeGlow", color=(0.6, 0.45, 0.35), density=0.45, anisotropy=0.3, noise_scale=0.2, noise_amt=0.9, soft=True,
                      emission=(1.0, 0.35, 0.05), emission_str=0.25)
wind = Vector((-0.5, 0.6, 1.0))
for sp in smoke_src:
    for j in range(3):
        c = sp + wind * (j * 11 + 5)
        s = 9 + j * 7
        volume_box("Smoke", c, (s, s, s * 1.3), smk_glow if j < 1 else smk, unit=True)
    point(sp + Vector((0, 0, 4)), ORANGE, 12000, 1.0, volume=4.0)

# sparks: arcing streaks from welding points
spk = MB()
for wp in [Vector((-8, 6, isl.height(-8, 6) + 5)), Vector((12, 18, isl.height(12, 18) + 6)), Vector((22, -6, isl.height(22, -6) + 3))]:
    point(wp, (1, 0.7, 0.3), 3000, 0.2, volume=1.5)
    for k in range(120):
        v = Vector((random.gauss(0, 1), random.gauss(0, 1), random.uniform(0.5, 2))).normalized() * random.uniform(3, 10)
        t = random.uniform(0.05, 1.0)
        p = wp + v * t + Vector((0, 0, -4.9 * t * t * 0.8))
        vel = v + Vector((0, 0, -9.8 * t * 0.8))
        d = vel.normalized() * 0.4
        spk.poly([p, p + d + Vector((0.03, 0, 0)), p + d, p + Vector((0, 0.03, 0.03))], [(0, 1, 2, 3)], 0, rnd=random.random())
    spk.ico(wp, 0.3, 0, rnd=1)
spk.build("Sparks", [mat_emit_var("Spark", (1, 0.5, 0.1), (1, 0.9, 0.6), 40)])

# floating embers in the air
emb = MB()
particles_points(emb, 150, ((-35, 35), (-10, 50), (8, 50)), r=0.07, mat=0)
emb.build("Embers", [mat_emit_var("Ember", (1, 0.3, 0.05), (1, 0.6, 0.2), 20)])

cmat = mat_cloud_surface("Clouds", base=(0.03, 0.03, 0.06), top=(0.15, 0.2, 0.38), glow=(0.25, 0.3, 0.6), glow_str=0.3, z0=-95, z1=-70)
cloud_sea(size=3000, z=-85, res=240, amp=16, scale=0.006, mat=cmat, seed=8, octaves=3, gain=0.5)

compositor(bloom=1.0, bloom_size=0.65, threshold=0.8, streaks=0.0, vignette=0.45,
           saturation=1.15, contrast=6)
look("AgX - Punchy", exposure=0.2)
render("rust.jpg")
