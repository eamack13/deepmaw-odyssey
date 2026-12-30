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
        d = d / np.linalg.norm(d); b = a + d * L; mid = (a + b) / 2 + g.uniform(-1, 1, 3) * L * 0.06; c = col or grad(base, tip, 28, 88)
        p.add(tube([a, mid, b], [r, r * 0.9, r * 0.8], 4), c, k)
        if n <= 1: p.add(ball(b, r * 1.12), tip, 1.0, 1.2); tips.append(b); return
        m = 2 if n < depth or g.random() < 0.5 else 3; a0 = g.uniform(0, 6.28); perp = np.cross(d, V(0.3, 0.2, 1)); perp /= np.linalg.norm(perp); q = np.cross(d, perp)
        for i in range(m): t = a0 + i / m * 6.283; go(b, d + (perp * np.cos(t) + q * np.sin(t)) * spread + V(0, up, 0), L * g.uniform(0.68, 0.85), r * 0.8, n - 1)
    go(V(*start), V(*d), L, r, depth); return tips

@variants('coral0', 'coral1', 'coralA', 'coralB')
def coral(v):
    g = np.random.default_rng([4, 9, 15, 31][v]); lv = [0, 1, 2, 2][v]; R = 19 + lv * 1.5
    base, hoops = tub(R, 13 + lv, 14, [BRASS, GOLD, '#3a3038', GOLD][v]); rocks(base, R + 2, 7 + lv, v + 3, (3.5, 5.5), STONE if v != 2 else '#4a3a40')
    lo, hi = [('#e02858', '#ff9ab0'), ('#d81f52', '#ff9ab4'), ('#b01c12', '#ffb030'), ('#c04a98', '#ffe6f2')][v]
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

# ------------------------------------------------------------------ creatures (facing z, standing on y = 0)
def legs(name, side, zs, c, reach=13, h=9, r=2.1, at=(0, 7, 0), phase=0):
    p = Part(name, 'matte', at, 260)
    for i, z in enumerate(zs): p.add(tube([(side * 9, 8, z * 0.7), (side * (9 + reach * 0.55), 8 + h * 0.55, z), (side * (9 + reach), 1.2, z * 1.35)], [r * 1.1, r, r * 0.5], 5), c, 0.8)
    return p
def claw(name, s, c, tip, at, size=1.0, mat='gloss', tris=560):
    p = Part(name, mat, at, tris); a = V(*at); z = size; o = a + V(s * 7 * z, 5 * z, 9 * z)
    p.add(tube([a, a + V(s * 6 * z, 1 * z, 2 * z), a + V(s * 8 * z, 3 * z, 5 * z)], [2.6 * z, 2.8 * z, 3.2 * z], 5), c, 1); p.add(egg(o, (5.6 * z, 5.2 * z, 6.6 * z)), c, 1.4)
    p.add(tube([o + V(s * 3 * z, 1 * z, 3 * z), o + V(s * 5 * z, 2 * z, 9 * z), o + V(s * 0.5 * z, 2.5 * z, 13 * z)], [3.6 * z, 3 * z, 0.9 * z], 6), grad(c, tip, o[2] + 4 * z, o[2] + 11 * z, 2), 1); p.add(tube([o + V(-s * 3 * z, 0, 3 * z), o + V(-s * 4.4 * z, 0.5 * z, 8 * z), o + V(-s * 0.8 * z, 1 * z, 11.5 * z)], [2.6 * z, 2.2 * z, 0.7 * z], 6), grad(c, tip, o[2] + 4 * z, o[2] + 10 * z, 2), 0.5)
    return p
def stalks(name, c, y, z, gap, r, at, **o):
    p = Part(name, 'matte', at, 160)
    for s in (-1, 1): p.add(limb((s * gap * 0.7, y - 8, z - 3), (s * gap, y - 1, z), 1.7, 1.9), c)
    return [p, eyes(name + '/eyes', (0, y + 1.5, z + 0.6), r, gap, (0, 0.45, 1), **o)]

@model
def crab():
    c, d = '#f0592a', '#b8321a'; b = Part('body', 'gloss', (0, 7, 0), 1100)
    b.add(egg((0, 11, 0), (18, 9, 13)), speck(grad(d, c, 4, 15), 0.08, 0.5)); b.paint(egg((0, 5, 6), (17, 5, 13)), '#ffd8a8', 1.5)
    for x, y, z, r in ((-8, 18.5, -3, 2.2), (0, 20, -5, 2.6), (8, 18.5, -3, 2.2), (-12.5, 15.5, 2, 1.6), (12.5, 15.5, 2, 1.6)): b.add(ball((x, y - 0.8, z), r), '#ff9a5a', 1.2)
    b.carve(egg((0, 9, 14), (4.5, 1.1, 3)), '#5a1410', 0.5)
    return [b, legs('legsL', -1, (-6, 0, 6), d), legs('legsR', 1, (-6, 0, 6), d), claw('clawL', -1, c, CREAM, (-14, 10, 6)), claw('clawR', 1, c, CREAM, (14, 10, 6))] + stalks('body/stalk', c, 24, 8, 5, 3.9, (0, 14, 6), lid=c, shut=0.3, cross=18)

@model
def hermit():
    c, d = '#e88a3a', '#a8501a'; b = Part('body', 'gloss', (0, 7, 0), 520); b.add(egg((0, 9, 4), (11, 7, 11)), grad(d, c, 3, 13)); b.carve(egg((0, 7.5, 15), (3.6, 1.1, 3)), '#5a1410', 0.5)
    sh = Part('shell', 'gloss', (0, 10, -4), 2100); pts, rs = [], []
    for i in range(24): a = i * 0.52; r = 15.5 * 0.86 ** (i * 0.52 * 1.25); pts.append((np.cos(a) * r * 0.55 + i * 0.62 - 3, 14 + np.sin(a) * r * 0.6 + i * 0.75, -5 + np.cos(a + 1.2) * r * 0.45 - i * 0.3)); rs.append(r * 0.78)
    sh.add(tube(pts, rs, 3), lambda p: np.where((np.sin(p[:, 1] * 0.62 + p[:, 0] * 0.5) > 0.35)[:, None], hexc('#7a4ac0'), hexc('#ffe8c8')), 1.2)
    for i in range(7): a = i * 0.9; sh.add(limb((np.cos(a) * 11, 20 + np.sin(a) * 9, -8), (np.cos(a) * 17, 22 + np.sin(a) * 14, -13), 2.6, 0.5), '#fff2dc', 1.2)
    return [b, sh, legs('legsL', -1, (0, 7), d, 10, 7), legs('legsR', 1, (0, 7), d, 10, 7), claw('clawL', -1, c, CREAM, (-9, 8, 10), 0.8), claw('clawR', 1, c, CREAM, (9, 8, 10), 1.15)] + stalks('body/stalk', c, 21, 13, 4.4, 3.8, (0, 12, 10), lid=c, shut=0.26, cross=10)

@model
def eel():
    out, c, d = [], '#b8d838', '#4a7a1c'; n = 6; L = 9.5; par = ''
    for i in range(n):
        z = 14 - i * L; r0, r1 = [7.4, 7.0, 6.2, 5.2, 4.0, 2.6, 1.0][i:i + 2]; name = par + ('/' if par else '') + 's%d' % i; p = Part(name, 'gloss', (0, 6.5, z), 420 if i == 0 else 230)
        col = lambda q: np.where((np.sin(q[:, 2] * 0.66) > 0.25)[:, None] & (q[:, 1:2] > 6), hexc(d), hexc(c)); p.add(limb((0, 6.8, z), (0, 6.8, z - L), r0, r1), col); p.paint(egg((0, 1.5, z - L / 2), (7, 4.4, 9)), '#fff2b0', 1)
        p.add(meet(egg((0, 12, z - L * 0.5), (1.3, 6.8 - i * 0.5, L * 0.72)), half((0, -1, 0), -6)), '#ff9a2a', 0.6)
        if i == 0: p.add(egg((0, 6.4, 19), (6.4, 5.2, 7)), c, 2); p.carve(egg((0, 4.6, 25), (6.2, 0.9, 6)), '#5a1a20', 0.4)
        out.append(p); par = name
    out.append(eyes('s0/eyes', (0, 12, 17), 3.6, 4.4, (0, 0.55, 1), lid=d, shut=0.42, cross=26)); return out

