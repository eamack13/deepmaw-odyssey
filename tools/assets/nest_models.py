"""The Nest Defense's towers, creatures and landmarks, sculpted in code (sculpt.py) into src/assets/models/nest/*.glb.

Usage: python3 tools/assets/nest_models.py [name-prefix ...]     (no names: everything)
A tower is <tower>0 and <tower>1 for its two levels, <tower>A and <tower>B for its two branches.
Everything here is our own work.
"""
import os, sys, time
import numpy as np
from multiprocessing import Pool
from sculpt import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'assets', 'models', 'nest')
M = {}
def model(f): M[f.__name__] = f; return f
def variants(*names):
    def g(f):
        for i, n in enumerate(names): M[n] = lambda i=i: f(i)
        return f
    return g

STONE, STONE2, SAND, WOOD, WOOD2, ROPE, BRASS, GOLD, CREAM = '#8f8a92', '#6d6878', '#d8c090', '#8a5a34', '#5e3a22', '#d8b878', '#c8943a', '#ffc648', '#fff2dc'
INK = '#1a1626'

def eyes(name, c, r, gap, look=(0, 0, 1), white='#ffffff', lid=None, **o): return Eyes(name, c, r, gap, look, white, lid, **o)

def rope(y, R, r=1.7, n=26):
    """a rope wound around something: a ring with a twist in it"""
    f = ring((0, y, 0), R, r); return lambda p: f(p) + 0.32 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * n + (p[:, 1] - y) * 2.2)
def planks(c, n, soft=0.08):
    a = hexc(c); return lambda p: a * (1 + 0.22 * np.sin(np.floor((np.arctan2(p[:, 2], p[:, 0]) / 6.2832 + 0.5) * n) * 12.9))[:, None]
def tub(R, h, n=14, band=BRASS, y0=0.0):
    """a cut-down barrel: staves, two hoops"""
    p = Part('base', tris=1000); s = drum((0, y0 + h / 2, 0), R * 0.92, h / 2, 1.6, R)
    p.add(bump(s, lambda q: 0.45 * np.abs(np.sin(np.arctan2(q[:, 2], q[:, 0]) * n / 2)) ** 0.25 * -1 + 0.45), planks(WOOD, n))
    p.carve(drum((0, y0 + h, 0), R * 0.8, 2.4, 1), WOOD2)
    b = Part('base', 'metal', tris=520)
    for y in (0.24, 0.8): b.add(cut(drum((0, y0 + h * y, 0), R * (0.92 + 0.08 * y) + 0.9, 1.5, 0.6), drum((0, y0 + h * y, 0), R * (0.92 + 0.08 * y) - 1.2, 4)), band)
    return p, b
def rocks(p, R, n, seed, r=(5, 8), col=STONE, y=1.5):
    g = np.random.default_rng(seed)
    for i in range(n):
        a = i / n * 6.283 + g.uniform(-0.2, 0.2); s = g.uniform(*r); c = (np.cos(a) * R, y + g.uniform(0, 1.5), np.sin(a) * R)
        p.add(bump(egg(c, (s, s * 0.72, s * 0.85)), lambda q, k=i: 0.5 * noise(0.45, k * 3.1)(q)), speck(col, 0.18, 0.4), 0.8)
    return p

# ------------------------------------------------------------------ towers
def coral_limbs(p, g, base, tip, start, d, L, r, depth, spread, up, k=1.6, col=None):
    """a branching coral arm; each branch tapers and pales toward its knobbly tip"""
    tips = []
    def go(a, d, L, r, n):
        d = d / np.linalg.norm(d); b = a + d * L; mid = (a + b) / 2 + g.uniform(-1, 1, 3) * L * 0.06; c = col or grad(base, tip, 18, 62)
        p.add(tube([a, mid, b], [r, r * 0.9, r * 0.8], 4), c, k)
        if n <= 1: p.add(ball(b, r * 1.12), tip, 1.0, 1.2); tips.append(b); return
        m = 2 if n < depth or g.random() < 0.5 else 3; a0 = g.uniform(0, 6.28); perp = np.cross(d, V(0.3, 0.2, 1)); perp /= np.linalg.norm(perp); q = np.cross(d, perp)
        for i in range(m): t = a0 + i / m * 6.283; go(b, d + (perp * np.cos(t) + q * np.sin(t)) * spread + V(0, up, 0), L * g.uniform(0.68, 0.85), r * 0.8, n - 1)
    go(V(*start), V(*d), L, r, depth); return tips

