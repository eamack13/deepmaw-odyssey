"""The Rush's people, toys and hats, sculpted like the Nest's (sculpt.py): chunky fairground versions of everyone, so you can
tell who is who from the far side of a table. Run: python tools/assets/rush_models.py [name…]. They land beside the Nest's."""
import nest_models as N
from nest_models import *
N.M.clear(); M = N.M; model = N.model
BRASS2, LEAD, CANVAS, LEATHER = '#d8a03a', '#4a4e5a', '#7f9480', '#5a3826'

def brim(y, R, t=1.0, curl=0.0):
    """a hat's brim: a flat round plate, turned up at the sides by `curl`"""
    d = drum((0, y, 0), R, t, t * 0.9); return lambda p: d(p - np.stack([p[:, 0] * 0, curl * np.minimum(p[:, 0] ** 2, R * R), p[:, 0] * 0], -1)) * 0.9

def boots(col, sole, x=6.4, s=1.0, h=9):
    out = []
    for k, n in ((-1, 'footL'), (1, 'footR')):
        q = Part(n, 'gloss', (k * x, h, 0), 620); q.add(limb((k * x, h, 0), (k * x, 4, 0), 4.4 * s, 4.6 * s), col); q.add(egg((k * x, 3.4, 2.6), (4.9 * s, 3.4, 7.2 * s)), col, 1.4); q.add(meet(egg((k * x, 2.2, 2.6), (5.5 * s, 3.2, 7.9 * s)), half((0, 1, 0), 1.7)), sole, 0.3); out.append(q)
    return out
def arms(col, hand, cuff, X=10.5, Y=25, L=14, r=4.0, hr=4.0, mat='matte'):
    out = []
    for k, n in ((-1, 'flipL'), (1, 'flipR')):
        q = Part(n, mat, (k * X, Y, 0), 800); q.add(limb((k * X, Y, 0), (k * (X + 5), Y - L * 0.72, 2), r * 1.05, r * 0.92), col); q.add(turn(ring((k * (X + 5), Y - L * 0.72, 2), r * 0.72, 1.1), z=k * 24, about=(k * (X + 5), Y - L * 0.72, 2)), cuff, 0.3)
        q.add(ball((k * (X + 6.2), Y - L, 2.8), hr), hand, 0.5); q.add(limb((k * (X + 5), Y - L + 0.6, 5), (k * (X + 3.4), Y - L + 2, 7), 1.7, 1.3), hand, 0.8); out.append(q)
    return out

@model
def r_you():
    """you: an old diving suit, a brass helmet, and somebody small and blue looking out of it"""
    hy = 38; b = Part('body', 'matte', (0, 8, 0), 2400); wr = lambda p: 0.22 * np.sin(p[:, 1] * 1.25 + 2 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 3))
    b.add(bump(egg((0, 17, 0), (12, 12, 10.4)), wr), speck(CANVAS, 0.1, 0.8)); b.both(bump(limb((6, 12, 0), (6.4, 8, 0), 5.4, 5), wr), speck(CANVAS, 0.1, 0.8), 2)
    b.add(ring((0, 11.6, 0), 10.6, 1.5, 1, 1.5), LEATHER, 0.3); b.paint(lambda p: np.abs(p[:, 0]) - 0.25, '#5c6e5e', 0.2)
    m = Part('body', 'metal', (0, 8, 0), 1500); m.add(box((0, 11.6, 11.4), (2.9, 2.2, 0.9), 0.5), BRASS2, 0.2); m.add(egg((0, 26, 0), (12.6, 5.0, 11.2)), BRASS2); m.add(ring((0, 28.6, 0), 9.4, 1.3), '#b87a28', 0.4)
    for i in range(8): a = i / 8 * 6.2832 + 0.39; m.add(ball((np.cos(a) * 11.4, 27.0, np.sin(a) * 10.2), 1.1), '#f4d080', 0.2)
    h = Part('head', 'metal', (0, 28, 0), 3000); H = egg((0, hy + 3, 0), (13.6, 13.4, 13.2)); port = ball((0, hy + 3, 15), 8.6); h.add(H, grad('#c0842a', '#eab64a', hy - 10, hy + 14)); h.carve(port, '#6a4418', 0.4)
    h.add(ring((0, hy + 3, 11.6), 8.7, 1.7, 2), '#f0c258', 0.3)
    for i in range(6): a = i / 6 * 6.2832; h.add(ball((np.cos(a) * 8.9, hy + 3 + np.sin(a) * 8.9, 13.0), 1.15), '#fbe0a0', 0.2)
    for s in (-1, 1): c = (s * 12.6, hy + 4, 1.5); h.add(ring(c, 4.4, 1.3, 0), '#f0c258', 0.3); h.add(limb((s * 12.4, hy + 4, 1.5), (s * 13.6, hy + 4, 1.5), 4.0, 3.6), '#2a4a58', 0.2); [h.add(limb((s * 14.2, hy + 4 + 4 * np.cos(t), 1.5 + 4 * np.sin(t)), (s * 14.2, hy + 4 - 4 * np.cos(t), 1.5 - 4 * np.sin(t)), 0.55, 0.55), '#f0c258', 0.1) for t in (0.0, 1.571)]
    h.add(limb((0, hy + 15, -1), (0, hy + 18, -1), 2.2, 2.6), '#b87a28', 0.5); h.add(tube([(5, hy + 13, -8), (8, hy + 15, -13), (6, hy + 6, -17), (3, hy - 6, -15)], [1.5, 1.7, 1.8, 1.8]), '#6a4a38', 0.6)
    f = Part('head', 'gloss', (0, 28, 0), 1100); f.add(egg((0, hy + 1.6, 7.6), (6.0, 5.2, 4.4)), grad('#8ae8e0', '#1f8fc0', hy - 4, hy + 2)); f.add(egg((0, hy + 7.0, 6.4), (0.9, 3.0, 2.6)), '#1f6d9a', 0.7); f.both(turn(egg((6.4, hy + 0.8, 7.0), (2.2, 1.5, 0.7)), z=-18, about=(6, hy, 7)), '#1f6d9a', 0.5)
    g = Part('head', 'glass', (0, 28, 0), 260); g.add(meet(egg((0, hy + 3, 5.4), (8.4, 8.4, 8.6)), half((0, 0, -1), -10.6)), '#3a7a90')
    return [b, m, h, f, eyes('head/eyes', (0, hy + 3.2, 11.0), 2.5, 2.9, (0, 0.12, 1), pupil=0.66, iris='#0f4a6a', fine=1.5), g] + arms(speck(CANVAS, 0.1, 0.8), LEATHER, '#c8a050', 11, 24.5, 13, 4.3, 4.3) + boots(LEAD, '#2c2e36', 6.6, 1.1)