@model
def urchin():
    b = Part('body', 'gloss', (0, 13, 0), 700); b.add(ball((0, 13, 0), 11.5), speck('#4a2080', 0.15, 0.6)); b.paint(egg((0, 9, 12), (7, 6, 6)), '#8a50c8', 1.5); b.carve(egg((0, 8.2, 12.4), (3, 0.9, 3)), '#1a0a30', 0.4)
    sp = Part('spin', 'gloss', (0, 13, 0), 2200, 0.55); n = 64
    for i in range(n):
        y = 1 - (i + 0.5) / n * 1.75; q = np.sqrt(max(0, 1 - y * y)); a = i * 2.39996; d = V(np.cos(a) * q, y, np.sin(a) * q)
        if d[2] > 0.62 and abs(d[0]) < 0.6 and -0.3 < d[1] < 0.72: continue
        c = V(0, 13, 0); sp.add(limb(c + d * 9.5, c + d * (21 + 3 * (i % 3)), 2.1, 0.35), lambda p: hexc('#5a2a98') + (hexc('#ff9ae8') - hexc('#5a2a98')) * np.clip((np.linalg.norm(p - V(0, 13, 0), axis=1) - 11) / 11, 0, 1)[:, None] ** 1.4, 0.3)
    return [b, sp, eyes('body/eyes', (0, 16, 9.4), 4.4, 5.0, (0, 0.5, 1), lid='#2a1050', shut=0.38, cross=24)]

@model
def drift():
    H = 16; r = 15; bell = Part('bell', 'glass', (0, H, 0), 700); rim = lambda p: 0.9 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 9) * np.clip(1 - (p[:, 1] - H + 1) / 7, 0, 1)
    bell.add(meet(cut(bump(egg((0, H, 0), (r, r * 0.95, r)), rim), egg((0, H - 2.4, 0), (r - 2, r - 3, r - 2))), half((0, -1, 0), -(H - 3))), grad('#ff5a3a', '#ffc070', H - 4, H + 14))
    t = Part('bell', 'gloss', (0, H, 0), 900); arms = Part('arms', 'gloss', (0, H, 0), 900); core = Part('bell', 'glow', (0, H, 0), 160); core.add(ball((0, H + 2, 0), 5), '#fff0c0')
    t.add(bump(ring((0, H - 2.5, 0), r * 0.93, 1.5), lambda p: 0.7 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 12)), '#ffd8a0', 0.8)
    for i in range(8): a = i * 0.785; w = 3 * (-1) ** i; q = V(np.cos(a), 0, np.sin(a)) * 9; arms.add(tube([q + V(0, H - 2, 0), q * 1.1 + V(w, H - 9, 0), q * 1.15 + V(-w, H - 17, w), q * 1.2 + V(w * 0.5, H - 25 - 3 * (i % 2), 0)], [2.0, 1.5, 1.0, 0.4], 5), grad('#ffd8a0', '#ff5a3a', H - 26, H - 3))
    return [bell, t, core, arms, eyes('bell/eyes', (0, H + 2, r * 0.86), 4.2, 5.2, (0, 0.5, 1), lid='#e84020', shut=0.2, cross=8)]

def puffbody(name, c, belly, spine, r=15, y=15, n=46, at=None, tris=1700):
    b = Part(name, 'gloss', at or (0, y, 0), tris); b.add(egg((0, y, 0), (r, r * 0.94, r)), speck(c, 0.08, 0.4)); b.paint(egg((0, y - r * 0.72, r * 0.28), (r * 0.98, r * 0.62, r * 0.9)), belly, 1.6)
    for i in range(9): a = i * 2.4; b.paint(ball((np.cos(a) * r * 0.72, y + r * 0.74, np.sin(a) * r * 0.6 - r * 0.2), r * 0.13), '#b86a10', 0.5)
    for i in range(n):
        yy = 1 - (i + 0.5) / n * 1.9; q = np.sqrt(max(0, 1 - yy * yy)); a = i * 2.39996; d = V(np.cos(a) * q, yy, np.sin(a) * q)
        if d[2] > 0.6 and abs(d[1]) < 0.62: continue
        c0 = V(0, y, 0); b.add(limb(c0 + d * r * 0.88, c0 + d * r * 1.24, r * 0.12, r * 0.02), spine, r * 0.05)
    b.add(ring((0, y - r * 0.22, r * 0.93), r * 0.2, r * 0.075, 2), '#ff7a6a', 0.8); b.carve(egg((0, y - r * 0.22, r * 1.0), (r * 0.16, r * 0.16, r * 0.2)), '#5a1418', 0.4)
    return b
def fin(name, s, at, r, c, tip): p = Part(name, 'gloss', at, 220); a = V(*at); d = V(s * 1.0, 0.15, -0.35); p.add(meet(bump(egg(a + d * r * 0.8, (r, r * 0.72, r)), lambda q: 0.3 * np.sin(q[:, 1] * 2.0)), bump(lambda q: np.abs((q - a) @ V(-0.2 * s, 0.25, 1) - 0) - 1.1, lambda q: 0)), c if tip is None else grad(tip, c, a[1] - r, a[1] + r)); return p
@model
def puffer(): return [puffbody('body', '#ffc02a', '#fff6dc', '#fff0c0'), fin('body/finL', -1, (-13.5, 13, 0), 7, '#ff8a2a', '#ffc85a'), fin('body/finR', 1, (13.5, 13, 0), 7, '#ff8a2a', '#ffc85a'), eyes('body/eyes', (0, 21, 10.5), 5.0, 6.2, (0, 0.5, 1), lid='#e89a10', shut=0.3, cross=14)]

@model
def shieldback():
    dome = lambda k: (lambda p: 0) ; c, d = '#3a8a8c', '#1c4a58'
    b = Part('body', 'gloss', (0, 4, 0), 1500); o = egg((0, 2, 2), (19, 15, 19)); b.add(meet(cut(o, egg((0, 0, 2), (16, 11.5, 16))), half((0, -1, 0), -2.5)), speck(grad(d, c, 3, 16), 0.12, 0.4), 1)
    b.add(meet(egg((0, 2, -14), (13, 10.5, 15)), half((0, -1, 0), -2.5)), grad('#163c48', '#2f7478', 3, 12), 1.2)
    for x in (-8, 0, 8): b.add(tube([(x * 1.05, 11.5 if x else 14.5, 14), (x, 15.5 if x else 17.6, 2), (x * 0.7, 11 if x else 13.4, -16)], [1.2, 1.9, 1.1]), '#8ae0d0', 1.2)
    for i in range(5):
        for s in (-1, 1): b.add(limb((s * (11.5 - i * 0.7), 4.5, -14 - i * 2.8), (s * (17 - i * 1.2), 3.4, -17 - i * 3.3), 1.6, 0.4), '#c8f0e0', 0.6)
    t = Part('tail', 'gloss', (0, 5, -26), 160); t.add(tube([(0, 6, -26), (0, 7, -36), (0, 10, -48)], [2.6, 1.8, 0.4]), '#c8f0e0')
    return [b, t, legs('legsL', -1, (-6, 2, 10), '#8a5a3a', 11, 2, 1.8, (0, 4, 0)), legs('legsR', 1, (-6, 2, 10), '#8a5a3a', 11, 2, 1.8, (0, 4, 0)), eyes('body/eyes', (0, 11.5, 14.5), 4.0, 7.4, (0, 0.5, 1), lid='#123440', shut=0.4, cross=16)]

