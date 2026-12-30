"""A small clay studio: models are sculpted from smooth signed-distance shapes, meshed, thinned, and written as .glb.

Every vertex carries its colour and its own soft shadow (ambient occlusion), so a model needs no texture and one of five
shared materials: matte, gloss, metal, glow, glass. Used by nest_models.py. Needs numpy, scikit-image, fast-simplification.
Axes match the game: y up, z toward the camera, layout units.
"""
import json, struct
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification

V = lambda *a: np.array(a, dtype=np.float32)

def hexc(h):
    """a colour as linear light, which is what a glTF vertex colour means"""
    if not isinstance(h, str): return np.asarray(h, dtype=np.float32)
    h = h.lstrip('#'); c = np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)

# ---- shapes: each returns a function of points (N, 3) giving the distance to the surface
def bound(f, c, r):
    """remember a sphere around a shape, so points far from it need not be measured"""
    f.c, f.r = np.asarray(c, np.float32), float(r); return f
def ball(c, r): c = V(*c); return bound(lambda p: np.linalg.norm(p - c, axis=1) - r, c, r)
def egg(c, r):
    c, r = V(*c), V(*r)
    def f(p):
        q = p - c; k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1)
        return np.where(k1 > 1e-6, k0 * (k0 - 1) / np.maximum(k1, 1e-6), -r.min())
    return bound(f, c, r.max())
def limb(a, b, ra, rb):
    """a tapered capsule"""
    a, b = V(*a), V(*b); ab = b - a; L2 = float(ab @ ab) or 1e-6
    def f(p): t = np.clip((p - a) @ ab / L2, 0, 1); return np.linalg.norm(p - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t)
    return bound(f, (a + b) / 2, L2 ** 0.5 / 2 + max(ra, rb))
def tube(pts, rs, n=8):
    """a smooth curve (Catmull-Rom) of changing thickness"""
    pts = [V(*q) for q in pts]; rs = list(rs) if hasattr(rs, '__len__') else [rs] * len(pts); P, R = [], []
    e = [2 * pts[0] - pts[1]] + pts + [2 * pts[-1] - pts[-2]]
    for i in range(1, len(e) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = e[i - 1:i + 3]; P.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)); R.append(rs[i - 1] + (rs[i] - rs[i - 1]) * t)
    P.append(pts[-1]); R.append(rs[-1]); segs = [limb(P[i], P[i + 1], R[i], R[i + 1]) for i in range(len(P) - 1)]
    def f(p):
        d = segs[0](p)
        for s in segs[1:]: d = np.minimum(d, s(p))
        return d
    Q = np.array(P); m = (Q.max(0) + Q.min(0)) / 2; return bound(f, m, np.linalg.norm(Q - m, axis=1).max() + max(R))
def box(c, h, r=1.0):
    c, h = V(*c), V(*h) - r
    def f(p): q = np.abs(p - c) - h; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0) - r
    return f
def drum(c, rad, half, r=1.0, top=None):
    """an upright rounded cylinder; `top` gives it a different radius at the top"""
    c = V(*c); top = rad if top is None else top
    def f(p):
        q = p - c; k = np.clip(q[:, 1] / (2 * half) + 0.5, 0, 1); R = rad + (top - rad) * k
        x = np.hypot(q[:, 0], q[:, 2]) - R + r; y = np.abs(q[:, 1]) - half + r
        return np.minimum(np.maximum(x, y), 0) + np.hypot(np.maximum(x, 0), np.maximum(y, 0)) - r
    return f
def ring(c, R, r, ax=1, sq=1.0):
    c = V(*c); o = [i for i in range(3) if i != ax]
    return lambda p: np.hypot(np.hypot(p[:, o[0]] - c[o[0]], p[:, o[1]] - c[o[1]]) - R, (p[:, ax] - c[ax]) / sq) - r
def shell(f, t): return lambda p: np.abs(f(p)) - t
def cut(f, *g):
    def h(p):
        d = f(p)
        for q in g: d = np.maximum(d, -q(p))
        return d
    return h
def meet(f, *g):
    def h(p):
        d = f(p)
        for q in g: d = np.maximum(d, q(p))
        return d
    return h
def half(n, k=0.0):
    """everything on the far side of a plane: keeps points where n·p < k"""
    n = V(*n); n = n / np.linalg.norm(n); return lambda p: p @ n - k
def turn(f, x=0, y=0, z=0, about=(0, 0, 0)):
    """rotate a shape (degrees; x, then y, then z)"""
    m = rot(x, y, z); a = V(*about); return lambda p: f((p - a) @ m + a)