def human(skin, hair, coat, trim, legs_, cheeks='#f09a90', lid=None, shut=0.0, cross=6, iris='#4a6a9a', trousers=None, scale_=1.0):
    """a person two and a half heads tall"""
    hy = 40; b = Part('body', 'matte', (0, 8, 0), 2600); wool = speck(coat, 0.08, 1.0); b.add(egg((0, 21, 0), (10.2, 9.4, 8.2)), wool); b.add(drum((0, 13, 0), 11.4, 6.6, 2.4, 8.6), wool, 3); b.carve(meet(box((0, 9, 9), (1.5, 6, 6), 0.8), half((0, 1, 0), 13)), trousers or legs_, 0.6)
    b.both(limb((5.2, 10, 0), (5.2, 6, 0), 4.2, 4.0), trousers or legs_, 0.3); b.paint(lambda p: np.abs(p[:, 1] - 7.6) - 0.7, trim, 0.3); b.add(meet(ring((0, 28, 0), 6.6, 2.2, 1, 1.5), half((0, 0, -1), 5)), trim, 0.6)
    h = Part('head', 'matte', (0, 29, 0), 1900); h.add(egg((0, hy + 1, 0.6), (10.6, 11, 10.2)), skin); h.add(egg((0, hy - 4.6, 3.2), (7.2, 5.4, 6.8)), skin, 3); h.add(limb((0, 27, -0.6), (0, 33, -0.4), 3.6, 3.6), skin, 1); h.add(egg((0, hy - 1.8, 11.2), (1.5, 1.4, 1.6)), skin, 1.0)
    for s in (-1, 1): h.paint(ball((s * 6.2, hy - 3.8, 8.6), 2.3), cheeks, 1.4); h.add(egg((s * 10.4, hy, 0.6), (1.6, 2.7, 1.9)), skin, 0.6)
    j = Part('head/jaw', 'gloss', (0, hy - 5.0, 9), 160); j.add(meet(egg((0, hy - 5.8, 9.3), (2.9, 1.2, 1.7)), half((0, 1, 0), hy - 5.7)), '#a8483e'); e = eyes('head/eyes', (0, hy + 1.4, 9.1), 2.9, 3.7, (0, 0.04, 1), pupil=0.6, iris=iris, lid=lid or skin, shut=shut, cross=cross, fine=1.5)
    return hy, b, h, [j, e]

