# the leaf atlas: python3 -I atlas.py <tw dir> <tex dir> <out.webp>
import sys, numpy as np, random, math
from PIL import Image, ImageFilter
tw, tx, out = sys.argv[1:4]; C = 512; Q = 2; random.seed(7)
def load(n):
    d = Image.open(f'{tw}/{n}__diff.png').convert('RGB'); a = Image.open(f'{tw}/{n}__alpha.png'); A = np.asarray(a)
    A = (A / 257 if A.dtype == np.uint16 or A.max() > 255 else A); A = A[..., -1] if A.ndim == 3 else A
    d = d.convert('RGBA'); d.putalpha(Image.fromarray(A.astype(np.uint8))); return d
def cut(im, box):  # box in the 630-pixel contact sheet's units
    k = im.size[0] / 630; c = im.crop([int(b * k) for b in box]); m = np.asarray(c.split()[3]); m = np.where(m > 90, 255, 0).astype(np.uint8); b = Image.fromarray(m).getbbox(); return c.crop(b)
def tone(im, mul, k=1.0):
    a = np.asarray(im).astype(float); rgb = a[..., :3]; g = rgb.mean(-1, keepdims=True); rgb = (g + (rgb - g) * k) * np.array(mul); a[..., :3] = np.clip(rgb, 0, 255); return Image.fromarray(a.astype(np.uint8), 'RGBA')
