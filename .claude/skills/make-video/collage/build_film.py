# Episode 27 full film, built from per-act modules in acts/ (act0_cold.py ... act7.py, act8_end.py) on the approved
# pilot-v4 look. One page (index.html) on one clock, one mix (assets/mix.wav).
#
# An act module defines (all times in seconds on the film clock, from the spoken words):
#   ID = 'a3'                                  prefix every element id with it (a3-...)
#   def times(W, L, LE, END): -> dict          W(line, 'word', k=1, end=False), L(n)/LE(n) start/end of line n (1..45)
#   PLATES, SCENES, CAPS, OVL, CSS, JS         strings; JS sees `t` (its times) and the shared helpers in kit/shared.js
#   def cues(t): -> [(sound, time, gain[, pan]), ...]   real recordings from sfx_real/ (see SOUNDS)
#   def music(t, M): adds score events with M.ev / M.hit / M.groove / M.spy / M.swell (sampled instruments)
#   def hud(t): -> [dict(t=, av=0..4, bpm=72|'FLAT'|None, st='STATUS: ...'), ...]   DISNEY'S ACCOUNTANT states
#   def silences(t): -> [(time, seconds), ...]  hard mutes of music + foley (the dead-silence cuts)
# Run with the scratch venv python:  build_film.py [--no-audio]
import importlib.util, json, os, re, subprocess, sys
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(HERE, 'assets')
WJ = json.load(open(os.path.join(HERE, 'words.json')))
WORDS, LINES = WJ['words'], WJ['lines']
FPS = 24
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())

def W(line, *prefixes, k=1, end=False):
    ws = [w for w in WORDS if w['line'] == line]
    for p in prefixes:
        hits = [w for w in ws if norm(w['text']) == p] or [w for w in ws if norm(w['text']).startswith(p)]
        if len(hits) >= k: return round(hits[k - 1]['end' if end else 'start'], 3)
    raise SystemExit(f'line {line}: none of {prefixes}: {[w["text"] for w in ws]}')
L = lambda n: round(LINES[n - 1][0], 3)
LE = lambda n: round(LINES[n - 1][1], 3)
END = round(round((WJ['total'] + 20.0) * FPS) / FPS, 4)          # the voice, then a 20 s end screen

def arg(name):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else None
ONLY = arg('--acts').split(',') if arg('--acts') else None          # build only these act ids (a preview)
OUTDIR = os.path.join(HERE, '..', arg('--out')) if arg('--out') else HERE   # write index.html there (a preview project)
ACTS = []
for f in sorted(os.listdir(os.path.join(HERE, 'acts'))):
    if f.endswith('.py') and f[:3] == 'act' and (not ONLY or any(f.startswith(f'act{x[1:]}') for x in ONLY)):
        spec = importlib.util.spec_from_file_location(f[:-3], os.path.join(HERE, 'acts', f)); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        m.T = m.times(W, L, LE, END); ACTS.append(m)
print('acts:', [m.ID for m in ACTS], 'END', END)