@model
def r_cass():
    """Cass: an open coat with too many buttons, a red scarf that never hangs straight, and somebody else's trophies"""
    hy, b, h, o = human('#f0c8a8', '#2c2834', '#33405e', '#9fb4ff', '#2a2c38', shut=0.24, cross=9, iris='#5a7ad8', trousers='#3c3e50')
    m = Part('body', 'metal', (0, 8, 0), 420); [m.add(ball((s * 4.0, y, z), 0.95), '#f0c050', 0.1) for s in (-1, 1) for y, z in ((24, 7.4), (20, 8.5), (16, 9.3))]; m.add(box((0, 12.6, 10.4), (2.3, 1.7, 0.8), 0.4), BRASS2, 0.2); b.add(ring((0, 12.6, 0), 9.6, 1.3, 1, 1.4), LEATHER, 0.2)
    c = Part('head', 'gloss', (0, 29, 0), 2600); hc = grad('#15131c', '#4a4660', hy - 8, hy + 12); st = lambda p: 0.28 * np.sin(p[:, 0] * 2.0 + p[:, 1] * 0.7)
    c.add(bump(meet(egg((0, hy + 2.6, -1.4), (12, 11.8, 11.4)), lambda p: (p[:, 2] - 6.0) - np.maximum(p[:, 1] - (hy + 5.2), 0) * 3.0), st), hc); c.add(bump(tube([(-3, hy + 11, 6), (4, hy + 11.6, 9.4), (9.4, hy + 6.6, 9.2), (11.4, hy - 1, 6)], [2.6, 3.6, 3.0, 0.8]), st), hc, 1.4); c.add(bump(tube([(-3, hy + 11, 6), (-7.6, hy + 9.6, 8.4), (-11, hy + 3, 6.4)], [2.4, 3.0, 0.8]), st), hc, 1.2)
    c.add(bump(tube([(0, hy + 4, -10), (3, hy - 6, -12), (7, hy - 14, -12), (13, hy - 18, -11)], [7, 6, 4, 0.8]), st), hc, 2.4); [c.add(bump(tube([(s * 10.4, hy + 5, 5.4), (s * 11.6, hy - 4, 6.6), (s * 10.0, hy - 12, 7.4)], [2.4, 2.3, 0.6]), st), hc, 1.2) for s in (-1, 1)]; c.add(ring((3.6, hy - 7.4, -11.8), 4.2, 1.1), '#b8323e', 0.2)
    br = Part('head', 'matte', (0, 29, 0), 200); br.add(tube([(2.0, hy + 5.4, 10.4), (4.6, hy + 6.5, 9.9), (7.2, hy + 5.6, 8.6)], [0.7, 0.9, 0.4]), '#1c1a24'); br.add(tube([(-2.0, hy + 4.6, 10.6), (-4.6, hy + 5.2, 10.1), (-7.2, hy + 4.4, 8.7)], [0.7, 0.9, 0.4]), '#1c1a24')
    w = Part('body', 'matte', (0, 8, 0), 1300); w.add(knit(6.8, 29.6, 2.9, 24), '#b8323e'); w.add(knit(6.4, 27.0, 2.2, 22), '#a02a36', 0.5); s = Part('scarf', 'matte', (4, 27, -6), 620); s.add(lambda q, f=tube([(4, 27, -6), (8, 23, -11), (11, 23.5, -17), (16, 19, -22)], [3.4, 3.6, 3.8, 4.0]): np.maximum(f(q), np.abs((q - V(8, 23, -12)) @ V(0.75, 0.05, 0.66)) - 1.1), lambda p: np.where((np.sin(p[:, 2] * 1.1) > 0.6)[:, None], hexc('#f0d8b0'), hexc('#b8323e')))
    return [b, m, h, c, br, w, s] + o + arms(speck('#33405e', 0.08, 1.0), '#5a3a2a', '#9fb4ff', 9.4, 25, 13, 3.6, 3.7) + boots('#3a2620', '#1a1412', 5.2, 0.92)