@variants('coral0', 'coral1', 'coralA', 'coralB')
def coral(v):
    g = np.random.default_rng([4, 9, 15, 31][v]); lv = [0, 1, 2, 2][v]; R = 19 + lv * 1.5
    base, hoops = tub(R, 13 + lv, 14, [BRASS, GOLD, '#3a3038', GOLD][v]); rocks(base, R + 2, 7 + lv, v + 3, (3.5, 5.5), STONE if v != 2 else '#4a3a40')
    lo, hi = [('#d82f5e', '#ffb8c4'), ('#d82f5e', '#ffc8cc'), ('#b01c12', '#ffb030'), ('#c04a98', '#ffe6f2')][v]
    c = Part('top', 'matte', (0, 12, 0), 2100 + lv * 300, 0.5)
    trunk = speck(grad(lo, lo, 0, 1), 0.10, 0.8); c.add(limb((0, 10, 0), (0, 30 + lv * 4, 0), 11.5 + lv, 9.5 + lv, ), trunk); c.add(egg((0, 14, 0), (14 + lv, 6, 14 + lv)), trunk, 3)
    y = 30 + lv * 4; glow = None
    if v < 2:
        n = 5 + v * 2
        for i in range(n): a = i / n * 6.283 + 0.4; coral_limbs(c, g, lo, hi, (np.cos(a) * 4, y + 1, np.sin(a) * 4), (np.cos(a) * 0.75, 1.0, np.sin(a) * 0.75), 13 + v * 2, 4.0, 2 + (i % 2 == 0 or v), 0.75, 0.35)
        coral_limbs(c, g, lo, hi, (0, y, 0), (0, 1, 0), 15 + v * 4, 4.6, 3, 0.6, 0.4)
    elif v == 2:  # fire coral: a crown of flame-shaped blades with molten tips
        glow = Part('top', 'glow', (0, 12, 0), 900, 0.5)
        for ringn, rad, H, lean in ((7, 9, 26, 0.6), (5, 4, 38, 0.22)):
            for i in range(ringn):
                a = i / ringn * 6.283 + rad; d = V(np.cos(a), 0, np.sin(a)); s = V(-np.sin(a), 0, np.cos(a)); q = V(0, y, 0) + d * rad
                pts = [q, q + d * 9 * lean + V(0, H * 0.42, 0) + s * 3.4, q + d * 16 * lean + V(0, H * 0.76, 0) - s * 2.6, q + d * 17 * lean + V(0, H * 1.12, 0) + s * 1.6]
                c.add(tube(pts, [5.4, 4.8, 2.9, 0.9], 6), grad('#b01c12', '#ff7a1c', y, y + H * 0.95), 1.4); glow.add(tube(pts[2:], [2.0, 1.15], 5), '#ffd860', 0.5)
        for i in range(9): a = i * 2.4; glow.add(ball((np.cos(a) * 11.6, 15 + i * 2.1, np.sin(a) * 11.6), 1.25), '#ff9a30')
    else:  # staghorn: two great antlers, three points forward
        for s in (-1, 1):
            m = [(s * 5, y - 2, 0), (s * 17, y + 9, 1), (s * 26, y + 26, 2), (s * 24, y + 44, 4)]; c.add(tube(m, [6.4, 5.2, 4.0, 2.6], 8), grad(lo, hi, y, y + 46), 2.0)
            for (a, b, r) in (((s * 17, y + 9, 1), (s * 21, y + 17, 17), 3.4), ((s * 24, y + 20, 2), (s * 37, y + 33, 7), 3.3), ((s * 26, y + 28, 2), (s * 16, y + 45, 11), 3.0), ((s * 11, y + 5, 0), (s * 9, y + 24, -5), 3.4), ((s * 25, y + 38, 3), (s * 33, y + 50, 2), 2.6)):
                m = (V(*a) + V(*b)) / 2 + V(0, -2, 0); c.add(tube([a, m, b], [r, r * 0.85, r * 0.55], 6), grad(lo, hi, y, y + 40), 1.6); c.add(ball(b, r * 0.85), CREAM, 1, 1.0)
        coral_limbs(c, g, lo, hi, (0, y, 0), (0, 1, 0.2), 15, 4.6, 3, 0.55, 0.4)
    c.add(egg((0, 19.6 + lv * 2, 11 + lv), (3.0, 1.8, 2.0)), INK, 0.8, 0.4) if v == 2 else c.carve(egg((0, 19.6 + lv * 2, 12 + lv), (2.6, 1.5, 2.6)), '#6a1030', 0.6)  # the mouth
    for s in (-1, 1): c.paint(egg((s * 8.2, 20.5 + lv * 2, 8.4 + lv), (2.3, 1.6, 3)), hi, 0.5)
    e = eyes('top/eyes', (0, 26 + lv * 2.6, 9.6 + lv * 0.9), 4.1, 4.7, (0, 0.5, 1), lid=['#f0608a', '#f0608a', '#7a0c08', '#a03a84'][v], shut=[0.16, 0.26, 0.42, 0.3][v], cross=[4, 12, 24, 14][v])
    return [base, hoops, c, e] + ([glow] if glow else [])

