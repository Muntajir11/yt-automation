# Puts the kit's voice files on the film's clock: voice-lines.ts writes audio/voice.json and narration.srt for the
# raw takes (730 s), but the film plays them sped up and joined by voice_full.py (words.json, ~571 s of voice).
# Chapters (kit finish) and the uploaded captions must follow the film, so this rewrites both from words.json.
# Run after voice_full.py (it calls this itself):  python kit_voice.py
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); EP = os.path.join(HERE, '..', '..')
W = json.load(open(os.path.join(HERE, 'words.json')))
S = json.load(open(os.path.join(EP, 'script.json'), encoding='utf8'))
p = os.path.join(EP, 'audio', 'voice.json'); V = json.load(open(p, encoding='utf8'))
beats = S['beats']; assert len(beats) == len(W['lines']), 'script.json and words.json disagree on the line count'
V['mainDurationSec'] = W['total']
V['beatTimings'] = [dict(startSec=a, endSec=b) for a, b in W['lines']]
V['mainWords'] = [dict(text=w['text'], startSec=w['start'], endSec=w['end']) for w in W['words']]
V['sections'] = [dict(heading=b['heading'], narration=b['narration'], startSec=a, endSec=e) for b, (a, e) in zip(beats, W['lines'])]
json.dump(V, open(p, 'w', encoding='utf8'), indent=2, ensure_ascii=False)

def ts(t): h, r = divmod(t, 3600); m, s = divmod(r, 60); return f'{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)) % 1000:03d}'
cues = []
for b, (a, e) in zip(beats, W['lines']):          # captions: the script's own words (not the speech-to-text guesses), ~7 words a cue
    words = b['narration'].split(); chunks = []
    for s_ in re.split(r'(?<=[.!?…])\s+', b['narration']):
        ws = s_.split()
        chunks += [' '.join(ws[i:i + 7]) for i in range(0, len(ws), 7)]
    total = sum(len(c) for c in chunks); t = a
    for c in chunks:                                  # time each chunk by its share of the line's characters
        d = (e - a) * len(c) / total; cues.append((t, t + d, c)); t += d
open(os.path.join(EP, 'audio', 'narration.srt'), 'w', encoding='utf8').write(
    '\n'.join(f'{i}\n{ts(a)} --> {ts(b)}\n{c}\n' for i, (a, b, c) in enumerate(cues, 1)))
assert abs(cues[-1][1] - W['lines'][-1][1]) < .01
print(f'voice.json + narration.srt on the film clock: {len(beats)} lines, {len(cues)} captions, voice ends {W["lines"][-1][1]:.1f} s')