@model
def r_brine():
    """Mother Brine: a poncho knitted from whatever washed up, silver hair in a knot, and a flask that is not for you"""
    hy, b, h, o = human('#c89a78', '#c8c4bc', '#2e4a3c', '#d8a03a', '#3a2c28', cheeks='#d0705a', shut=0.34, cross=4, iris='#4a8a6a', trousers='#3a2c28')
    c = Part('head', 'gloss', (0, 29, 0), 2200); hc = grad('#8a8a90', '#eceae4', hy - 10, hy + 12); st = lambda p: 0.26 * np.sin(p[:, 0] * 2.1 + p[:, 1] * 0.6)
    c.add(bump(meet(egg((0, hy + 2.4, -1.2), (11.9, 11.4, 11.4)), lambda p: (p[:, 2] - 5.4) - np.maximum(p[:, 1] - (hy + 5.6), 0) * 3.0), st), hc); c.add(bump(tube([(4, hy + 11.4, 6), (-3, hy + 11.2, 9.4), (-9, hy + 6.4, 9.0), (-11.2, hy - 2, 6.4)], [2.4, 3.2, 2.6, 0.8]), st), hc, 1.2); c.add(bump(tube([(4, hy + 11, 6), (8.6, hy + 8.6, 8.2), (11, hy + 1, 6.0)], [2.2, 2.6, 0.8]), st), hc, 1.2)
    c.add(bump(ball((-10, hy + 8, -7), 5.4), lambda p: 0.4 * np.sin(p[:, 1] * 1.6 + p[:, 0])), hc, 0.8); c.add(ring((-7.6, hy + 6.4, -5.4), 3.6, 1.0, 0), '#d8603a', 0.2)
    br = Part('head', 'matte', (0, 29, 0), 200); [br.add(tube([(s * 2.0, hy + 5.0, 10.5), (s * 4.7, hy + 5.8, 10.0), (s * 7.4, hy + 4.6, 8.6)], [0.8, 1.0, 0.4]), '#a8a49c') for s in (-1, 1)]
    def band(p): y = p[:, 1]; k = np.floor((y - 11) / 3.4).astype(int) % 6; return np.stack([hexc(q).reshape(3) for q in ('#8a3a34', '#33584a', '#c08a34', '#33584a', '#2c4458', '#41705a')])[k]
    w = Part("body", "matte", (0, 8, 0), 5200); w.add(bump(drum((0, 20.6, 0), 14.4, 9.0, 3, 6.4), lambda p: 0.7 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 9) * np.clip((27 - p[:, 1]) / 14, 0, 1)), band); w.add(ring((0, 29.4, 0), 6.4, 1.9, 1, 1.5), '#33584a', 0.6)
    for i in range(18): a = i / 18 * 6.2832; w.add(limb((np.cos(a) * 14.2, 11.8, np.sin(a) * 14.2), (np.cos(a) * 14.9, 9.2, np.sin(a) * 14.9), 0.75, 0.5), ('#d8a03a', '#8a3a34', '#e8e0cc')[i % 3], 0.5)
    fl = Part('flipR', 'metal', (9.4, 25, 0), 460); fl.add(box((15.8, 14.6, 7.4), (2.8, 3.8, 1.5), 1.2), '#c8ccd4'); fl.add(drum((15.8, 19.4, 7.4), 1.1, 1.0, 0.3), '#8a5a3a', 0.2); fl.add(box((15.8, 14.4, 8.7), (1.7, 1.7, 0.4), 0.3), BRASS2, 0.2)
    return [b, w, h, c, br] + o + arms('#33584a', '#c89a78', '#d8a03a', 11.6, 24, 12, 3.6, 3.6) + [fl] + boots('#4a3428', '#1e1814', 5.2, 0.95)

@model
def r_painter():
    """the Painter: a very wide hat, a robe, and where a face would be, a smear of pink"""
    hy = 42; b = Part('body', 'matte', (0, 6, 0), 2600); robe = speck('#4a2440', 0.1, 0.9); b.add(bump(drum((0, 16, 0), 14, 15, 3, 7.0), lambda p: 0.5 * np.sin(np.arctan2(p[:, 2], p[:, 0]) * 9) * np.clip((26 - p[:, 1]) / 24, 0, 1)), robe); b.paint(lambda p: p[:, 1] - 3.4, '#e86aa0', 0.4); b.add(ring((0, 30, 0), 6.4, 1.7), '#e86aa0', 0.6)
    [b.paint(ball((np.cos(a) * 12, y, np.sin(a) * 12), r), c, 0.4) for a, y, r, c in ((1.2, 9, 2.6, '#5ac8c0'), (1.9, 15, 2.0, '#ffd24a'), (0.7, 14, 1.8, '#ff7a5a'), (2.4, 7, 2.2, '#7a9af0'))]
    h = Part('head', 'matte', (0, 30, 0), 1500); h.add(egg((0, hy, 0), (9.6, 10.4, 9.4)), '#e8d8dc'); h.paint(turn(egg((0.6, hy + 0.4, 9), (8.6, 3.4, 5)), z=24, about=(0, hy, 9)), '#e86aa0', 0.8); h.paint(turn(egg((-1.6, hy - 3.6, 9), (5.4, 1.4, 5)), z=20, about=(0, hy, 9)), '#ffb0cc', 0.5); h.paint(turn(egg((2.8, hy + 4, 9), (4.0, 1.0, 5)), z=28, about=(0, hy, 9)), '#8a2a5a', 0.4)
    c = Part('head', 'matte', (0, 30, 0), 1700); c.add(brim(hy + 8, 20, 0.9, 0.006), '#1e1822'); c.add(drum((0, hy + 13, 0), 8.8, 5.4, 1.6, 7.6), '#1e1822', 1.4); c.add(ring((0, hy + 10.2, 0), 8.6, 1.2, 1, 1.5), '#e86aa0', 0.2)
    k = Part('head', 'gloss', (0, 30, 0), 700); k.add(egg((0, hy + 1, -3), (10.6, 10.4, 8.8)), '#17101a'); k.add(tube([(8.6, hy - 2, -2), (9.4, hy - 10, 0), (7.8, hy - 16, 3)], [3, 2.6, 0.7]), '#17101a', 1.4); k.add(tube([(-8.6, hy - 2, -2), (-9.4, hy - 10, 0), (-7.8, hy - 16, 3)], [3, 2.6, 0.7]), '#17101a', 1.4)
    p = Part('flipR', 'gloss', (9.2, 27, 0), 500); p.add(limb((15, 14, 6), (17, 26, 13), 0.8, 0.7), '#c89a58'); p.add(limb((17, 26, 13), (17.8, 31, 16), 1.6, 0.3), '#5ac8c0', 0.3)
    return [b, h, c, k] + arms(robe, '#e8d8dc', '#e86aa0', 9.2, 27, 14, 3.6, 3.0) + [p]

