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

import json, struct
def gltf_to_glb(z, base, name, out):
    """a .gltf + .bin from a Quaternius zip into one compact .glb, with its image references removed (the game binds
    our recoloured textures by material name, so the pack's own PNGs are never shipped)"""
    j = json.loads(z.read(base + name + '.gltf')); binname = j['buffers'][0]['uri']; data = z.read(base + binname)
    j.pop('images', None); j.pop('textures', None); j.pop('samplers', None)
    for m in j.get('materials', []):
        pbr = m.get('pbrMetallicRoughness', {}); pbr.pop('baseColorTexture', None); pbr.pop('metallicRoughnessTexture', None)
        m.pop('normalTexture', None); m.pop('occlusionTexture', None); m.pop('emissiveTexture', None)
    j['buffers'] = [{'byteLength': len(data)}]
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4); data += b'\0' * ((4 - len(data) % 4) % 4)
    glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(data)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(data), 0x004E4942) + data
    open(out, 'wb').write(glb); return len(glb)

QV_PIECES = """Wall_Plaster_Straight Wall_Plaster_Window_Wide_Round Wall_Plaster_Window_Thin_Round Wall_Plaster_Door_Round Wall_Plaster_WoodGrid
Wall_UnevenBrick_Straight Wall_UnevenBrick_Window_Wide_Round Wall_UnevenBrick_Window_Thin_Round Wall_UnevenBrick_Door_Round Wall_Arch Wall_BottomCover
Corner_Exterior_Brick Corner_Exterior_Wood Window_Wide_Round1 Window_Thin_Round1 WindowShutters_Wide_Round_Open WindowShutters_Thin_Round_Closed WindowShutters_Wide_Round_Closed
Door_1_Round Door_2_Round DoorFrame_Round_Brick Balcony_Cross_Straight Balcony_Simple_Straight Overhang_Plaster_Long Overhang_UnevenBrick_Long
Roof_RoundTiles_4x4 Roof_RoundTiles_4x6 Roof_RoundTiles_4x8 Roof_RoundTiles_6x6 Roof_RoundTiles_6x8 Roof_RoundTiles_6x10 Roof_RoundTiles_8x8 Roof_RoundTiles_8x10 Roof_Tower_RoundTiles Roof_Dormer_RoundTile
Roof_Front_Brick4 Roof_Front_Brick6 Roof_Front_Brick8 Prop_Chimney Prop_Chimney2 Prop_Vine1 Prop_Vine2 Prop_Vine4 Prop_Vine6 Prop_MetalFence_Ornament Prop_MetalFence_Simple Prop_Wagon Prop_Crate Prop_Support
Stairs_Exterior_Straight Stairs_Exterior_Platform Floor_Brick Floor_UnevenBrick Floor_WoodDark""".split()
QP_PIECES = """Barrel Barrel_Apples Bag Banner_1 Banner_2 Bench BookGroup_Medium_1 BookGroup_Small_2 Book_Stack_1 Bookcase_2 Bottle_1 Bucket_Wooden_1 CandleStick CandleStick_Stand CandleStick_Triple
Cauldron Chain_Coil Chair_1 Chest_Wood Coin_Pile Crate_Wooden Crate_Metal FarmCrate_Apple FarmCrate_Empty Key_Gold Lantern_Wall Mug Pot_1 Potion_1 Potion_2 Potion_4 Pouch_Large Rope_1 Rope_3
Scroll_1 Scroll_2 Shelf_Arch Shelf_Small_Bottles SmallBottles_1 Stall_Cart_Empty Stall_Empty Stool Table_Large Torch_Metal Vase_2 Vase_4 Vase_Rubble_Medium Workbench""".split()