@model
def mender():
    c, hi = '#fff0f4', '#ff86b8'; b = Part('body', 'gloss', (0, 5, 0), 1300)
    b.add(tube([(0, 7, 15), (0, 7.5, 5), (0, 7, -7), (0, 4, -20)], [7.6, 8.8, 7.4, 1.6], 7), c); b.add(bump(egg((0, 3, -1), (12.5, 3, 21)), lambda p: 0.9 * np.sin(p[:, 2] * 0.8)), hi, 1.5); b.carve(egg((0, 6, 22), (3, 0.9, 3)), '#8a2048', 0.4)
    for s in (-1, 1): b.add(tube([(s * 4, 12, 14), (s * 6, 19, 16), (s * 8, 23, 15)], [2, 1.7, 1.9]), hi, 1)
    f = Part('plume', 'gloss', (0, 11, -3), 900); g = Part('plume', 'glow', (0, 11, -3), 420)
    for i in range(12): s = (-1) ** i; z = 6 - (i // 2) * 4.2; q = V(s * 5, 11, z); e = q + V(s * (8 + (i // 2 % 2) * 2), 11 - (i // 2) * 0.8, -3); f.add(tube([q, (q + e) / 2 + V(s * 2, -1, 0), e], [2.5, 2.2, 1.5], 5), grad(hi, '#c8ffd8', 11, 21), 0.6); g.add(ball(e, 2.4), '#5aff9a')
    return [b, f, g, eyes('body/eyes', (0, 12.5, 18.5), 4.2, 4.6, (0, 0.5, 1), lid=hi, shut=0.12, cross=-12)]

@model
def flounder():
    c, d = '#c89a58', '#7a5428'; b = Part('body', 'matte', (0, 4, 0), 1500); f = lambda p: 0.8 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 26) * np.clip((np.hypot(p[:, 0], p[:, 2]) - 11) / 6, 0, 1)
    b.add(bump(egg((0, 4.5, 0), (18, 5, 20)), f), speck(grad(d, c, 2, 8), 0.3, 0.5), 1)
    for i in range(11): a = i * 2.4; r = 5 + i * 1.0; b.paint(ball((np.cos(a) * r, 8, np.sin(a) * r), 2.4), ['#ffe0a0', '#5a3a18'][i % 2], 0.5)
    b.carve(egg((0, 5.5, 20), (5, 1, 4)), '#5a1a20', 0.4); t = Part('tail', 'matte', (0, 4, -18), 260); t.add(bump(egg((0, 4.5, -26), (10, 2, 9)), lambda p: 0.7 * np.sin(p[:, 0] * 1.5)), grad(d, c, 2, 6))
    return [b, t, eyes('body/eyes', (1.5, 10.5, 9), 4.6, 5.0, (0, 0.9, 1), lid=d, shut=0.25, cross=10, iris='#ffb020')]

@model
def sandshark():
    c, d = '#5a86b0', '#2c4a70'; b = Part('body', 'gloss', (0, 12, 0), 1700); b.add(tube([(0, 14, 27), (0, 14, 14), (0, 14, -2), (0, 13, -18)], [4.5, 11.5, 11.5, 5], 8), grad(d, c, 26, 8)); b.paint(egg((0, 4, 8), (11, 7, 25)), '#fff4e4', 1.4)
    b.add(meet(tube([(0, 20, 3), (0, 30, -3), (0, 37, -10)], [7, 4.6, 0.8]), lambda p: np.abs(p[:, 0]) - 1.7), d, 1.4)
    b.carve(meet(egg((0, 8.4, 21), (9, 4.2, 9)), half((0, -1, -0.2), -8.6)), '#7a1828', 0.5); [b.paint(lambda p, k=k: np.maximum(np.abs(p[:, 2] - 4 + k * 3) - 0.5, np.abs(p[:, 1] - 14) - 4.2), '#1c3450', 0.3) for k in range(3)]
    th = Part('body', 'matte', (0, 12, 0), 460)
    for i in range(9): x = (i - 4) * 1.9; z = 27.4 - abs(i - 4) ** 1.7 * 0.55; th.add(limb((x, 11.4, z - 1), (x, 7.8, z - 0.4), 1.25, 0.2), '#ffffff', 0.1)
    t = Part('tail', 'gloss', (0, 13, -17), 420); t.add(tube([(0, 13, -16), (0, 14, -26)], [5, 2.6]), d); t.add(meet(tube([(0, 13, -25), (0, 23, -34), (0, 30, -40)], [4.5, 4, 0.8]), lambda p: np.abs(p[:, 0]) - 1.4), d, 1); t.add(meet(tube([(0, 13, -25), (0, 6, -32), (0, 3, -36)], [4, 3, 0.8]), lambda p: np.abs(p[:, 0]) - 1.4), d, 1)
    fs = []
    for s, n in ((-1, 'finL'), (1, 'finR')): q = Part(n, 'gloss', (s * 9, 9, 6), 260); q.add(meet(tube([(s * 8, 10, 6), (s * 18, 5, 1), (s * 25, 2, -6)], [6, 4.4, 0.8]), lambda p: np.abs(p[:, 1] - 11 + np.abs(p[:, 0]) * 0.42) - 1.5), d); fs.append(q)
    return [b, th, t, *fs, eyes('body/eyes', (0, 19.5, 16.5), 4.0, 7.4, (0, 0.4, 1), lid=d, shut=0.46, cross=30, iris='#ffc83a')]

@model
def nipper():
    c, d = '#e02a3a', '#7a1020'; b = Part('body', 'gloss', (0, 11, 0), 800); b.add(egg((0, 11, 0), (7.4, 10.4, 12.5)), grad('#ff9a3a', c, 3, 14)); b.add(meet(egg((0, 20, -3), (1.4, 8, 9)), half((0, -1, 0), -15)), d, 0.8)
    b.carve(egg((0, 6.5, 13), (8, 2.8, 8)), '#3a0810', 0.5); th = Part('body', 'matte', (0, 11, 0), 300)
    for i in range(6): x = (i - 2.5) * 2.0; z = 11.6 - abs(x) * 0.5; th.add(limb((x, 9.4, z), (x, 6.2, z + 0.6), 1.2, 0.2), '#ffffff', 0.1); th.add(limb((x + 1, 3.8, z - 0.6), (x + 1, 6.6, z), 1.1, 0.2), '#ffffff', 0.1)
    t = Part('tail', 'gloss', (0, 11, -10), 220); t.add(meet(egg((0, 11, -17), (1.5, 9, 8)), lambda p: 5 - np.hypot(p[:, 1] - 11, p[:, 2] + 26)), d)
    return [b, th, t, eyes('body/eyes', (0, 15.5, 8.6), 3.8, 4.6, (0, 0.5, 1), lid=d, shut=0.44, cross=30)]

def penguin(back, belly, beak, scarf=None, face=True, tall=1.0, crest=True, fluff=0.0):
    """round, slate-backed, cream-bellied: the shape everyone on the Nestward Coast shares"""
    hy = 34 * tall; b = Part('body', 'matte', (0, 4, 0), 1300); b.add(egg((0, 16 * tall, 0), (13, 15.5 * tall, 12)), speck(back, 0.06, 0.6)); b.paint(egg((0, 14 * tall, 9), (9.8, 13 * tall, 8.5)), belly, 0.7)
    if fluff: b.ops[0] = ('+', bump(b.ops[0][1], lambda p: fluff * noise(1.6)(p)), b.ops[0][2], 0.6, None)
    b.add(limb((0, 5, -9), (0, 3, -17), 4.5, 1.0), back, 2)
    h = Part('head', 'matte', (0, hy - 7, 0), 1000); h.add(egg((0, hy, 1), (11.4, 10.6, 11)), speck(back, 0.06, 0.6))
    if tall > 1.1: h.add(limb((0, hy - 14 * tall, 0), (0, hy, 0), 8.5, 7), back, 3)
    if face:
        for s in (-1, 1): h.paint(ball((s * 4.6, hy + 1.0, 9), 6.0), belly, 0.6); h.paint(ball((s * 8.0, hy - 3.6, 9), 2.3), '#ff9aa0', 0.8)
        k = Part('head', 'gloss', (0, hy - 7, 0), 260); k.add(limb((0, hy - 1.6, 9), (0, hy - 2.4, 17), 3.6, 1.0), beak)
    if crest: h.add(tube([(0, hy + 9, 1), (0, hy + 15, -1), (0, hy + 17, 4), (0, hy + 14.6, 6)], [2.2, 1.8, 1.3, 0.6]), back, 1)
    out = [b, h]
    if face: out += [k, eyes('head/eyes', (0, hy + 2.2, 9.6), 3.5, 4.6, (0, 0.4, 1), pupil=0.66)]
    for s, n in ((-1, 'flipL'), (1, 'flipR')): q = Part(n, 'matte', (s * 11, 24 * tall, 0), 240); q.add(meet(tube([(s * 11, 24 * tall, 0), (s * 17, 16 * tall, 1), (s * 18.5, 8 * tall, 2)], [4.4, 4.8, 2]), lambda p, s=s: np.abs((np.abs(p[:, 0]) - 14.5) * 0.9 + (p[:, 1] - 16 * tall) * 0.42 / tall) - 2.0), back); out.append(q)
    for s, n in ((-1, 'footL'), (1, 'footR')): q = Part(n, 'matte', (s * 5.5, 4, 0), 160); [q.add(limb((s * 5.5, 1.8, -1), (s * 5.5 + t * 3.4, 1.4, 9), 2.4, 1.6), beak, 1) for t in (-1, 0, 1)]; out.append(q)
    if scarf:
        w = Part('head', 'matte', (0, hy - 7, 0), 620); w.add(bump(ring((0, hy - 8.5, 0.5), 9.6, 3.4), lambda p: 0.35 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 22 + p[:, 1])), lambda p: np.where((np.sin(np.arctan2(p[:, 2], p[:, 0]) * 7) > 0.55)[:, None], hexc(CREAM), hexc(scarf))); out.append(w)
        t = Part('scarf', 'matte', (-7, hy - 9, -7), 320); t.add(meet(tube([(-6, hy - 9, -7), (-9, hy - 11, -16), (-12, hy - 9, -25), (-13, hy - 11, -33)], [3.4, 3.6, 3.8, 4.2]), lambda p: np.abs(p[:, 1] - hy + 10 + np.sin(p[:, 2] * 0.3) * 1.2) - 1.3), lambda p: np.where((np.abs((p[:, 2] + 28)) < 1.6)[:, None], hexc(CREAM), hexc(scarf))); out.append(t)
    return out
