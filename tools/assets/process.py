"""Process downloaded CC0 assets into the game (see docs/assets.md for the rules and the log).

Usage: python3 -I tools/assets/process.py <download_dir> <job> [<job> ...]
  download_dir: a scratch folder holding the raw downloads (acg/<Id>.zip, kenney/<kit>.zip); never the repo.
Jobs: 'iron-terrain' (ambientCG materials graded toward the Iron Tide palette).
Every output is resized, recoloured or graded to our palette (docs/art-direction.md) before it is committed.
"""
import sys, os, io, zipfile
from PIL import Image, ImageOps, ImageEnhance

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SRC = sys.argv[1]

def acg(asset, kind):
    z = zipfile.ZipFile(os.path.join(SRC, 'acg', asset + '.zip'))
    name = [n for n in z.namelist() if n.endswith('_' + kind + '.jpg')][0]
    return Image.open(io.BytesIO(z.read(name))).convert('RGB')

def grade(img, sat=0.8, tint=(1.0, 1.0, 1.0), contrast=1.0, bright=1.0):
    """A colour grade, not a recolour: keeps the photo's realism, pulls it toward a world's palette."""
    img = ImageEnhance.Color(img).enhance(sat)
    img = ImageEnhance.Contrast(img).enhance(contrast)
    img = ImageEnhance.Brightness(img).enhance(bright)
    r, g, b = img.split()
    return Image.merge('RGB', tuple(ch.point(lambda v, k=k: min(255, round(v * k))) for ch, k in zip((r, g, b), tint)))

def save(img, rel, size, q=82):
    out = os.path.join(ROOT, 'src', 'assets', 'textures', rel)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    img.resize((size, size), Image.LANCZOS).save(out, 'JPEG', quality=q, optimize=True)
    print(rel, os.path.getsize(out))

def iron_terrain():
    # Iron Tide palette (docs/art-direction.md): mud #4a3b2a, gunmetal #3b4148, rust #8a4a26, smoke #d8d0c0.
    jobs = [  # (asset, name, saturation, tint, contrast, brightness)
        ('Grass004', 'grass', 0.72, (0.98, 1.0, 0.9), 1.0, 0.92),
        ('Ground037', 'dirt', 0.8, (1.02, 0.98, 0.92), 1.0, 0.95),
        ('Ground054', 'mud', 0.75, (1.0, 0.95, 0.88), 1.05, 0.85),
        ('Rock030', 'rock', 0.6, (0.98, 0.98, 1.0), 1.05, 0.95),
        ('Gravel022', 'gravel', 0.6, (1.0, 0.98, 0.95), 1.0, 0.95),
        ('Rust004', 'rust', 0.85, (1.0, 0.95, 0.9), 1.05, 0.9),
        ('Bark014', 'bark', 0.7, (1.0, 0.97, 0.92), 1.0, 0.9),
    ]
    for asset, name, sat, tint, con, br in jobs:
        save(grade(acg(asset, 'Color'), sat, tint, con, br), f'iron/{name}_color.jpg', 1024, 80)
        save(acg(asset, 'NormalGL'), f'iron/{name}_normal.jpg', 512, 80)

def iron_village():
    # village walls and roofs for Iron Tide: weathered, muddy, smoke-stained
    for asset, name, sat, tint, con, br in [
        ('Bricks105', 'bricks', 0.7, (1.0, 0.95, 0.9), 1.0, 0.85), ('PaintedPlaster017', 'plaster', 0.55, (1.0, 0.97, 0.92), 1.05, 0.85),
        ('RoofingTiles013A', 'roof', 0.65, (1.0, 0.94, 0.9), 1.05, 0.85), ('WoodSiding008', 'siding', 0.6, (1.0, 0.96, 0.9), 1.0, 0.85),
        ('Concrete034', 'concrete', 0.5, (1.0, 0.99, 0.97), 1.05, 0.9)]:
        save(grade(acg(asset, 'Color'), sat, tint, con, br), f'iron/{name}_color.jpg', 512, 80)
        save(acg(asset, 'NormalGL'), f'iron/{name}_normal.jpg', 256, 78)

