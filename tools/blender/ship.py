"""La Libellula: small light-wood sky-sailer with dragonfly-wing sails (procedural)."""
import math
import random
import bpy
from mathutils import Vector, Euler, Matrix
from common import MB, _nt, mat_basic, mat_emit, point, catenary, curve_line


def mat_wing(name="Wing", color=(0.85, 0.9, 1.0), vein=(0.7, 0.88, 1.0), vein_str=4.0, alpha=0.3):
    m = bpy.data.materials.new(name)
    try:
        m.surface_render_method = "BLENDED"
    except Exception:
        pass
    try:
        m.use_backface_culling = False
    except Exception:
        pass
    nt, out = _nt(m)
    N, L = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")
    vor = N.new("ShaderNodeTexVoronoi")
    vor.feature = "DISTANCE_TO_EDGE"
    vor.inputs["Scale"].default_value = 1.6
    L.new(tc.outputs["Object"], vor.inputs["Vector"])
    mr = N.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.018
    mr.inputs["From Max"].default_value = 0.0
    L.new(vor.outputs["Distance"], mr.inputs["Value"])
    # edge glow via attribute 'rnd' (=distance to rim stored per face) not available: use fresnel
    p = N.new("ShaderNodeBsdfPrincipled")
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Metallic"].default_value = 0.15
    p.inputs["Roughness"].default_value = 0.25
    p.inputs["Alpha"].default_value = 1.0
    p.inputs["Emission Color"].default_value = (*vein, 1)
    mul = N.new("ShaderNodeMath")
    mul.operation = "MULTIPLY_ADD"
    L.new(mr.outputs[0], mul.inputs[0])
    mul.inputs[1].default_value = vein_str
    mul.inputs[2].default_value = 0.35
    L.new(mul.outputs[0], p.inputs["Emission Strength"])
    al = N.new("ShaderNodeMath")
    al.operation = "MAXIMUM"
    L.new(mr.outputs[0], al.inputs[0])
    al.inputs[1].default_value = alpha
    L.new(al.outputs[0], p.inputs["Alpha"])
    L.new(p.outputs[0], out.inputs["Surface"])
    return m


def wing_pts(length, width, n=24):
    """Dragonfly wing outline in XY (root at origin, extends +X)."""
    pts = []
    for i in range(n + 1):
        t = i / n
        x = length * t
        # narrow root, broad mid, rounded tip
        w = width * (math.sin(math.pi * t) ** 0.6) * (0.35 + 0.65 * min(1, t * 3))
        pts.append((x, w * 0.55))
    for i in range(n - 1, 0, -1):
        t = i / n
        x = length * t
        w = width * (math.sin(math.pi * t) ** 0.6) * (0.35 + 0.65 * min(1, t * 3))
        pts.append((x, -w * 0.45))
    return pts