def valve(up, R=21, ribs=13, open_=0):
    """one half of a clam: a ribbed bowl, hinge at the back"""
    s = 1 if up else -1; o = egg((0, 0, 0), (R, R * 0.60, R * 0.92)); i = egg((0, -1.5 * s, 0.8), (R - 2.6, R * 0.60 - 2.2, R * 0.92 - 2.6))
    def rib(p): a = np.arctan2(p[:, 0], p[:, 2] + R * 0.95); return -1.25 * np.abs(np.cos(a * ribs)) ** 0.7 * np.clip((p[:, 2] + R) / (R * 1.1), 0, 1)
    return meet(cut(bump(o, rib), i), half((0, -s, 0), -0.6))

@variants('cannon0', 'cannon1', 'cannonA', 'cannonB')
def cannon(v):
    lv = [0, 1, 2, 2][v]
    if v == 3: return gatling()
    R = [20, 22, 26][lv]; lo, hi, meat = [('#7a5ac8', '#e6d2ff', '#ff6a9c'), ('#5a3ab8', '#e8ccff', '#ff5a94'), ('#1e1834', '#5a4f86', '#a030c8')][v]
    base = Part('base', tris=700); base.add(drum((0, 5, 0), 16 + lv * 2, 5, 2, 12 + lv), speck(STONE if v < 2 else STONE2, 0.15)); rocks(base, 16 + lv * 2, 8, v + 20, (4, 6.5), STONE if v < 2 else STONE2)
    yoke = Part('aim', 'metal', (0, 10, 0), 420); yoke.add(drum((0, 11, 0), 11 + lv, 2.2, 0.8), BRASS if v < 2 else '#4a4450')
    y = 21 + lv * 1.5; col = lambda lo=lo, hi=hi: (lambda p: hexc(lo) + (hexc(hi) - hexc(lo)) * np.clip(np.hypot(p[:, 0], p[:, 2] + R) / (R * 1.9) + 0.13 * np.sin(np.hypot(p[:, 0], p[:, 2] + R) * 0.9), 0, 1)[:, None])
    low = Part('aim', 'gloss', (0, 10, 0), 1200); low.add(shift(lambda p: turn(valve(False, R), x=-6)(p), 0, y, 0), shiftc(col(), 0, y, 0), 0.4)
    body = Part('aim/barrel', 'gloss', (0, y, 0), 700)  # the soft frill and tongue that throw the pearl
    def frill(p): a = np.arctan2(p[:, 0], p[:, 2]); q = p - V(0, y + 1, 1); return (np.hypot(np.hypot(q[:, 0], q[:, 2] * 1.08) - R * 0.84, q[:, 1] - 1.3 * np.sin(a * 11)) - 2.0) * 0.8
    body.add(meet(frill, half((0, 0, -1), 8)), meat, 1); body.add(egg((0, y - 1, 0), (R * 0.72, 4.5, R * 0.68)), meat, 2)
    lid = Part('aim/lid', 'gloss', (0, y + 2, -R * 0.82), 1300)
    lid.add(shift(turn(valve(True, R), x=-40, about=(0, 0, -R * 0.85)), 0, y + 2.5, 0), lambda p, c=col(): c((p - V(0, y + 2.5, 0) - V(0, 0, -R * 0.85)) @ rot(-40, 0, 0) + V(0, 0, -R * 0.85)), 0.4)
    pearl = Part('aim/pearl', 'gloss', (0, y + 5, 2), 260); pearl.add(ball((0, y + 5, 2), [6.4, 7.4, 10.5][lv]), '#fff6f0' if v < 2 else '#141020'); pearl.paint(ball((-3, y + 9 + lv * 2, 6), 2 + lv), '#ffffff' if v < 2 else '#8a7ad0', 1.2)
    # eyes on stalks at the lip, like a scallop's
    st = Part('aim', 'matte', (0, 10, 0), 260)
    for s in (-1, 1): st.add(tube([(s * R * 0.62, y + 1, R * 0.45), (s * R * 0.72, y + 6, R * 0.62), (s * R * 0.7, y + 10, R * 0.66)], [2.4, 2.0, 2.2]), meat)
    e = eyes('aim/eyes', (0, y + 12, R * 0.68), 4.5 + lv * 0.5, R * 0.7, (0, 0.6, 1), lid=meat, shut=0.24 + lv * 0.08, cross=8 + lv * 7)
    out = [base, yoke, low, body, lid, pearl, st, e]
    if v >= 1:  # level two: brass bound; the Black Pearl: iron bands and spikes
        b = Part('aim/lid', 'metal', (0, y + 2, -R * 0.82), 500); T = lambda f: shift(turn(f, x=-40, about=(0, 0, -R * 0.85)), 0, y + 2.5, 0); o = egg((0, 0, 0), (R + 1.6, R * 0.60 + 1.6, R * 0.92 + 1.6)); i = egg((0, 0, 0), (R - 0.6, R * 0.60 - 0.6, R * 0.92 - 0.6))
        for x in ((0,) if v == 1 else (-0.55, 0.55)): b.add(T(meet(cut(o, i), box((x * R, R * 0.5, 0), (1.9, R, R * 2), 0.5), half((0, -1, 0), -1))), GOLD if v == 1 else '#4a4450', 0.3)
        if v == 2:
            for x, z in ((0, -4), (-7, 6), (7, 6), (0, 14)): h = R * 0.6 * np.sqrt(max(0.05, 1 - (x / R) ** 2 - (z / (R * 0.92)) ** 2)); b.add(T(limb((x, h - 1, z), (x * 1.3, h + 8, z * 1.15), 2.4, 0.5)), '#8a8498', 0.5)
        out.append(b)
    return out
