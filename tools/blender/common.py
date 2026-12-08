"""Rotta d'Aurora - shared procedural utilities for the cinematic backgrounds.

Usage from a scene script (run with `Blender -b -P tools/blender/scene_x.py`):

    import sys, os
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from common import *
"""
import bpy
import bmesh
import math
import os
import random
from mathutils import Vector, Matrix, Euler, noise

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.abspath(os.path.join(HERE, "..", ".."))
CINE = os.path.join(GAME, "cine")


# --------------------------------------------------------------------------
# Scene / render
# --------------------------------------------------------------------------
def reset(seed=1):
    random.seed(seed)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x = 1600
    sc.render.resolution_y = 900
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = False
    ee = sc.eevee
    ee.taa_render_samples = 48
    try:
        ee.volumetric_tile_size = "4"
        ee.volumetric_samples = 96
        ee.volumetric_sample_distribution = 0.85
        ee.use_volumetric_shadows = True
        ee.volumetric_shadow_samples = 16
    except Exception as e:
        print("volumetric settings", e)
    try:
        ee.light_threshold = 0.0005
    except Exception as e:
        print("light_threshold", e)
    try:
        ee.use_raytracing = False
    except Exception:
        pass
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 85
    sc.render.image_settings.color_mode = "RGB"
    vs = sc.view_settings
    try:
        vs.view_transform = "AgX"
        vs.look = "AgX - Punchy"
    except Exception as e:
        print("look", e)
    sc.world = bpy.data.worlds.new("World")
    sc.world.use_nodes = True
    return sc


def look(look="AgX - Punchy", exposure=0.0, gamma=1.0):
    vs = bpy.context.scene.view_settings
    try:
        vs.look = look
    except Exception as e:
        print("look", e)
    vs.exposure = exposure
    vs.gamma = gamma


def camera(loc, target, lens=35, roll=0.0, clip_end=6000, shift_y=0.0, shift_x=0.0):
    cd = bpy.data.cameras.new("Cam")
    cd.lens = lens
    cd.clip_start = 0.5
    cd.clip_end = clip_end
    cd.shift_y = shift_y
    cd.shift_x = shift_x
    ob = bpy.data.objects.new("Cam", cd)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = Vector(loc)
    d = Vector(target) - Vector(loc)
    q = d.to_track_quat("-Z", "Y")
    ob.rotation_euler = q.to_euler()
    ob.rotation_euler.rotate_axis("Z", math.radians(roll))
    bpy.context.scene.camera = ob
    return ob


def render(name):
    os.makedirs(CINE, exist_ok=True)
    sc = bpy.context.scene
    path = os.path.join(CINE, name)
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("WROTE", path, os.path.getsize(path) // 1024, "KB")


# --------------------------------------------------------------------------
# Compositor: bloom + streak glare + grade + vignette
# --------------------------------------------------------------------------
def compositor(bloom=0.8, bloom_size=0.6, threshold=0.9, streaks=0.0, streak_threshold=3.0,
               vignette=0.45, saturation=1.1, contrast=0.0, tint=None, fog_glow=0.0):
    sc = bpy.context.scene
    ng = bpy.data.node_groups.new("Comp", "CompositorNodeTree")
    try:
        ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    except Exception as e:
        print("iface", e)
    sc.compositing_node_group = ng
    N = ng.nodes
    L = ng.links
    rl = N.new("CompositorNodeRLayers")
    cur = rl.outputs["Image"]

    def glare(src, typ, thr, strength, size=0.5, streak_n=4, angle=0.0, fade=0.9, quality="High"):
        g = N.new("CompositorNodeGlare")
        g.inputs["Type"].default_value = typ
        try:
            g.inputs["Quality"].default_value = quality
        except Exception:
            pass
        g.inputs["Threshold"].default_value = thr
        g.inputs["Strength"].default_value = strength
        g.inputs["Size"].default_value = size
        if typ == "Streaks":
            g.inputs["Streaks"].default_value = streak_n
            g.inputs["Streaks Angle"].default_value = angle
            g.inputs["Fade"].default_value = fade
        L.new(src, g.inputs["Image"])
        return g.outputs["Image"]

    if bloom > 0:
        cur = glare(cur, "Bloom", threshold, bloom, bloom_size)
    if fog_glow > 0:
        cur = glare(cur, "Fog Glow", threshold * 1.5, fog_glow, 0.8)
    if streaks > 0:
        cur = glare(cur, "Streaks", streak_threshold, streaks, 0.5, 4, math.radians(45), 0.88)

    hs = N.new("CompositorNodeHueSat")
    hs.inputs["Saturation"].default_value = saturation
    L.new(cur, hs.inputs["Image"])
    cur = hs.outputs["Image"]
    if contrast:
        bc = N.new("CompositorNodeBrightContrast")
        bc.inputs["Contrast"].default_value = contrast
        L.new(cur, bc.inputs["Image"])
        cur = bc.outputs["Image"]

    if tint is not None:
        mx = N.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        mx.blend_type = "SOFT_LIGHT"
        mx.inputs[0].default_value = tint[3] if len(tint) > 3 else 0.3
        L.new(cur, mx.inputs[6])
        mx.inputs[7].default_value = (tint[0], tint[1], tint[2], 1)
        cur = mx.outputs[2]

    if vignette > 0:
        em = N.new("CompositorNodeEllipseMask")
        em.inputs["Size"].default_value = (0.92, 0.82)
        em.inputs["Value"].default_value = 1.0
        bl = N.new("CompositorNodeBlur")
        bl.inputs["Size"].default_value = (260, 260)
        L.new(em.outputs[0], bl.inputs["Image"])
        # remap mask 0..1 -> (1-vignette)..1
        mm = N.new("ShaderNodeMapRange") if hasattr(bpy.types, "ShaderNodeMapRange") else None
        mx = N.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        mx.blend_type = "MULTIPLY"
        mx.inputs[0].default_value = 1.0
        L.new(cur, mx.inputs[6])
        if mm is not None:
            L.new(bl.outputs[0], mm.inputs["Value"])
            mm.inputs["To Min"].default_value = 1.0 - vignette
            mm.inputs["To Max"].default_value = 1.0
            L.new(mm.outputs[0], mx.inputs[7])
        else:
            L.new(bl.outputs[0], mx.inputs[7])
        cur = mx.outputs[2]

    out = N.new("NodeGroupOutput")
    L.new(cur, out.inputs[0])
    return ng


# --------------------------------------------------------------------------
# Material helpers
# --------------------------------------------------------------------------
def _nt(mat):
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    return nt, out


def mat_emit(name, color, strength=5.0):
    m = bpy.data.materials.new(name)
    nt, out = _nt(m)
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*color, 1)
    e.inputs["Strength"].default_value = strength
    nt.links.new(e.outputs[0], out.inputs["Surface"])
    return m


