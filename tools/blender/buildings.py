"""Procedural building kits (mansard houses, pagodas, towers) for the Rotta d'Aurora cinematics.
Material slot convention for city MBs: 0 walls, 1 roof, 2 windows, 3 trim/chimney, 4 lamps."""
import math
import random
from mathutils import Vector, Euler
from common import MB, add_windows

WALL, ROOF, WIN, TRIM, LAMP = 0, 1, 2, 3, 4


def mansard_house(mb, c, w, d, h, rz, lit=0.6, roof_h=None, chimneys=True):
    c = Vector(c)
    mb.box(c - Vector((0, 0, 1.5)), w, d, h + 1.5, rz, WALL)
    add_windows(mb, c, w, d, h, rz, WIN, lit=lit, wsize=(0.32, 0.55))
    rh = roof_h or random.uniform(1.0, 1.6)
    top = c + Vector((0, 0, h))
    # cornice
    mb.frustum(top, w + 0.25, d + 0.25, w + 0.25, d + 0.25, 0.15, rz, TRIM)
    # steep lower slope + shallow upper
    ins = 0.35
    mb.frustum(top + Vector((0, 0, 0.15)), w + 0.1, d + 0.1, w - 2 * ins, d - 2 * ins, rh, rz, ROOF, top=False)
    mb.frustum(top + Vector((0, 0, 0.15 + rh)), w - 2 * ins, d - 2 * ins, (w - 2 * ins) * 0.5, (d - 2 * ins) * 0.2, rh * 0.25, rz, ROOF)
    # dormers
    m = Euler((0, 0, rz)).to_matrix()
    for side in (-1, 1):
        nd = max(1, int(w / 1.1))
        for i in range(nd):
            if random.random() < 0.3:
                continue
            t = (i + 0.5) / nd - 0.5
            p = top + m @ Vector((t * w * 0.85, side * (d / 2 - 0.05), 0.15 + rh * 0.3))
            mb.box(p, 0.42, 0.4, 0.55, rz, ROOF)
            r = random.random()
            if r > lit:
                r *= 0.12
            mb.quad(p + m @ Vector((0, side * 0.21, 0.27)), 0.24, 0.3, rz + (0 if side < 0 else math.pi), WIN, rnd=r)
    if chimneys:
        for k in range(random.randint(1, 3)):
            p = top + m @ Vector((random.uniform(-w / 2.5, w / 2.5), random.uniform(-d / 4, d / 4), 0.15))
            ch = rh + random.uniform(0.4, 0.9)
            mb.box(p, 0.35, 0.6, ch, rz, TRIM)
            for q in range(random.randint(1, 3)):
                mb.cyl(p + m @ Vector((0, -0.15 + q * 0.15, ch)), 0.06, 0.2, 5, TRIM)


def pagoda_roof(mb, c, w, d, rh, rz, over=0.9, mat=ROOF, curl=0.35):
    """Flared pagoda roof: wide skirt with upturned edge + steep hip."""
    c = Vector(c)
    W, D = w + 2 * over, d + 2 * over
    # upturned skirt (thin, lifted outer edge)
    mb.frustum(c + Vector((0, 0, curl * rh * 0.5)), W, D, w * 0.92, d * 0.92, rh * 0.25, rz, mat, top=False, bottom=True)
    # hip
    mb.frustum(c + Vector((0, 0, rh * 0.25)), w * 0.95, d * 0.95, w * 0.2, d * 0.05 + 0.05, rh * 0.75, rz, mat)
    # corner tips
    m = Euler((0, 0, rz)).to_matrix()
    for sx in (-1, 1):
        for sy in (-1, 1):
            p = c + m @ Vector((sx * W / 2, sy * D / 2, curl * rh * 0.5))
            mb.octa(p + Vector((0, 0, 0.15 * rh)), 0.15 * rh, mat, sz=1.5)


def pagoda(mb, c, w, d, tiers, tier_h, rz, lit=0.7, shrink=0.82, roof_h=None, over=None, lantern_mat=None):
    c = Vector(c)
    z = 0.0
    for t in range(tiers):
        h = tier_h * (1.0 if t == 0 else 0.75)
        mb.box(c + Vector((0, 0, z - (1.0 if t == 0 else 0))), w, d, h + (1.0 if t == 0 else 0), rz, WALL)
        add_windows(mb, c + Vector((0, 0, z)), w, d, h, rz, WIN, floors=1, per=max(1, int(w / 1.3)), lit=lit,
                    wsize=(0.5 * w / max(1, int(w / 1.3)), h * 0.45), z0=0.1)
        z += h
        rh = roof_h or tier_h * 0.7
        pagoda_roof(mb, c + Vector((0, 0, z)), w, d, rh, rz, over if over is not None else w * 0.22)
        if lantern_mat is not None:
            m = Euler((0, 0, rz)).to_matrix()
            for sx in (-1, 1):
                for sy in (-1, 1):
                    W = w / 2 + (over if over is not None else w * 0.22)
                    p = c + Vector((0, 0, z - 0.25)) + m @ Vector((sx * W * 0.95, sy * W * 0.95 * d / w, 0))
                    mb.cyl(p, 0.12 * w / 3, 0.35 * w / 3, 6, lantern_mat, rnd=random.random())
        z += rh * 0.35
        w *= shrink
        d *= shrink
    # finial
    mb.cyl(c + Vector((0, 0, z + rh * 0.3)), 0.06 * w, tier_h * 1.2, 6, TRIM)
    return z
