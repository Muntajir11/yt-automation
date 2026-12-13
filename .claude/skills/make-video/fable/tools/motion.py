"""Camera motion by phase correlation: px per frame of the dominant on-screen shift, fair across flat and detailed looks.
Run: python -I motion.py "name=path.mp4@start+seconds" ...  (SensBloxx 'The Ocean Pulls Back' 0-60 s: mean 2.4; approved pilot: 7.0)."""
import subprocess, sys, numpy as np
W, H = 144, 256
def frames(path, start, dur):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(start), "-t", str(dur), "-i", path, "-vf", f"scale={W}:{H},format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
def shifts(fr):
    win = np.outer(np.hanning(H), np.hanning(W)); out = []
    F = [np.fft.fft2((f - f.mean()) * win) for f in fr]
    for a, b in zip(F, F[1:]):
        R = a * np.conj(b); R /= np.abs(R) + 1e-6; r = np.abs(np.fft.ifft2(R))
        y, x = np.unravel_index(r.argmax(), r.shape)
        if y > H // 2: y -= H
        if x > W // 2: x -= W
        out.append(np.hypot(x, y) * (1080 / W))   # in full-width pixels per frame
    return np.array(out)
for name, path, start, dur in [(a.split("=")[0], a.split("=")[1].split("@")[0], float(a.split("@")[1].split("+")[0]), float(a.split("+")[1])) for a in sys.argv[1:]]:
    s = shifts(frames(path, start, dur)); s = s[s < 200]   # drop cuts
    print(f"{name:14s} camera shift px/frame: median {np.median(s):5.1f}  mean {s.mean():5.1f}  still frames (<1px) {100*np.mean(s<1):4.0f}%")