def mat_emit_var(name, colA, colB, strength=6.0, attr="rnd", off_frac=0.0, palette=None):
    """Emission whose colour/strength varies per face using float attribute `attr` (0..1)."""
    m = bpy.data.materials.new(name)
    nt, out = _nt(m)
    a = nt.nodes.new("ShaderNodeAttribute")
    a.attribute_name = attr
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*colA, 1)
    ramp.color_ramp.elements[1].color = (*colB, 1)
    if palette:
        ramp.color_ramp.interpolation = "CONSTANT"
        ramp.color_ramp.elements[0].color = (*palette[0], 1)
        ramp.color_ramp.elements[1].position = 0.999
        ramp.color_ramp.elements[1].color = (*palette[-1], 1)
        for i, c in enumerate(palette[1:], 1):
            e = ramp.color_ramp.elements.new(i / len(palette))
            e.color = (*c, 1)
    nt.links.new(a.outputs["Fac"], ramp.inputs[0])
    # strength: off for the lowest off_frac of the values
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = off_frac
    mr.inputs["From Max"].default_value = min(1.0, off_frac + 0.02)
    mr.inputs["To Min"].default_value = 0.0
    mr.inputs["To Max"].default_value = 1.0
    nt.links.new(a.outputs["Fac"], mr.inputs["Value"])
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    nt.links.new(mr.outputs[0], mul.inputs[0])
    mul2 = nt.nodes.new("ShaderNodeMath")
    mul2.operation = "MULTIPLY_ADD"
    nt.links.new(a.outputs["Fac"], mul2.inputs[0])
    mul2.inputs[1].default_value = strength * 0.8
    mul2.inputs[2].default_value = strength * 0.6
    nt.links.new(mul2.outputs[0], mul.inputs[1])
    e = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(ramp.outputs[0], e.inputs["Color"])
    nt.links.new(mul.outputs[0], e.inputs["Strength"])
    # unlit windows show dark glass
    d = nt.nodes.new("ShaderNodeBsdfDiffuse")
    d.inputs["Color"].default_value = (0.02, 0.02, 0.03, 1)
    add = nt.nodes.new("ShaderNodeAddShader")
    nt.links.new(e.outputs[0], add.inputs[0])
    nt.links.new(d.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs["Surface"])
    return m


def mat_basic(name, color, rough=0.8, metal=0.0, emit=None, emit_str=0.0, attr_var=None, var_amt=0.3):
    """Principled material; optional per-face colour variation via attribute `attr_var`."""
    m = bpy.data.materials.new(name)
    nt, out = _nt(m)
    p = nt.nodes.new("ShaderNodeBsdfPrincipled")
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if attr_var:
        a = nt.nodes.new("ShaderNodeAttribute")
        a.attribute_name = attr_var
        hsv = nt.nodes.new("ShaderNodeHueSaturation")
        hsv.inputs["Color"].default_value = (*color, 1)
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value = 1 - var_amt
        mr.inputs["To Max"].default_value = 1 + var_amt
        nt.links.new(a.outputs["Fac"], mr.inputs["Value"])
        nt.links.new(mr.outputs[0], hsv.inputs["Value"])
        mr2 = nt.nodes.new("ShaderNodeMapRange")
        mr2.inputs["To Min"].default_value = 0.47
        mr2.inputs["To Max"].default_value = 0.53
        nt.links.new(a.outputs["Fac"], mr2.inputs["Value"])
        nt.links.new(mr2.outputs[0], hsv.inputs["Hue"])
        nt.links.new(hsv.outputs[0], p.inputs["Base Color"])
    else:
        p.inputs["Base Color"].default_value = (*color, 1)
    if emit:
        p.inputs["Emission Color"].default_value = (*emit, 1)
        p.inputs["Emission Strength"].default_value = emit_str
    nt.links.new(p.outputs[0], out.inputs["Surface"])
    return m


def mat_rock(name, colA, colB, scale=0.08, bump=0.4, top_col=None, top_thresh=0.55, rough=0.9,
             emit_col=None, emit_str=0.0):
    """Layered rock: noise-mixed colours, strata, bump, optional top cover (grass/snow) by normal Z."""
    m = bpy.data.materials.new(name)
    nt, out = _nt(m)
    N = nt.nodes
    Lk = nt.links
    tc = N.new("ShaderNodeTexCoord")
    nz = N.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale * 10
    nz.inputs["Detail"].default_value = 8
    nz.inputs["Roughness"].default_value = 0.6
    Lk.new(tc.outputs["Object"], nz.inputs["Vector"])
    wave = N.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "Z"
    wave.inputs["Scale"].default_value = scale * 3
    wave.inputs["Distortion"].default_value = 6
    wave.inputs["Detail"].default_value = 3
    Lk.new(tc.outputs["Object"], wave.inputs["Vector"])
    mx0 = N.new("ShaderNodeMath")
    mx0.operation = "MULTIPLY_ADD"
    Lk.new(wave.outputs["Fac"], mx0.inputs[0])
    mx0.inputs[1].default_value = 0.4
    Lk.new(nz.outputs["Fac"], mx0.inputs[2])
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (*colA, 1)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (*colB, 1)
    Lk.new(mx0.outputs[0], ramp.inputs[0])
    col = ramp.outputs[0]
    p = N.new("ShaderNodeBsdfPrincipled")
    p.inputs["Roughness"].default_value = rough
    if top_col is not None:
        geo = N.new("ShaderNodeNewGeometry")
        sep = N.new("ShaderNodeSeparateXYZ")
        Lk.new(geo.outputs["Normal"], sep.inputs[0])
        add = N.new("ShaderNodeMath")
        add.operation = "MULTIPLY_ADD"
        Lk.new(nz.outputs["Fac"], add.inputs[0])
        add.inputs[1].default_value = 0.5
        Lk.new(sep.outputs["Z"], add.inputs[2])
        mr = N.new("ShaderNodeMapRange")
        mr.inputs["From Min"].default_value = top_thresh + 0.15
        mr.inputs["From Max"].default_value = top_thresh + 0.30
        Lk.new(add.outputs[0], mr.inputs["Value"])
        mix = N.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        Lk.new(mr.outputs[0], mix.inputs[0])
        Lk.new(col, mix.inputs[6])
        mix.inputs[7].default_value = (*top_col, 1)
        col = mix.outputs[2]
    Lk.new(col, p.inputs["Base Color"])
    bp = N.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = bump
    Lk.new(mx0.outputs[0], bp.inputs["Height"])
    Lk.new(bp.outputs[0], p.inputs["Normal"])
    if emit_col:
        p.inputs["Emission Color"].default_value = (*emit_col, 1)
        p.inputs["Emission Strength"].default_value = emit_str
    Lk.new(p.outputs[0], out.inputs["Surface"])
    return m