def shiftc(c, x, y, z): t = V(x, y, z); return lambda p: c(p - t)

def gatling():
    """Pearl Gatling: a nautilus on a brass turntable, spitting from a ring of five pipes"""
    base = Part('base', tris=700); base.add(drum((0, 5, 0), 19, 5, 2, 15), speck(STONE, 0.15)); rocks(base, 20, 9, 77, (4, 6), STONE)
    yoke = Part('aim', 'metal', (0, 10, 0), 700); yoke.add(drum((0, 12, 0), 14, 2.4, 0.8), BRASS); y = 31
    for s in (-1, 1): yoke.add(tube([(s * 12, 12, 0), (s * 16.5, 21, 0), (s * 14, y, 0)], [2.6, 2.4, 3.2]), BRASS, 1)
    sh = Part('aim/barrel', 'gloss', (0, y, 0), 2600)
    pts, rs = [], []
    for i in range(22): a = 2.2 + i * 0.36; r = 3 + i * 0.72; pts.append((0, y + 2 - np.sin(a) * r * 0.95, -3 - np.cos(a) * r * 0.95)); rs.append(2.2 + i * 0.46)
    stripe = lambda p: np.where((np.sin(np.arctan2(p[:, 1] - y - 2, p[:, 2] + 3) * 9 + np.abs(p[:, 0]) * 0.12) > 0.15)[:, None], hexc('#d8643a'), hexc('#fff0da'))
    sh.add(tube(pts, rs, 3), stripe, 1.2); sh.add(drum_z((0, y, 13), 11.5, 4), '#fff0da', 2)
    pipes = Part('aim/barrel/spin', 'metal', (0, y, 15), 900)
    for i in range(5): a = i / 5 * 6.283; q = (np.cos(a) * 7.6, y + np.sin(a) * 7.6); pipes.add(cut(drum_z((q[0], q[1], 24), 3.7, 13), drum_z((q[0], q[1], 37), 2.4, 6)), GOLD, 0.4)
    for z in (17, 31): pipes.add(cut(drum_z((0, y, z), 11.8, 1.7), drum_z((0, y, z), 4, 4)), '#8a5a2a', 0.3)
    hop = Part('aim', 'gloss', (0, 10, 0), 700); cup = Part('aim', 'metal', (0, 10, 0), 320)  # a belt of pearls climbing in from a brass pan
    for i in range(8): a = i / 7; hop.add(ball((15 + 8 * np.sin(a * 3.1), 14 + a * 20, 8 - a * 6), 3.3), '#fff6f0', 0.1)
    cup.add(cut(egg((21, 13, 9), (9, 6, 9)), box((21, 20, 9), (12, 6, 12))), BRASS)
    return [base, yoke, sh, pipes, hop, cup, eyes('aim/barrel/eyes', (0, y + 11, 10), 4.8, 8.4, (0, 0.7, 1), lid='#d8643a', shut=0.36, cross=20)]
def drum_z(c, r, h, e=0.7): f = drum((0, 0, 0), r, h, e); c = V(*c); return lambda p: f((p - c)[:, [0, 2, 1]])

