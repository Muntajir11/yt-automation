# The full film's sound. Act 1 keeps its approved bed (act1-opus/out/bed.wav, same voice timing). Acts 2-11 get a
# score from real sampled instruments (core/audio/sampler.py), one mood per act from the script, plus foley on the
# events the picture registered (events.json from core/render/events.mjs). Then voice, duck, master.
# Run from the library root:  LIB=... .venv/Scripts/python.exe <film>/mix.py
import sys, os, json
import numpy as np, soundfile as sf
LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit, noise, lp, hp, bp, brown, click, clack, crash, whoosh, thump, pop, ignite, roar, creak

HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'events.json')))
DUR = E['dur']
EV = [e for e in E['ev'] if not e['type'].startswith('cue')]
VOICE = json.load(open(os.path.join(HERE, 'audio', 'voice.json'), encoding='utf8'))
LS = [l['startSec'] for l in VOICE['lines']]
FIRST = [1, 13, 19, 27, 31, 38, 44, 47, 54, 59, 65]
VEND = -(-VOICE['durationSec'] * 24 // 1) / 24          # the narration's end (core.js VOICE_END); credits run after it
SPAN = [(LS[f - 1] - .6 if i else 0, LS[FIRST[i + 1] - 1] - .6 if i < 10 else VEND) for i, f in enumerate(FIRST)]
ACT1_END = SPAN[0][1]
w = lambda n, m: next((x['startSec'] for x in VOICE['lines'][n - 1]['words'] if ''.join(c for c in x['text'].lower() if c.isalnum()).startswith(m)), LS[n - 1])
N = int((DUR + 1.0) * SR)
S.seed(2611)
mus = []
def ev(t, inst, pitch, dur, vel, pan=0.0, gain=1.0): mus.append((max(0.0, t), inst, pitch, dur, vel, pan, gain))
def chords(t0, t1, bar, prog, insts=(('cellos', -.3, .8), ('violas', 0, .6), ('violins', .3, .55)), vel=.32):
    """sustained string chords, one chord per bar; prog = list of (low, mid, high)"""
    for i, b in enumerate(np.arange(t0, t1 - .3, bar)):
        c = prog[i % len(prog)]; d = min(bar + .15, t1 - b + .2)
        for (inst, pan, g), p in zip(insts, c): ev(b, inst, p, d, vel, pan, g)
def ost(t0, t1, step, inst, notes, vel=.4, pan=0.0, gain=.7, dur=None):
    for i, b in enumerate(np.arange(t0, t1 - .05, step)): ev(b, inst, notes[i % len(notes)], dur or step * 1.2, vel, pan, gain)
def kit(t0, t1, beat, vel=.35, gain=.5):
    for i, b in enumerate(np.arange(t0, t1 - .05, beat / 2)):
        ev(b, 'drum_kit', 'hi_hat_closed', .2, vel * .7, .25, gain * .6)
        if i % 4 == 0: ev(b, 'drum_kit', 'kick_drum_left', .4, vel, 0, gain)
        if i % 4 == 2: ev(b, 'drum_kit', 'snare_1', .3, vel * .8, 0, gain * .8)
def stab(t, vel=.6):   # chapter card: brass stab with a timpani hit
    ev(t, 'trumpet_stac', 'E5', .3, vel, .2, .6); ev(t, 'trombone_stac', 'E3', .3, vel, -.2, .7); ev(t, 'timpani', 'B1', 1.2, vel, 0, .8); ev(t, 'bass_drum', None, None, vel, 0, .8)
def swell(t0, t1, notes=('D3', 'A3', 'F#4'), inst='horn', vel=.5):
    for p in notes: ev(t0, inst, p, t1 - t0, vel, 0, .7)

A = SPAN
# Act 2 Buying a Rocket: a playful pizzicato and marimba sneak in G, 108 bpm
a0, a1 = A[1]; bt = 60 / 108
ost(a0 + 1.7, a1, bt, 'cellos_pizz', ['G2', 'B2', 'D3', 'B2', 'C3', 'E3', 'D3', 'B2'], .45, -.3, .8)
ost(a0 + 1.7 + bt * 8, a1, bt / 2, 'marimba', ['G4', 'D5', 'B4', 'D5', 'C5', 'E5', 'D5', 'B4'], .3, .3, .45)
ev(w(17, 'build'), 'horn', 'G3', 2.5, .5, 0, .7); ev(w(17, 'build'), 'horn', 'D4', 2.5, .45, 0, .6)
# Act 3 The Fitting: a low drone and a timpani pulse under the investigation, then a held, thoughtful close
a0, a1 = A[2]
chords(a0 + 1.7, LS[22 - 1], 4.0, [('D2', 'A2', 'F3'), ('D2', 'A2', 'G3'), ('C2', 'G2', 'E3'), ('D2', 'A2', 'F3')], vel=.28)
ost(LS[20 - 1], LS[23 - 1], 1.0, 'timpani', ['D2', 'D2', 'A1', 'D2'], .3, 0, .5, .9)
ost(LS[21 - 1], LS[23 - 1], .5, 'violins_trem', ['D5', 'F5'], .25, .3, .35, .5)
chords(LS[23 - 1], a1, 3.6, [('D3', 'F3', 'A4'), ('B2', 'F3', 'D4'), ('G2', 'D3', 'B3'), ('A2', 'E3', 'C#4')], vel=.26)
ost(LS[23 - 1], a1, 1.8, 'glockenspiel', ['A6', 'F6', 'D6', 'E6'], .22, .4, .35)
# Act 4 Flight Two: a marimba ostinato that wobbles into a tremolo, then settles
a0, a1 = A[3]
ost(a0 + 1.7, a1, .28, 'marimba', ['E4', 'B4', 'G4', 'B4'], .3, .2, .4)
ost(LS[29 - 1], LS[30 - 1], .25, 'violins_trem', ['E5', 'F5', 'E5', 'D#5'], .3, -.3, .45)
chords(a0 + 1.7, a1, 3.36, [('E2', 'B2', 'G3'), ('C2', 'G2', 'E3'), ('A1', 'E2', 'C3'), ('B1', 'F#2', 'D#3')], vel=.26)
# Act 5 Flight Three: a ticking pulse, silence before the collision, a timpani hit, then the wry list
a0, a1 = A[4]
ost(a0 + 1.7, w(34, 'struck') - .5, .5, 'contrabass_pizz', ['A1', 'A1', 'E2', 'A1'], .45, 0, .7)
ost(LS[32 - 1], w(34, 'struck') - .5, .25, 'violins_pizz', ['A5', 'E6'], .22, .35, .35)
ev(w(34, 'struck'), 'timpani', 'A1', 2.0, .8, 0, 1.0); ev(w(34, 'struck'), 'bass_drum', None, None, .7, 0, .8)
chords(LS[35 - 1], a1, 3.2, [('A2', 'E3', 'C4'), ('F2', 'C3', 'A3'), ('D2', 'A2', 'F3'), ('E2', 'B2', 'G#3')], vel=.26)
# Act 6 The Fourth Attempt: a heartbeat pulse, then the orbit: full strings, horns and a timpani roll
a0, a1 = A[5]; orbit = w(41, 'orbit')
ost(a0 + 1.7, orbit - .6, .75, 'contrabass_pizz', ['D2', 'D2'], .4, 0, .65)
chords(LS[40 - 1], orbit - .6, 2.0, [('D2', 'A2', 'D3'), ('D2', 'A2', 'E3'), ('D2', 'B2', 'F#3'), ('D2', 'C#3', 'G3')], vel=.3)
ev(orbit - .6, 'gran_cassa', 'cresc', 1.0, .6, 0, .7)
chords(orbit, LS[42 - 1] + 2, 3.0, [('D3', 'A3', 'F#4'), ('B2', 'F#3', 'D4'), ('G2', 'D3', 'B3'), ('A2', 'E3', 'C#4')], vel=.42)
swell(orbit, orbit + 6, ('D3', 'A3', 'F#4'), 'horn', .55)
for i, p in enumerate(['D5', 'F#5', 'A5', 'D6']): ev(orbit + .2 + i * .25, 'glockenspiel', p, 1.5, .35, .4, .5)
ost(LS[42 - 1] + 2, a1, bt, 'cellos_pizz', ['D3', 'F#3', 'A3', 'F#3'], .35, -.2, .6)
# Act 7 The Phone Call: a spy big band in E minor, 120 bpm, jazz bass walk and brass stabs
a0, a1 = A[6]
ost(a0 + 1.7, a1, .5, 'jazz_bass', ['E2', 'G2', 'A2', 'B2', 'C3', 'B2', 'A2', 'G2'], .5, 0, .8)
ost(a0 + 1.7, a1, .5, 'snare2', ['taps'], .25, .2, .35)
ost(a0 + 1.7 + 2, a1, 2.0, 'vibraphone', ['E4', 'G4', 'B4', 'D5'], .3, .3, .45, 1.8)
# Act 8 Stop Throwing the Rocket Away: a groove for the gags, strings for the night landing, brass for the reflight
a0, a1 = A[7]; land = LS[52 - 1]
kit(a0 + 1.7, land - .5, .55); ost(a0 + 1.7, land - .5, .55, 'jazz_bass', ['A2', 'C3', 'E3', 'D3', 'C3', 'A2', 'G2', 'E2'], .45, 0, .7)
ost(LS[50 - 1], land - .5, 1.1, 'bassoon_stac', ['A2', 'D3'], .35, -.2, .45)
chords(land, LS[53 - 1], 3.0, [('C3', 'G3', 'E4'), ('A2', 'E3', 'C4'), ('F2', 'C3', 'A3'), ('G2', 'D3', 'B3')], vel=.38)
swell(LS[53 - 1], a1, ('C3', 'G3', 'E4'), 'horn', .5)
# Act 9 A Reusable System: a confident blueprint ostinato
a0, a1 = A[8]
ost(a0 + 1.7, a1, .3, 'marimba', ['D4', 'A4', 'F#4', 'A4', 'E4', 'A4', 'G4', 'A4'], .3, .2, .4)
chords(a0 + 1.7, a1, 3.6, [('D2', 'A2', 'F#3'), ('B1', 'F#2', 'D3'), ('G1', 'D2', 'B2'), ('A1', 'E2', 'C#3')], vel=.28)
# Act 10 The Chopsticks: tension, the catch from a new angle, then wry
a0, a1 = A[9]; c2 = w(62, 'caught')
ost(a0 + 1.7, LS[60 - 1], .55, 'drum_kit', ['kick_drum_left'], .35, 0, .5)
chords(LS[60 - 1], c2 - .5, 2.8, [('E2', 'B2', 'G3'), ('C2', 'G2', 'E3')], vel=.3)
ev(c2, 'timpani', 'B1', 2.0, .75, 0, .9); ev(c2, 'bass_drum', None, None, .6, 0, .7)
chords(c2, LS[63 - 1] + 1, 3.0, [('D3', 'A3', 'F#4'), ('G2', 'D3', 'B3')], vel=.4); swell(c2, c2 + 5, ('D3', 'A3', 'F#4'))
ost(LS[63 - 1] + 1, a1, .55, 'cellos_pizz', ['E3', 'G3', 'B3', 'G3'], .35, -.2, .55)
# Act 11 The Real Lesson: harp and strings, building to a final chord
a0, a1 = A[10]
chords(a0 + 1.7, a1 - 3, 4.0, [('D3', 'A3', 'F#4'), ('B2', 'F#3', 'D4'), ('G2', 'D3', 'B3'), ('A2', 'E3', 'C#4')], vel=.3)
for b in np.arange(a0 + 1.7, a1 - 4, 4.0):
    for i, p in enumerate(['D4', 'F#4', 'A4', 'D5', 'A4', 'F#4']): ev(b + i * .33, 'harp', p, 1.4, .32, (i - 2.5) / 4, .55)
fin = w(73, 'still'); le73 = VOICE['lines'][72]['endSec']
swell(LS[71 - 1], fin, ('D3', 'A3', 'D4'), 'horn', .45)
for p, inst in [('D2', 'cellos'), ('A2', 'violas'), ('F#4', 'violins'), ('D3', 'horn'), ('A3', 'horn')]: ev(fin, inst, p, VEND - fin - 1.0, .45, 0, .8)
ev(fin, 'timpani', 'D2', 3.0, .5, 0, .7); ev(fin + .1, 'glockenspiel', 'D6', 3, .35, .3, .5)
# the closing sting on the end card: brass, timpani and a bass drum at body level, a short ring-out to the end
sting = min(VEND - 1.6, le73 + 1.2)
for p in ['D5', 'F#5', 'A5']: ev(sting, 'trumpet_stac', p, .4, .9, 0, .9)
ev(sting, 'trombone_stac', 'D3', .4, .9, 0, .9); ev(sting, 'timpani', 'D2', 1.4, .9, 0, 1.0); ev(sting, 'bass_drum', None, None, .9, 0, .9)
# the credit roll: a light jazz reprise in E minor (bass walk, brushes, vibraphone), a brass button on the logo
c0, c1 = VEND + .4, DUR - 1.4
ost(c0, c1, .5, 'jazz_bass', ['E2', 'G2', 'A2', 'B2', 'C3', 'B2', 'A2', 'G2'], .42, 0, .7)
ost(c0, c1, .5, 'snare2', ['taps'], .2, .2, .3)
ost(c0 + 2, c1, 2.0, 'vibraphone', ['E4', 'G4', 'B4', 'D5', 'C5', 'B4', 'G4', 'A4'], .28, .3, .42, 1.8)
chords(c0, c1, 4.0, [('E2', 'B2', 'G3'), ('C2', 'G2', 'E3'), ('A1', 'E2', 'C3'), ('B1', 'F#2', 'D#3')], vel=.2)
ev(c1, 'trumpet_stac', 'E5', .3, .7, .1, .7); ev(c1, 'trombone_stac', 'E3', .3, .7, -.1, .7); ev(c1, 'timpani', 'E2', 1.0, .6, 0, .7)
# chapter cards
for a in A[1:]: stab(a[0] + .15)

music = S.render(mus, dur=DUR + 1.0)
music = S.room(music, size=.55, mix=.24)
_m = music.mean(1, keepdims=True); _s = music - _m; _d = int(.012 * SR); _s2 = np.zeros_like(_s); _s2[_d:] = _s[:-_d]
music = _m + 1.8 * _s + .35 * np.stack([_s2[:, 0] - _s2[:, 1], _s2[:, 1] - _s2[:, 0]], 1) * .5
music = music[:N] if len(music) >= N else np.pad(music, ((0, N - len(music)), (0, 0)))
# 'silence' events drop the music out for 0.8 s (a held breath before a big moment)
for e in EV:
    if e['type'] == 'silence':
        i0, i1 = int(e['t'] * SR), int((e['t'] + .8) * SR); f = int(.05 * SR)
        g = np.ones(N); g[i0:i1] = 0; g[max(0, i0 - f):i0] = np.linspace(1, 0, min(f, i0)); g[i1:i1 + f] = np.linspace(0, 1, len(g[i1:i1 + f]))
        music *= g[:, None]

# ---------------- foley for acts 2-11 ----------------
fx = np.zeros((N, 2))
def put(x, t, g=1.0, pan=0.0): add(fx, x, t, g, pan)
for e in EV:
    t, k = e['t'], e['type']
    if t < ACT1_END: continue
    if k == 'stamp': put(thump(1.0, 60), t, .9); put(clack(.5, .9), t, .6)
    elif k == 'page': put(whoosh(.35, .8), t, .5); put(click(1.6, .7), t + .3, .4)
    elif k == 'flash': put(click(2.0, 1.0), t, .7); put(whoosh(.2, .6), t, .3)
    elif k == 'wipe': put(whoosh(.45, 1.0), t, .6)
    elif k in ('slap', 'stab', 'title'): put(thump(.6, 140), t, .5); put(click(.9, .8), t, .4)
    elif k == 'pop': put(pop(.7), t, .3)
    elif k == 'draw': put(lp(bp(noise(.5), 1500, 6000), 5000) * np.linspace(1, .2, int(.5 * SR)), t, .12)
    elif k == 'tick': put(click(2.4, .6), t, .35)
    elif k == 'ignite': put(ignite(1.0), t, .8); put(roar(4.0, .9), t + .2, .45)
    elif k == 'roar_end': pass
    elif k in ('catch', 'land'): put(thump(1.0, 55), t, .9); put(clack(.35, 1.0), t + .02, .6); put(crash(.6), t, .5)
    elif k == 'boom': put(thump(1.0, 45), t, .9); put(lp(brown(2.0), 400), t, .5)
    elif k == 'rise': put(whoosh(1.2, .8), t - 1.2, .4)
    elif k == 'whoosh': put(whoosh(.5, .9), t, .5)

# ---------------- Act 1 bed, voice, duck and master ----------------
bed, bsr = sf.read(os.path.join(HERE, '..', 'act1-opus', 'out', 'bed.wav'), always_2d=True)
assert bsr == SR
n1 = int(ACT1_END * SR); fade = int(.6 * SR)
b1 = np.zeros((N, 2)); b1[:min(len(bed), n1 + fade)] = bed[:min(len(bed), n1 + fade)]
b1[n1:n1 + fade] *= np.linspace(1, 0, fade)[:, None]
music[:n1] = 0; fx[:n1] = 0
v, vsr = sf.read(os.path.join(HERE, 'audio', 'narration.wav'), always_2d=True)
assert vsr == SR, f'voice is {vsr} Hz, expected {SR}'
voice = np.zeros((N, 2)); voice[:min(N, len(v))] = v[:N, :2]
env = np.abs(voice.mean(1)); k = int(.08 * SR); env = np.convolve(env, np.ones(k) / k, 'same')
duck = 1 - .64 * np.clip(env / (env.max() * .25 + 1e-9), 0, 1)
music *= duck[:, None]
out = voice + b1 + music * .55 + fx * .75
out = limit(out, .89)    # leaves room for -1 dBTP after encoding
sf.write(os.path.join(HERE, 'out', 'mix.wav'), out.astype(np.float32), SR)
print('mix.wav', round(len(out) / SR, 1), 's; instruments:', len({m[1] for m in mus}))