def mat_volume(name, color=(0.5, 0.6, 0.8), density=0.02, anisotropy=0.3, noise_scale=0.0,
               noise_amt=1.0, emission=None, emission_str=0.0, falloff_z=None, soft=False):
    """Volume scatter material, optional noise-modulated density and vertical falloff
    (falloff_z=(z0,z1) in object space: density 1 at z0 -> 0 at z1)."""
    m = bpy.data.materials.new(name)
    nt, out = _nt(m)
    N = nt.nodes
    Lk = nt.links
    v = N.new("ShaderNodeVolumePrincipled")
    v.inputs["Color"].default_value = (*color, 1)
    v.inputs["Anisotropy"].default_value = anisotropy
    if emission:
        v.inputs["Emission Color"].default_value = (*emission, 1)
        v.inputs["Emission Strength"].default_value = emission_str
    dens = None
    tc = N.new("ShaderNodeTexCoord")
    if noise_scale > 0:
        nz = N.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = noise_scale
        nz.inputs["Detail"].default_value = 6 if soft else 4
        if soft:
            geo = N.new("ShaderNodeNewGeometry")
            Lk.new(geo.outputs["Position"], nz.inputs["Vector"])
        else:
            Lk.new(tc.outputs["Object"], nz.inputs["Vector"])
        mr = N.new("ShaderNodeMapRange")
        mr.inputs["From Min"].default_value = 0.45
        mr.inputs["From Max"].default_value = 0.7
        mr.inputs["To Min"].default_value = 1 - noise_amt
        Lk.new(nz.outputs["Fac"], mr.inputs["Value"])
        dens = mr.outputs[0]
    if falloff_z:
        sep = N.new("ShaderNodeSeparateXYZ")
        Lk.new(tc.outputs["Object"], sep.inputs[0])
        mr2 = N.new("ShaderNodeMapRange")
        mr2.inputs["From Min"].default_value = falloff_z[0]
        mr2.inputs["From Max"].default_value = falloff_z[1]
        mr2.inputs["To Min"].default_value = 1
        mr2.inputs["To Max"].default_value = 0
        Lk.new(sep.outputs["Z"], mr2.inputs["Value"])
        if dens is not None:
            mul = N.new("ShaderNodeMath")
            mul.operation = "MULTIPLY"
            Lk.new(dens, mul.inputs[0])
            Lk.new(mr2.outputs[0], mul.inputs[1])
            dens = mul.outputs[0]
        else:
            dens = mr2.outputs[0]
    if soft:
        # ellipsoidal falloff inside the box (generated coords 0..1)
        # expects a unit cube scaled by the object (volume_box(..., unit=True))
        ln = N.new("ShaderNodeVectorMath")
        ln.operation = "LENGTH"
        Lk.new(tc.outputs["Object"], ln.inputs[0])
        mr3 = N.new("ShaderNodeMapRange")
        mr3.inputs["From Min"].default_value = 0.15
        mr3.inputs["From Max"].default_value = 0.5
        mr3.inputs["To Min"].default_value = 1
        mr3.inputs["To Max"].default_value = 0
        Lk.new(ln.outputs["Value"], mr3.inputs["Value"])
        if dens is not None:
            mul = N.new("ShaderNodeMath")
            mul.operation = "MULTIPLY"
            Lk.new(dens, mul.inputs[0])
            Lk.new(mr3.outputs[0], mul.inputs[1])
            dens = mul.outputs[0]
        else:
            dens = mr3.outputs[0]
    if dens is not None:
        mul = N.new("ShaderNodeMath")
        mul.operation = "MULTIPLY"
        Lk.new(dens, mul.inputs[0])
        mul.inputs[1].default_value = density
        Lk.new(mul.outputs[0], v.inputs["Density"])
        if emission and emission_str > 0:
            me_ = N.new("ShaderNodeMath")
            me_.operation = "MULTIPLY"
            Lk.new(dens, me_.inputs[0])
            me_.inputs[1].default_value = emission_str
            Lk.new(me_.outputs[0], v.inputs["Emission Strength"])
    else:
        v.inputs["Density"].default_value = density
    Lk.new(v.outputs[0], out.inputs["Volume"])
    return m


def mat_cloud_surface(name, base=(0.25, 0.35, 0.6), top=(0.7, 0.8, 1.0), glow=(0.3, 0.45, 0.9),
                      glow_str=0.4, z0=-4, z1=6):
    """Billowy cloud-sea surface: colour by height (object Z), soft diffuse + fresnel glow."""
    m = bpy.data.materials.new(name)
    nt, out = _nt(m)
    N = nt.nodes
    Lk = nt.links
    tc = N.new("ShaderNodeTexCoord")
    sep = N.new("ShaderNodeSeparateXYZ")
    Lk.new(tc.outputs["Object"], sep.inputs[0])
    mr = N.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = z0
    mr.inputs["From Max"].default_value = z1
    Lk.new(sep.outputs["Z"], mr.inputs["Value"])
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*base, 1)
    ramp.color_ramp.elements[1].color = (*top, 1)
    Lk.new(mr.outputs[0], ramp.inputs[0])
    p = N.new("ShaderNodeBsdfPrincipled")
    p.inputs["Roughness"].default_value = 1.0
    try:
        p.inputs["Diffuse Roughness"].default_value = 1.0
    except Exception:
        pass
    Lk.new(ramp.outputs[0], p.inputs["Base Color"])
    lw = N.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.4
    em = N.new("ShaderNodeMath")
    em.operation = "MULTIPLY"
    Lk.new(lw.outputs["Facing"], em.inputs[0])
    em.inputs[1].default_value = glow_str
    p.inputs["Emission Color"].default_value = (*glow, 1)
    Lk.new(em.outputs[0], p.inputs["Emission Strength"])
    Lk.new(p.outputs[0], out.inputs["Surface"])
    return m


