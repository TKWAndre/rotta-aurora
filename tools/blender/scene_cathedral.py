"""6. La Cattedrale del Coro Silente: cattedrale gotica di vetro nero su isola-guglia, rosone rosa/viola, cenere."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

sc = reset(66)
sc.eevee.volumetric_end = 600

PINK = (1.0, 0.25, 0.7)
VIOLET = (0.55, 0.2, 1.0)

cam = camera((100, -140, -14), (2, 4, 18), lens=28)
bpy.context.view_layer.update()
world_sky(zenith=(0.004, 0.002, 0.02), horizon=(0.05, 0.02, 0.1), low=(0.1, 0.04, 0.16), stars=0.8,
          volume_density=0.0003, volume_color=(0.7, 0.5, 1.0), volume_size=1500, volume_aniso=0.5)
moon(cam, -0.3, 0.3, frac=0.04, dist=900, strength=4, colA=(0.8, 0.75, 0.9), colB=(1, 0.95, 1),
     light_col=(0.6, 0.55, 1.0), light_str=1.2)

# spire island (needle)
isl = Island((0, 0, 0), R=26, top_h=1.0, depth=150, seed=31, rim_var=0.18, plateau=0.85, cone_pow=0.9, cone_noise=0.35, cliff=3)
rockm = mat_rock("Basalt", (0.02, 0.018, 0.03), (0.09, 0.08, 0.11), scale=0.06, bump=0.7)
isl.build(rockm, rockm)
isl.roots(rockm, n=20, length=(10, 40), thick=0.5)
# satellite needle rocks
for (p, R, s) in [((-110, 90, -10), 8, 2), ((120, 160, -30), 10, 3), ((-60, -40, -60), 6, 4)]:
    Island(p, R=R, top_h=0.5, depth=R * 6, seed=s, cone_pow=0.9).build(rockm, rockm, "Needle")

glass = bpy.data.materials.new("BlackGlass")
nt, out = __import__("common")._nt(glass)
p = nt.nodes.new("ShaderNodeBsdfPrincipled")
p.inputs["Base Color"].default_value = (0.01, 0.008, 0.015, 1)
p.inputs["Roughness"].default_value = 0.12
p.inputs["Metallic"].default_value = 0.3
p.inputs["Specular IOR Level"].default_value = 0.8
# glass panel seams (faint violet lines) via brick texture mortar in world space
geo = nt.nodes.new("ShaderNodeNewGeometry")
br = nt.nodes.new("ShaderNodeTexBrick")
br.inputs["Scale"].default_value = 0.35
br.inputs["Mortar Size"].default_value = 0.012
br.offset = 0.0
br.squash = 2.5
br.inputs["Color1"].default_value = (0, 0, 0, 1)
br.inputs["Color2"].default_value = (0, 0, 0, 1)
br.inputs["Mortar"].default_value = (1, 1, 1, 1)
nt.links.new(geo.outputs["Position"], br.inputs["Vector"])
mm_ = nt.nodes.new("ShaderNodeMath"); mm_.operation = "MULTIPLY"
nt.links.new(br.outputs["Fac"], mm_.inputs[0]); mm_.inputs[1].default_value = 1.2
p.inputs["Emission Color"].default_value = (0.6, 0.25, 1.0, 1)
nt.links.new(mm_.outputs[0], p.inputs["Emission Strength"])
nt.links.new(p.outputs[0], out.inputs["Surface"])
stain = mat_emit_var("Stain", PINK, VIOLET, strength=5, palette=[(1, 0.2, 0.6), (0.6, 0.2, 1), (1, 0.35, 0.8), (0.4, 0.3, 1.0), (1, 0.5, 0.9)])
edge = mat_emit("Edge", (0.8, 0.4, 1.0), 2.0)

# rose window material: radial petals via polar coordinates
rose = bpy.data.materials.new("Rose")
nt, out = __import__("common")._nt(rose)
N, L = nt.nodes, nt.links
tc = N.new("ShaderNodeTexCoord")
sep = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Object"], sep.inputs[0])
at = N.new("ShaderNodeMath"); at.operation = "ARCTAN2"; L.new(sep.outputs["Z"], at.inputs[0]); L.new(sep.outputs["X"], at.inputs[1])
ln = N.new("ShaderNodeVectorMath"); ln.operation = "LENGTH"
cmb = N.new("ShaderNodeCombineXYZ"); L.new(sep.outputs["X"], cmb.inputs[0]); L.new(sep.outputs["Z"], cmb.inputs[1]); L.new(cmb.outputs[0], ln.inputs[0])
pet = N.new("ShaderNodeMath"); pet.operation = "MULTIPLY"; L.new(at.outputs[0], pet.inputs[0]); pet.inputs[1].default_value = 12
sn = N.new("ShaderNodeMath"); sn.operation = "SINE"; L.new(pet.outputs[0], sn.inputs[0])
ab = N.new("ShaderNodeMath"); ab.operation = "ABSOLUTE"; L.new(sn.outputs[0], ab.inputs[0])
rings = N.new("ShaderNodeMath"); rings.operation = "MULTIPLY"; L.new(ln.outputs["Value"], rings.inputs[0]); rings.inputs[1].default_value = 3.2
rs = N.new("ShaderNodeMath"); rs.operation = "SINE"; L.new(rings.outputs[0], rs.inputs[0])
rsa = N.new("ShaderNodeMath"); rsa.operation = "ABSOLUTE"; L.new(rs.outputs[0], rsa.inputs[0])
mx = N.new("ShaderNodeMath"); mx.operation = "MULTIPLY"; L.new(ab.outputs[0], mx.inputs[0]); L.new(rsa.outputs[0], mx.inputs[1])
st = N.new("ShaderNodeMapRange"); st.inputs["From Min"].default_value = 0.08; st.inputs["From Max"].default_value = 0.2
L.new(mx.outputs[0], st.inputs["Value"])
ramp = N.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color = (0.25, 0.05, 0.9, 1)
ramp.color_ramp.elements[1].color = (1.0, 0.3, 0.75, 1)
e3 = ramp.color_ramp.elements.new(0.5); e3.color = (1, 0.6, 0.9, 1)
rr = N.new("ShaderNodeMapRange"); rr.inputs["From Min"].default_value = 0.0; rr.inputs["From Max"].default_value = 1.0
L.new(ln.outputs["Value"], rr.inputs["Value"])
L.new(rr.outputs[0], ramp.inputs[0])
em = N.new("ShaderNodeEmission"); L.new(ramp.outputs[0], em.inputs["Color"])
sm = N.new("ShaderNodeMath"); sm.operation = "MULTIPLY_ADD"; L.new(st.outputs[0], sm.inputs[0]); sm.inputs[1].default_value = 9; sm.inputs[2].default_value = 0.2
L.new(sm.outputs[0], em.inputs["Strength"])
L.new(em.outputs[0], out.inputs["Surface"])

mats = [glass, stain, edge]
mb = MB()
z0 = isl.height(0, 0) - 0.5
# orientation: facade faces -Y (towards camera)
NL, NW, NH = 46, 14, 26
mb.box((0, 6, z0), NW, NL, NH, 0, 0)                               # nave
mb.poly([Vector(v) for v in [(-NW / 2 - 0.5, -NL / 2 + 6, z0 + NH), (NW / 2 + 0.5, -NL / 2 + 6, z0 + NH),
                             (NW / 2 + 0.5, NL / 2 + 6, z0 + NH), (-NW / 2 - 0.5, NL / 2 + 6, z0 + NH),
                             (0, -NL / 2 + 6, z0 + NH + 14), (0, NL / 2 + 6, z0 + NH + 14)]],
        [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)], 0)       # steep roof
mb.box((0, 6, z0), NW + 12, NL - 8, NH * 0.55, 0, 0)               # aisles
# transept + crossing spire
mb.box((0, 14, z0), NW + 26, 12, NH, 0, 0)
mb.frustum((0, 14, z0 + NH), 10, 10, 6, 6, 10, math.pi / 4, 0)
mb.pyramid((0, 14, z0 + NH + 10), 6, 6, 34, math.pi / 4, 0)
# lancet windows along the nave (both sides) and aisles
for k in range(8):
    y = -NL / 2 + 9 + k * 5
    for s in (-1, 1):
        mb.quad((s * (NW / 2 + 0.05), y, z0 + NH * 0.72), 2.0, 9, s * math.pi / 2, 1, rnd=random.random())
        mb.quad((s * (NW / 2 + 6.05), y, z0 + NH * 0.3), 1.6, 6, s * math.pi / 2, 1, rnd=random.random())
        # flying buttresses + pinnacles
        mb.box((s * (NW / 2 + 9), y + 2.5, z0), 1.6, 1.6, NH * 0.75, 0, 0)
        mb.pyramid((s * (NW / 2 + 9), y + 2.5, z0 + NH * 0.75), 1.8, 1.8, 7, 0, 0)
        mid = Vector((s * (NW / 2 + 4.5), y + 2.5, z0 + NH * 0.72))
        mb.box(mid, 9.5, 0.8, 0.8, 0, 0, base_z=False, ry=s * math.radians(-28))
# facade with two towers
fy = -NL / 2 + 6
mb.box((0, fy - 1, z0), NW + 2, 2, NH + 4, 0, 0)
mb.poly([Vector(v) for v in [(-NW / 2 - 1, fy - 2, z0 + NH + 4), (NW / 2 + 1, fy - 2, z0 + NH + 4), (0, fy - 2, z0 + NH + 16)]], [(0, 1, 2)], 0)
for s in (-1, 1):
    tx = s * (NW / 2 + 4)
    mb.box((tx, fy, z0), 8, 8, NH + 16, 0, 0)
    mb.frustum((tx, fy, z0 + NH + 16), 8, 8, 6, 6, 6, 0, 0)
    mb.pyramid((tx, fy, z0 + NH + 22), 6, 6, 30, 0, 0)
    for q in range(4):
        mb.pyramid((tx + (q % 2 - 0.5) * 7, fy + (q // 2 - 0.5) * 7, z0 + NH + 16), 1.2, 1.2, 8, 0, 0)
    for lvl in range(3):
        mb.quad((tx, fy - 4.05, z0 + 8 + lvl * 11), 1.8, 7, 0, 1, rnd=random.random())
# portal
mb.quad((0, fy - 2.06, z0 + 5), 5, 9, 0, 1, rnd=0.6)
ob = mb.build("Cathedral", mats)
# rose window disc (faces -Y)
rw = plane("Rose", (0, fy - 2.1, z0 + NH - 2), 11, 11, rose, rot=(math.pi / 2, 0, 0))
# need object coords in X/Z plane of the disc: plane local XY -> after rotation local Y maps to Z
rw.rotation_euler = (math.pi / 2, 0, 0)
# disc instead of square: use a circle mesh
bpy.data.objects.remove(rw)
bm = bmesh.new()
bmesh.ops.create_circle(bm, cap_ends=True, segments=48, radius=1.0)
for v in bm.verts:
    v.co = Vector((v.co.x, 0, v.co.y))
me = bpy.data.meshes.new("Rose"); bm.to_mesh(me); bm.free(); me.materials.append(rose)
rob = bpy.data.objects.new("Rose", me); sc.collection.objects.link(rob)
rob.location = (0, fy - 2.15, z0 + NH - 1); rob.scale = (6.3, 6.3, 6.3)
# frame ring
mb2 = MB()
for k in range(32):
    a = 2 * math.pi * k / 32
    mb2.box((math.cos(a) * 6.6, fy - 2.3, z0 + NH - 1 + math.sin(a) * 6.6), 1.3, 0.5, 0.5, 0, 0, base_z=False, ry=-a)
mb2.build("RoseFrame", [glass])

# light: rose and windows glow outward
point((0, fy - 8, z0 + NH - 1), PINK, 5000, 3, volume=2.5)
spot((0, fy - 3, z0 + NH - 1), (30, -150, z0 - 10), PINK, 120000, 25, 0.8, volume=3.0)
for s in (-1, 1):
    point((s * 22, 6, z0 + 14), VIOLET, 8000, 3, volume=1.5)
point((0, 6, z0 + 50), VIOLET, 20000, 5, volume=1.0)

# ash falling
ash = MB()
for k in range(1800):
    p = Vector((random.uniform(-40, 150), random.uniform(-160, 40), random.uniform(-40, 90)))
    s = random.uniform(0.15, 0.4)
    a = random.uniform(0, 6.28)
    ash.poly([p, p + Vector((s, 0, s * 0.3)), p + Vector((s * 0.5, s * 0.6, -s * 0.2))], [(0, 1, 2)], 0, rnd=random.random())
ash.build("Ash", [mat_emit_var("AshM", (0.25, 0.2, 0.3), (0.7, 0.6, 0.75), 0.6)])

fog = mat_volume("Fog", color=(0.6, 0.35, 1.0), density=0.03, anisotropy=0.4, noise_scale=0.03, noise_amt=0.8, soft=True)
volume_box("Fog", (0, 0, z0 - 30), (260, 260, 60), fog, unit=True)
cmat = mat_cloud_surface("Clouds", base=(0.01, 0.005, 0.03), top=(0.18, 0.1, 0.35), glow=(0.5, 0.2, 0.8), glow_str=0.35, z0=-150, z1=-120)
cloud_sea(size=3000, z=-135, res=220, amp=18, scale=0.006, mat=cmat, seed=6, octaves=3, gain=0.5)

compositor(bloom=1.1, bloom_size=0.75, threshold=0.7, vignette=0.5, saturation=1.15, contrast=6, fog_glow=0.15)
look("AgX - Punchy", exposure=0.2)
render("cathedral.jpg")
