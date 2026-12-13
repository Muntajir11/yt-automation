"""Narration for Shorts-only episodes, in VoiceStudio (designed voice "Episode narrator" 71a4ba00, locked; no cloning).
Usage: python scripts/narrate-short.py 15 [16 17]   -> studio/episode-N/voice/take-1.wav ... take-3.wav (3 seeds each)
(`kit morning` runs it; STUDIO_DIR overrides ./studio, as for the kit.)
The text is studio/episode-N/voice/short.txt: the script's Short narration with pacing marks ([pause 300ms], [slow]..[/slow]).
Never [emphasis]: it drops words."""
import json, os, re, sys, urllib.request, uuid
HERE = os.path.abspath(os.environ.get('STUDIO_DIR') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'studio'))
PROFILE = '71a4ba00'
HDR = {'X-OmniVoice-Client-Id': 'claude-code'}
SEEDS = [7, 42, 1234]
# the narrator was designed in OmniVoice: pin it per request, whatever engine the app has active
# 'duration' is ignored on chunked text; the take reads ~197 wpm at speed 1, so 0.8 gives ~158 (target 150-165)
SPEED = os.environ.get('SPEED', '0.8')

def locked():
    r = urllib.request.Request(f'http://127.0.0.1:3900/profiles/{PROFILE}', headers=HDR)
    return json.loads(urllib.request.urlopen(r).read()).get('is_locked')

def post(text, seed):
    b = uuid.uuid4().hex; body = b''
    for k, v in [('text', text), ('profile_id', PROFILE), ('language', 'English'), ('num_step', '32'), ('speed', SPEED), ('seed', str(seed)), ('trim_engine_silence', 'false'), ('engine', 'omnivoice')]:
        body += f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    body += f'--{b}--\r\n'.encode()
    r = urllib.request.Request('http://127.0.0.1:3900/generate', body, {'Content-Type': f'multipart/form-data; boundary={b}', **HDR})
    return urllib.request.urlopen(r, timeout=600).read()

assert locked(), 'the narrator profile is not locked: stop and tell the user'
for ep in sys.argv[1:]:
    vdir = os.path.join(HERE, f'episode-{ep}', 'voice')
    txt = os.path.join(vdir, 'short.txt')   # the narration with pacing marks; without it, the script's own words
    text = open(txt, encoding='utf8').read().strip() if os.path.exists(txt) else json.load(open(os.path.join(HERE, f'episode-{ep}', 'script.json'), encoding='utf8'))['shortScript']['narration']
    for i, seed in enumerate(SEEDS, 1):
        data = post(text, seed)
        assert data[:4] == b'RIFF', data[:200]
        open(os.path.join(vdir, f'take-{i}.wav'), 'wb').write(data); print(ep, f'take-{i}', len(data), flush=True)