def mat_fog_card(name, color=(0.6, 0.7, 1.0), alpha=0.5, scale=1.5, emit=0.3, stretch=(1, 3, 1)):
    """Transparent emissive noise card for painterly fog layers (use on big planes)."""
    m = bpy.data.materials.new(name)
    m.blend_method = "BLEND" if hasattr(m, "blend_method") else None
    try:
        m.surface_render_method = "BLENDED"
    except Exception:
        pass
    nt, out = _nt(m)
    N = nt.nodes
    Lk = nt.links
    tc = N.new("ShaderNodeTexCoord")
    mp = N.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = stretch
    Lk.new(tc.outputs["Generated"], mp.inputs["Vector"])
    nz = N.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = 6
    nz.inputs["Roughness"].default_value = 0.55
    Lk.new(mp.outputs[0], nz.inputs["Vector"])
    mr = N.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.42
    mr.inputs["From Max"].default_value = 0.75
    Lk.new(nz.outputs["Fac"], mr.inputs["Value"])
    # edge falloff on generated coords (fade card borders)
    sep = N.new("ShaderNodeSeparateXYZ")
    Lk.new(tc.outputs["Generated"], sep.inputs[0])
    edge = None
    for ax in ("X", "Y"):
        a = N.new("ShaderNodeMath")
        a.operation = "PINGPONG"
        Lk.new(sep.outputs[ax], a.inputs[0])
        a.inputs[1].default_value = 0.5
        s = N.new("ShaderNodeMapRange")
        s.inputs["From Min"].default_value = 0.0
        s.inputs["From Max"].default_value = 0.25
        Lk.new(a.outputs[0], s.inputs["Value"])
        if edge is None:
            edge = s.outputs[0]
        else:
            mm = N.new("ShaderNodeMath")
            mm.operation = "MULTIPLY"
            Lk.new(edge, mm.inputs[0])
            Lk.new(s.outputs[0], mm.inputs[1])
            edge = mm.outputs[0]
    mul = N.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    Lk.new(mr.outputs[0], mul.inputs[0])
    Lk.new(edge, mul.inputs[1])
    mul2 = N.new("ShaderNodeMath")
    mul2.operation = "MULTIPLY"
    Lk.new(mul.outputs[0], mul2.inputs[0])
    mul2.inputs[1].default_value = alpha
    e = N.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*color, 1)
    e.inputs["Strength"].default_value = emit
    d = N.new("ShaderNodeBsdfDiffuse")
    d.inputs["Color"].default_value = (*color, 1)
    add = N.new("ShaderNodeAddShader")
    Lk.new(e.outputs[0], add.inputs[0])
    Lk.new(d.outputs[0], add.inputs[1])
    tr = N.new("ShaderNodeBsdfTransparent")
    mix = N.new("ShaderNodeMixShader")
    Lk.new(mul2.outputs[0], mix.inputs[0])
    Lk.new(tr.outputs[0], mix.inputs[1])
    Lk.new(add.outputs[0], mix.inputs[2])
    Lk.new(mix.outputs[0], out.inputs["Surface"])
    return m