@model
def hero(): return penguin('#3f6296', CREAM, '#ff8a3a', '#18b8a0')
@model
def folk(): return penguin('#5272a4', CREAM, '#ff8a3a', '#e8604a', crest=False)
@model
def folk2(): return penguin('#466088', CREAM, '#ffa03a', '#f0b83a')
@model
def chick(): return penguin('#a8b4c8', '#fffaf0', '#ffa03a', None, crest=True, fluff=0.8)
@model
def grey(): return penguin('#8a8a96', '#a4a4ae', '#6e6e7a', None, face=False, crest=False)
@model
def fishling():
    c, d = '#28b0a8', '#14606c'; b = Part('body', 'gloss', (0, 13, 0), 1200); b.add(egg((0, 14, 2), (10.5, 12.5, 14)), grad(d, c, 24, 8)); b.paint(egg((0, 7, 8), (9, 8, 12)), CREAM, 1); b.add(meet(egg((0, 24, -2), (1.6, 9, 10)), half((0, -1, 0), -18)), '#ff9a4a', 0.8); b.carve(egg((0, 9.5, 15.5), (4.4, 1.4, 4)), '#6a1a30', 0.5)
    for y in (0, 1): b.paint(lambda p, k=y: np.abs(p[:, 2] + 2 + k * 6 + np.abs(p[:, 1] - 14) * 0.2) - 1.0, d, 0.4)
    t = Part('tail', 'gloss', (0, 14, -10), 360); t.add(limb((0, 14, -9), (0, 14, -16), 4.6, 2.6), c); t.add(meet(egg((0, 14, -22), (1.8, 11, 8)), lambda p: 5 - np.hypot(p[:, 1] - 14, p[:, 2] + 32)), '#ff9a4a', 1)
    w = Part('body', 'matte', (0, 13, 0), 500); w.add(turn(bump(ring((0, 12, 0), 10.2, 3.0), lambda p: 0.35 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 20)), x=72, about=(0, 13, 0)), '#18d0b4')
    fs = [fin('finL', -1, (-10, 12, 2), 7, '#ff9a4a', '#ffc87a'), fin('finR', 1, (10, 12, 2), 7, '#ff9a4a', '#ffc87a')]
    return [b, t, w, *fs, eyes('body/eyes', (0, 19, 10.5), 5.0, 6.0, (0, 0.5, 1), pupil=0.62)]

# ---- the bosses
@model
def bailiff():
    c, d = '#a8283a', '#5a1024'; b = Part('body', 'gloss', (0, 16, 0), 2400); b.add(egg((0, 24, 0), (38, 19, 28)), speck(grad(d, c, 8, 34), 0.12, 0.25)); b.paint(egg((0, 10, 13), (36, 10, 28)), '#ffc890', 3)
    g = np.random.default_rng(5)
    for i in range(16): a = g.uniform(3.0, 6.4); r = g.uniform(8, 24); x, z = np.cos(a) * r * 1.2, np.sin(a) * r * 0.9; y = 24 + 19 * np.sqrt(max(0.05, 1 - (x / 38) ** 2 - (z / 28) ** 2)); q = g.uniform(2.6, 4.4); b.add(cut(limb((x, y - 2, z), (x * 1.05, y + q, z), q, q * 0.62), ball((x * 1.05, y + q * 1.5, z), q * 0.55)), '#e8e0d0', 0.6)
    b.carve(egg((0, 18, 29), (12, 2.6, 7)), '#3a0810', 0.8)
    ch = Part('body', 'metal', (0, 16, 0), 900)  # the chain of office
    for i in range(13): a = -0.2 + i / 12 * 3.54; ch.add(turn(ring((np.cos(a) * 34, 21 - 5.5 * np.sin(a), np.sin(a) * 26), 3.2, 1.2, 2 if i % 2 else 1), 0), GOLD, 0.2)
    ch.add(drum_z((0, 10.5, 30), 7, 1.6), GOLD, 0.4); ch.add(drum_z((0, 10.5, 31.5), 4, 1.4), '#e83a4a', 0.2)
    out = [b, ch]
    for s, n in ((-1, 'legsL'), (1, 'legsR')):
        p = Part(n, 'matte', (0, 16, 0), 620)
        for z in (-16, -3, 10): p.add(tube([(s * 26, 18, z * 0.7), (s * 42, 27, z), (s * 54, 2, z * 1.4)], [5.5, 5, 1.6], 5), d, 1)
        out.append(p)
    out.append(claw('clawL', -1, c, CREAM, (-31, 21, 13), 1.35, tris=800)); out.append(claw('clawR', 1, c, CREAM, (32, 23, 12), 2.5, tris=1300))
    h = Part('hat', 'matte', (0, 42, -4), 700); h.add(drum((0, 44, -6), 17, 1.8, 1), '#1c1a28'); h.add(drum((0, 55, -7), 10.5, 11, 1.6, 12.5), '#1c1a28', 0.6); h.add(ring((0, 47.5, -6.5), 10.8, 1.9), '#c8283a', 0.3)
    return out + [h] + stalks('stalk', c, 48, 20, 10, 7.4, (0, 36, 16), lid=c, shut=0.44, cross=24)

@model
def bellows():
    b = puffbody('body', '#e87a3a', '#ffe8c0', '#fff4d8', 34, 34, 60, tris=3000)
    for (x, y, z, r, c) in ((-18, 55, 8, 8, '#4a90c8'), (20, 48, 12, 7, '#c8485a'), (6, 64, -8, 8, '#5aa85a')): b.paint(lambda p, x=x, y=y, z=z, r=r: np.maximum(np.maximum(np.abs(p[:, 0] - x), np.abs(p[:, 1] - y)), np.abs(p[:, 2] - z)) - r, c, 0.5)
    p = Part('pipes', 'metal', (0, 60, -12), 1100)
    for x, h, z in ((-12, 92, -20), (0, 102, -22), (12, 88, -20)): p.add(tube([(x * 0.6, 60, -14), (x, 76, -20), (x * 1.3, h, z)], [4.6, 3.8, 4.4]), GOLD, 0.6); p.add(cut(limb((x * 1.3, h - 1, z), (x * 1.36, h + 7, z), 4.4, 7.6), limb((x * 1.3, h + 4, z), (x * 1.4, h + 14, z), 3, 7.4)), BRASS, 0.5)
    return [b, p, fin('body/finL', -1, (-31, 30, 0), 15, '#c84a1c', '#ffb05a'), fin('body/finR', 1, (31, 30, 0), 15, '#c84a1c', '#ffb05a'), eyes('body/eyes', (0, 49, 24), 9.5, 12.5, (0, 0.5, 1), lid='#c8581c', shut=0.36, cross=18)]

