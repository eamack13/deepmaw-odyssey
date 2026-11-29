"""Download a free Quaternius pack via itch.io into a scratch folder, after checking its licence on the live page.

Usage: python3 -I tools/assets/fetch_itch.py <scratch_dir> <quaternius-pack-slug> [...]
  e.g. stylizednaturemegakit fantasypropsmegakit animatedtanks
It never writes into the repository; tools/assets/process.py picks things up from the scratch folder.
"""
import sys, os, re, json, http.cookiejar, urllib.request, urllib.parse

UA = {'User-Agent': 'Mozilla/5.0'}
def opener():
    cj = http.cookiejar.CookieJar(); return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
def get(op, url, data=None):
    req = urllib.request.Request(url, data=urllib.parse.urlencode(data).encode() if data else None, headers=UA)
    with op.open(req, timeout=120) as r: return r.read()

def fetch(dest, slug):
    op = opener()
    page = get(op, f'https://quaternius.com/packs/{slug}.html').decode('utf8', 'ignore')
    if 'publicdomain/zero' not in page and 'CC0' not in page: print(slug, 'NO CC0 on the live page: skipped'); return
    m = re.search(r"window\.open\('(https://quaternius\.itch\.io/[^']+)'", page)
    if not m: print(slug, 'no itch link found'); return
    itch = m.group(1)
    pur = get(op, itch + '/purchase').decode('utf8', 'ignore')
    csrf = re.search(r'csrf_token" value="([^"]+)"', pur).group(1)
    url = json.loads(get(op, itch + '/download_url', {'csrf_token': csrf}))['url']
    dl = get(op, url).decode('utf8', 'ignore')
    csrf = re.search(r'csrf_token" value="([^"]+)"', dl).group(1)
    ups = re.findall(r'data-upload_id="(\d+)"', dl); names = re.findall(r'<strong title="([^"]+)" class="name"', dl)
    os.makedirs(os.path.join(dest, 'quat', slug), exist_ok=True)
    for uid, name in zip(ups, names):
        meta = json.loads(get(op, f'{itch}/file/{uid}?source=game_download', {'csrf_token': csrf}))
        data = get(op, meta['url'])
        out = os.path.join(dest, 'quat', slug, re.sub(r'[^A-Za-z0-9._\[\]-]+', '_', name)); open(out, 'wb').write(data)
        print(slug, 'CC0 confirmed;', name, len(data) // 1024, 'KB')

for s in sys.argv[2:]:
    try: fetch(sys.argv[1], s)
    except Exception as e: print(s, 'FAILED:', e)