# --------------------------------------------------------------------------
# World: gradient sky + stars + optional world volume
# --------------------------------------------------------------------------
def world_sky(zenith=(0.005, 0.01, 0.04), horizon=(0.05, 0.08, 0.2), low=None, stars=1.0,
              star_scale=300, star_thresh=0.07, glow_dir=None, glow_col=(1, 0.8, 0.5), glow_pow=8,
              glow_str=0.0, volume_density=0.0, volume_color=(0.6, 0.7, 0.9), volume_aniso=0.4,
              strength=1.0, band=None, volume_size=1000):
    w = bpy.context.scene.world
    nt = w.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    N = nt.nodes
    Lk = nt.links
    out = N.new("ShaderNodeOutputWorld")
    tc = N.new("ShaderNodeTexCoord")
    sep = N.new("ShaderNodeSeparateXYZ")
    Lk.new(tc.outputs["Generated"], sep.inputs[0])
    # Generated in world = view direction
    ramp = N.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].position = 0.0
    cr.elements[0].color = (*(low or horizon), 1)
    cr.elements[1].position = 0.55
    cr.elements[1].color = (*zenith, 1)
    e = cr.elements.new(0.27)
    e.color = (*horizon, 1)
    mr = N.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -0.3
    mr.inputs["From Max"].default_value = 1.0
    Lk.new(sep.outputs["Z"], mr.inputs["Value"])
    Lk.new(mr.outputs[0], ramp.inputs[0])
    col = ramp.outputs[0]
    if stars > 0:
        vor = N.new("ShaderNodeTexVoronoi")
        vor.feature = "F1"
        vor.inputs["Scale"].default_value = star_scale
        Lk.new(tc.outputs["Generated"], vor.inputs["Vector"])
        st = N.new("ShaderNodeMapRange")
        st.inputs["From Min"].default_value = star_thresh
        st.inputs["From Max"].default_value = 0.0
        Lk.new(vor.outputs["Distance"], st.inputs["Value"])
        # randomise brightness by cell colour
        sepc = N.new("ShaderNodeSeparateColor")
        Lk.new(vor.outputs["Color"], sepc.inputs[0])
        pw = N.new("ShaderNodeMath")
        pw.operation = "POWER"
        Lk.new(sepc.outputs[0], pw.inputs[0])
        pw.inputs[1].default_value = 4
        m1 = N.new("ShaderNodeMath")
        m1.operation = "MULTIPLY"
        Lk.new(st.outputs[0], m1.inputs[0])
        Lk.new(pw.outputs[0], m1.inputs[1])
        # fade stars near horizon
        hz = N.new("ShaderNodeMapRange")
        hz.inputs["From Min"].default_value = 0.0
        hz.inputs["From Max"].default_value = 0.35
        Lk.new(sep.outputs["Z"], hz.inputs["Value"])
        m2 = N.new("ShaderNodeMath")
        m2.operation = "MULTIPLY"
        Lk.new(m1.outputs[0], m2.inputs[0])
        Lk.new(hz.outputs[0], m2.inputs[1])
        m3 = N.new("ShaderNodeMath")
        m3.operation = "MULTIPLY"
        Lk.new(m2.outputs[0], m3.inputs[0])
        m3.inputs[1].default_value = 40.0 * stars
        add = N.new("ShaderNodeMix")
        add.data_type = "RGBA"
        add.blend_type = "ADD"
        add.inputs[0].default_value = 1.0
        Lk.new(col, add.inputs[6])
        cm = N.new("ShaderNodeCombineColor")
        Lk.new(m3.outputs[0], cm.inputs[0])
        Lk.new(m3.outputs[0], cm.inputs[1])
        Lk.new(m3.outputs[0], cm.inputs[2])
        Lk.new(cm.outputs[0], add.inputs[7])
        col = add.outputs[2]
    if glow_dir is not None and glow_str > 0:
        dot = N.new("ShaderNodeVectorMath")
        dot.operation = "DOT_PRODUCT"
        Lk.new(tc.outputs["Generated"], dot.inputs[0])
        dot.inputs[1].default_value = Vector(glow_dir).normalized()
        cl = N.new("ShaderNodeMath")
        cl.operation = "MAXIMUM"
        Lk.new(dot.outputs["Value"], cl.inputs[0])
        cl.inputs[1].default_value = 0
        pw = N.new("ShaderNodeMath")
        pw.operation = "POWER"
        Lk.new(cl.outputs[0], pw.inputs[0])
        pw.inputs[1].default_value = glow_pow
        mul = N.new("ShaderNodeMath")
        mul.operation = "MULTIPLY"
        Lk.new(pw.outputs[0], mul.inputs[0])
        mul.inputs[1].default_value = glow_str
        add = N.new("ShaderNodeMix")
        add.data_type = "RGBA"
        add.blend_type = "ADD"
        Lk.new(mul.outputs[0], add.inputs[0])
        Lk.new(col, add.inputs[6])
        add.inputs[7].default_value = (*glow_col, 1)
        col = add.outputs[2]
    if band is not None:
        # band = (color, z_center, width, strength) : a horizontal glowing band (aurora-ish / horizon glow)
        bc, zc, bw, bs = band
        d = N.new("ShaderNodeMath")
        d.operation = "SUBTRACT"
        Lk.new(sep.outputs["Z"], d.inputs[0])
        d.inputs[1].default_value = zc
        a = N.new("ShaderNodeMath")
        a.operation = "ABSOLUTE"
        Lk.new(d.outputs[0], a.inputs[0])
        r = N.new("ShaderNodeMapRange")
        r.inputs["From Min"].default_value = bw
        r.inputs["From Max"].default_value = 0.0
        r.inputs["To Max"].default_value = bs
        Lk.new(a.outputs[0], r.inputs["Value"])
        add = N.new("ShaderNodeMix")
        add.data_type = "RGBA"
        add.blend_type = "ADD"
        Lk.new(r.outputs[0], add.inputs[0])
        Lk.new(col, add.inputs[6])
        add.inputs[7].default_value = (*bc, 1)
        col = add.outputs[2]
    bg = N.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = strength
    Lk.new(col, bg.inputs["Color"])
    Lk.new(bg.outputs[0], out.inputs["Surface"])
    if volume_density > 0:
        # Eevee world volumes fully extinguish the background, so use a big bounded haze box instead
        vm = mat_volume("Haze", color=volume_color, density=volume_density, anisotropy=volume_aniso)
        cam = bpy.context.scene.camera
        c = cam.location.copy() if cam else Vector((0, 0, 0))
        volume_box("HazeBox", c, (volume_size, volume_size, volume_size), vm)
    return w


# --------------------------------------------------------------------------
# Lights
# --------------------------------------------------------------------------
def sun(direction_rot, color=(0.6, 0.7, 1.0), strength=1.0, angle=2.0, shadow=True):
    ld = bpy.data.lights.new("Sun", "SUN")
    ld.color = color
    ld.energy = strength
    ld.angle = math.radians(angle)
    ld.use_shadow = shadow
    ob = bpy.data.objects.new("Sun", ld)
    bpy.context.scene.collection.objects.link(ob)
    ob.rotation_euler = Euler([math.radians(a) for a in direction_rot])
    return ob


def point(loc, color=(1, 0.7, 0.3), power=500, radius=0.5, shadow=False, volume=1.0):
    ld = bpy.data.lights.new("P", "POINT")
    ld.color = color
    ld.energy = power
    ld.shadow_soft_size = radius
    ld.use_shadow = shadow
    try:
        ld.volume_factor = volume
    except Exception:
        pass
    ob = bpy.data.objects.new("P", ld)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = Vector(loc)
    return ob


def spot(loc, target, color=(1, 1, 0.9), power=5000, size=30, blend=0.5, shadow=False, volume=1.0):
    ld = bpy.data.lights.new("S", "SPOT")
    ld.color = color
    ld.energy = power
    ld.spot_size = math.radians(size)
    ld.spot_blend = blend
    ld.use_shadow = shadow
    try:
        ld.volume_factor = volume
    except Exception:
        pass
    ob = bpy.data.objects.new("S", ld)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = Vector(loc)
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return ob


