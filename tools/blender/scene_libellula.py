"""2. La Libellula in volo sopra il Mare di Nubi."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from ship import build_ship

sc = reset(22)
sc.eevee.volumetric_end = 600

cam = camera((15, -25, 9), (0.5, 0, 3.8), lens=36)
bpy.context.view_layer.update()
world_sky(zenith=(0.006, 0.014, 0.06), horizon=(0.05, 0.09, 0.26), low=(0.12, 0.16, 0.34), stars=1.0, volume_density=0.0002, volume_color=(0.6, 0.7, 1.0), volume_aniso=0.6, volume_size=2400)
moon(cam, 0.26, 0.2, frac=0.06, dist=320, strength=7.0, light_str=2.2)
sun((60, 0, -30), color=(0.3, 0.4, 0.8), strength=0.35)  # sky fill from front

ship, lan = build_ship((0, 0, 0), rot_z=math.radians(-8), scale=1.0, lantern_power=600)

cmat = mat_cloud_surface("Clouds", base=(0.02, 0.035, 0.13), top=(0.6, 0.7, 1.0), glow=(0.35, 0.48, 1.0),
                         glow_str=0.6, z0=-65, z1=-38)
cloud_sea(size=3000, z=-55, res=360, amp=14, scale=0.008, mat=cmat, seed=5, center=(0, 120), octaves=3, gain=0.45)
fog = mat_volume("SeaFog", color=(0.55, 0.65, 1.0), density=0.06, anisotropy=0.5, noise_scale=0.02,
                 noise_amt=0.8, falloff_z=(-6, 8))
volume_box("SeaFogBox", (0, 150, -46), (900, 700, 16), fog)

# distant islands silhouettes with tiny lights
grass = mat_rock("Top", (0.03, 0.04, 0.05), (0.06, 0.07, 0.08), scale=0.2)
rock = mat_rock("Rock", (0.02, 0.025, 0.05), (0.07, 0.07, 0.1), scale=0.05)
gold = mat_emit_var("FarLamp", (1, 0.5, 0.15), (1, 0.8, 0.45), 20)
for (loc, R, s) in [((-150, 330, -10), 26, 3), ((-260, 380, 5), 14, 5), ((220, 380, -20), 18, 6)]:
    di = Island(loc, R=R, top_h=1.5, depth=R * 1.6, seed=s)
    di.build(grass, rock, "Far")
    di.roots(rock, n=12, length=(8, 20), thick=0.4)
    dm = MB()
    for k in range(int(R * 2)):
        th = random.uniform(0, 6.28); rr = random.uniform(0, R * 0.8)
        x, y = loc[0] + math.cos(th) * rr, loc[1] + math.sin(th) * rr
        dm.ico((x, y, di.height(x, y) + 1), 0.5, 0, rnd=random.random())
    dm.build("FarLights", [gold])

# sparkle wake behind the ship
wk = MB()
for k in range(70):
    t = random.random()
    p = Vector((-5 - t * 30, random.gauss(0, 0.4 + t * 2.0), 0.2 + random.gauss(0, 0.3 + t)))
    p = Euler((0, 0, math.radians(-8))).to_matrix() @ p
    wk.ico(p, 0.03 + 0.04 * random.random() * (1 - t), 0, rnd=random.random())
wk.build("Wake", [mat_emit_var("Spark", (0.6, 0.75, 1.0), (1, 0.85, 0.6), 12)])

compositor(bloom=0.9, bloom_size=0.65, threshold=0.8, vignette=0.45, saturation=1.15, contrast=8, fog_glow=0.12)
look("AgX - Punchy", exposure=-0.1)
render("libellula.jpg")