@variants('jelly0', 'jelly1', 'jellyA', 'jellyB')
def jelly(v):
    lv = [0, 1, 2, 2][v]; c, c2, inner = [('#6a3cf0', '#b48cff', '#ffe0ff'), ('#5a28f0', '#b088ff', '#ffe0ff'), ('#f02898', '#ff86d0', '#5ac8ff'), ('#0a8ae0', '#5ad8ff', '#ffffff')][v]
    base = Part('base', tris=700); base.add(drum((0, 4.5, 0), 18 + lv, 4.5, 2, 14 + lv), speck(STONE, 0.15)); rocks(base, 18 + lv, 7, v + 40, (3.5, 5.5))
    post = Part('base', 'metal', tris=1100); top = 30 + lv * 5; post.add(limb((0, 8, 0), (0, top, 0), 4.6, 3.0), BRASS)
    for i in range(3 + lv): y = 12 + i * (top - 12) / (3 + lv); post.add(ring((0, y, 0), 9.6 - i * 1.0 + lv, 1.9), [GOLD, '#d87a3a'][i % 2], 0.8)
    H = top + 14 + lv * 2; r = 17 + lv * 2.4
    bell = Part('bell', 'glass', (0, H, 0), 900); trim = Part('bell', 'gloss', (0, H, 0), 1100); core = Part('bell', 'glow', (0, H, 0), 260)
    if v == 3:  # box jelly: a squared bell in a brass cage
        b = box((0, H + 5, 0), (r * 0.82, r * 0.72, r * 0.82), 6); bell.add(cut(b, box((0, H + 1, 0), (r * 0.7, r * 0.72, r * 0.7), 5)), grad(c, c2, H - 6, H + 18))
        cage = Part('bell', 'metal', (0, H, 0), 900); a = r * 0.86
        for sx in (-1, 1):
            for sz in (-1, 1): cage.add(tube([(sx * a, H - 9, sz * a), (sx * a, H + 9, sz * a), (sx * a * 0.55, H + 19, sz * a * 0.55), (0, H + 21, 0)], 1.5), GOLD, 0.6)
        q = Part('x'); cage.add(ball((0, H + 23, 0), 3), GOLD, 0.6); arms = [(sx * r * 0.6, sz * r * 0.6) for sx in (-1, 1) for sz in (-1, 1)]
        for sx in (-1, 1): cage.add(limb((sx * a, H - 8, -a), (sx * a, H - 8, a), 1.4, 1.4), GOLD, 0.5); cage.add(limb((-a, H - 8, sx * a), (a, H - 8, sx * a), 1.4, 1.4), GOLD, 0.5)
        for x, z in arms:
            for k in range(3): t = k * 2.1; trim.add(tube([(x, H - 5, z), (x + np.cos(t) * 2.5, H - 16, z + np.sin(t) * 2.5), (x * 1.25 + np.cos(t) * 3.5, H - 29, z * 1.25 + np.sin(t) * 3.5)], [2.4, 1.5, 0.6]), grad(c2, c, H - 30, H - 6), 0.6)
        extra = [cage]
    else:
        o = egg((0, H, 0), (r, r * 0.95, r)) if v < 2 else egg((0, H, 0), (r * 1.2, r * 0.74, r * 0.82))
        rim = lambda p: 0.9 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 10) * np.clip(1 - (p[:, 1] - H + 2) / 7, 0, 1)
        bell.add(meet(cut(bump(o, rim), egg((0, H - 2.4, 0), (r - 2, r * 0.95 - 2, r - 2) if v < 2 else (r * 1.2 - 2, r * 0.74 - 2, r * 0.82 - 2))), half((0, -1, 0), -(H - 3.5))), grad(c, c2, H - 4, H + 15))
        extra = []
        if v == 2:  # man-o'-war: a crested sail and a skirt of long trailing arms
            f = Part('bell', 'gloss', (0, H, 0), 700); s = lambda p: np.maximum(np.abs(p[:, 2]) - 1.5 + 0.4 * np.sin(p[:, 0] * 1.0), np.hypot(p[:, 0] / 1.25, p[:, 1] - H - 8) - 15 - 1.8 * np.abs(np.sin(np.arctan2(p[:, 1] - H - 8, p[:, 0] / 1.25) * 6))) * 0.7
            f.add(meet(s, half((0, -1, 0), -(H + 9))), grad('#7a4aff', '#ffd0f4', H + 9, H + 23)); extra = [f]
        n = 7 + lv * 2
        for i in range(n):
            a = i / n * 6.283; rr = r * 0.66; q = V(np.cos(a) * rr * (1.25 if v == 2 else 1), 0, np.sin(a) * rr); L = (20, 25, 34)[lv] * (0.85 + 0.3 * (i % 2)); w = 3.2 * (1 if i % 2 else -1)
            trim.add(tube([q + V(0, H - 3, 0), q * 1.12 + V(w, H - L * 0.38, 0), q * 1.2 + V(-w, H - L * 0.7, w), q * 1.34 + V(w * 0.6, H - L, 0)], [2.1, 1.6, 1.2, 0.5], 6), grad(c2, c, H - L, H - 4), 0.5)
        trim.add(bump(ring((0, H - 3, 0), r * 0.93, 1.5) if v < 2 else (lambda p: (np.hypot(np.hypot(p[:, 0] / 1.2, p[:, 2] / 0.82) - r * 0.93, p[:, 1] - H + 3) - 1.5) * 0.8), lambda p: 0.7 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 12)), c2, 0.8)
    core.add(ball((0, H + 2, 0), r * 0.34), inner); [core.add(ball((np.cos(t) * r * 0.45, H + 3, np.sin(t) * r * 0.4), r * 0.15), c2, 0.5) for t in (0.8, 2.4, 3.9, 5.5)]
    z = r * (0.9 if v < 2 else 0.8); return [base, post, bell, trim, core, eyes('bell/eyes', (0, H + 1.5, z), 4.3 + lv * 0.4, 5.8 + lv * 0.6, (0, 0.5, 1), lid=c, shut=0.1 + lv * 0.1, cross=2 + lv * 8)] + extra

