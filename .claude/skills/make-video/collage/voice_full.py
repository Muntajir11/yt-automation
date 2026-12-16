# Episode 27 full-film voice at the approved pilot-v4 pace: every take (film/full/audio, voiced by voice-lines.ts) has its
# internal pauses clamped to 0.08 s, sped up 1.18x and its tail faded over 0.15 s; lines are joined with 0.18 s, or the script's own longer
# pauseAfter (the 0.8 s "Don't blink" gap, the 0.6 s before a dead-silence cut). Then faster-whisper times every word.
#   -> assets/vo.wav, words.json ({total, lines: [[start, end], ...], words: [{line, text, start, end}]})
# Run with the scratch venv python:  voice_full.py
import hashlib, json, os, subprocess
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
EP = os.path.join(HERE, '..', '..')
SRC = os.path.join(HERE, 'audio')
ENV = os.path.join(EP, '..', '..', '.env')
VID = next(l.split('=', 1)[1].strip().strip('"') for l in open(ENV, encoding='utf8') if l.startswith('ELEVENLABS_VOICE_ID='))
S = json.load(open(os.path.join(EP, 'script.json'), encoding='utf8'))
def take(b):
    voice = (b.get('speaker') and S['voices'].get(b['speaker'])) or VID
    k = hashlib.sha1(f"{voice}|{b.get('delivery', '')}|{b.get('say') or b['narration']}".encode()).hexdigest()[:12]
    return os.path.join(SRC, f'take-{k}.mp3')
takes = [take(b) for b in S['beats']]
missing = [i + 1 for i, t in enumerate(takes) if not os.path.exists(t)]
assert not missing, f'no take for lines {missing}: run voice-lines.ts 27 first'
def dur(p): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]).decode())
os.makedirs(os.path.join(HERE, 'assets', 'vo'), exist_ok=True)
parts, lines, t0 = [], [], 0.12
for i, (t, b) in enumerate(zip(takes, S['beats'])):
    out = os.path.join(HERE, 'assets', 'vo', f'line{i + 1:02d}.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t, '-af',
        'silenceremove=stop_periods=-1:stop_duration=0.09:stop_threshold=-40dB:stop_silence=0.08,'
        'atempo=1.18,areverse,afade=t=in:d=0.15,areverse', '-ar', '48000', '-ac', '1', out], check=True)
    d = dur(out); lines.append((round(t0, 3), round(t0 + d, 3))); parts.append((out, t0))
    pa = b.get('pauseAfter', .25); t0 += d + (.18 if pa <= .25 else pa)
total = t0 + .4
# mix the lines on one clock (in chunks: ffmpeg's amix is happier with fewer inputs)
vo = os.path.join(HERE, 'assets', 'vo.wav')
SR = 48000; buf = np.zeros(int(total * SR) + SR)
for p, s in parts:
    x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-']), np.float32)
    a = int(s * SR); buf[a:a + len(x)] += x
buf = buf[:int(total * SR)]
import soundfile as sf
sf.write(vo, np.stack([buf, buf], 1).astype(np.float32), SR)
from faster_whisper import WhisperModel
m = WhisperModel('small.en', device='cpu', compute_type='int8')
words = []
for i, ((p, s), b) in enumerate(zip(parts, S['beats'])):
    pcm = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', '16000', '-f', 's16le', '-']), np.int16).astype(np.float32) / 32768
    want = len(b['narration'].split())
    for model, kw in ((m, {}), (m, dict(condition_on_previous_text=False, vad_filter=True)), (None, {})):
        if model is None: model = m2 = globals().get('m2') or WhisperModel('medium.en', device='cpu', compute_type='int8')
        segs, _ = model.transcribe(pcm, word_timestamps=True, language='en', initial_prompt='Avengers Doomsday, Marvel, Kevin Feige, Rebecca Romijn, Alan Cumming, Russo, McFeely, Waldron, Pinewood, Windsor, Framestore, Cinesite, Silvestri, Thanos, Kang, VFX.', **kw)
        got = [w for sg in segs for w in sg.words]
        if len(got) >= .8 * want: break                                       # whisper sometimes stops early on a take: retry
    assert len(got) >= .8 * want, f'line {i + 1}: only {len(got)} of ~{want} words aligned'
    for w in got: words.append(dict(line=i + 1, text=w.word.strip(), start=round(s + w.start, 3), end=round(s + w.end, 3)))
json.dump(dict(total=round(total, 3), lines=lines, words=words), open(os.path.join(HERE, 'words.json'), 'w'), indent=1)
print(f'voice {total:.1f} s ({int(total // 60)}:{total % 60:04.1f}), {len(words)} words, {len(lines)} lines')
for i, (a, b) in enumerate(lines, 1): print(f'{i:2d} {a:7.2f}-{b:7.2f}  {S["beats"][i - 1]["heading"][:30]}')

import runpy; runpy.run_path(os.path.join(HERE, 'kit_voice.py'))   # the kit's voice.json + narration.srt follow the film clock
