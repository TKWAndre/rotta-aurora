"""7. La Tempesta Eterna: muro di nubi temporalesche verdastre, fulmini, il Leviatano con fari, pioggia."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

sc = reset(77)
sc.eevee.volumetric_end = 1500
sc.eevee.volumetric_samples = 128

GREEN = (0.55, 1.0, 0.7)
cam = camera((-90, -290, -25), (20, 20, 30), lens=32)
bpy.context.view_layer.update()
world_sky(zenith=(0.004, 0.01, 0.01), horizon=(0.02, 0.05, 0.045), low=(0.03, 0.06, 0.05), stars=0.0,
          volume_density=0.0002, volume_color=(0.5, 0.8, 0.65), volume_size=2400, volume_aniso=0.3)
sun((70, 0, 20), color=(0.4, 0.7, 0.6), strength=0.4)

# ---- storm wall: big soft volume puffs ----
storm = mat_volume("Storm", color=(0.35, 0.5, 0.42), density=0.05, anisotropy=0.35, noise_scale=0.012,
                   noise_amt=0.9, soft=True)
storm_dark = mat_volume("StormDark", color=(0.18, 0.26, 0.22), density=0.08, anisotropy=0.2, noise_scale=0.015,
                        noise_amt=0.9, soft=True)
for k in range(46):
    x = random.uniform(-700, 700)
    y = random.uniform(150, 450)
    z = random.uniform(-120, 320)
    s = random.uniform(160, 300)
    volume_box("Cloud", (x, y, z), (s * 1.3, s, s * 0.8), storm if random.random() < 0.6 else storm_dark, unit=True)
# lower turbulent band + cloud sea
for k in range(20):
    volume_box("Low", (random.uniform(-600, 600), random.uniform(-100, 300), random.uniform(-160, -110)),
               (260, 200, 70), storm_dark, unit=True)

# lightning flashes inside clouds
for k in range(12):
    point((random.uniform(-500, 500), random.uniform(220, 380), random.uniform(0, 260)), (0.7, 1.0, 0.85),
          random.uniform(2e5, 6e5), 30, volume=1.0)

# ---- lightning bolts ----
bolt_m = mat_emit("Bolt", (0.75, 1.0, 0.9), 60)
def bolt(a, b, depth=0, seg=14, jag=18):
    a, b = Vector(a), Vector(b)
    pts = [a]
    for i in range(1, seg):
        t = i / seg
        p = a.lerp(b, t) + Vector((random.gauss(0, jag), random.gauss(0, jag * 0.3), random.gauss(0, jag * 0.3)))
        pts.append(p)
    pts.append(b)
    curve_line("Bolt", pts, bolt_m, 1.4 / (depth + 1))
    if depth < 2:
        for i in range(2, seg - 2, 4):
            if random.random() < 0.6:
                c = pts[i] + Vector((random.uniform(-80, 80), random.uniform(-20, 20), -random.uniform(60, 140)))
                bolt(pts[i], c, depth + 1, 7, jag * 0.6)
bolt((420, 420, 340), (470, 330, -140))
bolt((-330, 420, 300), (-400, 300, -150))
point((440, 380, 80), (0.7, 1.0, 0.85), 8e5, 20, volume=1.0)
point((-360, 360, 60), (0.7, 1.0, 0.85), 6e5, 20, volume=1.0)

# ---- the Leviathan ----
iron = mat_rock("Armor", (0.025, 0.03, 0.03), (0.08, 0.09, 0.085), scale=0.05, bump=0.4, rough=0.45)
dark = mat_basic("Dark", (0.02, 0.022, 0.022), 0.5, metal=0.7)
port = mat_emit_var("Port", (1.0, 0.35, 0.1), (1.0, 0.7, 0.35), strength=12, off_frac=0.25)
redl = mat_emit("Red", (1.0, 0.05, 0.02), 50)
lampm = mat_emit("Search", (0.95, 1.0, 0.9), 80)
mats = [iron, dark, port, redl, lampm]
mb = MB()
L, W, H = 300, 34, 46
st = 30
secs = []
for i in range(st + 1):
    t = i / st
    x = -L / 2 + L * t
    prof = math.sin(math.pi * min(1, t * 1.05)) ** 0.45
    if t > 0.88:
        prof *= 1 - (t - 0.88) / 0.12 * 0.85
    hw = W / 2 * max(prof, 0.08)
    top = H * 0.25 * max(prof, 0.1)
    bot = -H * 0.55 * max(prof, 0.1) - (8 if 0.3 < t < 0.75 else 0)
    ring = []
    for k in range(16):
        a = 2 * math.pi * k / 16
        y = hw * math.cos(a)
        z = (top if math.sin(a) > 0 else -bot) * math.sin(a)
        ring.append(Vector((x, y, z)))
    secs.append(ring)
base = len(mb.v)
for r in secs:
    mb.v.extend(r)
for i in range(st):
    for k in range(16):
        a = base + i * 16 + k
        b = base + (i + 1) * 16 + k
        a1 = base + i * 16 + (k + 1) % 16
        b1 = base + (i + 1) * 16 + (k + 1) % 16
        mb.f.append([a, b, b1, a1]); mb.fm.append(0); mb.fr.append(random.random())
# ram at the bow
mb.poly([Vector((L / 2 - 8, -6, -10)), Vector((L / 2 - 8, 6, -10)), Vector((L / 2 + 30, 0, -16)), Vector((L / 2 - 8, 0, 2))],
        [(0, 1, 2), (1, 3, 2), (3, 0, 2)], 1)
# armor belt plates + portholes (three decks)
for i in range(3, st - 2):
    t = i / st
    x = -L / 2 + L * t
    hw = W / 2 * math.sin(math.pi * t) ** 0.45
    for deck, zz in enumerate((-4, -12, -20)):
        for s in (-1, 1):
            if random.random() < 0.8:
                mb.quad((x, s * (hw * (0.97 - deck * 0.06)), zz), 2.2, 1.4, 0 if s < 0 else math.pi, 2, rnd=random.random())
# superstructure: stepped bridge tower, stacks, turrets
sz = H * 0.25
mb.box((-20, 0, sz - 2), 70, 20, 10, 0, 0)
mb.box((-30, 0, sz + 8), 36, 15, 12, 0, 0)
mb.box((-34, 0, sz + 20), 20, 11, 14, 0, 0)
mb.box((-36, 0, sz + 34), 9, 9, 22, 0, 1)
mb.cyl((-36, 0, sz + 56), 0.5, 18, 6, 1)
mb.ico((-36, 0, sz + 74), 1.4, 3, rnd=1)
for k in range(10):
    mb.quad((-30 + k * 3.4 - 15, -7.6, sz + 14), 2.2, 1.6, 0, 2, rnd=random.random())
    mb.quad((-34 + k * 2 - 9, -5.6, sz + 28), 1.4, 1.2, 0, 2, rnd=random.random())
for k, x in enumerate((-70, -55, 10)):
    mb.cyl((x, 0, sz - 2), 5, 30, 12, 1, r2=4.5)
    mb.cyl((x, 0, sz + 28), 5.6, 2, 12, 0)
for x in (50, 80, 110, -95, -120):
    mb.cyl((x, 0, sz * (0.9 if abs(x) < 100 else 0.6) - 1), 7, 5, 14, 0)
    mb.box((x, 0, sz * (0.9 if abs(x) < 100 else 0.6) + 4), 9, 9, 4, 0, 0)
    for s in (-1.6, 1.6):
        d = 1 if x > 0 else -1
        mb.cyl((x + d * 4, s, sz * (0.9 if abs(x) < 100 else 0.6) + 5.5), 0.7, 22, 8, 1, ry=d * math.radians(80))
# side fins / sail-rotors
for s in (-1, 1):
    for x in (-60, 40):
        mb.poly([Vector((x - 20, s * W * 0.45, 0)), Vector((x + 20, s * W * 0.45, 0)), Vector((x + 4, s * (W * 0.45 + 40), 14)),
                 Vector((x - 30, s * (W * 0.45 + 34), 10))], [(0, 1, 2, 3)], 1)
    mb.ico((0, s * (W / 2 + 1), 4), 1.0, 3, rnd=1)
# rudder fins
mb.poly([Vector((-L / 2 + 10, 0, 6)), Vector((-L / 2 - 26, 0, 30)), Vector((-L / 2 - 30, 0, -10)), Vector((-L / 2 + 16, 0, -14))], [(0, 1, 2, 3)], 1)
# searchlights at bow & bridge
lights = [Vector((L / 2 - 10, -8, 6)), Vector((L / 2 - 10, 8, 6)), Vector((-28, -8, sz + 26)), Vector((60, -14, -6))]
for p in lights:
    mb.cyl(p, 2.2, 1.5, 12, 4, rx=math.pi / 2, rz=random.uniform(-0.5, 0.5))
ship = mb.build("Leviathan", mats)
ship.location = (40, 40, 40)
ship.rotation_euler = (math.radians(3), math.radians(-4), math.radians(-28))
bpy.context.view_layer.update()
M = ship.matrix_world
targets = [Vector((260, -320, -140)), Vector((380, -200, -160)), Vector((-80, -380, -60)), Vector((150, -350, -200))]
for p, tg in zip(lights, targets):
    wp = M @ p
    spot(wp, tg, (0.9, 1.0, 0.92), 1.5e6, 5, 0.2, volume=14.0)
point(M @ Vector((-36, 0, sz + 74)), (1, 0.05, 0.02), 4e3, 1, volume=1)
for x in (-70, -55, 10):  # stack glow
    point(M @ Vector((x, 0, sz + 32)), (1, 0.4, 0.1), 8e3, 3, volume=1)

mist = mat_volume("Mist", color=(0.6, 0.85, 0.75), density=0.0009, anisotropy=0.7)
volume_box("Mist", (60, -120, 0), (700, 420, 400), mist)
# ---- rain ----
rain = MB()
d = Vector((0.18, 0.1, -1)).normalized()
for k in range(5000):
    p = Vector((random.uniform(-260, 300), random.uniform(-190, 100), random.uniform(-140, 200)))
    # concentrate near camera for streak size
    l = random.uniform(4, 10)
    w = 0.12
    rain.poly([p, p + Vector((w, 0, 0)), p + Vector((w, 0, 0)) + d * l, p + d * l], [(0, 1, 2, 3)], 0, rnd=random.random())
rm = mat_fog_card("Rain", color=(0.6, 0.8, 0.75), alpha=0.35, scale=0.01, emit=0.6)
rain_m = mat_emit_var("RainE", (0.25, 0.35, 0.33), (0.55, 0.7, 0.65), 0.5)
rain.build("Rain", [rain_m])

cmat = mat_cloud_surface("Clouds", base=(0.005, 0.01, 0.01), top=(0.08, 0.13, 0.11), glow=(0.2, 0.4, 0.3), glow_str=0.3, z0=-230, z1=-190)
cloud_sea(size=5000, z=-210, res=200, amp=25, scale=0.004, mat=cmat, seed=9, octaves=3, gain=0.5)

compositor(bloom=1.0, bloom_size=0.75, threshold=0.8, vignette=0.55, saturation=1.05, contrast=10, fog_glow=0.2)
look("AgX - Punchy", exposure=0.0)
render("storm.jpg")