@variants('kelp0', 'kelp1', 'kelpA', 'kelpB')
def kelp(v):
    lv = [0, 1, 2, 2][v]; g = np.random.default_rng(50 + v); lo, hi, bulb = [('#1f6a38', '#8fd04a', '#ffd25a'), ('#1a6a40', '#9ae04a', '#ffd25a'), ('#1c3a2a', '#5a8a3a', '#d83a5a'), ('#177a4a', '#b8f060', '#ffe27a')][v]
    if v != 2: base, hoops = tub(18 + lv * 2, 12 + lv, 12, ROPE); 
    else: base = rocks(Part('base', tris=1000), 17, 9, 61, (6, 9), '#4a5248'); base.add(egg((0, 2, 0), (18, 8, 18)), '#3a4438', 2); hoops = None
    leaf = Part('sway', 'matte', (0, 10, 0), 2300 + lv * 250, 0.5); fruit = Part('sway', 'gloss', (0, 10, 0), 420)
    def frond(a, r0, H, lean, w, curl=0.0):
        """a strap of kelp: flat, wavy edged, curling at the top"""
        d = V(np.cos(a), 0, np.sin(a)); s = V(-np.sin(a), 0, np.cos(a)); pts = [d * r0 + V(0, 8, 0), d * (r0 + lean * 0.25) + V(0, 8 + H * 0.4, 0) + s * 2, d * (r0 + lean * 0.7) + V(0, 8 + H * 0.8, 0) - s * 2, d * (r0 + lean) + V(0, 8 + H, 0), d * (r0 + lean * 1.35 + curl) + V(0, 8 + H * (0.9 - curl * 0.012), 0)]
        t = tube(pts, [w * 0.5, w * 1.05, w * 0.95, w * 0.6, w * 0.2], 6)
        leaf.add(bound(lambda p: t(p) + 0.35 * np.sin(p[:, 1] * 0.75 + a * 3), t.c, t.r + 0.4), grad(lo, hi, 10, 10 + H), 0.9); return pts
    if v == 2:  # strangler: one great knot of thorned arms
        for i in range(6):
            a = 1.5708 + 0.75 + (i + 0.5) / 6 * (6.283 - 1.5); d = V(np.cos(a), 0, np.sin(a)); s = V(-np.sin(a), 0, np.cos(a)); H = 50 + 12 * (i % 2)
            pts = [d * 9 + V(0, 5, 0), d * 13 + s * 8 + V(0, 20, 0), d * 5 - s * 5 + V(0, 36, 0), d * 13 + s * 3 + V(0, H, 0), d * 23 + V(0, H + 2, 0), d * 25 + V(0, H - 8, 0), d * 19 + V(0, H - 9, 0)]
            leaf.add(tube(pts, [6.6, 5.4, 4.8, 4.0, 3.2, 2.2, 1.2], 7), grad(lo, hi, 4, 66), 1.2)
            for k in range(1, 5): q = (pts[k] + pts[k + 1]) / 2 if k < 4 else pts[4]; o = d * 7 + V(0, 2.5, 0); leaf.add(limb(q, q + o, 2.2, 0.3), '#e8dca0', 0.6)
            fruit.add(ball(pts[4] + V(0, 3.2, 0), 2.7), bulb)
        body = Part('top', 'matte', (0, 6, 0), 700); body.add(egg((0, 24, 0), (12.5, 16, 12.5)), grad(lo, hi, 5, 50)); body.carve(egg((0, 19, 13), (6, 2.2, 5)), '#5a0a20', 0.8)
        for x in (-3.6, -1.2, 1.2, 3.6): body.add(limb((x, 20.8, 11), (x, 17.6, 12), 1.0, 0.2), CREAM, 0.2)
        ey = eyes('top/eyes', (0, 28.5, 10.4), 4.8, 5.3, (0, 0.55, 1), '#fff2b0', '#122a1c', shut=0.42, cross=24, iris='#d83a3a')
    else:
        n = [6, 8, 13][lv]; H = [42, 50, 58][lv]
        for i in range(n): a = 1.5708 + 0.95 + (i + 0.5) / n * (6.283 - 1.9) + g.uniform(-0.12, 0.12); pts = frond(a, 4 + (i % 2) * 4 + lv, H * g.uniform(0.72, 1.08), 9 + lv * 4 + g.uniform(-2, 5), 3.9 + 0.3 * lv, 2 + 3 * (i % 2)); fruit.add(egg(pts[2] + V(0, -2, 0), (2.6, 3.2, 2.6)), bulb)
        body = Part('top', 'matte', (0, 6, 0), 700); body.add(egg((0, 21 + lv, 0), (11 + lv, 14 + lv, 11 + lv)), speck(grad(lo, '#58b048', 5, 38), 0.08)); body.carve(egg((0, 18 + lv, 12 + lv), (3.4, 1.7, 3)), '#0e3a20', 0.8)
        for s in (-1, 1): body.add(tube([(s * 9, 18, 3), (s * 17, 20, 8), (s * 21, 27, 11), (s * 17, 31, 13)], [3.0, 2.8, 2.6, 1.6]), grad(lo, hi, 8, 40), 1.6)  # grabbing hands
        ey = eyes('top/eyes', (0, 27 + lv, 9.4 + lv), 4.6, 5.2, (0, 0.55, 1), lid='#3a8a3c', shut=0.22 + lv * 0.05, cross=lv * 6)
    return [p for p in (base, hoops, leaf, fruit, body, ey) if p]