def crabman(shellc, belly, dark, brow, hat=None, tash=None):
    b = Part('body', 'gloss', (0, 9, 0), 2600); b.add(bump(egg((0, 20, 0), (20, 12.6, 13.4)), lambda p: 0.2 * noise(0.8)(p)), speck(grad(belly, shellc, 11, 19), 0.08, 0.6)); b.paint(egg((0, 11, 8), (13, 7, 9)), belly, 1.4)
    for x, y, z, r in ((-10, 29, 3, 1.7), (-3, 32, 4, 1.4), (11, 28.4, 4, 1.8), (15, 25, 6, 1.3), (-15, 25, 7, 1.4)): b.add(ball((x, y, z), r), dark, 0.8)
    m = Part('body/jaw', 'matte', (0, 14.6, 12), 260); m.add(egg((0, 14.0, 12.2), (4.6, 1.7, 2.2)), '#5a1a18')
    h = Part('head', 'gloss', (0, 28, 5), 700); [h.add(limb((s * 5, 27, 5), (s * 6, 36, 7), 2.4, 2.1), shellc) for s in (-1, 1)]
    if brow:
        q = Part('head', 'matte', (0, 28, 5), 260); [q.add(tube([(s * 1.8, 40.4, 11), (s * 5.6, 42.6, 10.6), (s * 10.6, 43.4, 8.4)], [1.7, 2.0, 1.1]), brow) for s in (-1, 1)]
    out = [b, m, h, eyes('head/eyes', (0, 37.4, 7.6), 4.6, 6.0, (0, 0.06, 1), pupil=0.5, iris='#c88a1a', lid=shellc, shut=0.36, cross=16 if brow else -4, fine=1.5)] + ([q] if brow else [])
    if tash: t = Part('body', 'matte', (0, 9, 0), 620); [t.add(bump(tube([(s * 0.6, 17.8, 14), (s * 5, 16.6, 14.4), (s * 10, 18.8, 12.2), (s * 13, 23, 10.4)], [2.0, 2.7, 1.8, 0.5]), lambda p: 0.2 * np.sin(p[:, 1] * 3)), tash, 0.4) for s in (-1, 1)]; out.append(t)
    for s, n in ((-1, 'flipL'), (1, 'flipR')):
        big = 1.18 if s > 0 else 0.98; q = Part(n, 'gloss', (s * 17, 20, 5), 1300); q.add(tube([(s * 17, 20, 5), (s * 23, 18, 9), (s * 25, 22, 13)], [3.4, 3.2, 3.4]), shellc); c = V(s * 26, 29, 15); P = turn(egg(c, (6.6 * big, 9.0 * big, 5.0 * big)), z=-s * 12, about=c); q.add(P, grad(shellc, dark, 24, 42), 1.6)
        q.carve(turn(meet(egg((c[0], c[1] + 8.5 * big, c[2]), (2.0 * big, 7.4 * big, 9)), half((0, -1, 0), 0)), z=-s * 12, about=c), belly, 0.5); [q.add(ball((c[0] + s * 1.0 + t * 2.4, c[1] + 3.4 + j * 3, c[2] + 0.4), 0.9), belly, 0.4) for t in (-1, 1) for j in range(2)]; out.append(q)
    for s, n in ((-1, 'footL'), (1, 'footR')):
        q = Part(n, 'gloss', (s * 12, 14, 0), 900); [q.add(tube([(s * 12, 14, z), (s * (20 - abs(z) * 0.2), 13, z * 1.7), (s * (22 - abs(z) * 0.2), 0.8, z * 2.0)], [2.5, 2.2, 0.8]), grad(dark, shellc, 0, 10), 0.6) for z in (-6, 0, 6)]; out.append(q)
    return out
@model
def r_gallow():
    """Sergeant Gallow. He is at ease. THIS IS AT EASE"""
    out = crabman('#e0562a', '#ffd8a8', '#a8341a', '#b8b0a0', tash='#c8c0b0'); t = Part('body', 'metal', (0, 9, 0), 1300); t.add(meet(egg((0, 29.5, -2.5), (11.4, 9.6, 10.6)), half((0, -1, 0), -30)), speck('#6f7d54', 0.12, 0.5)); t.add(egg((0, 30.6, -2.5), (14.6, 1.6, 13.4)), '#5a6844', 0.8); t.add(ball((5.4, 36, 2.6), 1.7), '#434e32', 0.6); t.add(tube([(-11, 30, 2), (-13, 24, 9), (-8, 20.6, 13)], [0.6, 0.6, 0.6]), LEATHER, 0.2)
    return out + [t]