@model
def gulper():
    c, d = '#3a3aa0', '#17154a'; b = Part('body', 'gloss', (0, 26, 0), 2200); b.add(tube([(0, 34, 16), (0, 33, -4), (0, 24, -28), (0, 16, -50)], [25, 27, 15, 4], 9), grad(d, c, 54, 14)); b.carve(egg((0, 24, 34), (23, 15, 30)), '#7a1450', 2)
    for i in range(12): a = i * 2.4; b.paint(ball((np.cos(a) * 20, 40 + (i % 4) * 5, -6 - i * 2.6), 2.4), '#5ae8ff', 0.6)
    b.add(meet(tube([(0, 56, 2), (0, 66, -14), (0, 58, -30)], [8, 7, 2]), lambda p: np.abs(p[:, 0]) - 2 - 0.5 * np.sin(p[:, 2])), '#7a4ae0', 1.6)
    j = Part('jaw', 'gloss', (0, 18, -2), 1200); j.add(cut(egg((0, 16, 16), (27, 13, 29)), egg((0, 24, 19), (23, 14, 26))), grad('#5a50d0', c, 4, 18), 1); j.add(egg((0, 11, 22), (11, 4, 16)), '#ff5a90', 1)
    up, lo = Part('body', 'matte', (0, 26, 0), 520), Part('jaw', 'matte', (0, 18, -2), 520)
    for i in range(11): a = np.radians(-72 + i * 14.4); x, z = np.sin(a) * 23, 14 + np.cos(a) * 24; up.add(limb((x, 35, z - 1), (x * 1.02, 24 - (i % 2) * 3, z + 2), 2.4, 0.3), '#fffbe8', 0.2); lo.add(limb((x * 1.02, 16, z), (x * 1.04, 27 + (i % 2) * 3, z + 1), 2.4, 0.3), '#fffbe8', 0.2)
    l = Part('lure', 'gloss', (0, 58, 10), 320); l.add(tube([(0, 56, 10), (0, 76, 14), (0, 82, 32), (0, 70, 44)], [2.4, 1.9, 1.5, 1.2]), c); gl = Part('lure', 'glow', (0, 58, 10), 200); gl.add(ball((0, 66, 45), 6), '#7affe0')
    t = Part('tail', 'gloss', (0, 17, -48), 420); t.add(meet(tube([(0, 17, -46), (0, 26, -62), (0, 38, -74)], [7, 8, 1.6]), lambda p: np.abs(p[:, 0]) - 2), '#7a4ae0'); t.add(meet(tube([(0, 15, -48), (0, 8, -62), (0, 5, -72)], [6, 6, 1.4]), lambda p: np.abs(p[:, 0]) - 2), '#7a4ae0', 1)
    return [b, up, j, lo, l, gl, t, fin('finL', -1, (-24, 26, -2), 15, '#7a4ae0', '#b88aff'), fin('finR', 1, (24, 26, -2), 15, '#7a4ae0', '#b88aff'), eyes('body/eyes', (0, 53, 24), 7.6, 15, (0, 0.5, 1), lid=d, shut=0.42, cross=22, iris='#ffe04a')]

@model
def tallone():
    """The Tall One: the same shape as all the grey ones, drawn out too far, with a lamp where a face should be"""
    c = '#6a6a7a'; b = Part('body', 'matte', (0, 6, 0), 1500); b.add(tube([(0, 14, 0), (0, 34, 0), (0, 62, 0), (0, 84, 2)], [21, 24, 14, 9.5], 8), speck(grad('#4a4a58', c, 4, 80), 0.1, 0.3), 1); b.paint(egg((0, 32, 18), (16, 26, 13)), '#92929e', 2); b.add(limb((0, 8, -14), (0, 3, -36), 9, 1), '#4a4a58', 4)
    for i in range(16): a = i / 16 * 6.283; b.add(tube([(np.cos(a) * 19, 12, np.sin(a) * 18), (np.cos(a) * 24, 4, np.sin(a) * 23), (np.cos(a + 0.2) * 30, 0.5, np.sin(a + 0.2) * 28)], [5, 4, 1]), '#3a3a48', 2)
    h = Part('head', 'matte', (0, 84, 2), 1000); h.add(egg((0, 94, 3), (15, 14, 15)), c); h.carve(egg((0, 94, 17), (9, 10, 7)), '#1a1820', 1.2)
    f = Part('head', 'glow', (0, 84, 2), 240); f.add(egg((0, 94, 12), (6.2, 7.2, 3.4)), '#d8e8ff')
    cr = Part('head', 'metal', (0, 84, 2), 800); [cr.add(limb((np.cos(i / 9 * 6.283) * 11.5, 104, 3 + np.sin(i / 9 * 6.283) * 11.5), (np.cos(i / 9 * 6.283) * 15, 116 + (i % 2) * 7, 3 + np.sin(i / 9 * 6.283) * 15), 2, 0.4), '#8a8a9a', 0.3) for i in range(9)]; cr.add(ring((0, 104, 3), 11.8, 1.9), '#8a8a9a', 0.5)
    out = [b, h, f, cr]
    for s, n in ((-1, 'flipL'), (1, 'flipR')): q = Part(n, 'matte', (s * 13, 66, 0), 460); q.add(meet(tube([(s * 12, 68, 0), (s * 27, 48, 4), (s * 32, 26, 8), (s * 31, 12, 11)], [6, 8, 6.4, 1.4], 7), lambda p, s=s: np.abs((p[:, 0] * s - 24) * 0.8 + (p[:, 1] - 46) * 0.42) - 3.2), '#5a5a6a'); out.append(q)
    return out

# ------------------------------------------------------------------ the maps
@model
def plate():
    """a build stone: a worn round dais, carved with a shell"""
    b = Part('base', 'matte', tris=1500, voxel=0.5); top = 6.5
    ribs = lambda p: 1.0 * np.clip(1 - np.abs(((np.arctan2(p[:, 0], p[:, 2] + 13) / 0.30 + 0.5) % 1) - 0.5) * 7, 0, 1) * (np.hypot(p[:, 0], p[:, 2] + 13) < 24) * (np.hypot(p[:, 0], p[:, 2] + 13) > 5) * (np.abs(np.arctan2(p[:, 0], p[:, 2] + 13)) < 0.98)
    b.add(drum((0, 1, 0), 30, 3, 1.4), speck('#8a8490', 0.2, 0.3)); b.add(bump(drum((0, 3.5, 0), 25.5, 3.2, 1.2), ribs), speck('#b4aeb6', 0.12, 0.35), 0.6); b.carve(ring((0, top + 0.3, 0), 21.5, 1.0), '#6a6478', 0.4)
    for i in range(12): a = i / 12 * 6.283 + 0.13; b.carve(limb((np.cos(a) * 26, 4, np.sin(a) * 26), (np.cos(a) * 32, 4.5, np.sin(a) * 32), 0.8, 0.9), '#5a5468', 0.3)
    return [b]
@model
def nest():
    g = np.random.default_rng(3); out = []
    for k, c in enumerate(('#c89048', '#8a5c2a', '#e8bc70')):
        p = Part('base', 'matte', tris=1500, voxel=0.7)
        if k == 1: p.add(cut(egg((0, 4, 0), (44, 14, 42)), egg((0, 17, 0), (33, 12, 31)), half((0, -1, 0), 0) if False else half((0, 1, 0), 0)), c)
        for i in range(34):
            a = g.uniform(0, 6.283); w = g.uniform(0.5, 1.0); R = 39 + g.uniform(-4, 4); y = 9 + g.uniform(-5, 7); q = [(np.cos(a + t * w) * (R + 2 * np.sin(t * 9 + i)), y + 2.2 * np.sin(t * 7 + i), np.sin(a + t * w) * (R + 2 * np.sin(t * 9 + i))) for t in (-0.5, 0, 0.5)]; p.add(tube(q, [1.0, 1.7, 0.9], 5), speck(c, 0.15, 0.2), 0.3)
        out.append(p)
    return out
@model
def egglet(): p = Part('body', 'gloss', tris=420); p.add(egg((0, 8, 0), (6.8, 8.6, 6.8)), '#fff4e2'); [p.paint(ball((np.cos(i * 2.4) * 6, 4 + i * 1.1, np.sin(i * 2.4) * 6), 1.2 + (i % 3) * 0.3), '#8ac0d8', 0.3) for i in range(9)]; return [p]
@model
def gull():
    b = Part('body', 'matte', (0, 0, 0), 420); b.add(tube([(0, 0, 11), (0, 0, 0), (0, 0.6, -12)], [3.2, 4.4, 1.6]), '#ffffff'); b.add(ball((0, 2, 11), 3.5), '#ffffff', 1.4); b.add(limb((0, 1.6, 14), (0, 1, 18.6), 1.3, 0.4), '#ffb02a', 0.3); out = [b]
    for s, n in ((-1, 'wingL'), (1, 'wingR')): w = Part(n, 'matte', (s * 3, 1.5, 2), 320); w.add(meet(tube([(s * 2, 1.5, 2), (s * 15, 4, 4), (s * 32, 1.5, -5)], [5, 4.6, 0.8]), lambda p, s=s: np.abs(p[:, 1] - 1.5 - 2.4 * np.sin(np.clip(np.abs(p[:, 0]) / 30, 0, 1) * 3.0)) - 1.0), lambda p: hexc('#e8eef4') + (hexc('#3a4452') - hexc('#e8eef4')) * np.clip((np.abs(p[:, 0]) - 22) / 5, 0, 1)[:, None]); out.append(w)
    return out