# --------------------------------------------------------------------------
# Mesh builder (fast: accumulate geometry and build one mesh)
# --------------------------------------------------------------------------
class MB:
    def __init__(self):
        self.v = []
        self.f = []
        self.fm = []   # material index per face
        self.fr = []   # random attribute per face

    def _xf(self, pts, c, rz, rx=0.0, ry=0.0):
        m = Euler((rx, ry, rz)).to_matrix()
        c = Vector(c)
        return [c + m @ Vector(p) for p in pts]

    def poly(self, pts, faces, mat=0, rnd=None):
        base = len(self.v)
        self.v.extend(pts)
        r = random.random() if rnd is None else rnd
        for fc in faces:
            self.f.append([base + i for i in fc])
            self.fm.append(mat)
            self.fr.append(r if not callable(r) else r())
        return base

    def box(self, c, sx, sy, sz, rz=0.0, mat=0, rnd=None, base_z=True, rx=0.0, ry=0.0, bottom=True):
        """Box; if base_z, c is the centre of the bottom face."""
        hx, hy = sx / 2, sy / 2
        z0, z1 = (0, sz) if base_z else (-sz / 2, sz / 2)
        pts = [(-hx, -hy, z0), (hx, -hy, z0), (hx, hy, z0), (-hx, hy, z0),
               (-hx, -hy, z1), (hx, -hy, z1), (hx, hy, z1), (-hx, hy, z1)]
        faces = [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        if bottom:
            faces.append((0, 3, 2, 1))
        return self.poly(self._xf(pts, c, rz, rx, ry), faces, mat, rnd)

    def frustum(self, c, bx, by, tx, ty, h, rz=0.0, mat=0, rnd=None, top=True, bottom=False, rx=0.0, ry=0.0):
        pts = [(-bx / 2, -by / 2, 0), (bx / 2, -by / 2, 0), (bx / 2, by / 2, 0), (-bx / 2, by / 2, 0),
               (-tx / 2, -ty / 2, h), (tx / 2, -ty / 2, h), (tx / 2, ty / 2, h), (-tx / 2, ty / 2, h)]
        faces = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        if top:
            faces.append((4, 5, 6, 7))
        if bottom:
            faces.append((0, 3, 2, 1))
        return self.poly(self._xf(pts, c, rz, rx, ry), faces, mat, rnd)

    def gable(self, c, sx, sy, h, rz=0.0, mat=0, rnd=None, over=0.0):
        """Gable roof along X, base at c."""
        hx, hy = sx / 2 + over, sy / 2 + over
        pts = [(-hx, -hy, 0), (hx, -hy, 0), (hx, hy, 0), (-hx, hy, 0), (-hx, 0, h), (hx, 0, h)]
        faces = [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)]
        return self.poly(self._xf(pts, c, rz), faces, mat, rnd)

    def pyramid(self, c, sx, sy, h, rz=0.0, mat=0, rnd=None, n=4, r=None):
        if r is not None:
            pts = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), 0) for i in range(n)]
        else:
            pts = [(-sx / 2, -sy / 2, 0), (sx / 2, -sy / 2, 0), (sx / 2, sy / 2, 0), (-sx / 2, sy / 2, 0)]
            n = 4
        pts.append((0, 0, h))
        faces = [(i, (i + 1) % n, n) for i in range(n)]
        return self.poly(self._xf(pts, c, rz), faces, mat, rnd)

    def cyl(self, c, r, h, n=8, mat=0, rnd=None, r2=None, top=True, rx=0.0, ry=0.0, rz=0.0):
        r2 = r if r2 is None else r2
        pts = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), 0) for i in range(n)]
        pts += [(r2 * math.cos(2 * math.pi * i / n), r2 * math.sin(2 * math.pi * i / n), h) for i in range(n)]
        faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        if top:
            faces.append(tuple(range(2 * n - 1, n - 1, -1))[::-1])
        return self.poly(self._xf(pts, c, rz, rx, ry), faces, mat, rnd)

    def ico(self, c, r, mat=0, rnd=None):
        t = (1 + 5 ** 0.5) / 2
        pts = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t),
               (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
        s = r / math.sqrt(1 + t * t)
        pts = [Vector(c) + Vector(p) * s for p in pts]
        faces = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2),
                 (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5),
                 (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
        return self.poly(pts, faces, mat, rnd)

    def octa(self, c, r, mat=0, rnd=None, sz=1.0):
        pts = [Vector(c) + Vector(p) for p in [(r, 0, 0), (-r, 0, 0), (0, r, 0), (0, -r, 0), (0, 0, r * sz), (0, 0, -r * sz)]]
        faces = [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)]
        return self.poly(pts, faces, mat, rnd)

    def quad(self, c, w, h, rz=0.0, mat=0, rnd=None, rx=math.pi / 2):
        """Vertical quad (window) centred at c, facing -Y rotated by rz."""
        pts = [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)]
        m = Euler((0, 0, rz)).to_matrix()
        cc = Vector(c)
        return self.poly([cc + m @ Vector(p) for p in pts], [(0, 1, 2, 3)], mat, rnd)

    def build(self, name, mats, smooth=False, attr="rnd"):
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(p) for p in self.v], [], self.f)
        me.update()
        for m in mats:
            me.materials.append(m)
        if self.f:
            me.polygons.foreach_set("material_index", self.fm)
            at = me.attributes.new(attr, "FLOAT", "FACE")
            at.data.foreach_set("value", self.fr)
            if smooth:
                me.polygons.foreach_set("use_smooth", [True] * len(self.f))
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


def add_windows(mb, c, sx, sy, sz, rz, mat, floors=None, per=None, lit=0.6, wsize=(0.35, 0.5), z0=0.3):
    """Add emissive window quads on the 4 walls of a box (c = bottom centre)."""
    floors = floors or max(1, int(sz / 1.1))
    m = Euler((0, 0, rz)).to_matrix()
    cc = Vector(c)
    for side in range(4):
        ang = rz + side * math.pi / 2
        L = sx if side % 2 == 0 else sy
        D = sy if side % 2 == 0 else sx
        n = per or max(1, int(L / 0.9))
        normal = Euler((0, 0, ang)).to_matrix() @ Vector((0, -1, 0))
        tangent = Euler((0, 0, ang)).to_matrix() @ Vector((1, 0, 0))
        for fl in range(floors):
            z = z0 + (fl + 0.5) * (sz - z0) / floors
            for i in range(n):
                t = (i + 0.5) / n - 0.5
                p = cc + tangent * (t * L) + normal * (D / 2 + 0.02) + Vector((0, 0, z))
                r = random.random()
                if r > lit:
                    r = r * 0.12  # off windows (lowest attr values)
                mb.quad(p, wsize[0], wsize[1], ang, mat, rnd=r)


