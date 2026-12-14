# Listens to every voiced line and compares it with the script, so mis-spoken takes are caught before the user hears
# them (Ep. 26: "Falcon 1 flew" came out as "seventeen fun flew", "December 21" as "December 24", a stray word).
# Transcribes each line of film/<full|pilot>/audio/narration.wav with faster-whisper (local, free) and prints only the
# lines whose words differ. Spelling noise (aluminium/aluminum, digits vs words) is ignored; read what is left, and
# re-check a suspect line with --model medium.en before re-voicing it.
#
# One-time setup (in a scratch folder, not the repo):  uv venv stt && uv pip install --python stt/Scripts/python.exe faster-whisper
# Run from the repo root:  <stt python> .claude/skills/make-video/doc-film/tools/stt-check.py 27 [--pilot] [--model small.en] [--lines 27,52]
import argparse, difflib, json, re, subprocess, sys, tempfile, wave, os
import numpy as np
from faster_whisper import WhisperModel

ap = argparse.ArgumentParser()
ap.add_argument('episode', type=int); ap.add_argument('--pilot', action='store_true')
ap.add_argument('--model', default='small.en'); ap.add_argument('--lines', default='')
a = ap.parse_args()
film = os.path.join('studio', f'episode-{a.episode}', 'film', 'pilot' if a.pilot else 'full')
V = json.load(open(os.path.join(film, 'audio', 'voice.json'), encoding='utf8'))['lines']
wav = os.path.join(tempfile.gettempdir(), f'stt-{a.episode}.wav')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(film, 'audio', 'narration.wav'), '-ac', '1', '-ar', '16000', wav], check=True)
w = wave.open(wav); audio = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
model = WhisperModel(a.model, device='cpu', compute_type='int8')

NUM = {'1': 'one', '2': 'two', '3': 'three', '4': 'four', '8': 'eight'}
SPELL = {'aluminum': 'aluminium', 'meters': 'metres', 'program': 'programme'}
def toks(s): return [SPELL.get(x, NUM.get(x, x)) for x in re.findall(r'[a-z0-9]+', s.lower().replace('-', ' '))]
only = {int(x) for x in a.lines.split(',') if x}
bad = 0
for i, l in enumerate(V, 1):
    if only and i not in only: continue
    segs, _ = model.transcribe(audio[int(l['startSec'] * 16000):int((l['endSec'] + .15) * 16000)], beam_size=5)
    heard = ' '.join(s.text.strip() for s in segs)
    A, B = toks(l['text']), toks(heard)
    diff = [(' '.join(A[i1:i2]), ' '.join(B[j1:j2])) for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, A, B).get_opcodes() if op != 'equal']
    # ignore pure formatting (words on one side, the same number as digits on the other); a different number
    # (21 vs 24) or a garbled word is always reported
    fmt = lambda x, y: re.fullmatch(r'[\d ]+', x) and not re.search(r'\d', y)
    diff = [d for d in diff if d[0].replace(' ', '') != d[1].replace(' ', '') and not fmt(d[0], d[1]) and not fmt(d[1], d[0])]
    if diff or only:
        bad += bool(diff)
        print(f"line {i} at {int(l['startSec'] // 60)}:{int(l['startSec'] % 60):02d} | script vs heard: {diff}\n   heard: {heard}")
print(f'{bad} line(s) to listen to' if bad else 'every line matches the script')
