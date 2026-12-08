"""1. Lutece, la citta delle lampade."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from buildings import *

sc = reset(11)
sc.eevee.volumetric_end = 900

GOLD = (1.0, 0.62, 0.22)

cam = camera((122, -132, 40), (-2, 2, 2), lens=38, shift_y=-0.03)
bpy.context.view_layer.update()

world_sky(zenith=(0.01, 0.02, 0.07), horizon=(0.05, 0.09, 0.28), low=(0.1, 0.15, 0.32), stars=1.0,
          volume_density=0.00035, volume_size=2400, volume_color=(0.55, 0.65, 0.95), volume_aniso=0.5)

# Moon: big, upper left, behind the island
mdist = 700
mpos = view_point(cam, -0.24, 0.25, mdist)
moon_r = view_size(cam, 0.065, mdist)
mm = bpy.data.materials.new("Moon")
nt = mm.node_tree
for n in list(nt.nodes):
    nt.nodes.remove(n)
o = nt.nodes.new("ShaderNodeOutputMaterial")
e = nt.nodes.new("ShaderNodeEmission")
nz = nt.nodes.new("ShaderNodeTexNoise")
nz.inputs["Scale"].default_value = 3.0
nz.inputs["Detail"].default_value = 6
rp = nt.nodes.new("ShaderNodeValToRGB")
rp.color_ramp.elements[0].color = (0.75, 0.78, 0.85, 1)
rp.color_ramp.elements[1].color = (1.0, 0.97, 0.88, 1)
nt.links.new(nz.outputs["Fac"], rp.inputs[0])
nt.links.new(rp.outputs[0], e.inputs["Color"])
e.inputs["Strength"].default_value = 7.0
nt.links.new(e.outputs[0], o.inputs["Surface"])
sphere("Moon", mpos, moon_r, mm)
# Moon light direction
mdir = (mpos - Vector((0, 0, 0))).normalized()
moon_sun = sun((0, 0, 0), color=(0.62, 0.72, 1.0), strength=1.6, angle=1.0)
moon_sun.rotation_euler = (-mdir).to_track_quat("-Z", "Y").to_euler()

# Cloud sea
cmat = mat_cloud_surface("Clouds", base=(0.015, 0.03, 0.12), top=(0.45, 0.55, 0.9), glow=(0.3, 0.42, 0.95),
                         glow_str=0.5, z0=-90, z1=-55)
cloud_sea(size=5000, z=-75, res=300, amp=22, scale=0.0045, mat=cmat, seed=3)
# low fog band over cloud tops
fog = mat_volume("SeaFog", color=(0.5, 0.6, 1.0), density=0.05, anisotropy=0.4, noise_scale=0.01,
                 noise_amt=0.8, falloff_z=(-8, 14))
volume_box("SeaFogBox", (0, 0, -62), (1400, 1400, 30), fog)

# Main island
isl = Island((0, 0, 0), R=42, top_h=2.5, depth=62, seed=4, rim_var=0.22, plateau=0.75, cliff=4)
grass = mat_rock("Top", (0.05, 0.07, 0.05), (0.09, 0.1, 0.07), scale=0.2, bump=0.2)
rock = mat_rock("Rock", (0.03, 0.035, 0.06), (0.12, 0.12, 0.16), scale=0.05, bump=0.6)
isl.build(grass, rock)
rootm = mat_basic("Root", (0.05, 0.04, 0.04), 0.9)
isl.roots(rootm, n=45, length=(12, 40), thick=0.55)

# City
mats = [mat_basic("Wall", (0.42, 0.36, 0.3), 0.9, attr_var="rnd", var_amt=0.35),
        mat_basic("Slate", (0.08, 0.1, 0.16), 0.45, metal=0.3, attr_var="rnd", var_amt=0.3),
        mat_emit_var("Win", (1.0, 0.45, 0.12), (1.0, 0.8, 0.45), strength=9, off_frac=0.12),
        mat_basic("Trim", (0.22, 0.16, 0.14), 0.8),
        mat_emit_var("Lamp", (1.0, 0.55, 0.15), (1.0, 0.85, 0.5), strength=30)]
mb = MB()
lamps = []
cell = 3.4
grid_rot = 0.35
cr, sr = math.cos(grid_rot), math.sin(grid_rot)
N = int(isl.R * 1.4 / cell)
for i in range(-N, N + 1):
    for j in range(-N, N + 1):
        gx, gy = i * cell, j * cell
        x = gx * cr - gy * sr
        y = gx * sr + gy * cr
        if not isl.inside(x, y, 0.86):
            continue
        r = math.hypot(x, y)
        # central plaza and radial avenues
        if r < 9:
            continue
        ang = math.atan2(y, x)
        av = min(abs(((ang - a0 + math.pi) % (2 * math.pi)) - math.pi) for a0 in (0.2, 1.8, 3.2, 4.7)) * r
        street = (i % 4 == 0) or (j % 5 == 0) or av < 1.6
        z = isl.height(x, y)
        if street:
            if random.random() < 0.45:
                lamps.append((x + random.uniform(-0.6, 0.6), y + random.uniform(-0.6, 0.6), z + 0.9))
            continue
        if random.random() < 0.06:
            continue
        h = 2.2 + 3.5 * max(0, 1 - r / 40) + random.uniform(0, 1.6)
        w = cell * random.uniform(0.78, 0.98)
        d = cell * random.uniform(0.78, 0.98)
        mansard_house(mb, (x, y, z - 0.3), w, d, h, grid_rot + random.choice((0, math.pi / 2)) + random.uniform(-.05, .05), lit=0.55)
# rim lamps (railing of lamps along the edge)
for k in range(260):
    th = 2 * math.pi * k / 260
    rr = isl.rim(th) * 0.93
    x, y = math.cos(th) * rr, math.sin(th) * rr
    lamps.append((x, y, isl.height(x, y) + 1.0))
# central landmark: domed hall + lamp tower
cz = isl.height(0, 0)
mb.cyl((0, 0, cz - 1), 6, 7, 24, WALL)
add_windows(mb, (0, 0, cz), 8.4, 8.4, 6, 0.0, WIN, floors=2, lit=0.9)
mb.cyl((0, 0, cz + 6), 6.3, 0.5, 24, TRIM)
for k in range(6):
    zz = cz + 6.5 + k * 0.8
    r0 = 5.6 * math.cos(math.asin(min(0.99, k / 6)))
    r1 = 5.6 * math.cos(math.asin(min(0.99, (k + 1) / 6)))
    mb.cyl((0, 0, zz), r0, 0.8, 24, ROOF, r2=r1, top=(k == 5))
mb.cyl((0, 0, cz + 11), 0.9, 6, 8, TRIM)
lamps_big = [(0, 0, cz + 17.6)]
mb.ico((0, 0, cz + 17.6), 1.2, LAMP, rnd=1.0)
mb.pyramid((0, 0, cz + 18.6), 0, 0, 3.5, mat=ROOF, n=8, r=1.1)
for k in range(10):  # plaza lamps ring
    th = 2 * math.pi * k / 10
    lamps.append((math.cos(th) * 8, math.sin(th) * 8, cz + 1.2))

for p in lamps:
    mb.ico(p, random.uniform(0.18, 0.28), LAMP, rnd=random.uniform(0.3, 1))
    mb.cyl(Vector(p) - Vector((0, 0, 1.0)), 0.05, 0.9, 4, TRIM)
city = mb.build("City", mats)

# Floating lanterns around the island
fl = MB()
for k in range(170):
    th = random.uniform(0, 2 * math.pi)
    rr = random.uniform(40, 110)
    p = (math.cos(th) * rr, math.sin(th) * rr, random.uniform(-40, 30))
    if math.hypot(p[0], p[1]) < 45 and p[2] > -10:
        continue
    fl.ico(p, random.uniform(0.12, 0.3), 0, rnd=random.random())
fl.build("Lanterns", [mats[4]])

# Warm light pools over the city
for k in range(36):
    th = random.uniform(0, 2 * math.pi)
    rr = random.uniform(0, 34)
    x, y = math.cos(th) * rr, math.sin(th) * rr
    point((x, y, isl.height(x, y) + 4), GOLD, power=random.uniform(1500, 3000), radius=2, volume=0.4)
point((0, 0, cz + 17.6), GOLD, power=15000, radius=1, volume=0.8)
# under-glow (light spilling over the rim onto the rock)
for k in range(8):
    th = 2 * math.pi * k / 8
    point((math.cos(th) * 46, math.sin(th) * 46, -6), GOLD, power=1200, radius=4, volume=1.0)

# Distant islands
for (loc, R, s) in [((-260, 380, -10), 30, 7), ((330, 520, 20), 22, 8), ((-520, 120, -30), 40, 9), ((120, 900, 5), 35, 10)]:
    di = Island(loc, R=R, top_h=2, depth=R * 1.5, seed=s)
    di.build(grass, rock, name="Far")
    dm = MB()
    for k in range(int(R * 3)):
        th = random.uniform(0, 6.28)
        rr = random.uniform(0, R * 0.8)
        x, y = loc[0] + math.cos(th) * rr, loc[1] + math.sin(th) * rr
        dm.ico((x, y, di.height(x, y) + 1), 0.6, 0, rnd=random.random())
    dm.build("FarLights", [mats[4]])
    point((loc[0], loc[1], loc[2] + 6), GOLD, power=30000, radius=5, volume=2)

compositor(bloom=1.0, bloom_size=0.7, threshold=0.8, streaks=0.0, vignette=0.4, saturation=1.1,
           fog_glow=0.12)
look("AgX - Punchy", exposure=0.3)
render("lutece.jpg")