@variants('reefA', 'reefB', 'reefC')
def reef(v):
    """living coral for the Coral Steps: a fan, a brain, and a stand of tubes, each on its rock"""
    g = np.random.default_rng(90 + v); r = Part('base', tris=700); rocks(r, 15, 6, 100 + v, (8, 13), '#a07a88', 2); r.add(egg((0, 2, 0), (17, 7, 16)), '#a07a88', 3); c = Part('sway' if v == 0 else 'base', 'matte', (0, 4, 0), 2000, 0.6)
    if v == 0:
        def go(a, d, L, w, n):
            e = a + V(np.sin(d), np.cos(d), 0.05) * L; c.add(limb(a, e, w, w * 0.78), grad('#c81a6a', '#ff9a5a', 8, 66), 0.8)
            if n: [go(e, d + t + g.uniform(-0.1, 0.1), L * 0.86, w * 0.78, n - 1) for t in (-0.42, 0.42)]
        for d in (-0.6, 0, 0.6): go(V(d * 5, 5, 0), d, 13, 3.0, 4)
    elif v == 1:
        for x, y, z, q, h in ((0, 9, 0, 17, '#f0b83a'), (19, 6, 8, 10, '#f07a5a'), (-17, 6, 9, 11, '#8a5ac8')): c.add(bump(egg((x, y, z), (q, q * 0.8, q)), lambda p, q=q: 0.9 * np.sin(p[:, 0] * 0.9 + 2.2 * np.sin(p[:, 2] * 0.45 + p[:, 1] * 0.3)) * 1.0), h, 0.6)
    else:
        for i in range(9): a = i * 2.4; rr = 3 + i * 1.5; h = 40 - i * 2.8 + g.uniform(-4, 4); q = V(np.cos(a) * rr, 3, np.sin(a) * rr); e = q * 1.35 + V(0, h, 0); c.add(cut(tube([q, (q + e) / 2, e], [3.6, 4.2, 5.4]), ball(e + V(0, 3.6, 0), 4.4)), grad('#2a6ac8' if i % 2 else '#7a3ac8', '#8af0ff' if i % 2 else '#ffaaf0', 6, 40), 0.7)
    return [r, c]
@model
def starfish(): p = Part('base', tris=420); f = tube([(0, 2, 0), (0, 2.4, 8), (0, 1.2, 16)], [5, 3.6, 1.2]); p.add(bump(around(5, f), lambda q: 0.3 * np.sin(q[:, 0] * 2) * np.sin(q[:, 2] * 2)), '#ff8a3a', 1); return [p]
@model
def conch():
    p = Part('base', 'gloss', tris=800); pts, rs = [], []
    for i in range(22): a = i * 0.55; r = 9 * 0.88 ** i; pts.append((-6 + i * 1.15, 7 + np.sin(a) * r * 0.5, np.cos(a) * r * 0.5)); rs.append(r * 0.8 + 0.4)
    p.add(tube(pts, rs, 3), lambda q: np.where((np.sin(q[:, 0] * 1.4 + q[:, 1] * 0.5) > 0.3)[:, None], hexc('#ff9a7a'), hexc('#ffe8d0')), 0.8); return [p]
@model
def castle():
    """someone's sandcastle, still standing"""
    c = speck('#e8c888', 0.08, 0.5); p = Part('base', tris=1500, voxel=0.6); p.add(drum((0, 3, 0), 27, 4, 2), c); p.add(box((0, 11, 0), (15, 7, 13), 1.4), c, 1)
    for x, z, h in ((-15, -12, 26), (15, -12, 26), (-15, 12, 22), (15, 12, 22), (0, -2, 36)): p.add(cut(drum((x, h / 2, z), 6.6, h / 2, 1, 6), *[box((x, h, z), (1.3, 2.4, 9), 0.2), box((x, h, z), (9, 2.4, 1.3), 0.2)]), c, 1)
    p.carve(egg((0, 4, 14), (4, 8, 5)), '#a88448', 0.6); f = Part('sway', 'gloss', (0, 36, -2), 200); f.add(limb((0, 34, -2), (0, 54, -2), 0.7, 0.6), WOOD); f.add(meet(egg((6, 49, -2), (7, 4.4, 2)), lambda q: np.abs(q[:, 2] + 2) - 0.6), '#e8483a', 0.2); return [p, f]
@model
def ribs():
    """the bones of something that came ashore long ago"""
    p = Part('base', 'matte', tris=2400, voxel=0.8); c = speck(grad('#a89a78', '#f4ecd4', 0, 40), 0.1, 0.4); p.add(tube([(0, 5, 70), (0, 9, 30), (0, 10, -20), (0, 4, -75)], [6, 6.5, 5.5, 2.5]), c)
    for i in range(7):
        z = 48 - i * 17; h = 44 - abs(i - 2) * 6
        for s in (-1, 1): p.add(tube([(s * 3, 9, z), (s * 26, 16, z - 2), (s * 31, h * 0.8, z - 5), (s * 17, h * 1.12, z - 9)], [4, 3.7, 3, 1.2]), c, 1.5)
    p.add(egg((0, 12, 88), (15, 12, 24)), c, 4); [p.carve(ball((s * 10, 17, 86), 5), '#4a4030', 1) for s in (-1, 1)]; return [p]
@model
def watcher():
    """a statue on the Last Nest: a penguin with its face worn away, or never carved"""
    c = speck(grad('#4a4a58', '#8a8a98', 0, 70), 0.14, 0.3); p = Part('base', tris=1600); p.add(box((0, 6, 0), (18, 7, 18), 1.6), speck('#5a5a68', 0.15, 0.3)); p.add(egg((0, 32, 0), (14, 19, 13)), c, 1); p.add(egg((0, 55, 1), (11.5, 11.5, 11.5)), c, 2)
    for s in (-1, 1): p.add(egg((s * 13, 31, 1), (3.6, 13, 6)), c, 1)
    p.carve(egg((0, 56, 13), (7, 8, 4)), '#2a2a34', 1.5); p.carve(limb((-14, 44, 12), (6, 24, 16), 1.0, 0.7), '#2a2a34', 0.4); return [p]
@model
def lantern():
    p = Part('base', 'metal', tris=700); p.add(drum((0, 2, 0), 7, 2, 1, 5), '#3a3648'); p.add(tube([(0, 2, 0), (0, 40, 0), (3, 52, 0), (11, 55, 0)], [2.4, 1.9, 1.7, 1.4]), '#3a3648', 1); p.add(ring((11, 50, 0), 2, 0.7, 2), BRASS, 0.3)
    for y, r in ((47, 5.4), (35, 5)): p.add(drum((11, y, 0), r, 1.4, 0.6, r * 0.7), BRASS, 0.3)
    for i in range(4): a = i * 1.571 + 0.785; p.add(limb((11 + np.cos(a) * 4.2, 35, np.sin(a) * 4.2), (11 + np.cos(a) * 4.2, 47, np.sin(a) * 4.2), 0.6, 0.6), BRASS, 0.2)
    g = Part('base', 'glow', tris=160); g.add(egg((11, 41, 0), (3.6, 5, 3.6)), '#ffc860'); return [p, g]
@model
def pool():
    """a tide pool's rim of stones; the water is drawn by the map"""
    return [rocks(Part('base', tris=1500), 34, 15, 8, (7, 11), '#a88a94', 0)]
@model
def crown():
    """what an elite wears"""
    p = Part('base', 'metal', tris=520); p.add(ring((0, 2, 0), 8, 1.8), GOLD); [p.add(limb((np.cos(i * 1.2566) * 8, 2, np.sin(i * 1.2566) * 8), (np.cos(i * 1.2566) * 10.5, 11.5, np.sin(i * 1.2566) * 10.5), 2, 0.5), GOLD, 0.6) for i in range(5)]
    g = Part('base', 'glow', tris=200); [g.add(ball((np.cos(i * 1.2566) * 10.6, 12.4, np.sin(i * 1.2566) * 10.6), 1.7), '#ff5a6a') for i in range(5)]; return [p, g]

# ---- the people of the Nestward Coast, seen close: finer, dressed, and with a lower beak that talks
def knit(R, y, r, n=30): return bump(ring((0, y, 0.5), R, r), lambda p: 0.42 * np.abs(np.sin(np.arctan2(p[:, 2], p[:, 0]) * n / 2 + (p[:, 1] - y) * 1.1)) + 0.1 * np.sin(p[:, 1] * 5))
def bloom(part, c, n, col, r=3.0, mid='#ffd24a'):
    """a five-petalled flower facing along n"""
    n = V(*n); n = n / np.linalg.norm(n); u = np.cross(n, V(0.1, 1, 0.05)); u = u / np.linalg.norm(u); w = np.cross(n, u); c = V(*c)
    for i in range(5): a = i * 1.2566; q = c + (u * np.cos(a) + w * np.sin(a)) * r * 0.78; part.add(ball(q, r * 0.56), col, 0.25)
    part.add(ball(c + n * r * 0.34, r * 0.46), mid, 0.15)