# ---------- layer 0: plates each act asks for (PLATE_SPECS = [(source in assets-in/plates, name, brightness, blur), ...]) ----------
from PIL import Image, ImageEnhance, ImageFilter, ImageDraw
os.makedirs(os.path.join(A, 'plates'), exist_ok=True)
PL = os.path.join(HERE, '..', '..', 'assets-in', 'plates')
def plate(src, out, bright=.55, blur=3.0, sat=.85):
    im = Image.open(os.path.join(PL, src)).convert('RGB'); W0, H0 = 2340, 1316
    s = max(W0 / im.width, H0 / im.height); im = im.resize((int(im.width * s + 1), int(im.height * s + 1)), Image.LANCZOS)
    im = im.crop(((im.width - W0) // 2, (im.height - H0) // 2, (im.width - W0) // 2 + W0, (im.height - H0) // 2 + H0))
    im = ImageEnhance.Color(im).enhance(sat); im = ImageEnhance.Brightness(im).enhance(bright)
    if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
    v = Image.new('L', (W0, H0), 0); ImageDraw.Draw(v).ellipse((-W0 * .25, -H0 * .3, W0 * 1.25, H0 * 1.3), fill=255)
    v = v.filter(ImageFilter.GaussianBlur(220)); im = Image.composite(im, Image.new('RGB', (W0, H0), (6, 7, 9)), v)
    im.save(os.path.join(A, 'plates', out), quality=90)
for m in ACTS:
    for spec in getattr(m, 'PLATE_SPECS', []):
        src, out = spec[0], spec[1]
        dst = os.path.join(A, 'plates', out)
        if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(os.path.join(PL, src)) or '--plates' in sys.argv:
            plate(src, out, *spec[2:])

# ---------- picture ----------
def face(i):   # the accountant: 0 calm with coffee, 1 sweating, 2 panicking, 3 critical, 4 flatlined
    eyes = {0: '<circle cx="19" cy="22" r="2.4"/><circle cx="29" cy="22" r="2.4"/>', 1: '<circle cx="19" cy="22" r="2.6"/><circle cx="29" cy="22" r="2.6"/>',
            2: '<circle cx="19" cy="22" r="3.4" fill="#fff" stroke="#111"/><circle cx="29" cy="22" r="3.4" fill="#fff" stroke="#111"/><circle cx="19" cy="22" r="1.2"/><circle cx="29" cy="22" r="1.2"/>',
            3: '<circle cx="19" cy="22" r="3" fill="#ff2a2a"/><circle cx="29" cy="22" r="3" fill="#ff2a2a"/>',
            4: '<path d="M16 19 L22 25 M22 19 L16 25 M26 19 L32 25 M32 19 L26 25" stroke="#111" stroke-width="2"/>'}[i]
    mouth = {0: '<path d="M19 31 Q24 34 29 31" stroke="#111" stroke-width="1.8" fill="none"/>', 1: '<path d="M19 33 Q24 30 29 33" stroke="#111" stroke-width="1.8" fill="none"/>',
             2: '<ellipse cx="24" cy="33" rx="4" ry="5" fill="#3a0d0d"/>', 3: '<ellipse cx="24" cy="33" rx="5" ry="6" fill="#3a0d0d"/>',
             4: '<path d="M19 33 H29" stroke="#111" stroke-width="2"/>'}[i]
    extra = {0: '<rect x="33" y="31" width="9" height="11" rx="2" fill="#e9e3d6" stroke="#6b4a2b"/><path d="M42 34 q4 2 0 5" stroke="#6b4a2b" fill="none"/>',
             1: '<path d="M37 14 q2 4 0 6 q-2 -2 0 -6" fill="#7fd0ff"/><path d="M10 16 q2 4 0 6 q-2 -2 0 -6" fill="#7fd0ff"/>',
             2: '<circle cx="7" cy="12" r="5" fill="#f1c9a5" stroke="#9a7456"/><circle cx="41" cy="12" r="5" fill="#f1c9a5" stroke="#9a7456"/><path d="M37 26 q2 4 0 6 q-2 -2 0 -6" fill="#7fd0ff"/>',
             3: '<circle cx="24" cy="24" r="22" fill="none" stroke="#ff2a2a" stroke-width="2" opacity=".7"/>', 4: ''}[i]
    tie = '<path d="M21 42 L27 42 L25 48 L23 48 Z" fill="#c4281f" transform="rotate(%d 24 45)"/>' % (0 if i == 0 else 18)
    tilt = 'transform="rotate(24 24 30)"' if i == 4 else ''
    return (f'<svg class="av" id="av{i}" viewBox="0 0 48 48"><g {tilt}><circle cx="24" cy="25" r="15" fill="#f1c9a5" stroke="#9a7456"/>'
            f'<path d="M10 20 Q12 7 24 8 Q36 7 38 20 Q32 13 24 14 Q16 13 10 20 Z" fill="#3b2a1f"/>'
            f'<circle cx="19" cy="22" r="5" fill="none" stroke="#222" stroke-width="1.4"/><circle cx="29" cy="22" r="5" fill="none" stroke="#222" stroke-width="1.4"/>'
            f'{eyes}{mouth}{tie}</g>{extra}</svg>')
r0 = np.random.default_rng(27)
BOKEH = ''.join(f'<i class="bok" style="left:{r0.uniform(-100, 2300):.0f}px;top:{r0.uniform(-100, 1000):.0f}px;--d:{r0.uniform(140, 360):.0f}px;--c:{c}"></i>'
                for c in ['rgba(255,214,150,.13)', 'rgba(120,200,255,.10)', 'rgba(255,255,255,.08)', 'rgba(255,180,120,.12)', 'rgba(255,255,255,.07)', 'rgba(150,255,190,.08)', 'rgba(255,220,170,.10)', 'rgba(255,255,255,.06)', 'rgba(255,214,150,.1)', 'rgba(120,200,255,.08)'])
EKG = 'M0 30 ' + ' '.join(f'L{x+30} 30 L{x+35} 24 L{x+40} 30 L{x+46} 30 L{x+50} 6 L{x+55} 52 L{x+60} 30 L{x+80} 30' for x in range(0, 2400, 80))
kit = lambda n: open(os.path.join(HERE, 'kit', n), encoding='utf8').read()
html = kit('page.tpl.html')
hud_js = []
for m in ACTS:
    for s in (getattr(m, 'hud', lambda t: [])(m.T)): hud_js.append(s)
hud_js.sort(key=lambda s: s['t'])
parts = dict(
    END=END, FPS=FPS,
    CSS='\n'.join(getattr(m, 'CSS', '') for m in ACTS),
    PLATES='\n'.join(getattr(m, 'PLATES', '') for m in ACTS),
    SCENES='\n'.join(getattr(m, 'SCENES', '') for m in ACTS),
    CAPS='\n'.join(getattr(m, 'CAPS', '') for m in ACTS),
    OVL='\n'.join(getattr(m, 'OVL', '') for m in ACTS),
    SHARED=kit('shared.js'), AVATARS=''.join(face(i) for i in range(5)), EKG=EKG, BOKEH=BOKEH,
    HUD=json.dumps(hud_js),
    ACTJS='\n'.join(f'// ===== {m.ID} =====\n{{ const t = {json.dumps(m.T)};\n{m.JS}\n}}' for m in ACTS),
)
for k, v in parts.items(): html = html.replace('%%' + k + '%%', str(v))
assert '%%' not in html, re.findall(r'%%\w+%%', html)
if ONLY and 'a0' not in ONLY: html = html.replace('hudStates(HUD);', "hudStates(HUD); tl.set('#hud', { autoAlpha: 1 }, 0);")   # previews show the HUD
os.makedirs(OUTDIR, exist_ok=True)
open(os.path.join(OUTDIR, 'index.html'), 'w', encoding='utf8').write(html)
json.dump({m.ID: m.T for m in ACTS} | {'END': END}, open(os.path.join(HERE, 'timings.json'), 'w'), indent=1)
print('index.html written to', os.path.normpath(OUTDIR))
# every cue must name a known recording (sfx_real/sounds.json + the acts' own SOUNDS) or a 'beep:<hz>:<seconds>'
_lib = json.load(open(os.path.join(HERE, 'sfx_real', 'sounds.json'), encoding='utf8'))
for m in ACTS: _lib.update(getattr(m, 'SOUNDS', {}))
for m in ACTS:
    for c in getattr(m, 'cues', lambda t: [])(m.T):
        if not c[0].startswith('beep:'):
            assert c[0] in _lib, f'{m.ID}: unknown sound "{c[0]}"'
            assert os.path.exists(os.path.join(HERE, 'sfx_real', _lib[c[0]]['file'])), f'{m.ID}: missing file for "{c[0]}"'
print('sounds ok')
if '--no-audio' in sys.argv: sys.exit(0)

# ---------- sound ----------
sys.path.insert(0, os.path.expanduser('~/lemo-opuscar'))
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit, lp, hp
import soxr
N = int((END + .3) * SR); S.seed(2750)
class Music:
    beat = 60 / 144
    def __init__(self): self.events = []
    def ev(self, t, inst, pitch, dur, vel, pan=0.0, gain=1.0): self.events.append((max(0.0, t), inst, pitch, dur, vel, pan, gain))
    def hit(self, t, vel=.8):
        self.ev(t, 'trombone_stac', 'D3', .4, vel, -.2, .8); self.ev(t, 'tuba_stac', 'D2', .4, vel, 0, .9); self.ev(t, 'timpani', 'D2', 1.4, vel, 0, .9)
    def stab(self, t, vel=.65):
        self.ev(t, 'trumpet_stac', 'D5', .3, vel, .2, .6); self.ev(t, 'horn_stac', 'A4', .3, vel, -.2, .6); self.hit(t, vel)
    def spy(self, t0, t1, vel=.62):    # the sneaky walking jazz bass + snare taps of the pilot's opening
        WALK = ['D2', 'F2', 'G2', 'G#2', 'A2', 'C3', 'A2', 'G2', 'D2', 'F2', 'A2', 'C3', 'D3', 'C3', 'A2', 'F2']; i, t = 0, t0
        while t < t1 - .05:
            self.ev(t, 'jazz_bass', WALK[i % 16], self.beat * .95, vel, 0, .95)
            if i % 2: self.ev(t, 'snare2', 'taps', .2, .38, .15, .5)
            self.ev(t + self.beat / 2, 'drum_kit', 'hi_hat_closed', .1, .2, .3, .32); i += 1; t += self.beat
    def groove(self, t0, t1, vel=.78, bass=('D2', 'D2', 'F2', 'D2', 'G2', 'F2', 'E2', 'A1')):   # the 144 bpm heist groove
        i, t = 0, t0
        while t < t1 - .02:
            s = i % 8
            if s in (0, 3, 6): self.ev(t, 'drum_kit', 'kick_drum_left', .4, vel, 0, 1.0)
            if s in (2, 6): self.ev(t, 'drum_kit', 'snare_1', .3, vel * .9, 0, .9)
            self.ev(t, 'drum_kit', 'hi_hat_closed', .1, .34 + .14 * (i % 2 == 0), .25, .6)
            self.ev(t, 'contrabass_pizz', bass[i % 8], self.beat * .45, .7, 0, 1.0)
            self.ev(t + self.beat / 4, 'cellos_spic', 'D3' if (i // 8) % 2 == 0 else 'F3', self.beat * .2, .34, -.2, .5)
            i += 1; t += self.beat / 2
    def swell(self, t0, t1, notes=('D3', 'A3', 'F4'), inst='horn', vel=.5):
        for p in notes: self.ev(t0, inst, p, t1 - t0, vel, 0, .7)
M = Music(); mutes = []; cues = []
for m in ACTS:
    getattr(m, 'music', lambda t, M: None)(m.T, M)
    cues += getattr(m, 'cues', lambda t: [])(m.T)
    mutes += getattr(m, 'silences', lambda t: [])(m.T)
music = S.render(M.events, dur=END + .3); music = S.room(music, size=.45, mix=.18)
music = music[:N] if len(music) >= N else np.pad(music, ((0, N - len(music)), (0, 0)))

R = os.path.join(HERE, 'sfx_real')
SOUNDS = json.load(open(os.path.join(R, 'sounds.json'), encoding='utf8'))     # name -> {file, start, dur, band, lowpass}
for m in ACTS: SOUNDS.update(getattr(m, 'SOUNDS', {}))                         # an act's own recordings (files in sfx_real/)
_cache = {}
def rec(name):
    if name in _cache: return _cache[name]
    o = SOUNDS[name]
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', os.path.join(R, o['file']), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'])
    x = np.frombuffer(raw, np.float32).astype(np.float64)
    a = np.abs(x); on = int(np.argmax(a > a.max() * .05)); x = x[max(0, on - int(.005 * SR)) + int(o.get('start', 0) * SR):]
    if o.get('dur'): x = x[:int(o['dur'] * SR)]
    if o.get('band', True): x = lp(hp(x, 200), 9000)
    if o.get('lowpass'): x = lp(x, o['lowpass'])
    fade = min(len(x) // 4, int(o.get('fade', .03) * SR)); x[-fade:] *= np.linspace(1, 0, fade)
    _cache[name] = x / (np.abs(x).max() + 1e-9); return _cache[name]
fx = np.zeros((N, 2))
for c in cues:
    name, t, g = c[:3]; pan = c[3] if len(c) > 3 else 0.0
    if name.startswith('beep:'): continue   # the user asked for no ping/beep sounds anywhere (no heartbeat either); the HUD trace stays silent
    add(fx, rec(name), t, g, pan)
v, vsr = sf.read(os.path.join(A, 'vo.wav'), always_2d=True); assert vsr == SR
voice = np.zeros((N, 2)); voice[:min(N, len(v))] = v[:N, :2]
env = np.abs(voice.mean(1)); k = int(.05 * SR); env = np.convolve(env, np.ones(k) / k, 'same')
lvl = np.clip(env / (env.max() * .22 + 1e-9), 0, 1)
music *= (1 - .5 * lvl)[:, None]; fx *= (1 - .45 * lvl)[:, None]
for mu in mutes:                   # dead-silence cuts: music and foley to zero (room tone included); (t, d, 'music') mutes the score only
    t, d = mu[0], mu[1]; i0, i1 = int(t * SR), int((t + d) * SR); f = int(.012 * SR)
    g = np.ones(N); g[i0:i1] = 0; g[max(0, i0 - f):i0] = np.linspace(1, 0, min(f, i0)); g[i1:i1 + f] = np.linspace(0, 1, len(g[i1:i1 + f]))
    music *= g[:, None]
    if len(mu) < 3 or mu[2] != 'music': fx *= g[:, None]
out = voice * 1.0 + music * .9 + fx * .42
out = limit(out, .89)
raw = os.path.join(A, 'mix_raw.wav'); sf.write(raw, out.astype(np.float32), SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', os.path.join(A, 'mix.wav')], check=True)
print('assets/mix.wav written,', len(cues), 'cues,', len(M.events), 'notes,', len(mutes), 'silence cuts')
