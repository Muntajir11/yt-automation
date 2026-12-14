# Act 1 score, foley and mix. Real sampled instruments (core/audio/sampler.py) and the library's procedural foley
# (core/audio/sfx.py), every cue on the same spoken-word anchors as the picture (events.json, written by
# core/render/events.mjs from window.EV). Run from the library root:  .venv/Scripts/python.exe <project>/mix.py
import sys, os, json
import numpy as np, soundfile as sf
LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit, compress, noise, lp, hp, bp, brown, click, clack, crash, whoosh, thump, pop, quindar, rumble, ignite, roar, creak

HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'events.json')))
DUR = E['dur']
C = {e['type'][4:]: e['t'] for e in E['ev'] if e['type'].startswith('cue:')}
EV = [e for e in E['ev'] if not e['type'].startswith('cue:')]
N = int((DUR + 1.5) * SR)
S.seed(26)

def stereo(x): return np.stack([x, x], 1)
mus = []   # (t, inst, pitch, dur, vel, pan[, gain])
def ev(t, inst, pitch, dur, vel, pan=0.0, gain=1.0): mus.append((max(0.0, t), inst, pitch, dur, vel, pan, gain))

# ---------------- A1-A2: wonder in orbit (D major, 100 bpm, bar = 2.4 s) ----------------
a3, a4, a5, catch = C['a3'], C['a4'], C['a5'], C['catch']
for t0 in np.arange(0.3, a3, 2.4):
    ev(t0, 'cellos', 'D3', 2.5, .38, -.3, .8); ev(t0, 'violins', 'A4', 2.5, .32, .3, .6); ev(t0, 'violas', 'F#4', 2.5, .3, 0, .6)
    for i, p in enumerate(['D4', 'F#4', 'A4', 'C#5', 'E5', 'A5']): ev(t0 + i * .2, 'harp', p, 1.4, .42, (i - 2.5) / 4, .7)
    ev(t0 + 1.2, 'glockenspiel', ['A6', 'F#6', 'E6', 'C#7'][int(t0 / 2.4) % 4], 1.2, .3, .4, .45)
# ---------------- A3: re-entry, a groove and rising strings ----------------
b = .6
for t0 in np.arange(a3, a4 - .1, b):
    k = int(round((t0 - a3) / b))
    if k % 2 == 0: ev(t0, 'drum_kit', 'kick_drum_left', None, .8, 0, .9)
    else: ev(t0, 'drum_kit', 'snare_1', None, .62, 0, .7)
    ev(t0 + b / 2, 'drum_kit', 'hi_hat_closed', None, .4, .2, .45)
    ev(t0, 'contrabass_pizz', ['D2', 'D2', 'F2', 'G2'][k % 4], .5, .7, -.1, .9)
for i, t0 in enumerate(np.arange(a3, a4, 2.4)): ev(t0, 'violins_trem', ['D5', 'E5', 'F#5', 'A5', 'B5', 'C#6', 'D6'][min(i, 6)], 2.5, .4 + i * .05, .3, .6)
# ---------------- A4: arrival at dusk, and the forklift joke ----------------
for t0 in np.arange(a4, a5, 2.4):
    ev(t0, 'cellos', 'B2', 2.6, .4, -.3, .8); ev(t0, 'violas', 'F#4', 2.6, .3, 0, .6); ev(t0, 'flute', 'D6', 2.0, .25, .4, .4)
fk = C.get('forklift', None)
jk = [e['t'] for e in EV if e['type'] == 'joke'][0]
ev(jk, 'bassoon_stac', 'D3', .3, .7, 0, .9); ev(jk + .32, 'bassoon_stac', 'A2', .45, .7, 0, .9)
# ---------------- A5: the drop: a roll and a brass build, then one beat of silence ----------------
for i, t0 in enumerate(np.arange(a5, catch - .6, 1.2)):
    ev(t0, 'horn', ['D3', 'E3', 'F#3', 'G3', 'A3', 'B3', 'C#4', 'D4', 'E4', 'F#4', 'G4'][min(i, 10)], 1.25, .45 + .04 * i, -.2, .7)
    ev(t0, 'trombone', ['D2', 'E2', 'F#2', 'G2', 'A2', 'B2', 'C#3', 'D3', 'E3', 'F#3', 'G3'][min(i, 10)], 1.25, .45 + .04 * i, .2, .7)
ev(catch - 4.0, 'snare', 'roll', 3.4, .5, 0, .7); ev(catch - 4.0, 'gran_cassa', 'cresc', 3.4, .6, 0, .8)
# ---------------- the catch: the big hit ----------------
for inst, p, v, pan in [('timpani', 'D2', .95, 0), ('bass_drum', None, .95, 0), ('crash', None, .8, .1), ('trumpet_stac', 'D5', .9, .2), ('trumpet_stac', 'F#5', .85, -.2), ('trumpet_stac', 'A5', .85, .1),
                        ('trombone_stac', 'D3', .9, -.1), ('trombone_stac', 'A3', .85, .1), ('horn_stac', 'D4', .85, 0)]:
    ev(catch, inst, p, 1.2 if p else None, v, pan, 1.0)
