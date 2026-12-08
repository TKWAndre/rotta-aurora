"""12. Il mito: l'Aurora, grande sfera di luce dorata, avvolta da tentacoli e oscurita a forma di corona."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

sc = reset(1212)
sc.eevee.volumetric_end = 400

GOLD = (1.0, 0.7, 0.25)
cam = camera((0, -110, 0), (0, 0, 9), lens=38)
bpy.context.view_layer.update()
world_sky(zenith=(0.002, 0.004, 0.02), horizon=(0.01, 0.015, 0.05), low=(0.01, 0.01, 0.03), stars=1.3)

# the Aurora: swirling golden sphere
au = bpy.data.materials.new("AuroraSphere")
nt, out = __import__("common")._nt(au)
N, L = nt.nodes, nt.links
tc = N.new("ShaderNodeTexCoord")
nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 2.2; nz.inputs["Detail"].default_value = 8
nz.inputs["Distortion"].default_value = 1.5
L.new(tc.outputs["Object"], nz.inputs["Vector"])
lw = N.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = 0.35
ramp = N.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color = (1.0, 0.35, 0.05, 1)
ramp.color_ramp.elements[1].color = (1.0, 0.95, 0.75, 1)
e = ramp.color_ramp.elements.new(0.5); e.color = (1.0, 0.7, 0.25, 1)
L.new(nz.outputs["Fac"], ramp.inputs[0])
em = N.new("ShaderNodeEmission"); L.new(ramp.outputs[0], em.inputs["Color"])
st = N.new("ShaderNodeMath"); st.operation = "MULTIPLY_ADD"; L.new(lw.outputs["Facing"], st.inputs[0])
st.inputs[1].default_value = -6.0; st.inputs[2].default_value = 12.0
L.new(st.outputs[0], em.inputs["Strength"])
L.new(em.outputs[0], out.inputs["Surface"])
R = 11.0
C = Vector((0, 0, 4))
sphere("Aurora", C, R, au, segs=96, rings=48)
# corona halo card behind
halo = bpy.data.materials.new("Halo")
try:
    halo.surface_render_method = "BLENDED"
except Exception:
    pass
nt, out = __import__("common")._nt(halo)
tc = nt.nodes.new("ShaderNodeTexCoord")
ln = nt.nodes.new("ShaderNodeVectorMath"); ln.operation = "LENGTH"; nt.links.new(tc.outputs["Object"], ln.inputs[0])
mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = 1.0; mr.inputs["From Max"].default_value = 0.3
nt.links.new(ln.outputs["Value"], mr.inputs["Value"])
pw = nt.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; nt.links.new(mr.outputs[0], pw.inputs[0]); pw.inputs[1].default_value = 3
ms = nt.nodes.new("ShaderNodeMath"); ms.operation = "MULTIPLY"; nt.links.new(pw.outputs[0], ms.inputs[0]); ms.inputs[1].default_value = 2.5
emh = nt.nodes.new("ShaderNodeEmission"); emh.inputs["Color"].default_value = (1.0, 0.55, 0.15, 1)
nt.links.new(ms.outputs[0], emh.inputs["Strength"])
tr = nt.nodes.new("ShaderNodeBsdfTransparent")
ad = nt.nodes.new("ShaderNodeAddShader"); nt.links.new(emh.outputs[0], ad.inputs[0]); nt.links.new(tr.outputs[0], ad.inputs[1])
nt.links.new(ad.outputs[0], out.inputs["Surface"])
bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=64, radius=1.0)
for v in bm.verts:
    v.co = Vector((v.co.x, 0, v.co.y))
me = bpy.data.meshes.new("Halo"); bm.to_mesh(me); bm.free(); me.materials.append(halo)
ho = bpy.data.objects.new("Halo", me); sc.collection.objects.link(ho)
ho.location = C + Vector((0, 20, 0)); ho.scale = (40, 40, 40)
pl = point(C, GOLD, 3e4, R * 0.9, shadow=False, volume=1.5)

# tentacles of darkness forming a crown
tent = bpy.data.materials.new("Tentacle")
nt, out = __import__("common")._nt(tent)
p = nt.nodes.new("ShaderNodeBsdfPrincipled")
p.inputs["Base Color"].default_value = (0.005, 0.003, 0.01, 1)
p.inputs["Roughness"].default_value = 0.6
p.inputs["Specular IOR Level"].default_value = 0.8
lw2 = nt.nodes.new("ShaderNodeLayerWeight"); lw2.inputs["Blend"].default_value = 0.15
mm = nt.nodes.new("ShaderNodeMath"); mm.operation = "MULTIPLY"; nt.links.new(lw2.outputs["Fresnel"], mm.inputs[0]); mm.inputs[1].default_value = 0.6
p.inputs["Emission Color"].default_value = (0.35, 0.1, 0.6, 1)
nt.links.new(mm.outputs[0], p.inputs["Emission Strength"])
nt.links.new(p.outputs[0], out.inputs["Surface"])

cu = bpy.data.curves.new("Tentacles", "CURVE")
cu.dimensions = "3D"
cu.bevel_depth = 1.0
cu.bevel_resolution = 3
cu.resolution_u = 10
def tentacle(phi0, twist, el0, el1, r0, r1, thick, crown_h=0.0, n=9):
    sp = cu.splines.new("NURBS")
    pts = []
    for i in range(n):
        t = i / (n - 1)
        phi = phi0 + twist * t
        el = math.radians(el0 + (el1 - el0) * t)
        r = r0 + (r1 - r0) * (t ** 0.6)
        q = C + Vector((math.cos(el) * math.cos(phi) * r, math.cos(el) * math.sin(phi) * r, math.sin(el) * r))
        pts.append(q)
    if crown_h > 0:
        last = pts[-1]
        out_dir = (last - C).normalized()
        pts.append(last + out_dir * 2 + Vector((0, 0, crown_h * 0.5)))
        pts.append(last + out_dir * 3.5 + Vector((0, 0, crown_h)))
    sp.points.add(len(pts) - 1)
    for i, q in enumerate(pts):
        u = i / (len(pts) - 1)
        sp.points[i].co = (*q, 1)
        sp.points[i].radius = thick * (1 - u) ** 0.9 + 0.02
    sp.order_u = 4
    sp.use_endpoint_u = True
# wrapping tentacles (front ones cross the sphere)
for k in range(10):
    phi0 = random.uniform(0, 2 * math.pi)
    tentacle(phi0, random.uniform(1.2, 2.6) * random.choice((-1, 1)), random.uniform(-75, -50), random.uniform(10, 55),
             random.uniform(28, 40), R * random.uniform(1.03, 1.12), random.uniform(1.0, 2.0))
# crown spikes rising around the top
for k in range(11):
    phi0 = -math.pi / 2 + (k - 5) * 0.32 + random.uniform(-0.05, 0.05)
    tentacle(phi0 + random.uniform(-0.6, 0.6), random.uniform(-0.4, 0.4), random.uniform(-70, -40), random.uniform(35, 60),
             random.uniform(26, 36), R * 1.08, random.uniform(1.2, 1.9), crown_h=random.uniform(8, 18) * (1.2 - abs(k - 5) / 6))
# back crown
for k in range(8):
    phi0 = math.pi / 2 + (k - 3.5) * 0.4
    tentacle(phi0, 0.2, -60, 50, 30, R * 1.1, 1.6, crown_h=random.uniform(10, 20))
cu.materials.append(tent)
to = bpy.data.objects.new("Tentacles", cu); sc.collection.objects.link(to)

# the dark mass below: black absorbing smoke
dark = mat_volume("Dark", color=(0.02, 0.0, 0.04), density=0.25, anisotropy=0.0, noise_scale=0.06, noise_amt=0.9, soft=True)
for k in range(9):
    volume_box("Dark", C + Vector((random.uniform(-30, 30), random.uniform(-5, 20), random.uniform(-38, -18))),
               (40, 30, 26), dark, unit=True)
# little sparks of light escaping
sk = MB()
for k in range(220):
    d = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized()
    sk.ico(C + d * random.uniform(R * 1.2, R * 3.5), random.uniform(0.04, 0.14), 0, rnd=random.random())
sk.build("Sparks", [mat_emit_var("Spark", (1, 0.5, 0.15), (1, 0.9, 0.6), 20)])

cmat = mat_cloud_surface("Clouds", base=(0.005, 0.005, 0.02), top=(0.06, 0.05, 0.12), glow=(0.3, 0.2, 0.1), glow_str=0.2, z0=-75, z1=-50)
cloud_sea(size=3000, z=-62, res=200, amp=14, scale=0.008, mat=cmat, seed=31, octaves=3, gain=0.5, center=(0, 300))

compositor(bloom=1.2, bloom_size=0.8, threshold=0.9, vignette=0.55, saturation=1.15, contrast=8, fog_glow=0.3,
           streaks=0.0)
look("AgX - Punchy", exposure=-0.2)
render("aurora.jpg")