# --------------------------------------------------------------------------
# Floating island
# --------------------------------------------------------------------------
class Island:
    def __init__(self, loc=(0, 0, 0), R=30.0, top_h=3.0, depth=45.0, seed=0, rim_var=0.25,
                 plateau=0.8, cone_pow=1.3, cliff=3.0, rings=40, segs=96, cone_noise=0.25):
        self.loc = Vector(loc)
        self.R = R
        self.top_h = top_h
        self.depth = depth
        self.seed = seed
        self.rim_var = rim_var
        self.plateau = plateau
        self.cone_pow = cone_pow
        self.cliff = cliff
        self.rings = rings
        self.segs = segs
        self.cone_noise = cone_noise
        self.off = Vector((seed * 13.1, seed * 7.7, seed * 3.3))

    def rim(self, th):
        p = Vector((math.cos(th) * 1.3, math.sin(th) * 1.3, 0)) + self.off
        return self.R * (1 + self.rim_var * noise.noise(p) + 0.08 * noise.noise(p * 3.1))

    def h_local(self, x, y):
        th = math.atan2(y, x)
        rr = math.hypot(x, y) / self.rim(th)
        p = Vector((x, y, 0)) / self.R * 2.2 + self.off
        hz = self.top_h * (0.6 * noise.noise(p) + 0.25 * noise.noise(p * 2.7) + 0.6)
        fall = 1.0 if rr < self.plateau else max(0.0, 1 - ((rr - self.plateau) / (1 - self.plateau)) ** 2)
        return hz * fall - (0 if rr < 0.97 else (rr - 0.97) / 0.03 * self.cliff * 0.3)

    def height(self, x, y):
        """World Z of top surface at world x,y."""
        return self.loc.z + self.h_local(x - self.loc.x, y - self.loc.y)

    def inside(self, x, y, margin=0.85):
        lx, ly = x - self.loc.x, y - self.loc.y
        return math.hypot(lx, ly) < self.rim(math.atan2(ly, lx)) * margin

    def build(self, mat_top, mat_rock, name="Island"):
        bm = bmesh.new()
        S = self.segs
        rings = []
        # top: centre + rings
        centre = bm.verts.new((0, 0, self.h_local(0.001, 0.001)))
        nt = self.rings // 2
        for i in range(1, nt + 1):
            rr = i / nt
            ring = []
            for j in range(S):
                th = 2 * math.pi * j / S
                r = self.rim(th) * rr
                x, y = math.cos(th) * r, math.sin(th) * r
                ring.append(bm.verts.new((x, y, self.h_local(x, y) if rr < 0.999 else -self.cliff * 0.3)))
            rings.append(ring)
        top_faces = []
        for j in range(S):
            top_faces.append(bm.faces.new((centre, rings[0][j], rings[0][(j + 1) % S])))
        for i in range(len(rings) - 1):
            for j in range(S):
                top_faces.append(bm.faces.new((rings[i][j], rings[i + 1][j], rings[i + 1][(j + 1) % S], rings[i][(j + 1) % S])))
        # bottom cone
        nb = self.rings
        prev = rings[-1]
        side_faces = []
        for i in range(1, nb + 1):
            t = i / nb
            ring = []
            for j in range(S):
                th = 2 * math.pi * j / S
                base = self.rim(th)
                p = Vector((math.cos(th), math.sin(th), t * 3)) * 1.7 + self.off
                n1 = noise.noise(p)
                n2 = noise.noise(p * 3.3)
                shape = (1 - t) ** self.cone_pow
                # strata steps
                r = base * shape * (1 + self.cone_noise * n1 + 0.1 * n2) * (1.0 if t > 0.03 else 1.0)
                # bulge just below rim (cliff overhang)
                r *= 1 + 0.08 * math.sin(min(t * 8, math.pi))
                z = -self.cliff * 0.3 - (self.cliff if t > 0 else 0) - t * self.depth + 2.5 * n2
                ring.append(bm.verts.new((math.cos(th) * r, math.sin(th) * r, z)))
            for j in range(S):
                side_faces.append(bm.faces.new((prev[j], prev[(j + 1) % S], ring[(j + 1) % S], ring[j])))
            prev = ring
        tip = bm.verts.new((0, 0, -self.cliff * 1.3 - self.depth * 1.05))
        for j in range(S):
            side_faces.append(bm.faces.new((prev[j], prev[(j + 1) % S], tip)))
        for f in top_faces:
            f.material_index = 0
            f.smooth = True
        for f in side_faces:
            f.material_index = 1
            f.smooth = True
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        me.materials.append(mat_top)
        me.materials.append(mat_rock)
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        ob.location = self.loc
        self.obj = ob
        return ob

    def roots(self, mat, n=30, length=(10, 30), thick=0.6, name="Roots"):
        """Hanging roots/vines under the island as tapered curves."""
        cu = bpy.data.curves.new(name, "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = thick
        cu.bevel_resolution = 2
        cu.resolution_u = 4
        for k in range(n):
            th = random.uniform(0, 2 * math.pi)
            t = random.uniform(0.05, 0.7)
            r = self.rim(th) * (1 - t) ** self.cone_pow * 0.92
            z = -self.cliff - t * self.depth
            start = Vector((math.cos(th) * r, math.sin(th) * r, z))
            L = random.uniform(*length)
            sp = cu.splines.new("NURBS")
            npts = 6
            sp.points.add(npts - 1)
            sway = Vector((random.uniform(-1, 1), random.uniform(-1, 1), 0)) * L * 0.15
            for i in range(npts):
                u = i / (npts - 1)
                p = start + Vector((0, 0, -L * u)) + sway * math.sin(u * 2.5) + Vector((math.cos(th), math.sin(th), 0)) * (-u * L * 0.1)
                sp.points[i].co = (p.x, p.y, p.z, 1)
                sp.points[i].radius = (1 - u) * random.uniform(0.6, 1.4) + 0.05
            sp.use_endpoint_u = True
            sp.order_u = 3
        ob = bpy.data.objects.new(name, cu)
        cu.materials.append(mat)
        bpy.context.scene.collection.objects.link(ob)
        ob.location = self.loc
        return ob


def rock_chunk(mb, c, r, mat=0, seed=0, squash=0.8, tipz=1.6):
    """Small floating rock (diamond/cone-ish) into a mesh builder."""
    n = 7
    rot = random.uniform(0, 6.28)
    top = [(r * math.cos(rot + 2 * math.pi * i / n) * random.uniform(0.7, 1.2),
            r * math.sin(rot + 2 * math.pi * i / n) * random.uniform(0.7, 1.2), random.uniform(-0.1, 0.2) * r) for i in range(n)]
    pts = [Vector(c) + Vector(p) for p in top]
    pts.append(Vector(c) + Vector((0, 0, r * 0.25 * squash)))
    pts.append(Vector(c) + Vector((random.uniform(-.3, .3) * r, random.uniform(-.3, .3) * r, -r * tipz)))
    faces = [(i, (i + 1) % n, n) for i in range(n)] + [((i + 1) % n, i, n + 1) for i in range(n)]
    return mb.poly(pts, faces, mat)


# --------------------------------------------------------------------------
# Cloud sea
# --------------------------------------------------------------------------
def cloud_sea(size=1600, z=-60, res=220, amp=10.0, scale=0.012, mat=None, name="CloudSea", seed=0,
              center=(0, 0), octaves=4, gain=0.55):
    """Displaced billowy grid (puffy clouds via abs-noise / ridged)."""
    me = bpy.data.meshes.new(name)
    verts = []
    faces = []
    off = Vector((seed * 5.3, seed * 2.1, 0))
    for i in range(res + 1):
        for j in range(res + 1):
            # denser near centre: warp with power
            u = (i / res) * 2 - 1
            v = (j / res) * 2 - 1
            u = math.copysign(abs(u) ** 1.6, u)
            v = math.copysign(abs(v) ** 1.6, v)
            x = center[0] + u * size / 2
            y = center[1] + v * size / 2
            p = Vector((x * scale, y * scale, 0)) + off
            h = 0.0
            a = 1.0
            f = 1.0
            for o in range(octaves):
                h += a * abs(noise.noise(p * f)) * 1.6  # billowy: round tops, creased valleys
                a *= gain
                f *= 2.3
            h = (h - 1.0) * amp
            verts.append((x, y, z + h))
    W = res + 1
    for i in range(res):
        for j in range(res):
            faces.append((i * W + j, (i + 1) * W + j, (i + 1) * W + j + 1, i * W + j + 1))
    me.from_pydata(verts, [], faces)
    me.polygons.foreach_set("use_smooth", [True] * len(faces))
    me.update()
    if mat:
        me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def plane(name, c, sx, sy, mat, rot=(0, 0, 0)):
    me = bpy.data.meshes.new(name)
    hx, hy = sx / 2, sy / 2
    me.from_pydata([(-hx, -hy, 0), (hx, -hy, 0), (hx, hy, 0), (-hx, hy, 0)], [], [(0, 1, 2, 3)])
    me.uv_layers.new()
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = Vector(c)
    ob.rotation_euler = rot
    return ob


def billboard(name, c, sx, sy, mat, cam_loc):
    """Vertical plane facing the camera position."""
    ob = plane(name, c, sx, sy, mat)
    d = Vector(cam_loc) - Vector(c)
    ob.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    return ob


def volume_box(name, c, size, mat, unit=False):
    mb = MB()
    if unit:
        mb.box((0, 0, 0), 1, 1, 1, base_z=False)
    else:
        mb.box((0, 0, 0), size[0], size[1], size[2], base_z=False)
    ob = mb.build(name, [mat])
    ob.location = Vector(c)
    if unit:
        ob.scale = Vector(size)
    return ob


def sphere(name, c, r, mat, segs=48, rings=24):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r)
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = Vector(c)
    return ob