@model
def r_mortimer():
    """the candidate"""
    out = crabman('#ff7a8a', '#ffe8dc', '#c83a5a', None); r = Part('body', 'matte', (0, 9, 0), 900); r.add(bump(turn(drum((0, 0, 0), 4.8, 0.7, 0.4), x=90), lambda p: 0.35 * np.sin(np.arctan2(p[:, 1], p[:, 0]) * 12)), '#3a6ad0'); r.ops[-1] = ('+', shift(r.ops[-1][1], 9, 19, 12.6), '#3a6ad0', 0.6, None); r.add(turn(drum((9, 19, 13.4), 2.6, 0.7, 0.4), x=90, about=(9, 19, 13.4)), '#fff4d0', 0.1); [r.add(box((9 + s * 1.8, 12.6, 13.0), (1.2, 4.4, 0.4), 0.3), '#3a6ad0', 0.2) for s in (-1, 1)]
    g = Part('flipR', 'gloss', (17, 20, 5), 900); g.add(limb((20, 38, 17), (16, 40, 34), 2.0, 7.4), '#ffd24a'); g.carve(limb((16.6, 39.8, 31), (15.4, 40.3, 37), 5.6, 7.4), '#a86a18', 0.3); g.add(limb((20, 38, 17), (21.2, 37.6, 13), 2.6, 2.6), '#d8483a', 0.3); return out + [r, g]

def toy(col, dark, trim):
    """a clockwork Maus in tin: far too much turret, and a key in the back"""
    b = Part('body', 'gloss', (0, 0, 0), 2600); paint = grad(dark, col, 6, 16); b.add(box((0, 13, 0), (12.4, 6.0, 21), 2.6), paint); b.add(box((0, 11.4, 1), (10.6, 5.2, 23), 2.4), paint, 1); b.paint(lambda p: np.abs(p[:, 1] - 12.0) - 0.7, trim, 0.2); b.both(box((14.4, 13.6, 0), (4.8, 1.5, 23), 1.2), col, 0.4)
    for s in (-1, 1): b.add(ball((s * 7.6, 14.6, 23), 1.9), '#fff0c0', 0.3)
    [b.add(ball((s * 11.4, 18.7, z), 0.8), trim, 0.2) for s in (-1, 1) for z in (-17, -10, 12, 18)]
    t = Part('body', 'matte', (0, 0, 0), 2600)
    for s in (-1, 1):
        f = lambda p, s=s: np.maximum(np.hypot(np.maximum(np.abs(p[:, 2]) - 15.4, 0), p[:, 1] - 7.0) - 6.8, np.abs(p[:, 0] - s * 14.4) - 4.3); t.add(bump(f, lambda p: 0.45 * np.sign(np.sin(np.where(np.abs(p[:, 2]) > 15.4, np.arctan2(p[:, 1] - 7, np.abs(p[:, 2]) - 15.4) * 7, p[:, 2] * 1.05)))), '#3a3642', 0.1)
    w = Part('body', 'metal', (0, 0, 0), 1500); [w.add(turn(drum((s * 18.4, 7, z), 4.6, 1.0, 0.5), z=90, about=(s * 18.4, 7, z)), trim, 0.1) for s in (-1, 1) for z in (-15.4, -5.1, 5.1, 15.4)]
    q = Part('turret', 'gloss', (0, 19, -3), 1900); q.add(box((0, 25.4, -4), (11.4, 6.4, 14), 3.4), grad(dark, col, 18, 30)); q.add(limb((0, 25, 8), (0, 25, 12), 6.0, 4.6), col, 1.6); q.paint(lambda p: np.abs(p[:, 1] - 21.6) - 0.6, trim, 0.2); q.add(drum((-4.4, 32, -7), 4.2, 1.3, 0.8), dark, 0.4)
    g = Part('turret', 'metal', (0, 19, -3), 700); g.add(limb((0, 25, 10), (0, 25.6, 31), 2.3, 2.0), trim); g.add(drum_z((0, 25.6, 31.5), 3.1, 2.6), trim, 0.3); g.carve(limb((0, 25.6, 31), (0, 25.8, 40), 1.7, 1.7), '#2a2430', 0.2)
    k = Part('key', 'metal', (0, 17, -23), 700); k.add(limb((0, 17, -20), (0, 17, -33), 1.7, 1.7), '#f0c050'); k.add(shiftf(ring((0, 0, 0), 5.2, 1.7, 2), -6.4, 17, -32), '#f0c050', 0.5); k.add(shiftf(ring((0, 0, 0), 5.2, 1.7, 2), 6.4, 17, -32), '#f0c050', 0.5)
    return [b, t, w, q, g, k]
def shiftf(f, x, y, z): return shift(f, x, y, z)
@model
def r_tank_you(): return toy('#f2b83a', '#c8862a', '#fff0c0')
@model
def r_tank_cassius(): return toy('#7c98f4', '#4a62c0', '#e0e8ff')
@model
def r_tank_gallow(): return toy('#f0703a', '#b8441e', '#ffe0b8')
@model
def r_tank_pip(): return toy('#4ec4a0', '#2a8a72', '#e0fff0')
@model
def r_tank_bramble(): return toy('#f49ac4', '#c8608e', '#fff0f8')