fir = load('fir_tree_01'); F = [cut(fir, b) for b in [(115,25,275,200),(405,25,595,235),(190,250,408,490),(395,280,605,525),(300,160,400,255)]]
pin = load('pine_tree_01'); P = [cut(pin, (20,25,136,282))]
isl = load('island_tree_02'); LV = [cut(isl, b) for b in [(8,12,95,255),(103,12,215,250),(325,30,410,232),(10,395,118,618),(135,360,226,628),(265,378,357,628)]]
def paste(dst, im, x, y, size, ang, light):
    h = size; w = max(2, int(im.size[0] / im.size[1] * h)); s = im.resize((w, int(h)), Image.LANCZOS); s = tone(s, (light,) * 3)
    # turn about the stalk (bottom middle)
    b = Image.new('RGBA', (int(2 * h) + 4,) * 2); b.paste(s, (b.size[0] // 2 - w // 2, b.size[1] // 2 - int(h))); b = b.rotate(ang, Image.BICUBIC); dst.alpha_composite(b, (int(x - b.size[0] / 2), int(y - b.size[1] / 2))) if 0 <= x - b.size[0] / 2 and 0 <= y - b.size[1] / 2 else safe(dst, b, int(x - b.size[0] / 2), int(y - b.size[1] / 2))
def safe(dst, b, x, y): c = Image.new('RGBA', dst.size); c.paste(b, (x, y)); dst.alpha_composite(c)
N = C * Q
def spray(seed):  # a broadleaf spray: twigs fanning from the bottom, leaves in layers, dark at the back
    random.seed(seed); im = Image.new('RGBA', (N, N)); from PIL import ImageDraw; d = ImageDraw.Draw(im); tips = []
    for t in range(13):
        a = (t - 6) * 0.2 + random.uniform(-.1, .1); L = N * random.uniform(.5, .74) * (1 - abs(t - 6) * .035); x, y = N / 2, N * .93; n = 16
        for i in range(n):
            q = a + math.sin(i * .7 + t) * .12; x2, y2 = x + math.sin(q) * L / n, y - math.cos(q) * L / n; d.line([x, y, x2, y2], fill=(74, 60, 44, 255), width=max(3, int(9 - i * .5))); x, y = x2, y2
            if i > 2: tips.append((x, y, q))
    pts = [(x, y, q + s * random.uniform(.5, 1.3), k) for k in range(3) for (x, y, q) in tips for _ in (0, 1) for s in (-1, 1)]; pts.sort(key=lambda p: p[3])
    for (x, y, q, k) in pts:
        if random.random() < .12: continue
        lf = random.choice(LV); g = random.uniform(.82, 1.12) * [.52, .78, 1.05][k]; paste(im, tone(lf, (.80, 1.0, .62), .95), x + random.uniform(-34, 34), y + random.uniform(-34, 34), N * random.uniform(.052, .08), -math.degrees(q) + random.uniform(-25, 25), g)
    return im
def bough(seed, src, droop, dens, sz):  # a conifer bough: one stem up the middle, twigs in pairs shrinking to the tip
    random.seed(seed); im = Image.new('RGBA', (N, N)); from PIL import ImageDraw; d = ImageDraw.Draw(im); d.line([N / 2, N * .99, N / 2, N * .1], fill=(72, 56, 40, 255), width=9)
    for k in range(2):
        for i in range(dens):
            t = i / (dens - 1); y = N * (.88 - t * .72)
            for s in (-1, 1): paste(im, random.choice(src), N / 2, y + random.uniform(-10, 10), N * sz * (1 - t * .55) * random.uniform(.85, 1.1), -s * (droop - t * 18 + random.uniform(-9, 9)), random.uniform(.9, 1.15) * [.6, 1.0][k])
    paste(im, src[0], N / 2, N * .24, N * .22, 0, 1.05); return im
def tuft(seed):  # a pine tuft: shoots bursting from one point, needles outward
    random.seed(seed); im = Image.new('RGBA', (N, N))
    for k in range(3):
        for i in range(9 + k * 2): a = (i / (9 + k * 2)) * 360 + random.uniform(-14, 14); r = random.uniform(0, .13) * N; paste(im, P[0], N / 2 + math.sin(math.radians(-a)) * r, N / 2 - math.cos(math.radians(-a)) * r, N * random.uniform(.27, .36), a, random.uniform(.85, 1.15) * [.55, .8, 1.1][k])
    return im
def blur(z, r):
    for ax in (0, 1):
        n = z.shape[ax]; pad = [(0, 0)] * 3; pad[ax] = (r + 1, r); c = np.cumsum(np.pad(z, pad), axis=ax); z = np.take(c, range(2 * r + 1, n + 2 * r + 1), ax) - np.take(c, range(0, n), ax)
        z = z / (2 * r + 1)
    return z
cells = [spray(3), spray(8), tone(bough(2, F, 58, 11, .40), (.92, 1.0, .78), 1.1), tone(bough(5, F[:4], 50, 9, .44), (.88, 1.0, .80), 1.1), tone(tuft(4), (.86, 1.02, .80), 1.0)]
def bark(p, mul, sat): return tone(Image.open(p).convert('RGBA').resize((N, N), Image.LANCZOS), mul, sat)
def birch():  # pale bark: the fir's grain bleached, with the dark dashes that ring a birch
    from PIL import ImageDraw; random.seed(11); im = tone(Image.open(f'{tx}/fir_tree_01__fir_tree_01_bark_diff_1k.jpg').convert('RGBA').resize((N, N), Image.LANCZOS), (1.5, 1.5, 1.5), .15); a = np.asarray(im).astype(float); a[..., :3] = 150 + (a[..., :3] - a[..., :3].mean()) * .55; a[..., 2] *= .95; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA'); d = ImageDraw.Draw(im)
    for _ in range(170): x, y, w = random.random() * N, random.random() * N, random.uniform(20, 120); k = random.randint(34, 70); d.ellipse([x - w, y - w * .07, x + w, y + w * .07], fill=(k + 6, k, k - 4, 255))
    return im.filter(ImageFilter.GaussianBlur(1.2))
cells += [bark(f'{tx}/fir_tree_01__fir_tree_01_bark_diff_1k.jpg', (1.5, 1.42, 1.34), .75), bark(f'{tx}/pine_tree_01__pine_tree_01_bark_diff_1k.jpg', (1.75, 1.5, 1.3), .85), birch()]
A = Image.new('RGBA', (C * 4, C * 2))
for i, c in enumerate(cells):
    c = c.resize((C, C), Image.LANCZOS); a = np.asarray(c).astype(float); al = a[..., 3:4] / 255; col = a[..., :3] * al; w = al.copy()
    if i < 5: # spread the leaf colour outward under the clear part, so no pale rim shows
        big = [(col, w)]
        for r in (2, 5, 12, 30, 80):
            f = lambda z: blur(z, r); big.append((f(col), f(w)))
        rgb = big[-1][0] / np.maximum(big[-1][1], 1e-4)
        for c2, w2 in reversed(big[:-1]): k = np.clip(w2 * 3, 0, 1); rgb = rgb * (1 - k) + c2 / np.maximum(w2, 1e-4) * k
        a[..., :3] = np.clip(rgb, 0, 255); e = 4; a[:e, :, 3] = a[-e:, :, 3] = 0; a[:, :e, 3] = a[:, -e:, 3] = 0
    else: a[..., 3] = 255
    A.paste(Image.fromarray(a.astype(np.uint8), 'RGBA'), ((i % 4) * C, (i // 4) * C))
A.save(out, quality=86, method=6, exact=True); import os; print(os.path.getsize(out)); v = Image.new('RGBA', A.size, '#8fb0d0'); v.alpha_composite(A); v.convert('RGB').save(sys.argv[4])