def particles_points(mb, n, bounds, r=0.1, mat=0, rnd=None, shape="octa", sz=1.0):
    (x0, x1), (y0, y1), (z0, z1) = bounds
    for _ in range(n):
        c = (random.uniform(x0, x1), random.uniform(y0, y1), random.uniform(z0, z1))
        rr = r * random.uniform(0.5, 1.5)
        if shape == "octa":
            mb.octa(c, rr, mat, rnd, sz)
        else:
            mb.ico(c, rr, mat, rnd)


def curve_line(name, pts, mat, bevel=0.05, kind="POLY"):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = bevel
    cu.bevel_resolution = 1
    sp = cu.splines.new(kind)
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (p[0], p[1], p[2], 1)
    cu.materials.append(mat)
    ob = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def catenary(a, b, sag, n=12):
    a = Vector(a)
    b = Vector(b)
    pts = []
    for i in range(n + 1):
        t = i / n
        p = a.lerp(b, t)
        p.z -= sag * 4 * t * (1 - t)
        pts.append(p)
    return pts


def view_point(cam, u, v, dist):
    """World point at screen coords u,v in [-0.5,0.5] (x right, y up) at distance dist from the camera."""
    cd = cam.data
    sc = bpy.context.scene
    aspect = sc.render.resolution_y / sc.render.resolution_x
    hw = dist * cd.sensor_width / (2 * cd.lens)
    hh = hw * aspect
    x = (u * 2 + cd.shift_x * 2) * hw
    y = (v * 2 + cd.shift_y * 2 / aspect) * hh
    local = Vector((x, y, -dist))
    return cam.matrix_world @ local


def view_size(cam, frac, dist):
    """World size corresponding to `frac` of frame width at distance dist."""
    return dist * cam.data.sensor_width / cam.data.lens * frac


def moon(cam, u, v, frac=0.065, dist=700, strength=7.0, colA=(0.75, 0.78, 0.85), colB=(1.0, 0.97, 0.88),
         light=True, light_col=(0.62, 0.72, 1.0), light_str=1.6, name="Moon"):
    """Emissive moon disc at screen position (u,v) + matching directional moonlight."""
    bpy.context.view_layer.update()
    pos = view_point(cam, u, v, dist)
    r = view_size(cam, frac, dist)
    m = bpy.data.materials.new(name)
    nt, out = _nt(m)
    e = nt.nodes.new("ShaderNodeEmission")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 3.0
    nz.inputs["Detail"].default_value = 6
    rp = nt.nodes.new("ShaderNodeValToRGB")
    rp.color_ramp.elements[0].color = (*colA, 1)
    rp.color_ramp.elements[1].color = (*colB, 1)
    nt.links.new(nz.outputs["Fac"], rp.inputs[0])
    nt.links.new(rp.outputs[0], e.inputs["Color"])
    e.inputs["Strength"].default_value = strength
    nt.links.new(e.outputs[0], out.inputs["Surface"])
    ob = sphere(name, pos, r, m)
    sl = None
    if light:
        d = (pos - cam.location).normalized()
        sl = sun((0, 0, 0), color=light_col, strength=light_str, angle=1.0)
        sl.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    return ob, sl