def shift(f, x, y, z): t = V(x, y, z); return lambda p: f(p - t)
def scale(f, s): return lambda p: f(p / s) * s
def rot(x, y, z):
    x, y, z = np.radians([x, y, z]); cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    return (np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])).astype(np.float32)
def around(n, f, r0=0.0):
    """n copies turned about the y axis"""
    fs = [turn(f, y=r0 + i * 360 / n) for i in range(n)]
    def g(p):
        d = fs[0](p)
        for q in fs[1:]: d = np.minimum(d, q(p))
        return d
    return g
def bump(f, g): return lambda p: f(p) + g(p)
def noise(s, seed=0.0):
    """a cheap smooth wobble, -1..1"""
    def f(p):
        q = p * s + seed; return (np.sin(q[:, 0] * 1.7 + np.sin(q[:, 1] * 1.3 + 1.0)) + np.sin(q[:, 1] * 2.1 + np.sin(q[:, 2] * 1.1 + 2.0)) + np.sin(q[:, 2] * 1.9 + np.sin(q[:, 0] * 1.5 + 4.0))) / 3
    return f

class Part:
    """One moving piece. `name` may be 'parent/name'; `at` is its pivot in the model's space."""
    def __init__(self, name, mat='matte', at=(0, 0, 0), tris=900, voxel=None):
        self.name, self.mat, self.at, self.tris, self.voxel, self.ops = name, mat, V(*at), tris, voxel, []
    def add(self, f, col, k=0.6, kc=None): self.ops.append(('+', f, col, k, kc)); return self
    def carve(self, f, col=None, k=0.5): self.ops.append(('-', f, col, k, None)); return self
    def paint(self, f, col, soft=0.4): self.ops.append(('p', f, col, soft, None)); return self
    def both(self, f, col, k=0.6, kc=None):
        """the shape and its mirror image across x"""
        self.add(f, col, k, kc); return self.add(lambda p: f(p * V(-1, 1, 1)), col, k, kc)
    def field(self, p, colour=False, far=2.0):
        d = np.full(len(p), 1e3, np.float32); c = np.zeros((len(p), 3), np.float32) if colour else None
        for op, f, col, k, kc in self.ops:
            if op == 'p':
                if colour: h = np.clip(0.5 - f(p) / (2 * k), 0, 1)[:, None]; c = c * (1 - h) + tint(col, p) * h
                continue
            if hasattr(f, 'r') and not colour:
                e = np.linalg.norm(p - f.c, axis=1) - f.r; m = e < max(far, k + 0.5)
                if m.any(): e[m] = f(p[m])
            else: e = f(p)
            if op == '+':
                h = np.clip(0.5 + 0.5 * (d - e) / k, 0, 1); d = d + (e - d) * h - k * h * (1 - h)
                if colour: hc = np.clip(0.5 + (h - 0.5) * max(1.0, k / (kc or max(0.35, k * 0.35))), 0, 1)[:, None]; c = c * (1 - hc) + tint(col, p) * hc
            else:
                h = np.clip(0.5 - 0.5 * (d + e) / k, 0, 1); d = d + (-e - d) * h + k * h * (1 - h)
                if colour and col is not None: c = c * (1 - h[:, None]) + tint(col, p) * h[:, None]
        return (d, c) if colour else d

class Eyes:
    """A pair of eyes: exact little spheres rather than clay, so the pupils stay crisp. `lid` closes the top by `shut`
    (0..1), slanted by `cross` degrees (positive: cross, negative: worried)."""
    def __init__(self, name, at, r, gap, look=(0, 0, 1), white='#ffffff', lid=None, shut=0.3, cross=14, pupil=0.52, iris=None, one=0, fine=1):
        self.name, self.mat, self.at, out = name, 'gloss', V(*at), []; l = V(*look); l = l / np.linalg.norm(l); side = np.cross(V(0, 1, 0), l); side = side / np.linalg.norm(side); up = np.cross(l, side)
        def cap(c, r, ax, ang, col, seg=14, rings=4, inner=0.0):
            """the part of a sphere within `ang` degrees of an axis"""
            seg, rings = int(seg * fine), int(rings * fine); ax = ax / np.linalg.norm(ax); u = np.cross(ax, V(0.31, 0.9, 0.17)); u = u / np.linalg.norm(u); w = np.cross(ax, u); n = []
            for i in range(rings + 1):
                t = np.radians(inner + (ang - inner) * i / rings)
                for j in range(seg): a = j / seg * 6.2832; n.append(ax * np.cos(t) + (u * np.cos(a) + w * np.sin(a)) * np.sin(t))
            n = np.array(n, np.float32); f = [[i * seg + j, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg] for i in range(rings) for j in range(seg)] + [[i * seg + j, (i + 1) * seg + (j + 1) % seg, i * seg + (j + 1) % seg] for i in range(rings) for j in range(seg)]
            out.append((c + n * r, np.array(f), n, np.broadcast_to(hexc(col), n.shape) * (0.8 + 0.2 * np.clip(n[:, 1:2] + 0.6, 0, 1))))
        for s in ((1,) if one else (-1, 1)):
            c = self.at + side * s * gap * (0 if one else 1); d = l - side * s * 0.10
            cap(c, r, -l, 178, white, 14, 7); a = np.degrees(np.arcsin(min(0.95, pupil)))
            if iris: cap(c, r * 1.012, d, a * 1.45, iris, 14, 3)
            cap(c, r * 1.03, d, a, '#120e1c', 14, 3); cap(c, r * 1.07, d + up * 0.34 - side * 0.26, a * 0.36, '#ffffff', 8, 1)
            if lid: t = np.radians(cross) * s; cap(c, r * 1.09, up * np.cos(t) - side * np.sin(t) - l * (0.75 - shut * 1.5), 78, lid, 14, 5)
        k = np.cumsum([0] + [len(o[0]) for o in out]); self.raw = np.concatenate([o[0] for o in out]).astype(np.float32), np.concatenate([o[1] + k[i] for i, o in enumerate(out)]), np.concatenate([o[2] for o in out]).astype(np.float32), np.clip(np.concatenate([o[3] for o in out]), 0, 1).astype(np.float32)