def build_ship(loc=(0, 0, 0), rot_z=0.0, scale=1.0, lantern_power=800, with_lights=True, wing_alpha=0.3,
               name="Libellula", lamp_strength=25, rot=None, wreck=False):
    wood = mat_basic("Wood", (0.62, 0.45, 0.28), 0.6)
    wood_dark = mat_basic("WoodDark", (0.25, 0.15, 0.08), 0.7)
    brass = mat_basic("Brass", (0.85, 0.6, 0.25), 0.3, metal=1.0)
    lamp = mat_emit("ShipLamp", (1.0, 0.7, 0.3), lamp_strength)
    wing = mat_wing(alpha=wing_alpha)
    mats = [wood, wood_dark, brass, lamp]
    mb = MB()
    L = 10.0
    W = 1.6
    D = 1.6
    st = 18
    secs = []
    for i in range(st + 1):
        t = i / st
        x = -L / 2 + L * t
        hw = W * (math.sin(math.pi * min(1, t * 1.0 + 0.0)) ** 0.55) * (1 - 0.35 * t)
        if t > 0.85:  # pointed bow
            hw *= (1 - t) / 0.15 * 0.8 + 0.0
        hw = max(hw, 0.02)
        dd = D * (0.65 + 0.35 * math.sin(math.pi * t))
        zt = 0.25 * (2 * t - 1) ** 4 * 3  # sheer: ends rise
        ring = []
        for k in range(9):
            a = math.pi * k / 8  # 0..pi : starboard deck -> keel -> port deck
            y = hw * math.cos(a)
            z = zt - dd * math.sin(a) ** 1.2
            ring.append((x, y, z))
        secs.append(ring)
    base = len(mb.v)
    for ring in secs:
        mb.v.extend([Vector(p) for p in ring])
    for i in range(st):
        for k in range(8):
            a = base + i * 9 + k
            b = base + (i + 1) * 9 + k
            mb.f.append([a, b, b + 1, a + 1])
            mb.fm.append(0 if k not in (0, 7) else 1)
            mb.fr.append(random.random())
    # deck
    for i in range(st):
        a = base + i * 9
        b = base + (i + 1) * 9
        mb.f.append([a + 8, b + 8, b, a])
        mb.fm.append(1)
        mb.fr.append(0.5)
    # rail
    for side in (0, 8):
        pts = [Vector(secs[i][side]) + Vector((0, 0, 0.35)) for i in range(1, st)]
        for i in range(len(pts) - 1):
            mb.box(pts[i], 0.12, 0.12, 0.05, 0, 1, base_z=False)
            mb.cyl(Vector(secs[i + 1][side]), 0.025, 0.35, 4, 1)
    # cabin at stern
    mb.box((-3.2, 0, 0.1), 2.2, 1.7, 1.1, 0, 0)
    mb.gable((-3.2, 0, 1.2), 2.4, 1.9, 0.6, 0, 1)
    for k in range(3):
        mb.quad((-3.9 + k * 0.7, -0.87, 0.75), 0.3, 0.3, 0, 3, rnd=1)
        mb.quad((-3.9 + k * 0.7, 0.87, 0.75), 0.3, 0.3, math.pi, 3, rnd=1)
    # portholes along hull
    for k in range(6):
        x = -3 + k * 1.1
        t = (x + L / 2) / L
        hw = W * (math.sin(math.pi * t) ** 0.55) * (1 - 0.35 * t)
        for s in (-1, 1):
            mb.ico((x, s * hw * 0.97, -0.45), 0.08, 3, rnd=1)
    # masts
    masts = [(-0.6, 7.0), (2.4, 5.6)]
    for (mx, mh) in masts:
        mb.cyl((mx, 0, -0.5), 0.12, mh + 0.5, 8, 0, r2=0.07)
        mb.ico((mx, 0, mh + 0.1), 0.15, 2)
    # bowsprit + lantern
    mb.cyl((4.6, 0, 0.55), 0.07, 2.4, 6, 1, r2=0.04, ry=math.radians(70))
    lan = Vector((6.9, 0, 1.25))
    mb.cyl(lan + Vector((0, 0, 0.35)), 0.02, 0.25, 4, 2)
    mb.cyl(lan - Vector((0, 0, 0.3)), 0.22, 0.08, 8, 2)
    mb.ico(lan, 0.24, 3, rnd=1)
    mb.pyramid(lan + Vector((0, 0, 0.22)), 0, 0, 0.25, mat=2, n=8, r=0.26)
    # stern lamp
    mb.ico((-5.2, 0, 0.9), 0.14, 3, rnd=1)
    # tail fin (dragonfly abdomen-ish rudder)
    mb.frustum((-5.2, 0, 0.2), 0.1, 0.08, 0.05, 0.05, 1.2, 0, 1, ry=math.radians(-35))
    ship = mb.build(name, mats, smooth=False)
    # wings
    wmb = MB()
    for (mx, mh), scale_w in zip(masts, (1.0, 0.85)):
        for s in (-1, 1):
            for (hz, ang, ln) in ((0.8, 24, 6.8), (0.55, 14, 5.8)):
                if wreck:
                    if random.random() < 0.55:
                        continue
                    ln *= random.uniform(0.45, 0.8)
                    ang -= random.uniform(20, 50)
                pts = wing_pts(ln * scale_w, 1.9 * scale_w)
                M = Euler((math.radians(-38 if s < 0 else 8), math.radians(-ang), math.radians(90 * s + (-14 if hz > 0.6 else 12) * s)), "XYZ").to_matrix()
                root = Vector((mx, 0, mh * hz))
                vs = [root + M @ Vector((p[0], p[1], 0)) for p in pts]
                c = root + M @ Vector((ln * scale_w * 0.5, 0, 0))
                n = len(vs)
                b0 = len(wmb.v)
                wmb.v.extend(vs)
                wmb.v.append(c)
                for i in range(n):
                    wmb.f.append([b0 + i, b0 + (i + 1) % n, b0 + n])
                    wmb.fm.append(0)
                    wmb.fr.append(0.5)
                # spar
                tip = root + M @ Vector((ln * scale_w, 0, 0))
                mb2 = None
    wings = wmb.build(name + "Wings", [wing])
    # rigging
    rig = mat_basic("Rope", (0.15, 0.12, 0.1), 0.9)
    lines = []
    for (mx, mh) in masts:
        top = Vector((mx, 0, mh))
        for s in (-1, 1):
            curve_line("rig", catenary(top, Vector((mx - 1.2, s * 1.4, 0.3)), 0.1, 6), rig, 0.015)
            curve_line("rig", catenary(top, Vector((mx + 1.2, s * 1.3, 0.3)), 0.1, 6), rig, 0.015)
    curve_line("rig", catenary(Vector((masts[0][0], 0, masts[0][1])), Vector((masts[1][0], 0, masts[1][1])), 0.15, 6), rig, 0.015)
    curve_line("rig", catenary(Vector((masts[1][0], 0, masts[1][1])), Vector((6.6, 0, 1.6)), 0.3, 8), rig, 0.015)
    # pennant string of tiny lights mast to mast
    lm = MB()
    for p in catenary(Vector((masts[0][0], 0, masts[0][1] * 0.95)), Vector((-5.2, 0, 1.2)), 0.6, 10)[1:-1]:
        lm.ico(p, 0.07, 0, rnd=1)
    for p in catenary(Vector((masts[1][0], 0, masts[1][1] * 0.95)), Vector((6.8, 0, 1.6)), 0.5, 8)[1:-1]:
        lm.ico(p, 0.07, 0, rnd=1)
    lm.build("PennantLights", [lamp])
    # parent all to an empty
    root = bpy.data.objects.new(name + "Root", None)
    bpy.context.scene.collection.objects.link(root)
    for ob in list(bpy.context.scene.collection.objects):
        if ob.parent is None and ob is not root and ob.type in ("MESH", "CURVE") and (
                ob.name.startswith(name) or ob.name.startswith("rig") or ob.name.startswith("Pennant")):
            ob.parent = root
    if with_lights:
        lp = point(lan, (1.0, 0.65, 0.3), lantern_power, 0.3, shadow=False, volume=1.0)
        lp.parent = root
        lc = point((-3.2, 0, 2.5), (1.0, 0.6, 0.3), lantern_power * 0.4, 0.5, volume=0.5)
        lc.parent = root
    root.location = Vector(loc)
    root.rotation_euler = rot if rot is not None else (0, 0, rot_z)
    root.scale = (scale, scale, scale)
    return root, lan