@model
def r_duck():
    b = Part('body', 'gloss', tris=5200, voxel=0.5); y = grad('#f0a818', '#ffdc4a', 0, 34); b.add(egg((0, 11, -2), (17, 12, 20)), y); b.add(tube([(0, 14, -18), (0, 21, -24), (0, 27, -25)], [7, 4, 1]), y, 4); b.add(ball((0, 30, 9), 11.6), y, 7); b.both(turn(egg((16, 15, -4), (3.4, 6.4, 11)), x=-14, about=(16, 15, -4)), y, 1.4)
    k = Part('body', 'gloss', tris=420); k.add(egg((0, 29, 21), (6.4, 1.8, 6)), '#f0702a'); k.add(egg((0, 27, 20), (5, 1.4, 4.6)), '#d8541a', 0.3); return [b, k, eyes('body/eyes', (0, 34, 16.2), 2.7, 5.0, (0, 0.1, 1), pupil=0.62, fine=1.5)]

# ---- hats: they sit on y = 0, about nine across
hat = lambda f, tris=700, mat='matte': Part('body', mat, tris=tris)
@model
def r_hat_paper():
    p = hat(0, 700); p.add(meet(shell(drum((0, 5, 0), 9.4, 9, 0.2, 10.6), 0.5), lambda q: q[:, 1] - 7 - 3.4 * np.abs(np.mod(np.arctan2(q[:, 2], q[:, 0]) * 7 / 6.2832, 1) * 2 - 1), lambda q: -q[:, 1]), '#f8f0d8'); p.paint(lambda q: np.abs(q[:, 1] - 2.4) - 0.5, '#d8483a', 0.2); return [p]
@model
def r_hat_cone():
    p = hat(0, 900); p.add(limb((0, 0, 0), (0, 19, 0), 8.6, 0.8), lambda q: np.where((np.sin(q[:, 1] * 1.0 + np.arctan2(q[:, 2], q[:, 0]) * 2) > 0)[:, None], hexc('#ff6a8a'), hexc('#ffe27a'))); p.carve(half((0, 1, 0), 0), None, 0.2); p.add(bump(ball((0, 20, 0), 3.2), lambda q: 0.5 * noise(3)(q)), '#6ad0e0', 0.2); return [p]
@model
def r_hat_bowler(): p = hat(0, 800); p.add(meet(egg((0, 1, 0), (9.4, 11, 10)), half((0, -1, 0), 0)), '#2c2a34'); p.add(brim(0.8, 13.6, 0.8, 0.014), '#2c2a34', 1); p.add(ring((0, 3.0, 0), 9.3, 0.9, 1, 1.8), '#8a3040', 0.1); return [p]
@model
def r_hat_kettle():
    p = hat(0, 1300, 'metal'); p.add(drum((0, 6, 0), 9.6, 6, 2.6, 8), '#8ab0b8'); p.add(tube([(8, 4, 0), (14, 7, 0), (16, 12, 0)], [2.6, 1.9, 1.5]), '#8ab0b8', 1); p.add(egg((0, 12, 0), (6.4, 1.8, 6.4)), '#6a94a0', 0.4); p.add(ball((0, 14.6, 0), 1.6), '#2a2a30', 0.3); p.add(tube([(-7, 11, 0), (-6, 19, 0), (6, 19, 0), (7, 11, 0)], 0.9), '#2a2a30', 0.3); return [p]
@model
def r_hat_boater(): p = hat(0, 900); st = lambda q: 0.14 * np.sin(q[:, 1] * 6); p.add(bump(drum((0, 3.6, 0), 9.2, 3.6, 0.7), st), '#f0d490'); p.add(bump(drum((0, 0.8, 0), 14, 0.8, 0.5), lambda q: 0.12 * np.sin(np.hypot(q[:, 0], q[:, 2]) * 4)), '#f0d490', 0.4); p.add(ring((0, 2.6, 0), 9.2, 0.7, 1, 2.2), '#3a5ab0', 0.1); return [p]
@model
def r_hat_topper(): p = hat(0, 900, 'gloss'); p.add(drum((0, 8.4, 0), 8.2, 8.4, 0.9, 9.4), '#26222e'); p.add(brim(0.8, 13.4, 0.8, 0.016), '#26222e', 0.8); p.add(ring((0, 3, 0), 8.4, 0.9, 1, 2.4), '#8a5ad0', 0.1); return [p]
@model
def r_hat_umbrella():
    p = hat(0, 1500); w = lambda q: np.arctan2(q[:, 2], q[:, 0]); C = lambda q: np.where((np.sin(w(q) * 4) > 0)[:, None], hexc('#e0483a'), hexc('#fff4d8')); p.add(bump(meet(shell(egg((0, 6, 0), (21, 12, 21)), 0.6), half((0, -1, 0), -8)), lambda q: 0.9 * np.abs(np.cos(w(q) * 4)) * np.clip((13 - q[:, 1]) / 6, 0, 1)), C); m = hat(0, 400, 'metal'); m.add(limb((0, 1, 0), (0, 20, 0), 0.7, 0.7), '#d8d8e0'); m.add(ball((0, 20.6, 0), 1.3), '#ffd24a', 0.2); m.add(ring((0, 1.2, 0), 9.4, 1.0, 1, 1.4), '#3a3a48', 0.2); return [p, m]
