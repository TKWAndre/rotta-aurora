"""10. Il Trono Vuoto: abisso sotterraneo, trono-corona gigantesco di ossidiana, bagliore viola, cristalli."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

sc = reset(1010)
sc.eevee.volumetric_end = 400

VIO = (0.55, 0.15, 1.0)
cam = camera((0, -120, 3), (0, 10, 38), lens=25)
bpy.context.view_layer.update()
world_sky(zenith=(0.0, 0.0, 0.0), horizon=(0.004, 0.0, 0.01), low=(0.004, 0.0, 0.01), stars=0.0)

# obsidian with violet glowing fissures
obs = bpy.data.materials.new("Obsidian")
nt, out = __import__("common")._nt(obs)
N, L = nt.nodes, nt.links
p = N.new("ShaderNodeBsdfPrincipled")
p.inputs["Base Color"].default_value = (0.008, 0.006, 0.012, 1)
p.inputs["Roughness"].default_value = 0.15
p.inputs["Specular IOR Level"].default_value = 1.0
geo = N.new("ShaderNodeNewGeometry")
vor = N.new("ShaderNodeTexVoronoi"); vor.feature = "DISTANCE_TO_EDGE"; vor.inputs["Scale"].default_value = 0.18
L.new(geo.outputs["Position"], vor.inputs["Vector"])
nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 0.08
L.new(geo.outputs["Position"], nz.inputs["Vector"])
mr = N.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = 0.018; mr.inputs["From Max"].default_value = 0.0
L.new(vor.outputs["Distance"], mr.inputs["Value"])
mk = N.new("ShaderNodeMapRange"); mk.inputs["From Min"].default_value = 0.45; mk.inputs["From Max"].default_value = 0.65
L.new(nz.outputs["Fac"], mk.inputs["Value"])
mm = N.new("ShaderNodeMath"); mm.operation = "MULTIPLY"; L.new(mr.outputs[0], mm.inputs[0]); L.new(mk.outputs[0], mm.inputs[1])
m2 = N.new("ShaderNodeMath"); m2.operation = "MULTIPLY"; L.new(mm.outputs[0], m2.inputs[0]); m2.inputs[1].default_value = 5
p.inputs["Emission Color"].default_value = (0.6, 0.2, 1.0, 1)
L.new(m2.outputs[0], p.inputs["Emission Strength"])
bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.3; L.new(nz.outputs["Fac"], bp.inputs["Height"]); L.new(bp.outputs[0], p.inputs["Normal"])
L.new(p.outputs[0], out.inputs["Surface"])

crys = mat_emit_var("Crystal", (0.3, 0.06, 1.0), (0.8, 0.3, 1.0), strength=3)
cave = mat_rock("Cave", (0.006, 0.005, 0.01), (0.04, 0.03, 0.06), scale=0.05, bump=0.8)
mats = [obs, crys, cave]
mb = MB()

# dais and steps
for k in range(7):
    w = 46 - k * 4
    mb.box((0, 2 + k * 1.2, -1 + k * 1.3), w, w * 0.7, 1.3, 0, 0)
base_z = -1 + 7 * 1.3
# seat
mb.box((0, 10, base_z), 16, 12, 6, 0, 0)
mb.box((0, 9, base_z + 6), 14, 10, 1.2, 0, 0)
# armrests
for s in (-1, 1):
    mb.box((s * 9, 9, base_z), 3, 12, 10, 0, 0)
    mb.pyramid((s * 9, 3, base_z + 10), 3.2, 3.2, 6, 0, 0)
# backrest: crown of shards in an arc
mb.box((0, 16, base_z), 18, 3, 26, 0, 0)
for k in range(13):
    t = (k - 6) / 6
    a = t * math.radians(78)
    x = math.sin(a) * 22
    y = 18 + (1 - math.cos(a)) * 10
    h = 34 + 30 * (1 - abs(t)) ** 1.5 + random.uniform(-3, 3)
    w = 4.2 - abs(t) * 1.5
    mb.frustum((x, y, base_z), w, w * 0.7, w * 0.04, w * 0.03, h, -a, 0, ry=t * math.radians(22))
# crown jewel: floating violet crystal above the throne
jewel = Vector((0, 17, base_z + 70))
mb.octa(jewel, 3.0, 1, rnd=1, sz=2.2)
# crystal clusters around the cavern floor
for k in range(55):
    a = random.uniform(0, 2 * math.pi)
    r = random.uniform(30, 90)
    c = Vector((math.cos(a) * r, math.sin(a) * r * 0.8 + 30, -2))
    if c.y < -40 or (abs(c.x) < 30 and c.y < 20):
        continue
    for q in range(random.randint(3, 7)):
        h = random.uniform(3, 14)
        tilt = (random.gauss(0, 0.35), random.gauss(0, 0.35))
        mb.frustum(c + Vector((random.gauss(0, 2), random.gauss(0, 2), 0)), h * 0.18, h * 0.18, 0.01, 0.01, h,
                   random.uniform(0, 6), 1, rx=tilt[0], ry=tilt[1], rnd=random.random())
# cave floor and stalactites
mb.box((0, 0, -3), 600, 600, 2, 0, 2)
for k in range(140):
    x, y = random.uniform(-160, 160), random.uniform(-20, 220)
    h = random.uniform(15, 70)
    mb.frustum((x, y, 130), random.uniform(3, 9), random.uniform(3, 9), 0.2, 0.2, -h, 0, 2, top=False, bottom=True)
for k in range(60):  # back wall pillars
    x = random.uniform(-200, 200)
    y = random.uniform(140, 220)
    mb.frustum((x, y, -3), random.uniform(8, 20), random.uniform(8, 20), random.uniform(4, 12), random.uniform(4, 12), 140, 0, 2)
mb.build("Throne", mats)

# halo behind the throne: radial gradient disc that silhouettes the crown
halo = bpy.data.materials.new("Halo")
try:
    halo.surface_render_method = "BLENDED"
except Exception:
    pass
nt, out = __import__("common")._nt(halo)
tc = nt.nodes.new("ShaderNodeTexCoord")
ln = nt.nodes.new("ShaderNodeVectorMath"); ln.operation = "LENGTH"
nt.links.new(tc.outputs["Object"], ln.inputs[0])
mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = 1.0; mr.inputs["From Max"].default_value = 0.0
nt.links.new(ln.outputs["Value"], mr.inputs["Value"])
pw = nt.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; nt.links.new(mr.outputs[0], pw.inputs[0]); pw.inputs[1].default_value = 2.5
ms = nt.nodes.new("ShaderNodeMath"); ms.operation = "MULTIPLY"; nt.links.new(pw.outputs[0], ms.inputs[0]); ms.inputs[1].default_value = 3.0
em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (0.45, 0.12, 1.0, 1)
nt.links.new(ms.outputs[0], em.inputs["Strength"])
tr = nt.nodes.new("ShaderNodeBsdfTransparent")
ad = nt.nodes.new("ShaderNodeAddShader"); nt.links.new(em.outputs[0], ad.inputs[0]); nt.links.new(tr.outputs[0], ad.inputs[1])
nt.links.new(ad.outputs[0], out.inputs["Surface"])
bm = bmesh.new()
bmesh.ops.create_circle(bm, cap_ends=True, segments=64, radius=1.0)
for v in bm.verts:
    v.co = Vector((v.co.x, 0, v.co.y))
me = bpy.data.meshes.new("Halo"); bm.to_mesh(me); bm.free(); me.materials.append(halo)
ho = bpy.data.objects.new("Halo", me); sc.collection.objects.link(ho)
ho.location = (0, 70, base_z + 34); ho.scale = (70, 70, 70)
# lights: violet backlight, jewel, crystal glows
point(jewel, VIO, 15000, 2, volume=2.0)
point((0, 40, base_z + 30), VIO, 30000, 8, volume=3.0)
spot((0, 30, 140), (0, 10, base_z), (0.7, 0.4, 1.0), 80000, 20, 0.6, volume=3.0)
for k in range(10):
    point((random.uniform(-80, 80), random.uniform(0, 100), 4), VIO, 3000, 3, volume=0.5)

fog = mat_volume("Fog", color=(0.6, 0.4, 1.0), density=0.002, anisotropy=0.5, noise_scale=0.03, noise_amt=0.6)
volume_box("Fog", (0, 60, 50), (360, 260, 130), fog)
# motes
dm = MB()
particles_points(dm, 120, ((-70, 70), (-40, 80), (0, 90)), r=0.08, mat=0)
dm.build("Motes", [mat_emit_var("Mote", (0.5, 0.2, 1.0), (1.0, 0.7, 1.0), 10)])

compositor(bloom=1.1, bloom_size=0.75, threshold=0.7, vignette=0.6, saturation=1.1, contrast=8, fog_glow=0.15)
look("AgX - Punchy", exposure=0.0)
render("throne.jpg")
