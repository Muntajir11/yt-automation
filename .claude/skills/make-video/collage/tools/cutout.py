# Cut-outs for the collage (run with the scratch venv python, from film/full):
#   sticker <in.jpg> <out.png>                 a person as a face-centred bust sticker (500x600, white stroke, curved bottom)
#   person  <in.jpg> <out.png> [x0 y0 x1 y1]   a whole person, background removed, hard alpha, trimmed (optional crop first)
#   object  <in.jpg> <out.png> [x0 y0 x1 y1]   a thing (machine, prop, vehicle): rembg isnet-general-use, trimmed
#   plate   <in.jpg> <name.jpg> [crop]         copy a background photo into assets-in/plates/ (then list it in PLATE_SPECS)
#   sheet   <dir or files...> <out.jpg>        a contact sheet on dark grey, to look at the results
import os, sys, shutil
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, label
HERE = os.path.dirname(os.path.abspath(__file__)); FULL = os.path.dirname(HERE)
_s = {}
def session(name):
    from rembg import new_session
    if name not in _s: _s[name] = new_session(name)
    return _s[name]
def clean(px, hard=True):
    a = px[:, :, 3].astype(float); lab, n = label(a > 60)
    if n > 1: big = np.argmax(np.bincount(lab.ravel())[1:]) + 1; a[lab != big] = 0
    if hard: a = np.clip((a - 90) * 2.2, 0, 255)
    px[:, :, 3] = a.astype(np.uint8); im = Image.fromarray(px); return im.crop(im.getbbox())
def cut(path, model, box=None):
    from rembg import remove
    im = Image.open(path).convert('RGB')
    if box: im = im.crop(tuple(int(v) for v in box))
    return np.array(remove(im, session=session(model)))
def sticker(src, dst):
    import cv2
    px = cut(src, 'u2net_human_seg'); im = clean(px.copy(), hard=False); px = np.array(im)
    W, H, B = 500, 600, 8
    gray = cv2.cvtColor(px[:, :, :3], cv2.COLOR_RGB2GRAY)
    front = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    prof = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_profileface.xml')
    faces = list(front.detectMultiScale(gray, 1.1, 6, minSize=(40, 40))) or list(prof.detectMultiScale(gray, 1.1, 5, minSize=(40, 40)))
    if not faces: raise SystemExit(f'no face found in {src}: use "person" instead')
    x, y, w, h = max(faces, key=lambda r: r[2] * r[3]); cx, cy = x + w / 2, y + h / 2
    bw = w * 2.7; bh = bw * H / W; left, top = cx - bw / 2, cy - h * 1.05
    px[:, :, 3] = np.clip((px[:, :, 3].astype(float) - 90) * 2.2, 0, 255).astype(np.uint8)
    sub = Image.fromarray(px).crop((int(left), int(top), int(left + bw), int(top + bh))).resize((W - 2 * B, H - 2 * B), Image.LANCZOS)
    sw, sh = sub.size; rows = np.where((np.array(sub)[:, :, 3] > 100).any(1))[0]; yb = rows.max() - 2 if len(rows) else sh
    m = Image.new('L', sub.size, 0); d = ImageDraw.Draw(m); d.rectangle((0, 0, sw, yb * .55), fill=255); d.ellipse((sw * .01, yb * .2, sw * .99, yb), fill=255)
    sp = np.array(sub); sp[:, :, 3] = np.minimum(sp[:, :, 3], np.array(m))
    canvas = np.zeros((H, W, 4), np.uint8); canvas[B:B + sh, B:B + sw] = sp
    ring = binary_dilation(canvas[:, :, 3] > 100, iterations=B)
    out = np.zeros_like(canvas); out[ring] = (255, 255, 255, 255); st = Image.fromarray(out); st.alpha_composite(Image.fromarray(canvas)); st.save(dst)
    print('sticker', dst, 'face', w, 'px')
def sheet(paths, dst):
    ims = [Image.open(p).convert('RGBA') for p in paths]; cols = min(6, len(ims)); rows = -(-len(ims) // cols)
    s = Image.new('RGB', (cols * 320, rows * 340), (40, 42, 46)); d = ImageDraw.Draw(s)
    for i, (p, im) in enumerate(zip(paths, ims)):
        im.thumbnail((300, 300)); x, y = (i % cols) * 320 + 10, (i // cols) * 340 + 5; s.paste(im, (x, y), im); d.text((x, y + 305), os.path.basename(p)[:40], fill=(230, 230, 230))
    s.save(dst); print('sheet', dst)
cmd, a = sys.argv[1], sys.argv[2:]
box = [float(v) for v in a[2:6]] if len(a) >= 6 and cmd != 'sheet' else None
if cmd == 'sticker': sticker(a[0], a[1])
elif cmd == 'person': im = clean(cut(a[0], 'u2net_human_seg', box)); im.save(a[1]); print('person', a[1], im.size)
elif cmd == 'object': im = clean(cut(a[0], 'isnet-general-use', box), hard=False); im.save(a[1]); print('object', a[1], im.size)
elif cmd == 'plate':
    im = Image.open(a[0]).convert('RGB')
    if box: im = im.crop(tuple(int(v) for v in box))
    im.save(os.path.join(FULL, '..', '..', 'assets-in', 'plates', a[1]), quality=94); print('plate', a[1], im.size)
elif cmd == 'sheet':
    ps = [os.path.join(a[0], f) for f in sorted(os.listdir(a[0])) if f.lower().endswith(('.png', '.jpg'))] if os.path.isdir(a[0]) else a[:-1]
    sheet(ps, a[-1])