@model
def r_hat_puffer():
    p = hat(0, 1500, 'gloss'); p.add(egg((0, 8, 0), (10.6, 8.6, 11.4)), grad('#fff6dc', '#ffc02a', 3, 9)); R = np.random.default_rng(4)
    for i in range(30): a = i * 2.4; y = 1 - (i + 0.5) / 24; r = np.sqrt(max(0.05, 1 - min(y * y, 0.98))); d = V(np.cos(a) * r, max(y, -0.3), np.sin(a) * r); p.add(limb((d[0] * 9.6, 8 + d[1] * 7.8, d[2] * 10.4), (d[0] * 12.6, 8 + d[1] * 10.6, d[2] * 13.4), 0.8, 0.15), '#fff0c0', 0.3)
    [p.add(tube([(s * 2.4, 9.4, 10.6), (s * 4.4, 8.6, 10.6), (s * 6.4, 9.6, 9.6)], 0.5), '#4a2a10', 0.1) for s in (-1, 1)]; p.add(egg((0, 6.6, 11.4), (1.5, 1.1, 1)), '#e88a4a', 0.4); return [p]
@model
def r_hat_captain(): p = hat(0, 1000); p.add(drum((0, 2.4, 0), 9.4, 2.4, 0.6), '#22304e'); p.add(drum((0, 6.6, -0.4), 11.4, 2.6, 2.2, 12.6), '#fbf8f0', 0.8); g = hat(0, 500, 'gloss'); g.add(meet(drum((0, 0.9, 5.4), 9.6, 0.7, 0.5), half((0, 0, -1), -7.0)), '#14161e'); m = hat(0, 400, 'metal'); m.add(tube([(-7.4, 2.4, 6.4), (0, 2.0, 10.2), (7.4, 2.4, 6.4)], 0.7), '#f0c050'); m.add(egg((0, 5.4, 11), (2.2, 2.4, 0.9)), '#f0c050', 0.2); return [p, g, m]
@model
def r_hat_lamp(): p = hat(0, 700); p.add(meet(egg((0, 0.4, 0), (9.8, 6.6, 9.8)), half((0, -1, 0), 0)), '#5a4a3a'); p.add(egg((0, 0.7, 8), (8, 1.0, 6)), '#4a3a2c', 0.8); m = hat(0, 600, 'metal'); m.add(drum((0, 7.4, 5.4), 4.4, 1, 0.4), BRASS2); m.add(drum((0, 14, 5.4), 4.0, 0.9, 0.4), BRASS2, 0.1); m.add(ball((0, 15.8, 5.4), 1.4), BRASS2, 0.3); [m.add(limb((np.cos(a) * 3.8, 7.6, 5.4 + np.sin(a) * 3.8), (np.cos(a) * 3.6, 14, 5.4 + np.sin(a) * 3.6), 0.45, 0.45), BRASS2, 0.1) for a in (0.8, 2.36, 3.93, 5.5)]; g = hat(0, 160, 'glow'); g.add(egg((0, 10.6, 5.4), (2.5, 3.0, 2.5)), '#ffd07a'); return [p, m, g]
@model
def r_hat_wheel():
    p = hat(0, 500); p.add(egg((0, 1.4, 0), (9.4, 3, 9.4)), '#6a3a5a'); p.both(limb((4.4, 1.6, 0), (0.8, 14, 2.4), 0.8, 0.7), '#c8b8a0', 0.2); w = Part('wheel', 'gloss', (0, 14, 0), 1500); w.add(ring((0, 14, 0), 9.4, 0.7, 2), '#f0d8a0'); [w.add(limb((0, 14, 0), (np.cos(a) * 9.4, 14 + np.sin(a) * 9.4, 0), 0.4, 0.4), '#f0d8a0', 0.1) for a in np.arange(8) * 0.7854]
    [w.add(ball((np.cos(a) * 9.6, 14 + np.sin(a) * 9.6, 0), 1.9), ['#ff6a6a', '#ffd24a', '#5ac8c0', '#8a9af0'][i % 4], 0.2) for i, a in enumerate(np.arange(8) * 0.7854)]; return [p, w]

def one(n):
    t = time.time(); tri, size = write(os.path.join(N.OUT, n + '.glb'), M[n]()); return n, tri, size, time.time() - t
if __name__ == '__main__':
    want = [n for n in M if len(sys.argv) < 2 or any(n.startswith(a) for a in sys.argv[1:])]
    with Pool(int(os.environ.get('JOBS', 3))) as pool:
        for n, tri, size, dt in pool.imap_unordered(one, want): print(f'{n:16} {tri:6} triangles {size // 1024:4} KB  {dt:.0f} s', flush=True)
