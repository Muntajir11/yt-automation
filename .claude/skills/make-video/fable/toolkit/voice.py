"""Raw ElevenLabs take -> the approved fable voice (no pauses, +50% speed, +6 semitones); word times remapped through the same cuts."""
import json, re, subprocess
TEMPO, PITCH, THR, MIN_SIL, KEEP = 1.5, 1.4142, -42, 0.1, 0.04
W = json.load(open("words-raw.json"))
sd = subprocess.run(["ffmpeg", "-hide_banner", "-i", "voice-raw.mp3", "-af", f"silencedetect=n={THR}dB:d={MIN_SIL}", "-f", "null", "-"], capture_output=True, text=True).stderr
ss = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", sd)]; se = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", sd)]
sil = [(a, b) for a, b in zip(ss, se) if b - a > MIN_SIL]
total = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", "voice-raw.mp3"], capture_output=True, text=True).stdout)
spans, last = [], 0.0
for a_, b_ in sil:
    if a_ < 0.02: last = max(0.0, b_ - KEEP); continue       # leading silence
    if b_ > total - 0.05: spans.append([last, a_ + KEEP]); last = None; break   # trailing silence
    spans.append([last, a_ + KEEP]); last = b_ - KEEP
if last is not None: spans.append([last, total])
def remap(t):
    o = 0.0
    for a_, b_ in spans:
        if t < a_: return o / TEMPO
        if t <= b_: return (o + t - a_) / TEMPO
        o += b_ - a_
    return o / TEMPO
sel = "+".join(f"between(t,{a_:.3f},{b_:.3f})" for a_, b_ in spans)
chain = f"aselect='{sel}',asetpts=N/SR/TB,rubberband=tempo={TEMPO}:pitch={PITCH}:formant=shifted,loudnorm=I=-15:TP=-1.5:LRA=7"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "voice-raw.mp3", "-af", chain, "-ar", "48000", "-ac", "1", "voice.wav"], check=True)
out = [{"w": x["w"], "s": round(remap(x["s"]), 3), "e": round(remap(x["e"]), 3)} for x in W]
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", "voice.wav"], capture_output=True, text=True).stdout)
json.dump(out, open("words.json", "w")); print(f"voice.wav {dur:.2f} s; last word ends {out[-1]['e']:.2f}; {len(out)/dur:.2f} words/s")
print(" ".join(f"{x['w']}@{x['s']:.1f}" for x in out[::6]))