def person(back, belly, beak, wide=1.0, tall=1.0, cheeks='#ff9aa0', eye=(0, 0.25, 1), brow=None, lid=None, shut=0.0, crest=True, fine=2.0):
    hy = 35 * tall; W = wide; down = speck(grad(back, back, 0, 1), 0.07, 0.9); feather = lambda p: 0.16 * noise(1.1)(p) + 0.1 * np.sin(p[:, 1] * 1.9 + np.sin(p[:, 0] * 0.8) * 2)
    b = Part('body', 'matte', (0, 4, 0), 4200); b.add(bump(egg((0, 16 * tall, 0), (13.4 * W, 15.8 * tall, 12.4 * W)), feather), down); b.add(bump(egg((0, 11 * tall, 1.5), (14 * W, 10.5 * tall, 12.6 * W)), feather), down, 5)
    b.paint(egg((0, 14.5 * tall, 10 * W), (10.4 * W, 14 * tall, 9.4 * W)), belly, 0.9); b.add(limb((0, 5, -10 * W), (0, 2.6, -18 * W), 4.6, 1.0), back, 2.4)
    h = Part('head', 'matte', (0, hy - 8, 0), 4200); h.add(bump(egg((0, hy, 1), (12.2, 11.2, 11.6)), feather), down); h.add(egg((0, hy - 8, 0.5), (9.6 * W, 6, 9 * W)), down, 5)
    for s in (-1, 1): h.paint(ball((s * 4.9, hy + 0.8, 10), 6.6), belly, 0.7); h.paint(ball((s * 8.6, hy - 4.2, 9), 2.6), cheeks, 1.1)
    if crest:
        for x, y, z in ((0, 17, 3), (-2.6, 14.6, 1), (2.6, 15.2, 0)): h.add(tube([(x * 0.4, hy + 9.4, 1), (x, hy + y - 2, -1.5), (x * 1.3, hy + y, z)], [2.0, 1.5, 0.5]), back, 1.2)
    k = Part('head', 'gloss', (0, hy - 8, 0), 1100); k.add(meet(limb((0, hy - 1.2, 9.5), (0, hy - 2.7, 19.5), 4.3, 0.9), half((0, -1, 0), -(hy - 3.0))), beak, 0.4)
    j = Part('head/jaw', 'gloss', (0, hy - 3.4, 9), 700); j.add(meet(limb((0, hy - 2.0, 9), (0, hy - 3.0, 17), 3.8, 0.9), half((0, 1, 0), hy - 3.3)), beak, 0.3); j.paint(half((0, -1, 0), -(hy - 3.9)), '#8a2a3a', 0.3)
    out = [b, h, k, j, eyes('head/eyes', (0, hy + 2.6, 9.9), 3.9, 5.0, eye, pupil=0.62, iris='#7a4a2a', fine=fine, lid=lid, shut=shut, cross=6)]
    if brow:
        for s in (-1, 1): h.add(tube([(s * 2.2, hy + 7.6, 11.2), (s * 5.4, hy + 9.0, 10.6), (s * 9.6, hy + 7.2, 8.6)], [1.5, 1.7, 0.7]), brow, 0.5)
    for s, n in ((-1, 'flipL'), (1, 'flipR')):
        X = 11.6 * W; q = Part(n, 'matte', (s * X, 25 * tall, 0), 1100); q.add(bump(meet(tube([(s * X, 25 * tall, 0), (s * (X + 6), 16 * tall, 1), (s * (X + 7.4), 7 * tall, 3)], [4.8, 5.4, 2.0]), lambda p, s=s, X=X: np.abs((np.abs(p[:, 0]) - X - 3.4) * 0.9 + (p[:, 1] - 16 * tall) * 0.40 / tall) - 1.9), feather), down)
        q.paint(lambda p, s=s: (np.abs(p[:, 0]) - (X + 3.6) + (p[:, 1] - 16 * tall) * 0.45) , belly, 0.5); out.append(q)
    for s, n in ((-1, 'footL'), (1, 'footR')):
        q = Part(n, 'gloss', (s * 6 * W, 4, 0), 900); [q.add(limb((s * 6 * W, 2.4, -1), (s * 6 * W + t * 4.2, 1.5, 11 - abs(t)), 2.8, 1.8), beak, 2.2) for t in (-1, 0, 1)]; [q.add(ball((s * 6 * W + t * 4.4, 1.4, 12.4 - abs(t)), 1.0), '#6a3a20', 0.4) for t in (-1, 0, 1)]; out.append(q)
    return out, hy
def over(W, tall, out, thick=0.55):
    """cloth lying on a person's front: a skin this far off the body"""
    a, b = egg((0, 16 * tall, 0), (13.4 * W, 15.8 * tall, 12.4 * W)), egg((0, 11 * tall, 1.5), (14 * W, 10.5 * tall, 12.6 * W))
    def f(p): d, e = a(p), b(p); h = np.clip(0.5 + 0.5 * (d - e) / 5, 0, 1); return np.abs(d + (e - d) * h - 5 * h * (1 - h) - out) - thick
    return f
def lite(parts, k):
    for p in parts:
        if not hasattr(p, 'raw'): p.tris = int(p.tris * k)
    return parts
def scarfed(hy, R, col, stripe, side=1, end=15, z=9.6):
    f = lambda p: np.where((np.sin(np.arctan2(p[:, 2], p[:, 0]) * 6) > 0.62)[:, None], hexc(stripe), hexc(col)); w = Part('body', 'matte', (0, 4, 0), 3000); w.add(knit(R, hy - 9.6, 3.6), f); w.add(knit(R * 0.95, hy - 12.8, 2.9, 26), f, 0.5)
    y = hy - 12; g = lambda p: np.where((np.abs((p[:, 1] - y + end * 0.62)) < 1.3)[:, None] | (np.abs((p[:, 1] - y + end * 0.86)) < 1.0)[:, None], hexc(stripe), hexc(col)); t = Part('scarf', 'matte', (side * 4.5, y, z + 2), 1700)
    t.add(bump(box((side * 5.4, y - end / 2, z + 3.6), (3.6, end / 2, 0.9), 0.9), lambda p: 0.3 * np.abs(np.sin(p[:, 0] * 2.2)) * np.abs(np.sin(p[:, 1] * 1.6))), g); t.add(ball((side * 4.6, y + 1, z + 2.6), 3.5), col, 1)
    for i in range(6): x = side * 5.4 - 3.1 + i * 1.24; t.add(limb((x, y - end + 0.4, z + 3.6), (x + 0.2, y - end - 2.4, z + 3.8), 0.55, 0.4), stripe, 0.2)
    return [w, t]
@model
def pip():
    """a builder of wings: counts everything, mends everything, has a pencil somewhere"""
    out, hy = person('#33507f', '#fff6e2', '#f28a34', 1.0, 1.0, brow='#e8eef8'); out += scarfed(hy, 11.2, '#d8483a', '#fff0dc', 1, 13, 12.4)
    s = Part('head', 'metal', (0, hy - 8, 0), 1500); [s.add(turn(ring((x * 5.1, hy + 2.4, 13.4), 4.7, 0.62, 2), y=x * 14, about=(x * 5.1, hy + 2.4, 13.4)), GOLD, 0.1) for x in (-1, 1)]; s.add(tube([(-1, hy + 3, 14.6), (0, hy + 3.8, 14.8), (1, hy + 3, 14.6)], [0.5, 0.5, 0.5]), GOLD, 0.2); [s.add(limb((x * 9.4, hy + 3.2, 11.6), (x * 12, hy + 3.4, 2), 0.45, 0.45), GOLD, 0.2) for x in (-1, 1)]; out.append(s)
    a = Part('body', 'matte', (0, 4, 0), 2600); a.add(meet(over(1, 1, 1.0, 0.7), half((0, 0, -1), -3.5), box((0, 11, 12), (9.5, 9.5, 12), 2)), speck('#a86a3a', 0.12, 0.7)); a.paint(lambda p: np.abs(box((0, 11, 12), (8.6, 8.6, 40), 2)(p)) - 0.22, '#f0d0a0', 0.15)
    a.add(meet(over(1, 1, 2.0, 0.7), half((0, 0, -1), -6), box((0, 8.6, 14), (5.6, 3.8, 10), 1)), speck('#8a5228', 0.12, 0.7), 0.3); out.append(a)
    t = Part('body', 'matte', (0, 4, 0), 700); t.add(limb((-2.6, 8, 16.6), (-3.4, 16.5, 16.8), 0.9, 0.9), '#f0b83a', 0.1); t.add(limb((-3.4, 16.5, 16.8), (-3.6, 18.6, 17), 0.9, 0.15), '#e8d0a8', 0.1); t.add(box((2.4, 12.4, 16.8), (0.5, 4.0, 0.5), 0.3), '#c8ccd8', 0.1); t.add(box((2.4, 16.6, 16.9), (1.7, 0.9, 0.6), 0.3), '#c8ccd8', 0.2); out.append(t); return out
