# Sound QC before any render (every fix round of episode 27 that a machine could have caught):
#   1. each voice line (assets/vo/lineNN.wav) for letters spelled out (ALL-CAPS words read as acronyms: "O-N-E")
#      and for words of the script that are missing from what is heard
#   2. the music-and-effects bed (assets/mix_raw.wav minus assets/vo.wav) for any speech: a recording with a voice
#      in it ("rubber stamp") or a slate
#   3. the first 1.5 s of every line that starts an act, for a bed louder than the voice (a tail bleeding over a cut)
# Run with the scratch venv python from the film folder, after an audio build:  python tools/audio_qc.py
import json, os, re, sys
import numpy as np, soundfile as sf, soxr
from faster_whisper import WhisperModel
HERE = os.getcwd(); EP = os.path.join(HERE, '..', '..')
S = json.load(open(os.path.join(EP, 'script.json'), encoding='utf8'))['beats']
W = json.load(open('words.json'))
m = WhisperModel('medium.en', device='cpu', compute_type='int8')
NUM = set('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion point'.split())
norm = lambda t: [w[:-2] if w.endswith("'s") else w for w in re.sub(r"[^a-z0-9' ]", ' ', t.lower().replace('\u2019', "'")).split()]   # whisper writes numbers as digits: number words are not checked
def hear(x, sr, **kw): return ' '.join(s.text for s in m.transcribe(soxr.resample(x, sr, 16000).astype(np.float32), beam_size=5, **kw)[0])
bad = []
for i, b in enumerate(S, 1):                                   # 1. the voice lines
    x, sr = sf.read(f'assets/vo/line{i:02d}.wav', dtype='float32'); x = x.mean(1) if x.ndim > 1 else x
    t = hear(x, sr)
    spelled = re.findall(r'\b(?:[A-Za-z]-){2,}[A-Za-z]\b', t)
    said, want = set(norm(t)), [w for w in norm(b['narration']) if len(w) > 3 and w not in NUM]
    missing = [w for w in want if w not in said]
    if spelled: bad.append(f'line {i}: spelled out {spelled} (write the word lowercase in "say")')
    if len(missing) > max(2, len(want) // 8): bad.append(f'line {i}: not heard {missing[:8]}')
mix, sr = sf.read('assets/mix_raw.wav'); vo, _ = sf.read('assets/vo.wav')
n = min(len(mix), len(vo)); bed = (mix[:n].mean(1) - vo[:n].mean(1)); voice = vo[:n].mean(1)
for s in m.transcribe(soxr.resample(bed, sr, 16000).astype(np.float32), vad_filter=True, condition_on_previous_text=False)[0]:
    if s.no_speech_prob < .5 and len(s.text.split()) >= 2:     # 2. speech in the bed
        bad.append(f'{s.start:.1f}-{s.end:.1f} s: the bed says "{s.text.strip()}" (a recording with a voice in it?)')
db = lambda y: 20 * np.log10(np.sqrt(np.mean(y ** 2)) + 1e-12)
heads = [i for i, b in enumerate(S) if i == 0 or b['heading'] != S[i - 1]['heading']]
for i in heads:                                                # 3. a loud bed under the first words of an act
    a = int(W['lines'][i][0] * sr); z = a + int(1.5 * sr)
    if db(bed[a:z]) > db(voice[a:z]) - 1: bad.append(f'line {i + 1} at {W["lines"][i][0]:.1f} s: bed {db(bed[a:z]):.1f} dB over voice {db(voice[a:z]):.1f} dB')
print('\n'.join(bad) or 'audio QC: clean')   # a flag is for a person to judge: a planned hit over an act's first words is fine
sys.exit(1 if bad else 0)