def tint(col, p): c = col(p) if callable(col) else hexc(col); return c if c.ndim == 2 else np.broadcast_to(c, (len(p), 3))
def grad(lo, hi, a, b, ax=1):
    """a colour ramp along an axis"""
    a0, b0 = hexc(lo), hexc(hi); return lambda p: a0 + (b0 - a0) * np.clip((p[:, ax] - a) / (b - a), 0, 1)[:, None] ** 1.0
def speck(col, amt=0.12, s=0.5): c = col if callable(col) else (lambda p, q=hexc(col): np.broadcast_to(q, (len(p), 3))); n = noise(s); return lambda p: c(p) * (1 + amt * n(p))[:, None]

def mesh(part, whole):
    f = part.field
    # find the piece on a coarse grid, then sculpt it on a fine one, looking closely only near the surface
    g = np.linspace(-110, 110, 46); X = np.stack(np.meshgrid(g, g + 60, g, indexing='ij'), -1).reshape(-1, 3).astype(np.float32); st = g[1] - g[0]
    near = X[f(X) < st * 1.1]
    if not len(near): raise ValueError('empty part ' + part.name)
    lo, hi = near.min(0) - st, near.max(0) + st
    for step in (1.6, 0.0):
        vox = step or part.voxel or max(0.45, (hi - lo).max() / 100); q = 4; big = [np.arange(lo[i], hi[i] + vox * q, vox * q, dtype=np.float32) for i in range(3)]
        d = f(np.stack(np.meshgrid(*big, indexing='ij'), -1).reshape(-1, 3)).reshape([len(a) for a in big])
        for i in range(3): d = np.repeat(d, q, axis=i)
        ax = [lo[i] + vox * np.arange(d.shape[i], dtype=np.float32) for i in range(3)]; ix = np.nonzero(np.abs(d) < vox * q * 2.1); P = np.stack([ax[i][ix[i]] for i in range(3)], -1)
        d[ix] = f(P); inside = np.stack([ax[i][w] for i, w in enumerate(np.nonzero(d < vox))], -1); lo, hi = inside.min(0) - vox * 3, inside.max(0) + vox * 3
    lo = np.array([a[0] for a in ax], np.float32)
    v, t, _, _ = marching_cubes(np.pad(d, 1, constant_values=9.0), 0.0); v = (v - 1) * vox + lo; t = t[:, ::-1]
    v = v.astype(np.float32); t = t.astype(np.int32)
    for agg in (3, 6, 9):
        if len(t) > part.tris * 1.05: v, t = fast_simplification.simplify(v, t, target_reduction=1 - part.tris / len(t), agg=agg)
    v = v.astype(np.float32)
    def grad_(p, e=0.18):
        o = np.zeros((len(p), 3), np.float32)
        for i in range(3): s = np.zeros(3, np.float32); s[i] = e; o[:, i] = f(p + s) - f(p - s)
        return o / np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-6)
    for _ in range(2): nrm = grad_(v); v = v - nrm * np.clip(f(v), -vox, vox)[:, None] * 0.8
    # drop slivers and unused points, make every face look outward
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; fn = np.cross(b - a, c - a); t = t[np.linalg.norm(fn, axis=1) > 1e-4]
    used, inv = np.unique(t, return_inverse=True); v = v[used]; t = inv.reshape(-1, 3); nrm = grad_(v)
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); flip = (fn * nrm[t].sum(1)).sum(1) < 0; t[flip] = t[flip][:, ::-1]
    _, col = part.field(v, True)
    if part.mat not in ('glow', 'glass'):
        occ = np.zeros(len(v), np.float32); w = 1.0
        for s in (1.2, 2.6, 5.0, 9.0): occ += w * np.clip(s - whole(v + nrm * s), 0, s) / s; w *= 0.72
        ground = np.clip((v[:, 1] + 1) / 9, 0, 1) * 0.25 + 0.75
        ao = np.clip(1.06 - occ * 0.40, 0.22, 1) * ground
        edge = np.clip((f(v - nrm * 1.3) + 1.3) * 0.5, -0.12, 0.22)  # worn, lighter ridges
        col = col * (0.55 * ao + 0.45 * ao ** 1.8)[:, None] + col * edge[:, None]
        col = col * np.array([1, 1, 1], np.float32) + (1 - ao)[:, None] * col * np.array([0.05, -0.02, 0.10], np.float32)  # shadows lean violet
    return v, t, nrm, np.clip(col, 0, 1)