@variants('beam0', 'beam1', 'beamA', 'beamB')
def beam(v):
    lv = [0, 1, 2, 2][v]; H = [44, 54, 38, 60][v]; R = [15, 16, 19, 17][v]; wall, band, roof = [('#fff0dc', '#e0483a', '#c83a34'), ('#fff0dc', '#e0483a', '#c83a34'), ('#e8ecf4', '#2f6ab0', '#2a5a98'), ('#4a4060', '#c8943a', '#3a2f58')][v]
    b = Part('base', 'matte', tris=1500, voxel=0.55); rocks(b, R + 5, 9, 70 + v, (5, 8), STONE if v != 3 else '#5a5468')
    def bricks(p):  # courses of stone, joints a little sunk
        a = np.arctan2(p[:, 2], p[:, 0]); row = np.floor(p[:, 1] / 5.2); j = np.minimum(np.abs((p[:, 1] / 5.2) % 1 - 0.5) * 2, 1); w = np.abs(((a / 6.2832 * 12 + row * 0.5) % 1) - 0.5) * 2
        return 0.38 * np.clip((np.maximum(j, w) - 0.86) / 0.14, 0, 1)
    paintf = wall if v < 3 else (lambda p: np.broadcast_to(hexc(wall), (len(p), 3)) * (1 + 0.16 * np.sin(np.floor(p[:, 1] / 5.2) * 5 + np.floor(np.arctan2(p[:, 2], p[:, 0]) * 2) * 3))[:, None])
    b.add(bump(drum((0, H / 2, 0), R, H / 2, 1.5, R * 0.66), bricks), paintf, 0.8); b.add(drum((0, 3, 0), R + 3, 3, 1.4), STONE if v != 3 else '#6a6078', 1.0)
    dr = Part('base', 'matte', tris=420); dr.add(meet(egg((0, 6, R * 0.86), (6.4, 11.4, 4)), half((0, -1, 0), 0)), STONE2, 0.5); dr.add(meet(egg((0, 6, R * 0.95), (4.4, 9.2, 4)), half((0, -1, 0), 0)), '#8a4a26', 0.1); dr.add(ball((2.4, 7, R * 0.95 + 3.7), 0.9), GOLD, 0.1)
    if v < 3:  # painted bands, standing a hair proud of the wall
        bn = Part('base', 'matte', tris=700, voxel=0.5)
        for y in ([0.24, 0.7] if v < 2 else [0.5]): ry = R + (R * 0.66 - R) * y; bn.add(bump(cut(drum((0, H * y, 0), ry + 1.5, H * 0.115, 0.7, ry + 1.5 - R * 0.34 * 0.23), drum((0, H * y, 0), ry - 1.2, H, 0.2)), bricks), band)
    m = Part('base', 'metal', tris=900); RR = R * 0.66
    m.add(drum((0, H + 1.4, 0), RR + 5.5, 1.6, 0.6), '#4a4456' if v != 3 else BRASS)
    if v != 2:
        for i in range(12): a = i / 12 * 6.283; m.add(limb((np.cos(a) * (RR + 4.4), H + 2, np.sin(a) * (RR + 4.4)), (np.cos(a) * (RR + 4.4), H + 8, np.sin(a) * (RR + 4.4)), 0.75, 0.75), BRASS, 0.2)
        m.add(ring((0, H + 8, 0), RR + 4.4, 0.95), GOLD, 0.2)
    ey = eyes('base/eyes', (0, H * [0.47, 0.47, 0.78, 0.5][v], R * [0.8, 0.8, 0.7, 0.78][v]), 4.4, 4.9, (0, 0.5, 1), lid=band if v < 3 else '#2a2238', shut=[0.12, 0.2, 0.34, 0.36][v], cross=[0, 8, 16, 20][v]); out = [b, m, ey, dr] + ([bn] if v < 3 else [])
    if v == 2:  # searchlight: a great swivelling drum on a yoke
        y = H + 18; yk = Part('aim', 'metal', (0, H + 3, 0), 520); yk.add(drum((0, H + 4, 0), 12, 1.8, 0.6), BRASS)
        for s in (-1, 1): yk.add(tube([(s * 10, H + 4, 0), (s * 18, H + 10, 0), (s * 17, y, 0)], [2.6, 2.4, 3.2]), BRASS, 1)
        d = Part('aim/barrel', 'metal', (0, y, 0), 900); T = lambda f: turn(f, x=14, about=(0, y, 0))
        d.add(T(cut(drum_z((0, y, 0), 15.5, 11, 3), drum_z((0, y, 10), 12.6, 6, 1))), '#3f78b8'); d.add(T(cut(drum_z((0, y, 10.5), 16.8, 1.6), drum_z((0, y, 11), 13, 5))), GOLD, 0.4); d.add(T(egg((0, y, -10), (11, 11, 6))), '#2f5a90', 1)
        for i in range(3): d.add(T(box((0, y + 15, -6 + i * 5), (4, 3, 1), 0.4)), GOLD, 0.4)
        l = Part('aim/barrel', 'glow', (0, y, 0), 300); l.add(T(egg((0, y, 5.5), (12.4, 12.4, 5))), '#fff2b0'); return out + [yk, d, l]
    lamp = Part('lamp', 'glow', (0, H + 11, 0), 320); lamp.add(drum((0, H + 11, 0), 5.4 + lv * 0.4, 7.5, 2.5), '#ffeca0' if v != 3 else '#ffd070')
    if v == 3: 
        for i in range(3): a = i * 2.094; lamp.add(egg((np.cos(a) * 4, H + 14, np.sin(a) * 4), (3, 7, 3)), '#e8b0ff', 1)
    gl = Part('base', 'metal', tris=760)
    n = 6 if v != 3 else 8
    for i in range(n): a = (i + 0.5) / n * 6.283; gl.add(limb((np.cos(a) * RR, H + 2, np.sin(a) * RR), (np.cos(a) * RR, H + 19, np.sin(a) * RR), 0.9, 0.9), '#4a4456' if v != 3 else GOLD, 0.2)
    gl.add(drum((0, H + 19.5, 0), RR + 1.6, 1.2, 0.5), BRASS, 0.3)
    r = Part('base', 'gloss', tris=700)
    if v < 3: r.add(limb((0, H + 17, 0), (0, H + 31 + lv * 2, 0), RR + 1, 1.0), roof); r.carve(half((0, 1, 0), H + 20.5)); 
    else:
        r.add(meet(limb((0, H + 14, 0), (0, H + 44, 0), RR + 3, 0.8), half((0, -1, 0), -(H + 20.5))), roof, 1)
        for i in range(4): a = i / 4 * 6.283 + 0.785; q = V(np.cos(a) * (RR + 2), 0, np.sin(a) * (RR + 2)); r.add(limb(q + V(0, H + 18, 0), q + V(0, H + 33, 0), 2.6, 0.4), roof, 0.8)
    top = H + (33 + lv * 2 if v < 3 else 46); f = Part('base', 'metal', tris=260); f.add(ball((0, top, 0), 2.2 + lv * 0.3), GOLD); f.add(limb((0, top, 0), (0, top + 7, 0), 0.8, 0.5), GOLD)
    if v == 3: f.add(ring((0, top + 9, 0), 5, 1.0, 2), GOLD, 0.6)
    return out + [lamp, gl, r, f]

# ------------------------------------------------------------------ build
def one(n):
    t = time.time(); tri, size = write(os.path.join(OUT, n + '.glb'), M[n]()); return n, tri, size, time.time() - t
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); want = [n for n in M if len(sys.argv) < 2 or any(n.startswith(a) for a in sys.argv[1:])]; total = 0
    with Pool(int(os.environ.get('JOBS', 3))) as pool:
        for n, tri, size, dt in pool.imap_unordered(one, want): total += size; print(f'{n:12} {tri:6} triangles {size // 1024:4} KB  {dt:.0f} s', flush=True)
    print('total', total // 1024, 'KB')