import colorsys, shutil
MODELS = {
    'nature': ('nature-kit', 'Models/GLTF format/', '''tree_pineTallA_detailed tree_pineTallB_detailed tree_pineTallC_detailed tree_pineTallD_detailed tree_pineRoundA tree_pineRoundC tree_pineRoundE
        tree_oak tree_oak_dark tree_detailed tree_detailed_dark tree_fat tree_default tree_tall tree_tall_dark tree_thin tree_simple_dark
        plant_bush plant_bushLarge plant_bushDetailed plant_bushSmall grass grass_large grass_leafs grass_leafsLarge flower_redA flower_yellowA flower_purpleA
        rock_largeA rock_largeB rock_largeC rock_largeD rock_largeE rock_largeF rock_tallA rock_tallB rock_tallC rock_tallE rock_smallA rock_smallC rock_smallFlatA
        stone_largeA stone_largeC stone_tallA stone_tallC cliff_large_rock cliff_block_rock cliff_top_rock cliff_half_rock cliff_corner_rock
        stump_old stump_round log log_large log_stack log_stackLarge fence_simple fence_planks fence_gate mushroom_redGroup mushroom_tanGroup
        hanging_moss lily_large lily_small statue_head statue_column statue_columnDamaged statue_obelisk statue_ring pot_large sign bridge_wood'''),
    'town': ('fantasy-town-kit', 'Models/GLB format/', '''cart cart-high fence fence-broken fence-gate lantern banner-red banner-green stall stall-red stall-green stall-bench stall-stool
        windmill watermill wheel chimney pillar-stone pillar-wood planks rock-large rock-wide stairs-stone tree-crooked tree-high-crooked hedge hedge-large
        overhang poles balcony-wall-fence fountain-round-detail wall-broken wall-wood-broken'''),
    'survival': ('survival-kit', 'Models/GLB format/', '''barrel barrel-open box box-large box-large-open bucket campfire-pit chest fence-fortified metal-panel metal-panel-screws
        resource-planks resource-stone resource-wood signpost tent tent-canvas tree-log workbench workbench-anvil structure-canvas'''),
    'graveyard': ('graveyard-kit', 'Models/GLB format/', '''bench bench-damaged candle candle-multiple column-large cross crypt crypt-small debris debris-wood fire-basket gravestone-cross
        gravestone-round gravestone-broken iron-fence iron-fence-border iron-fence-border-column iron-fence-damaged lantern-candle lantern-glass lightpost-double
        lightpost-single pillar-large pillar-obelisk pine pine-crooked pine-fall stone-wall stone-wall-column stone-wall-damaged urn-round urn-square trunk hay-bale'''),
    'pirate': ('pirate-kit', 'Models/GLB format/', '''barrel boat-row-large boat-row-small bottle-large cannon cannon-ball chest crate crate-bottles mast mast-ropes ship-wreck
        ship-small structure-platform-dock structure-platform-dock-small platform-planks rocks-a rocks-b rocks-c tower-watch'''),
}

def recolor_colormap(img, mode):
    """'nexus': hue families into the Nexus palette (as for the Castle Kit); 'iron': a desaturated, muddy grade."""
    if mode == 'iron':
        return grade(img.convert('RGB'), 0.55, (1.0, 0.95, 0.86), 1.0, 0.82)
    def hexc(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
    def ramp(stops):
        pts = [(p, hexc(c)) for p, c in stops]; lut = []
        for i in range(256):
            x = i / 255
            for (p0, c0), (p1, c1) in zip(pts, pts[1:]):
                if p0 <= x <= p1:
                    k = (x - p0) / (p1 - p0 or 1); lut.append(tuple(round(c0[j] + (c1[j] - c0[j]) * k) for j in range(3))); break
        return lut
    fam = {'grey': ramp([(0, '#0d0a14'), (0.35, '#1e1a2a'), (0.7, '#3a3446'), (1, '#6a6470')]), 'wood': ramp([(0, '#0d0a14'), (0.4, '#241a20'), (0.75, '#3e2e30'), (1, '#5e4c48')]),
           'red': ramp([(0, '#0d0a14'), (0.6, '#3a1820'), (1, '#5a1f2a')]), 'cool': ramp([(0, '#0d0a14'), (0.5, '#2a2640'), (1, '#4a4466')]),
           'green': ramp([(0, '#0d0a14'), (0.4, '#1f2a2a'), (0.75, '#3a5a54'), (1, '#4f8a7d')]), 'gold': ramp([(0, '#2a1a10'), (0.7, '#a86a30'), (1, '#ffb35a')])}
    im = img.convert('RGB'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b = px[x, y]; h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255); h *= 360
            f = 'grey' if s < 0.2 or l > 0.92 else 'grey' if (h < 50 and l > 0.62) else 'red' if (h < 12 or h > 340) else 'wood' if h < 42 else 'gold' if h < 60 else 'green' if h < 170 else 'cool'
            px[x, y] = fam[f][min(255, round(l * 255 * 0.92))]
    return im

def kenney_models():
    for pack, (kit, folder, names) in MODELS.items():
        z = zipfile.ZipFile(os.path.join(SRC, 'kenney', kit + '.zip'))
        out = os.path.join(ROOT, 'src', 'assets', 'models', pack); os.makedirs(out, exist_ok=True)
        total = 0
        for n in names.split():
            data = z.read(folder + n + '.glb'); open(os.path.join(out, n + '.glb'), 'wb').write(data); total += len(data)
        cm = [x for x in z.namelist() if x.startswith(folder) and x.endswith('colormap.png')]
        if cm:
            img = Image.open(io.BytesIO(z.read(cm[0])))
            for mode in ('nexus', 'iron'):
                p = os.path.join(ROOT, 'src', 'assets', 'textures', 'kenney', f'{pack}-{mode}.png'); os.makedirs(os.path.dirname(p), exist_ok=True)
                recolor_colormap(img, mode).quantize(64).save(p, optimize=True)
        print(pack, len(names.split()), 'models', total // 1024, 'KB', 'colormap' if cm else 'material colours')

JOBS = {'iron-terrain': iron_terrain, 'iron-village': iron_village, 'kenney-models': kenney_models}
for j in sys.argv[2:]: JOBS[j]()