@model
def bramble():
    """she has lost some of the words and none of the warmth"""
    out, hy = person('#4a5f92', '#fff8ea', '#f59a48', 1.05, 0.96, cheeks='#ff86a0', lid='#4a5f92', shut=0.12); sh = Part('body', 'matte', (0, 4, 0), 7600, 0.36)
    cone = lambda p: np.abs(np.hypot(p[:, 0] / 1.08, p[:, 2]) - np.interp(p[:, 1], [11, 14, 20, 26, 30], [18.6, 18.0, 16.0, 12.0, 9.0]) - 0.35 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 14)) * 0.8 - 0.8
    hem = lambda p: 13.4 + 1.5 * np.cos(np.arctan2(p[:, 2], p[:, 0]) * 14); sh.add(bump(meet(cone, lambda p: hem(p) - p[:, 1], lambda p: p[:, 1] - 28.4), lambda p: 0.26 * np.sin(p[:, 1] * 2.4) * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 28)), lambda p: np.where((np.abs(p[:, 1] - hem(p) - 1.2) < 0.7)[:, None] | (np.abs(p[:, 1] - 20.5) < 0.6)[:, None], hexc('#f0e4ff'), hexc('#9a78d0')), 0.4); sh.add(knit(9.6, 27.6, 2.2, 26), '#f0e4ff', 0.6)
    pearls = Part('body', 'gloss', (0, 4, 0), 2200)
    for i in range(14): a = (i + 0.5) / 14 * 6.2832; r = 18.2; pearls.add(ball((np.cos(a) * r * 1.08, 11.4, np.sin(a) * r), 1.2), '#fdf4ff', 0.1)
    pin = Part('body', 'matte', (0, 4, 0), 900); bloom(pin, (5.5, 23.4, 14.2), (0.3, 0.35, 1), '#ff8ab0', 3.4); cr = Part('head', 'matte', (0, hy - 8, 0), 6500); cr.add(turn(bump(ring((0, hy + 8.2, 0), 8.9, 1.3), lambda p: 0.4 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 11 + p[:, 1] * 2)), x=-6, about=(0, hy + 8, 0)), '#4f9a4a')
    cs = ['#ff8ab4', '#fff4c0', '#ffffff', '#ff6f8e', '#b4d8ff', '#ffb870', '#d8a8ff']
    for i in range(11): a = i / 11 * 6.2832 + 0.3; bloom(cr, (np.cos(a) * 9.8, hy + 8.7 + (i % 2) * 0.9 - np.sin(a) * 0.9, np.sin(a) * 9.8), (np.cos(a), 0.55, np.sin(a)), cs[i % 7], 2.9 + (i % 3) * 0.3, '#ffcf3a')
    for i in range(11): a = i / 11 * 6.2832 + 0.58; cr.add(egg((np.cos(a) * 10.6, hy + 7.4, np.sin(a) * 10.6), (1.5, 0.7, 1.5)), '#6ab858', 0.3)
    return out + [sh, pearls, pin, cr]
@model
def fennimore():
    """the fish restaurant. It is not what you think; he has said so many times"""
    out, hy = person('#2f4468', '#fff4e0', '#e8842e', 1.14, 1.02, brow='#1c2a44', lid='#2f4468', shut=0.34, crest=False); a = Part('body', 'matte', (0, 4, 0), 3000)
    a.add(meet(over(1.14, 1.02, 1.0, 0.7), half((0, 0, -1), -4), box((0, 11.5, 12), (11, 11, 14), 2)), '#fffaf2'); a.paint(lambda p: np.abs(np.mod(p[:, 0] + 1.6, 3.2) - 1.6) - 0.32, '#c8d8f0', 0.2); a.paint(egg((-5, 9, 17), (2.4, 1.6, 9)), '#e08a5a', 0.5); a.add(knit(11.6, hy - 10.4, 2.6, 8), '#3f9ee0', 0.4); a.add(meet(limb((0, hy - 11, 12), (0, hy - 19, 15), 5, 0.8), lambda p: np.abs(p[:, 2] - 13.4 + (p[:, 1] - hy + 12) * 0.25) - 1.0), '#3f9ee0', 0.8)
    c = Part('head', 'matte', (0, hy - 8, 0), 3200); c.add(drum((0, hy + 13, 0), 8.6, 4.6, 0.8, 9.2), '#ffffff'); c.add(bump(ring((0, hy + 18.6, 0), 7.4, 5.0), lambda p: 0.9 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 7)), '#ffffff', 1.4); c.add(egg((0, hy + 21, 0), (9, 5.6, 9)), '#fbf8f4', 2); m = Part('head', 'matte', (0, hy - 8, 0), 900)
    for s in (-1, 1): m.add(tube([(s * 0.8, hy - 5.4, 13.6), (s * 5, hy - 6.6, 12.8), (s * 9.4, hy - 4.4, 10.6), (s * 11.2, hy - 1.6, 10.4)], [1.8, 1.9, 1.2, 0.5]), '#1c2a44', 0.5)
    return out + [a, c, m]
@model
def you():
    out, hy = person('#2f63a8', '#fff8e8', '#ff8a3a', 0.95, 0.98); return out + scarfed(hy, 10.7, '#18b8a0', '#c8fff0', -1, 13)
@model
def pilot():
    """you, dressed for falling: goggles pushed up"""
    out, hy = person('#2f63a8', '#fff8e8', '#ff8a3a', 0.95, 0.98, fine=1.2); w = Part('body', 'matte', (0, 4, 0), 1600); w.add(knit(10.6, hy - 9.6, 3.6), '#e0483a'); g = Part('head', 'matte', (0, hy - 8, 0), 800); g.add(turn(ring((0, hy + 6.4, 0.5), 11.4, 1.0, 1, 1.0), x=-10, about=(0, hy + 6, 0)), '#6a4228'); m = Part('head', 'metal', (0, hy - 8, 0), 900); l = Part('head', 'gloss', (0, hy - 8, 0), 300)
    for x in (-1, 1): c = (x * 5.0, hy + 8.6, 9.8); m.add(turn(ring(c, 4.2, 1.1, 2), x=-38, y=x * 14, about=c), GOLD, 0.2); l.add(turn(egg(c, (3.9, 3.9, 0.9)), x=-38, y=x * 14, about=c), '#8ae0f4', 0.2)
    return lite(out + [w, g, m, l], 0.45)
def colonist(back, scarf, stripe, wide, tall, side):
    out, hy = person(back, '#fff8ea', '#f59a48', wide, tall, crest=False, fine=1.2); return lite(out + scarfed(hy, 11.2 * wide, scarf, stripe, side, 12, 9.6 * wide), 0.42)
@model
def nestA(): return colonist('#4a6a9c', '#e8604a', '#fff0dc', 1.0, 1.0, 1)
@model
def nestB(): return colonist('#3e5682', '#f0b83a', '#fff8e0', 1.08, 0.94, -1)
@model
def nestC(): return colonist('#5876a8', '#58b878', '#eafff0', 0.94, 1.05, 1)

# ------------------------------------------------------------------ build
def one(n):
    t = time.time(); tri, size = write(os.path.join(OUT, n + '.glb'), M[n]()); return n, tri, size, time.time() - t
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); want = [n for n in M if len(sys.argv) < 2 or any(n.startswith(a) for a in sys.argv[1:])]; total = 0
    with Pool(int(os.environ.get('JOBS', 3))) as pool:
        for n, tri, size, dt in pool.imap_unordered(one, want): total += size; print(f'{n:12} {tri:6} triangles {size // 1024:4} KB  {dt:.0f} s', flush=True)
    print('total', total // 1024, 'KB')