def quat_models():
    for slug, zipname, base, pieces, pack, tex in [
        ('medievalvillagemegakit', 'Medieval_Village_MegaKit[Standard].zip', 'Medieval Village MegaKit[Standard]/glTF/', QV_PIECES, 'qv',
         ['Brick', 'Plaster', 'RedBrick', 'RockTrim', 'RoundTiles', 'UnevenBrick', 'WoodTrim', 'MetalOrnaments']),
        ('fantasypropsmegakit', 'Fantasy_Props_MegaKit[Standard].zip', 'Exports/glTF/', QP_PIECES, 'qp', ['Trim_Props', 'Trim_Furniture', 'Trim_Metal', 'Trim_Cloth'])]:
        z = zipfile.ZipFile(os.path.join(SRC, 'quat', slug, zipname)); out = os.path.join(ROOT, 'src', 'assets', 'models', pack); os.makedirs(out, exist_ok=True)
        total = sum(gltf_to_glb(z, base, n, os.path.join(out, n + '.glb')) for n in pieces)
        print(pack, len(pieces), 'models', total // 1024, 'KB')
        # the shared texture sets, recoloured toward the Nexus palette (desaturated, cooled toward violet, darkened)
        names = z.namelist()
        def img(n): return Image.open(io.BytesIO(z.read(base + n))).convert('RGB')
        for t in tex:
            dst = os.path.join(ROOT, 'src', 'assets', 'textures', pack); os.makedirs(dst, exist_ok=True)
            bc = f'T_{t}_BaseColor.png'
            if base + bc in names:
                g = grade(img(bc), 0.45, (0.92, 0.9, 1.04), 1.05, 0.78); g.resize((1024, 1024), Image.LANCZOS).save(os.path.join(dst, f'{t}_color.jpg'), 'JPEG', quality=80, optimize=True)
            for kind, size in [('Normal', 1024), ('ORM', 512), ('Roughness', 512)]:
                fn = f'T_{t}_{kind}.png'
                if base + fn in names: img(fn).resize((size, size), Image.LANCZOS).save(os.path.join(dst, f'{t}_{kind.lower()}.jpg'), 'JPEG', quality=82, optimize=True)
        if pack == 'qv':
            leaf = Image.open(io.BytesIO(z.read(base + 'T_VineLeaf_png.png'))).convert('RGBA'); r, g2, b, a = leaf.split()
            rgb = grade(Image.merge('RGB', (r, g2, b)), 0.55, (0.8, 0.95, 0.95), 1.0, 0.7); rgb.putalpha(a)
            rgb.resize((256, 256), Image.LANCZOS).save(os.path.join(ROOT, 'src', 'assets', 'textures', 'qv', 'VineLeaf.png'), optimize=True)
        print(pack, 'textures', sum(os.path.getsize(os.path.join(dst, f)) for f in os.listdir(dst)) // 1024, 'KB')

CLIPS = ['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Jump_Start', 'Jump_Loop', 'Jump_Land', 'Interact', 'Idle_Talking_Loop', 'Swim_Fwd_Loop']
def prune_anims(data, keep, out):
    """keep only the skeleton and the named animation clips of a .glb (no meshes, skins or materials)"""
    jl = struct.unpack('<I', data[12:16])[0]; j = json.loads(data[20:20 + jl]); bl = struct.unpack('<I', data[20 + jl:24 + jl])[0]; bin_ = data[28 + jl:28 + jl + bl]
    j['animations'] = [a for a in j['animations'] if a['name'] in keep]
    for n in j['nodes']: n.pop('mesh', None); n.pop('skin', None)
    for k in ['meshes', 'skins', 'materials', 'textures', 'images', 'samplers']: j.pop(k, None)
    SIZE = {5126: 4, 5123: 2, 5125: 4, 5121: 1, 5120: 1, 5122: 2}; N = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
    used = sorted({i for a in j['animations'] for sm in a['samplers'] for i in (sm['input'], sm['output'])})
    remap, accs, views, buf = {}, [], [], bytearray()
    for i in used:
        a = dict(j['accessors'][i]); bv = j['bufferViews'][a['bufferView']]; assert 'byteStride' not in bv
        n = a['count'] * SIZE[a['componentType']] * N[a['type']]; off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        while len(buf) % 4: buf.append(0)
        views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': n}); buf += bin_[off:off + n]
        a['bufferView'] = len(views) - 1; a.pop('byteOffset', None); remap[i] = len(accs); accs.append(a)
    for a in j['animations']:
        for sm in a['samplers']: sm['input'] = remap[sm['input']]; sm['output'] = remap[sm['output']]
    j['accessors'] = accs; j['bufferViews'] = views; j['buffers'] = [{'byteLength': len(buf)}]
    while len(buf) % 4: buf.append(0)
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf)
    open(out, 'wb').write(glb); return len(glb)

def diver():
    """the Diver: Quaternius Universal Base Character (rigged, CC0) and nine clips of the Universal Animation Library (CC0)"""
    out = os.path.join(ROOT, 'src', 'assets', 'models', 'char'); os.makedirs(out, exist_ok=True)
    z = zipfile.ZipFile(os.path.join(SRC, 'quat', 'universalbasecharacters', 'Universal_Base_Characters[Standard].zip'))
    print('body', gltf_to_glb(z, 'Universal Base Characters[Standard]/Base Characters/Godot - UE/', 'Superhero_Male_FullBody', os.path.join(out, 'body.glb')) // 1024, 'KB')
    z = zipfile.ZipFile(os.path.join(SRC, 'quat', 'universalanimationlibrary', 'Universal_Animation_Library[Standard].zip'))
    print('anims', prune_anims(z.read('Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb'), CLIPS, os.path.join(out, 'anims.glb')) // 1024, 'KB')

def people():
    """NPC bodies and hair: Quaternius Universal Base Characters (CC0). Textures resized to JPEG; hair is greyscale (tinted in code)"""
    out = os.path.join(ROOT, 'src', 'assets', 'models', 'char'); tex = os.path.join(ROOT, 'src', 'assets', 'textures', 'char'); os.makedirs(tex, exist_ok=True)
    z = zipfile.ZipFile(os.path.join(SRC, 'quat', 'universalbasecharacters', 'Universal_Base_Characters[Standard].zip'))
    base = 'Universal Base Characters[Standard]/Base Characters/Godot - UE/'
    print('body_f', gltf_to_glb(z, base, 'Superhero_Female_FullBody', os.path.join(out, 'body_f.glb')) // 1024, 'KB')
    hb = 'Universal Base Characters[Standard]/Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/'
    for n in ['Hair_SimpleParted', 'Hair_Long', 'Hair_Buns', 'Eyebrows_Female']:
        print(n, gltf_to_glb(z, hb, n, os.path.join(out, n.lower() + '.glb')) // 1024, 'KB')
    def img(path): return Image.open(io.BytesIO(z.read(path)))
    img(base + 'T_Superhero_Female_Dark_BaseColor.png').convert('RGB').resize((1024, 1024), Image.LANCZOS).save(os.path.join(tex, 'skin_f.jpg'), 'JPEG', quality=85, optimize=True)
    img(base + 'T_Superhero_Female_Normal.png').convert('RGB').resize((1024, 1024), Image.LANCZOS).save(os.path.join(tex, 'skin_f_normal.jpg'), 'JPEG', quality=82, optimize=True)
    img(base + 'T_Hair_1_BaseColor.png').convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(tex, 'hair.jpg'), 'JPEG', quality=85, optimize=True)
    img(base + 'T_Hair_2_BaseColor.png').convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(tex, 'hair2.jpg'), 'JPEG', quality=85, optimize=True)
    img(base + 'T_Eye_Brown.png').convert('RGB').resize((256, 256), Image.LANCZOS).save(os.path.join(tex, 'eye.jpg'), 'JPEG', quality=88, optimize=True)
    for f in sorted(os.listdir(tex)): print(' ', f, os.path.getsize(os.path.join(tex, f)) // 1024, 'KB')

JOBS = {'people': people, 'diver': diver, 'iron-terrain': iron_terrain, 'iron-village': iron_village, 'kenney-models': kenney_models, 'quat-models': quat_models}
for j in sys.argv[2:]: JOBS[j]()
