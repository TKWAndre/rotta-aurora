"""11. L'Alba: il primo sole dopo cent'anni sorge sul mare di nubi, raggi dorati, isole illuminate, la Libellula in controluce."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from ship import build_ship

sc = reset(1111)
sc.eevee.volumetric_end = 1500
sc.eevee.volumetric_samples = 128

GOLD = (1.0, 0.62, 0.25)
cam = camera((0, -120, 12), (0, 400, 30), lens=34)
bpy.context.view_layer.update()
sdir = Vector((0.0, 1.0, 0.035)).normalized()
world_sky(zenith=(0.015, 0.04, 0.22), horizon=(1.0, 0.42, 0.15), low=(1.0, 0.55, 0.25), stars=0.0,
          glow_dir=sdir, glow_col=(1.0, 0.55, 0.2), glow_pow=18, glow_str=3.0, band=((1.0, 0.3, 0.12), 0.02, 0.1, 0.8))
# the sun disc (just above the cloud horizon)
sun_pos = cam.location + sdir * 1400
sm = mat_emit("SunDisc", (1.0, 0.85, 0.55), 25)
sphere("SunDisc", sun_pos, 38, sm)
key = sun((0, 0, 0), color=(1.0, 0.68, 0.35), strength=5.0, angle=1.5)
key.rotation_euler = (-sdir).to_track_quat("-Z", "Y").to_euler()
sun((60, 0, 180), color=(0.35, 0.45, 0.9), strength=0.15, shadow=False)   # cool sky fill from behind camera
hz = mat_volume("Haze", color=(1.0, 0.75, 0.45), density=0.00025, anisotropy=0.75, falloff_z=(-150, 300))
volume_box("Haze", (0, 300, 50), (1600, 1000, 400), hz)

# islands silhouetted / rim lit, casting shafts through the haze
grass = mat_rock("Top", (0.08, 0.12, 0.05), (0.2, 0.25, 0.08), scale=0.2, bump=0.3)
rock = mat_rock("Rock", (0.06, 0.04, 0.04), (0.25, 0.16, 0.1), scale=0.05, bump=0.6)
lamp = mat_emit_var("Lamp", (1, 0.55, 0.2), (1, 0.8, 0.45), 12)
for loc, R, sd in [((-150, 330, 40), 45, 61), ((170, 420, 70), 38, 62), ((-40, 620, 110), 30, 63),
                   ((290, 260, -5), 22, 64), ((-330, 520, 90), 28, 65), ((60, 230, 85), 12, 66)]:
    o = Island(loc, R=R, top_h=2.5, depth=R * 1.8, seed=sd)
    o.build(grass, rock, "Isle")
    o.roots(rock, n=int(R / 2), length=(R * 0.3, R * 1.0), thick=R * 0.012)
    dm = MB()
    for k in range(int(R * 2)):
        th = random.uniform(0, 6.28); rr = random.uniform(0, R * 0.8)
        x, y = loc[0] + math.cos(th) * rr, loc[1] + math.sin(th) * rr
        z = o.height(x, y)
        if random.random() < 0.6:
            dm.box((x, y, z - 0.5), 2.5, 2.5, random.uniform(2, 5), random.uniform(0, 3), 0)
            dm.pyramid((x, y, z + 4.5), 3, 3, 1.6, 0, 0)
        else:
            for q in range(4):
                dm.ico((x + random.gauss(0, 1.5), y + random.gauss(0, 1.5), z + 3 + random.gauss(0, 1)), random.uniform(1.2, 2.5), 1)
    dm.build("Town", [mat_basic("Walls", (0.6, 0.45, 0.35), 0.8), grass])

# the Libellula, backlit, in front of the sun
root, lan = build_ship((4, -62, 15.5), rot_z=math.radians(8), scale=1.0, lantern_power=100, lamp_strength=10)

# god rays (soft emissive cards fanning out from the sun, very transparent)
ray = bpy.data.materials.new("Ray")
try:
    ray.surface_render_method = "BLENDED"
except Exception:
    pass
nt, out = __import__("common")._nt(ray)
tc = nt.nodes.new("ShaderNodeTexCoord")
sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["UV"], sep.inputs[0])
fx = nt.nodes.new("ShaderNodeMath"); fx.operation = "PINGPONG"; nt.links.new(sep.outputs["X"], fx.inputs[0]); fx.inputs[1].default_value = 0.5
fm = nt.nodes.new("ShaderNodeMapRange"); fm.inputs["From Max"].default_value = 0.5; nt.links.new(fx.outputs[0], fm.inputs["Value"])
fy = nt.nodes.new("ShaderNodeMapRange"); fy.inputs["From Min"].default_value = 1.0; fy.inputs["From Max"].default_value = 0.0
nt.links.new(sep.outputs["Y"], fy.inputs["Value"])
mm = nt.nodes.new("ShaderNodeMath"); mm.operation = "MULTIPLY"; nt.links.new(fm.outputs[0], mm.inputs[0]); nt.links.new(fy.outputs[0], mm.inputs[1])
m2 = nt.nodes.new("ShaderNodeMath"); m2.operation = "MULTIPLY"; nt.links.new(mm.outputs[0], m2.inputs[0]); m2.inputs[1].default_value = 0.16
em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (1.0, 0.7, 0.35, 1)
nt.links.new(m2.outputs[0], em.inputs["Strength"])
tr = nt.nodes.new("ShaderNodeBsdfTransparent")
ad = nt.nodes.new("ShaderNodeAddShader"); nt.links.new(em.outputs[0], ad.inputs[0]); nt.links.new(tr.outputs[0], ad.inputs[1])
nt.links.new(ad.outputs[0], out.inputs["Surface"])
rays_c = cam.location + sdir * 900
me = bpy.data.meshes.new("Rays")
verts, faces = [], []
uvs = []
for k in range(18):
    a = math.radians(random.uniform(-85, 85)) + (math.pi / 2 if False else 0)
    a = math.radians(-80 + k * 160 / 17 + random.uniform(-4, 4))
    w = math.radians(random.uniform(1.0, 3.5))
    Lr = random.uniform(600, 1100)
    base = len(verts)
    # in a plane facing the camera: x right, z up (world), rays radiate upward/sideways
    for (ang, rad) in [(a - w * 0.1, 0), (a + w * 0.1, 0), (a + w, Lr), (a - w, Lr)]:
        verts.append(rays_c + Vector((math.sin(ang) * rad, 0, math.cos(ang) * rad)))
    faces.append((base, base + 1, base + 2, base + 3))
me.from_pydata([tuple(v) for v in verts], [], faces)
uv = me.uv_layers.new()
for poly in me.polygons:
    for i, li in enumerate(poly.loop_indices):
        uv.data[li].uv = [(0.5, 0), (0.5, 0), (1, 1), (0, 1)][i]
me.materials.append(ray)
ro = bpy.data.objects.new("Rays", me); sc.collection.objects.link(ro)

# drifting golden motes
dm = MB()
particles_points(dm, 120, ((-60, 80), (-60, 80), (0, 60)), r=0.08, mat=0)
dm.build("Motes", [mat_emit_var("Mote", (1, 0.6, 0.25), (1, 0.85, 0.5), 8)])

cmat = mat_cloud_surface("Clouds", base=(0.05, 0.05, 0.16), top=(1.0, 0.65, 0.38), glow=(1.0, 0.55, 0.25), glow_str=0.8, z0=-45, z1=-20)
cloud_sea(size=6000, z=-35, res=320, amp=18, scale=0.006, mat=cmat, seed=21, octaves=3, gain=0.5, center=(0, 800))

compositor(bloom=0.8, bloom_size=0.7, threshold=1.2, vignette=0.45, saturation=1.2, contrast=8, fog_glow=0.1,
           streaks=0.25, streak_threshold=20)
look("AgX - Punchy", exposure=-0.2)
render("dawn.jpg")
