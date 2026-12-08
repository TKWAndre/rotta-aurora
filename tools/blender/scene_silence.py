"""8. Le Isole del Silenzio: isole innevate, alberi spogli, aurora boreale, relitto di un aeroveliero."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from ship import build_ship

sc = reset(88)
sc.eevee.volumetric_end = 800

cam = camera((24, -34, 8), (0, 8, 9.5), lens=30)
bpy.context.view_layer.update()
world_sky(zenith=(0.002, 0.006, 0.02), horizon=(0.02, 0.05, 0.09), low=(0.05, 0.08, 0.13), stars=1.2,
          volume_density=0.0)
hz = mat_volume("Haze", color=(0.7, 0.85, 1.0), density=0.0012, anisotropy=0.3, falloff_z=(-80, 60))
volume_box("Haze", (0, 200, -20), (900, 900, 200), hz)
sun((50, 0, 160), color=(0.55, 0.75, 1.0), strength=0.7)

snow = mat_rock("Snow", (0.55, 0.62, 0.72), (0.85, 0.9, 0.97), scale=0.3, bump=0.25, rough=0.6)
rock = mat_rock("IceRock", (0.04, 0.05, 0.07), (0.25, 0.3, 0.38), scale=0.06, bump=0.6,
                top_col=(0.75, 0.82, 0.92), top_thresh=0.35)

# main island where the wreck lies
isl = Island((0, 10, 0), R=30, top_h=3.0, depth=48, seed=41, plateau=0.6)
isl.build(snow, rock)
isl.roots(rock, n=24, length=(8, 26), thick=0.35)
others = [((-70, 90, 12), 18, 42), ((60, 140, -8), 24, 43), ((-140, 200, 30), 14, 44), ((130, 260, 20), 16, 45),
          ((-20, 260, -30), 30, 46), ((-90, 20, -26), 10, 47)]
isls = [isl]
for loc, R, sd in others:
    o = Island(loc, R=R, top_h=2.0, depth=R * 1.7, seed=sd)
    o.build(snow, rock, "Isle")
    o.roots(rock, n=10, length=(5, 18), thick=0.25)
    isls.append(o)

# bare trees (recursive branching, one curve object)
bark = mat_basic("Bark", (0.03, 0.03, 0.035), 0.9)
tcu = bpy.data.curves.new("Trees", "CURVE")
tcu.dimensions = "3D"
tcu.bevel_depth = 1.0
tcu.bevel_resolution = 1
def branch(p, d, L, r, depth):
    e = p + d * L
    sp = tcu.splines.new("POLY")
    sp.points.add(2)
    m = p.lerp(e, 0.5) + Vector((random.gauss(0, L * 0.08), random.gauss(0, L * 0.08), 0))
    for i, q in enumerate((p, m, e)):
        sp.points[i].co = (*q, 1)
        sp.points[i].radius = r * (1 - 0.35 * i / 2)
    if depth > 0:
        for k in range(random.choice((2, 2, 3))):
            nd = (d + Vector((random.gauss(0, 0.6), random.gauss(0, 0.6), random.uniform(0.0, 0.5)))).normalized()
            branch(e, nd, L * random.uniform(0.55, 0.75), r * 0.6, depth - 1)
for o in isls:
    for k in range(int(o.R / 3)):
        th = random.uniform(0, 6.28); rr = random.uniform(0, o.R * 0.75)
        x, y = o.loc.x + math.cos(th) * rr, o.loc.y + math.sin(th) * rr
        if o is isl and math.hypot(x - 2, y - 4) < 12:
            continue
        branch(Vector((x, y, o.height(x, y) - 0.3)), Vector((random.gauss(0, 0.1), random.gauss(0, 0.1), 1)).normalized(),
               random.uniform(2.5, 4.5), 0.22, 4)
tcu.materials.append(bark)
tob = bpy.data.objects.new("Trees", tcu)
sc.collection.objects.link(tob)

# the wreck: tilted, half buried in snow, broken wings, one faint lamp
z = isl.height(2, 4)
root, lan = build_ship((2, 4, z + 0.6), scale=1.6, lantern_power=60, with_lights=True, wing_alpha=0.25,
                       name="Wreck", lamp_strength=1.5, rot=(math.radians(18), math.radians(-14), math.radians(-35)), wreck=True)
point((8, 0, z + 3), (1.0, 0.6, 0.3), 120, 0.3)
# snow drift around the hull
dm = MB()
for k in range(30):
    a = random.uniform(0, 6.28)
    dm.ico((2 + math.cos(a) * random.uniform(4, 9), 4 + math.sin(a) * random.uniform(2, 5), z - 0.4), random.uniform(1.0, 2.2), 0)
dr = dm.build("Drift", [snow], smooth=True)

# aurora curtains
aur = bpy.data.materials.new("Aurora")
try:
    aur.surface_render_method = "BLENDED"
except Exception:
    pass
nt, out = __import__("common")._nt(aur)
N, L = nt.nodes, nt.links
tc = N.new("ShaderNodeTexCoord")
sep = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["UV"], sep.inputs[0])
ramp = N.new("ShaderNodeValToRGB")
cr = ramp.color_ramp
cr.elements[0].position = 0.0; cr.elements[0].color = (0.05, 1.0, 0.3, 1)
cr.elements[1].position = 1.0; cr.elements[1].color = (0.5, 0.1, 0.9, 1)
e = cr.elements.new(0.45); e.color = (0.1, 0.9, 0.8, 1)
L.new(sep.outputs["Y"], ramp.inputs[0])
# vertical streaks: noise stretched along Y
mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (40, 1.5, 1)
L.new(tc.outputs["UV"], mp.inputs["Vector"])
nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 1.0; nz.inputs["Detail"].default_value = 3
L.new(mp.outputs[0], nz.inputs["Vector"])
st = N.new("ShaderNodeMapRange"); st.inputs["From Min"].default_value = 0.35; st.inputs["From Max"].default_value = 0.75
L.new(nz.outputs["Fac"], st.inputs["Value"])
# fade: strong bottom edge, soft fade up
fb = N.new("ShaderNodeMapRange"); fb.inputs["From Min"].default_value = 0.0; fb.inputs["From Max"].default_value = 0.06
L.new(sep.outputs["Y"], fb.inputs["Value"])
ft = N.new("ShaderNodeMapRange"); ft.inputs["From Min"].default_value = 1.0; ft.inputs["From Max"].default_value = 0.15
L.new(sep.outputs["Y"], ft.inputs["Value"])
fx = N.new("ShaderNodeMath"); fx.operation = "PINGPONG"; L.new(sep.outputs["X"], fx.inputs[0]); fx.inputs[1].default_value = 0.5
fxm = N.new("ShaderNodeMapRange"); fxm.inputs["From Min"].default_value = 0.0; fxm.inputs["From Max"].default_value = 0.15
L.new(fx.outputs[0], fxm.inputs["Value"])
m1 = N.new("ShaderNodeMath"); m1.operation = "MULTIPLY"; L.new(st.outputs[0], m1.inputs[0]); L.new(fb.outputs[0], m1.inputs[1])
m2 = N.new("ShaderNodeMath"); m2.operation = "MULTIPLY"; L.new(m1.outputs[0], m2.inputs[0]); L.new(ft.outputs[0], m2.inputs[1])
m3 = N.new("ShaderNodeMath"); m3.operation = "MULTIPLY"; L.new(m2.outputs[0], m3.inputs[0]); L.new(fxm.outputs[0], m3.inputs[1])
em = N.new("ShaderNodeEmission"); L.new(ramp.outputs[0], em.inputs["Color"])
m4 = N.new("ShaderNodeMath"); m4.operation = "MULTIPLY"; L.new(m3.outputs[0], m4.inputs[0]); m4.inputs[1].default_value = 2.2
L.new(m4.outputs[0], em.inputs["Strength"])
tr = N.new("ShaderNodeBsdfTransparent")
add = N.new("ShaderNodeAddShader"); L.new(em.outputs[0], add.inputs[0]); L.new(tr.outputs[0], add.inputs[1])
L.new(add.outputs[0], out.inputs["Surface"])

def curtain(c, length, height, amp, freq, phase, segs=160, tilt=0.0, rz=0.0):
    me = bpy.data.meshes.new("Curtain")
    verts, faces, uvs = [], [], []
    for i in range(segs + 1):
        u = i / segs
        x = (u - 0.5) * length
        y = amp * math.sin(u * freq * 2 * math.pi + phase) + amp * 0.4 * math.sin(u * freq * 5.3 + phase * 2)
        verts.append((x, y, 0))
        verts.append((x, y + height * tilt, height))
    for i in range(segs):
        faces.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new()
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            uv.data[li].uv = ((vi // 2) / segs, vi % 2)
    me.materials.append(aur)
    ob = bpy.data.objects.new("Curtain", me)
    sc.collection.objects.link(ob)
    ob.location = c
    ob.rotation_euler = (0, 0, rz)
    return ob
curtain((-250, 420, 75), 1300, 300, 60, 1.6, 0.3, rz=0.25)
curtain((60, 520, 105), 900, 320, 80, 1.2, 2.0, rz=-0.15)
curtain((-150, 650, 140), 900, 300, 70, 2.0, 4.0, rz=0.1)

# aurora light on snow
for p in [(-40, 300, 120), (80, 380, 140)]:
    point(p, (0.2, 1.0, 0.6), 3e5, 40, volume=0.3)

# falling snow
sn = MB()
particles_points(sn, 1500, ((-60, 60), (-40, 80), (-20, 50)), r=0.06, mat=0)
sn.build("SnowFall", [mat_emit_var("Flake", (0.6, 0.7, 0.85), (0.9, 0.95, 1.0), 0.8)])

cmat = mat_cloud_surface("Clouds", base=(0.03, 0.05, 0.1), top=(0.45, 0.55, 0.7), glow=(0.2, 0.6, 0.5), glow_str=0.3, z0=-85, z1=-60)
cloud_sea(size=4000, z=-75, res=240, amp=16, scale=0.006, mat=cmat, seed=13, octaves=3, gain=0.5, center=(0, 400))

compositor(bloom=0.9, bloom_size=0.7, threshold=0.8, vignette=0.5, saturation=1.05, contrast=4, fog_glow=0.1)
look("AgX - Punchy", exposure=0.1)
render("silence.jpg")
