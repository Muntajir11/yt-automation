# Fetch real assets with their licences (append to assets/credits_<act>.json). Slow and polite: Wikimedia rate-limits.
#   wiki   <act> <key> "<Wikipedia title>"              a person's lead photo (1000 px)        -> assets-in/<act>/<key>.jpg
#   ov     <act> "<query>" [n]                          list Openverse photos (id, size, licence, title)
#   ovget  <act> <key> <openverse id prefix> "<query>"  download one listed Openverse photo   -> assets-in/<act>/<key>.jpg
#   fandom <act> <key> <wiki> "<File name>"             a still from a fan wiki (e.g. marvelcinematicuniverse, xmenmovies)
#   fandomls <wiki> <prefix>                            list a fan wiki's files starting with prefix
#   sfx    <act> "<query>" [n]                          list Openverse recordings (CC0 / CC BY)
#   sfxget <act> <name> <openverse id prefix> "<query>" download one recording               -> sfx_real/<act>_<name>.mp3
# Run from film/full with any python:  python tools/fetch.py wiki a1 russo_joe "Joe Russo"
import json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); FULL = os.path.dirname(HERE); EP = os.path.join(FULL, '..', '..')
ENV = os.path.join(EP, '..', '..', '.env')
UA = {'User-Agent': next((l.split('=', 1)[1].strip().strip('"') for l in open(ENV, encoding='utf8') if l.startswith('WIKIMEDIA_USER_AGENT=')), 'episode-research/1.0')}
def fetch(u):
    for k in range(6):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(10 * (k + 1))
    raise SystemExit('rate limited: ' + u)
def credit(act, key, info):
    p = os.path.join(FULL, 'assets', f'credits_{act}.json'); d = json.load(open(p, encoding='utf8')) if os.path.exists(p) else {}
    d[key] = info; json.dump(d, open(p, 'w', encoding='utf8'), indent=1, ensure_ascii=False)
def outdir(act):
    d = os.path.join(EP, 'assets-in', act); os.makedirs(d, exist_ok=True); return d
def wthumb(u, px=1280):
    m = re.match(r'(https://upload\.wikimedia\.org/wikipedia/commons)/(\w)/(\w\w)/([^?]+)', u)
    return f'{m[1]}/thumb/{m[2]}/{m[3]}/{m[4]}/{px}px-{m[4]}' if m else u
def ov(kind, q, n=12):
    return json.loads(fetch(f'https://api.openverse.org/v1/{kind}/?page_size={n}&license_type=commercial&q=' + urllib.parse.quote(q)))['results']
cmd, a = sys.argv[1], sys.argv[2:]
if cmd == 'wiki':
    act, key, title = a
    d = json.loads(fetch('https://en.wikipedia.org/w/api.php?format=json&action=query&prop=pageimages&piprop=thumbnail|name&pithumbsize=1000&redirects=1&titles=' + urllib.parse.quote(title)))
    p = list(d['query']['pages'].values())[0]
    if 'thumbnail' not in p: raise SystemExit(f'no lead photo on Wikipedia for {title}')
    time.sleep(1.5); m = json.loads(fetch('https://en.wikipedia.org/w/api.php?format=json&action=query&prop=imageinfo&iiprop=extmetadata&titles=' + urllib.parse.quote('File:' + p['pageimage'])))
    md = list(m['query']['pages'].values())[0].get('imageinfo', [{}])[0].get('extmetadata', {}); strip = lambda s: re.sub('<[^>]+>', '', s or '').strip()
    time.sleep(1.5); open(os.path.join(outdir(act), key + '.jpg'), 'wb').write(fetch(p['thumbnail']['source']))
    credit(act, key, dict(person=title, file='File:' + p['pageimage'], licence=strip(md.get('LicenseShortName', {}).get('value')), author=strip(md.get('Artist', {}).get('value'))[:120]))
    print('saved', key, '|', strip(md.get('LicenseShortName', {}).get('value')))
elif cmd in ('ov', 'sfx'):
    act, q = a[0], a[1]; n = int(a[2]) if len(a) > 2 else 12
    for r in ov('images' if cmd == 'ov' else 'audio', q, n):
        size = f"{r.get('width')}x{r.get('height')}" if cmd == 'ov' else f"{(r.get('duration') or 0) / 1000:.1f}s"
        print(r['id'][:8], size, r['license'], r['license_version'], '|', r['title'][:70])
elif cmd in ('ovget', 'sfxget'):
    act, key, rid, q = a
    r = next(x for x in ov('images' if cmd == 'ovget' else 'audio', q, 20) if x['id'].startswith(rid))
    if cmd == 'ovget':
        try: data = fetch(wthumb(r['url']))
        except Exception: data = fetch(r['url'])
        open(os.path.join(outdir(act), key + '.jpg'), 'wb').write(data)
    else:
        open(os.path.join(FULL, 'sfx_real', f'{act}_{key}.mp3'), 'wb').write(fetch(r['url']))
    credit(act, key, dict(title=r['title'], creator=r.get('creator'), licence=f"CC {r['license'].upper()} {r['license_version']}", page=r.get('foreign_landing_url')))
    print('saved', key, '|', r['license'], r['license_version'], '|', r['title'][:60])
elif cmd == 'fandom':
    act, key, wiki, name = a
    d = json.loads(fetch(f'https://{wiki}.fandom.com/api.php?action=query&format=json&prop=imageinfo&iiprop=url&titles=' + urllib.parse.quote('File:' + name)))
    url = list(d['query']['pages'].values())[0]['imageinfo'][0]['url']; ext = os.path.splitext(name)[1].lower() or '.jpg'
    open(os.path.join(outdir(act), key + ext), 'wb').write(fetch(url))
    credit(act, key, dict(source=f'{wiki}.fandom.com film/TV still (copyrighted; the user accepted the risk)', file=name))
    print('saved', key + ext)
elif cmd == 'fandomls':
    wiki, prefix = a
    d = json.loads(fetch(f'https://{wiki}.fandom.com/api.php?action=query&format=json&list=allimages&ailimit=60&aiprop=size&aiprefix=' + urllib.parse.quote(prefix)))
    for i in d['query']['allimages']: print(i['name'], i['width'], i['height'])
else:
    raise SystemExit(__doc__ if False else 'commands: wiki ov ovget fandom fandomls sfx sfxget')
