"""Short 1 soundtrack: the voice, the credited song under it, and only the sounds you can see. Run: python -I mix.py [gain_dB]"""
import json, subprocess, sys
from pathlib import Path
H = Path(__file__).parent; C = json.loads((H / "cues.json").read_text()); T = C["T"]; O = C["open"]; END = 55.3
cues = []
def cue(f, at, gain, **kw): cues.append((f, at, gain, kw))
sr = lambda f: int(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate", "-of", "csv=p=0", str(H / f)], capture_output=True, text=True).stdout.strip())
cue("music/numbers-loop.wav", 0.0, -6, dur=END, fout=0.8)                      # "Numbers" (instrumental) by TEMPOREX: credited on screen and in the description
for s in C["steps"]: cue("sfx/step.wav", s["t"], -8 if s["who"] == "brock" else -19, rate=0.82 if s["who"] == "brock" else 1.12)
def walk(t0, t1, gap, gain, rate):
    t = t0
    while t < t1: cue("sfx/step.wav", t, gain, rate=rate); t += gap
walk(T["field"], T["king"] - 0.2, 0.42, -15, 1.05); walk(T["field"] + 0.1, T["king"] - 0.45, 0.46, -9, 0.82)     # the class and Brock walking out
walk(T["brockEcho"] + 0.3, T["then"] - 0.1, 0.27, -8, 0.8)                                                        # Brock runs down the hill
cue("sfx/echo.wav", O["0.5"], -18, dur=1.2, fout=0.5); cue("sfx/echo.wav", O["0.95"], -15, dur=1.4, fout=0.6, rate=1.2)
cue("sfx/squeak.wav", O["1.1"], -9); cue("sfx/squeak.wav", O["1.78"], -11, rate=1.1)
cue("sfx/echo.wav", O["3.95"], -13, dur=1.6, fout=0.6, rate=0.72); cue("sfx/echo.wav", O["4.76"], -15, dur=1.2, fout=0.5, rate=0.8)
cue("sfx/boom.wav", C["tcrack"] + 0.05, -5, dur=2.4, fout=0.4)
cue("sfx/squeak.wav", T["squeak"] + 0.05, -10)                            # Niko's tiny echo squeaks in the yard
cue("sfx/echo.wav", T["king"] + 0.15, -10, dur=1.6, fout=0.6, rate=0.7)    # "I'M THE KING!" and the giant echo
cue("sfx/boom.wav", T["crack"], -4, dur=2.4, fout=0.4)                       # Crack.
for i in range(int((T["boots"] - T["wakes"]) / 1.9) + 1): cue("sfx/crack.wav", T["wakes"] + i * 1.9, -9 if T["wakes"] + i * 1.9 < T["splat"] else -12, dur=2.4, fout=0.5, fin=0.2)   # the avalanche rumble
cue("sfx/boom.wav", T["splat"] - 0.05, -6, dur=1.6, fout=0.4, rate=1.3)    # Splat.
cue("sfx/echo.wav", T["shhh"], -17, dur=1.2, fout=0.5, rate=1.4)           # the whisper
for k in range(8): cue("sfx/echo.wav", T["whispers"] + 0.35 + k * 0.13, -26, dur=0.9, fout=0.4, rate=1.5)   # from every rock
cue("sfx/echo.wav", T["answers"] + 0.3, -9, dur=2.8, fout=1.2, rate=0.55)   # the mountain answers
cue("sfx/echo.wav", T["good"] - 0.1, -12, dur=2.0, fout=0.8, rate=0.7)
cue("sfx/squeak.wav", T["night"] + 0.3, -13)                               # goodnight
args, chains, labels = ["ffmpeg", "-v", "error", "-y", "-i", str(H / "voice.wav")], ["[0]volume=1dB[v]"], ["[v]"]
for n, (f, at, gain, kw) in enumerate(cues, start=1):
    args += ["-i", str(H / f)]; fl = []
    if kw.get("rate"): fl.append(f"asetrate={int(sr(f) * kw['rate'])},aresample=48000")
    fl.append(f"volume={gain}dB")
    if kw.get("dur"):
        fl.append(f"atrim=0:{kw['dur']:.3f}")
        if kw.get("fout"): fl.append(f"afade=t=out:st={max(0, kw['dur'] - kw['fout']):.3f}:d={kw['fout']}")
    if kw.get("fin"): fl.append(f"afade=t=in:d={kw['fin']}")
    ms = int(round(at * 1000)); fl.append(f"adelay={ms}|{ms}")
    chains.append(f"[{n}]{','.join(fl)}[c{n}]"); labels.append(f"[c{n}]")
gain = sys.argv[1] if len(sys.argv) > 1 else "0"
graph = ";".join(chains) + ";" + "".join(labels) + f"amix=inputs={len(labels)}:normalize=0:duration=longest,atrim=0:{END},afade=t=out:st={END - 0.5}:d=0.5,volume={gain}dB,alimiter=limit=0.85:attack=2:release=60:level=false[out]"
open(H / "graph.txt", "w").write(graph); args += ["-/filter_complex", str(H / "graph.txt"), "-map", "[out]", "-ar", "48000", "-ac", "2", str(H / "mix.wav")]
subprocess.run(args, check=True); print(f"mix.wav: {len(cues)} cues + voice")