# ---------------- A6-A8: the held peak, a warm resolve ----------------
rew, B = C['rew'], C['B']
for t0 in np.arange(catch + .6, rew - .3, 2.4):
    ev(t0, 'horn', 'F#4', 2.5, .45, -.2, .6); ev(t0, 'horn', 'A3', 2.5, .45, .2, .6); ev(t0, 'cellos', 'D3', 2.5, .45, -.3, .8); ev(t0, 'violins', 'D5', 2.5, .4, .3, .6)
first = C['first']
for i, p in enumerate(['A5', 'D6', 'F#6', 'A6']): ev(first + i * .15, 'glockenspiel', p, 1.6, .45, .3, .6)
# ---------------- B: the case file, a pizzicato sneak in B minor at 112 bpm ----------------
CC = C['C']; bb = 60 / 112
stamps = [C['noorbit'], C['nut'], C['s1'], C['s2'], C['s3'], C['gameover']]
def near_stamp(t): return any(-.32 < (s - t) < .05 for s in stamps)
walk = ['B2', 'D3', 'F#3', 'E3', 'B2', 'C#3', 'D3', 'A2']
for i, t0 in enumerate(np.arange(B + .3, CC - .5, bb)):
    if near_stamp(t0): continue
    ev(t0, 'cellos_pizz', walk[i % 8], .4, .65, -.2, .9)
    if i % 2 == 1: ev(t0, 'claps', 'solo', None, .35, .3, .45)
    if i % 4 == 0: ev(t0 + bb / 2, 'marimba', ['F#5', 'D5', 'B4', 'C#5'][(i // 4) % 4], .5, .45, .3, .6)
    if i % 8 == 6: ev(t0, 'violins_pizz', 'B5', .3, .5, .4, .5)
for s in stamps:
    ev(s, 'bass_drum', None, None, .9, 0, .9); ev(s, 'timpani', 'B1', .8, .7, 0, .7)
# ---------------- C: spy big band in E minor at 120 bpm, brass stabs on the cut-paper beats ----------------
title = C['title']; bc = .5
wb = ['E2', 'G2', 'A2', 'B2', 'C3', 'B2', 'A2', 'G2']
for i, t0 in enumerate(np.arange(CC, DUR - .4, bc)):
    ev(t0, 'jazz_bass', wb[i % 8], .45, .7, -.1, .9)
    ev(t0, 'conga', 'conga' if i % 2 == 0 else 'quinto', None, .45, .35, .5)
    if i % 2 == 1: ev(t0, 'snare2', 'taps', None, .35, -.2, .4)
    if i % 4 == 0: ev(t0, 'vibraphone', ['B4', 'D5', 'G5'][(i // 4) % 3], 1.0, .4, .3, .55)
for key in ['tiny', 'bigger', 'machines', 'home']:
    t0 = C[key] - .008
    for inst, p, pan in [('trumpet_stac', 'E5', .2), ('trumpet_stac', 'B4', -.2), ('trombone_stac', 'E3', -.1), ('trombone_stac', 'B2', .1)]: ev(t0, inst, p, .4, .85, pan, .9)
    ev(t0, 'crash', None, None, .5, .2, .5)
for inst, p, pan in [('trumpet', 'E5', .2), ('trumpet', 'B4', -.2), ('trumpet', 'G5', .1), ('trombone', 'E3', -.1), ('trombone', 'B2', .1), ('horn', 'G4', 0), ('cellos', 'E2', -.3), ('timpani', 'E2', 0)]:
    ev(title, inst, p, 3.0, .85, pan, .95)
ev(title, 'crash', None, None, .7, 0, .7)
ev(DUR - .8, 'trumpet_stac', 'E5', .3, .9, 0, .9); ev(DUR - .8, 'trombone_stac', 'E3', .3, .9, 0, .9); ev(DUR - .8, 'bass_drum', None, None, .8, 0, .8)

music = S.render(mus, dur=DUR + 1.5)
music = S.room(music, size=.55, mix=.24)
# widen: a 12 ms Haas offset on the side signal keeps the centre solid and opens the edges
_m = music.mean(1, keepdims=True); _s = music - _m; _d = int(.012 * SR); _s2 = np.zeros_like(_s); _s2[_d:] = _s[:-_d]
music = _m + 1.8 * _s + .35 * np.stack([_s2[:, 0] - _s2[:, 1], _s2[:, 1] - _s2[:, 0]], 1) * .5
music = music[:N] if len(music) >= N else np.pad(music, ((0, N - len(music)), (0, 0)))
# one beat of true silence before the catch, and the music sucked into the rewind
def gate(a, b, buf):
    i0, i1 = int(a * SR), int(b * SR); f = int(.02 * SR)
    buf[i0:i1] *= 0
    buf[i0 - f:i0] *= np.linspace(1, 0, f)[:, None]
gate(catch - .5, catch - .004, music)
gate(B - .05, B + .25, music)
# the rewind: the last 1.4 s before it, reversed and sped up, with a tape whine
i0, i1 = int((rew - 1.4) * SR), int(rew * SR); seg = music[i0:i1][::-1]
fast = seg[::2][:int((B - rew) * SR)]
music[int(rew * SR):int(rew * SR) + len(fast)] = fast * np.linspace(1, .3, len(fast))[:, None]
music[int(rew * SR):int(B * SR)] *= .9

# ---------------- foley ----------------
fx = np.zeros((N, 2))
def put(x, t, g=1.0, pan=0.0): add(fx, x, t, g, pan)
for i in range(3): put(quindar(.8), .35 + i * .0, .25)
put(quindar(.8), C['a2'] - .3, .2)
put(lp(brown(a3), 300) * .25, 0, .35)                                     # the hush of space on tape
put(roar(a4 - a3, .9), a3, .5)                                            # re-entry roar
_n = hp(noise(a4 - a3), 2500); _m = np.repeat((np.random.default_rng(3).random(len(_n) // (SR // 50) + 1) > .8).astype(float), SR // 50)[:len(_n)]
put(_n * _m * .5, a3, .25)  # plasma crackle
hy = [e['t'] for e in EV if e['type'] == 'hydraulic'][0]
for k in range(3): put(lp(bp(noise(.7), 300, 1600), 2000) * np.linspace(.2, 1, int(.7 * SR)) ** 2, hy + k * .25, .35, .3)
put(ignite(1.0), C['fire'], .9)
put(roar(catch - C['fire'] + .2, 1.0), C['fire'] + .2, .55)
put(whoosh(.9, 1.0), C['drops'] - .2, .5)
put(crash(1.0), catch, .9); put(thump(1.0, 55), catch, 1.0); put(clack(.35, 1.0), catch + .02, .8)
for k in range(4): put(creak(.7), catch + .9 + k * .9, .25, (-1) ** k * .3)
# tape: rewind whine and a tape stop
d = B - rew; tt = np.arange(int(d * SR)) / SR; whine = np.sin(2 * np.pi * (2000 + 3000 * tt / d) * tt) * .15 * np.minimum(1, tt / .1)
put(whine, rew, .5); put(click(.4, 1.0), B, .8); put(thump(.8, 40), B, .6)
# the case file
for e in EV:
    if e['type'] == 'stamp': put(thump(1.0, 60), e['t'], .9); put(clack(.5, .9), e['t'], .6)
    if e['type'] == 'page': put(whoosh(.35, .8), e['t'], .5); put(click(1.6, .7), e['t'] + .3, .4)
    if e['type'] == 'flash': put(click(2.0, 1.0), e['t'], .7); put(whoosh(.2, .6), e['t'], .3)
    if e['type'] == 'wipe': put(whoosh(.45, 1.0), e['t'], .6)
    if e['type'] in ('slap', 'stab', 'title'): put(thump(.6, 140), e['t'], .5); put(click(.9, .8), e['t'], .4)
for i in range(6): put(pop(.7), B + .05 + i * .05, .25)
for i in range(13): put(pop(.7), B + .35 + i * .05, .2)
for i in range(3): put(click(1.2, .8), title + .25 + i * .5, .4)

# ---------------- voice, duck and master ----------------
v, vsr = sf.read(os.path.join(HERE, 'out', 'narration.wav'), always_2d=True)
assert vsr == SR, f'voice is {vsr} Hz, expected {SR}'
voice = np.zeros((N, 2)); voice[:min(N, len(v))] = v[:N, :2]
env = np.abs(voice.mean(1)); k = int(.08 * SR); env = np.convolve(env, np.ones(k) / k, 'same')
duck = 1 - .64 * np.clip(env / (env.max() * .25 + 1e-9), 0, 1)              # about 9 dB under the voice
music *= duck[:, None]
out = voice * 1.0 + music * .55 + fx * .75
sf.write(os.path.join(HERE, 'out', 'bed.wav'), (music * .55 + fx * .75).astype(np.float32), SR)   # Act 1's bed for the full film
out = limit(out, .95)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), out.astype(np.float32), SR)
print('mix.wav', round(len(out) / SR, 1), 's; instruments:', sorted({m[1] for m in mus}))