def write(path, parts):
    """parts → one .glb. Positions are 16-bit, normals 8-bit, colours 16-bit (KHR_mesh_quantization)."""
    solid = [p for p in parts if not hasattr(p, 'raw') and p.mat not in ('glass', 'glow')]
    def whole(p):
        d = np.full(len(p), 1e3, np.float32)
        for q in solid: d = np.minimum(d, q.field(p, far=10.0))
        return d
    buf = bytearray(); views, accs, meshes, nodes, tri = [], [], [], [{'name': 'root', 'children': []}], 0
    mats = sorted({p.mat for p in parts}); index = {}
    def view(data, target):
        while len(buf) % 4: buf.append(0)
        views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(data), 'target': target}); buf.extend(data); return len(views) - 1
    for p in parts:
        v, t, n, c = p.raw if hasattr(p, 'raw') else mesh(p, whole); tri += len(t); q = v - p.at; mid = (q.max(0) + q.min(0)) / 2; s = float(np.abs(q - mid).max()) / 32000
        iv = np.round((q - mid) / s).astype(np.int16); N = len(v)
        a = np.zeros((N, 4), np.int16); a[:, :3] = iv; vp = view(a.tobytes(), 34962); views[-1]['byteStride'] = 8
        accs.append({'bufferView': vp, 'componentType': 5122, 'count': N, 'type': 'VEC3', 'min': iv.min(0).tolist(), 'max': iv.max(0).tolist()})
        a = np.zeros((N, 4), np.int8); a[:, :3] = np.round(n * 127); vn = view(a.tobytes(), 34962); views[-1]['byteStride'] = 4
        accs.append({'bufferView': vn, 'componentType': 5120, 'normalized': True, 'count': N, 'type': 'VEC3'})
        a = np.full((N, 4), 65535, np.uint16); a[:, :3] = np.round(c * 65535); vc = view(a.tobytes(), 34962); views[-1]['byteStride'] = 8
        accs.append({'bufferView': vc, 'componentType': 5123, 'normalized': True, 'count': N, 'type': 'VEC4'})
        ti = view(t.astype(np.uint16).tobytes(), 34963); accs.append({'bufferView': ti, 'componentType': 5123, 'count': t.size, 'type': 'SCALAR'}); k = len(accs)
        meshes.append({'primitives': [{'attributes': {'POSITION': k - 4, 'NORMAL': k - 3, 'COLOR_0': k - 2}, 'indices': k - 1, 'material': mats.index(p.mat)}]})
        par, _, nm = p.name.rpartition('/'); geo = {'mesh': len(meshes) - 1, 'translation': mid.tolist(), 'scale': [s] * 3}
        if p.name in index: nodes.append(geo); nodes[index[p.name][0]]['children'].append(len(nodes) - 1); continue  # a second material on the same piece
        pn, pa = index[par] if par else (0, V(0, 0, 0)); nodes.append({'name': nm, 'translation': (p.at - pa).tolist(), 'children': [len(nodes) + 1]}); index[p.name] = (len(nodes) - 1, p.at); nodes[pn]['children'].append(len(nodes) - 1); nodes.append(geo)
    while len(buf) % 4: buf.append(0)
    js = {'asset': {'version': '2.0', 'generator': 'deepmaw sculpt'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': nodes, 'meshes': meshes, 'materials': [{'name': m} for m in mats], 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(buf)}]}
    j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as o: o.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(j) + 8 + len(buf)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(buf), b'BIN\0') + bytes(buf))
    return tri, 28 + len(j) + len(buf)
