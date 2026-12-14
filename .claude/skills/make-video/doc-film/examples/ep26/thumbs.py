# Three 1280x720 thumbnails for Test & Compare, built from the film's own frames (stills rendered by still.mjs):
# Falcon 1 lifting off from Omelek (left) and Starship held by the tower arms (right), text "3 FAILURES. $1.6 BILLION."
# Run: python make.py   (writes thumbnail-a.jpg, -b.jpg, -c.jpg next to this file, each under 2 MB)
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ST = os.path.join(HERE, '..', 'film', 'full', 'stills')
F1 = Image.open(os.path.join(ST, 'th_230.jpg')).convert('RGB')      # Falcon 1 liftoff, Omelek
SS = Image.open(os.path.join(ST, 'th_64.jpg')).convert('RGB')       # Starship caught by the tower
IMPACT = 'C:/Windows/Fonts/impact.ttf'
INK, PAPER, RED, MUS = (27, 23, 20), (239, 228, 201), (214, 58, 34), (232, 178, 58)
W, H = 1280, 720

def crop(im, cx, w, h=1080):   # a w x h window centred on cx, full height
    x0 = max(0, min(im.width - w, cx - w // 2)); return im.crop((x0, 0, x0 + w, h))

def text(d, xy, s, size, fill, anchor='la', stroke=10):
    f = ImageFont.truetype(IMPACT, size)
    d.text((xy[0] + 6, xy[1] + 8), s, font=f, fill=INK, anchor=anchor, stroke_width=stroke, stroke_fill=INK)   # drop shadow
    d.text(xy, s, font=f, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=INK)

def red_x(d, cx, cy, r, w=22):
    for a, b in (((cx - r, cy - r), (cx + r, cy + r)), ((cx - r, cy + r), (cx + r, cy - r))):
        d.line([a, b], fill=INK, width=w + 10); d.line([a, b], fill=RED, width=w)

def split(left, right, cut=0.5, tilt=60):
    """left and right images joined on a slanted torn edge with a mustard seam"""
    out = Image.new('RGB', (W, H)); out.paste(left.resize((W, H)) if left.size != (W, H) else left, (0, 0))
    r = right.resize((W, H)) if right.size != (W, H) else right
    m = Image.new('L', (W, H), 0); dm = ImageDraw.Draw(m)
    x = int(W * cut); pts = [(x + tilt, 0)]
    for i in range(1, 24): pts.append((x + tilt - 2 * tilt * i / 24 + (9 if i % 2 else -9), H * i / 24))
    pts += [(x - tilt, H), (W, H), (W, 0)]
    dm.polygon(pts, fill=255)
    seam = Image.new('L', (W, H), 0); ImageDraw.Draw(seam).line(pts[:24] + [(x - tilt, H)], fill=255, width=16)
    out.paste(Image.new('RGB', (W, H), MUS), (0, 0), seam.filter(ImageFilter.GaussianBlur(.6)))
    out.paste(r, (0, 0), m)
    ImageDraw.Draw(out).line(pts[:24] + [(x - tilt, H)], fill=INK, width=5)
    return out

def vignette(im, a=110):
    v = Image.new('L', (W, H), 0); dv = ImageDraw.Draw(v)
    for i in range(40): dv.rectangle([i * 6, i * 4, W - i * 6, H - i * 4], outline=int(a * (1 - i / 40)))
    return Image.composite(Image.new('RGB', (W, H), INK), im, v.filter(ImageFilter.GaussianBlur(30)))

def save(im, name):
    p = os.path.join(HERE, name); im.save(p, quality=90); assert os.path.getsize(p) < 2_000_000; print(name, os.path.getsize(p) // 1024, 'KB')

# A: half and half, the claim split across the two rockets
f1 = crop(F1, 930, 960).resize((640, 720)); ss = crop(SS, 760, 960).resize((640, 720))
L = Image.new('RGB', (W, H)); L.paste(f1.resize((W // 2 + 80, H)), (-40, 0)); R = Image.new('RGB', (W, H)); R.paste(ss.resize((W // 2 + 80, H)), (W // 2 - 40, 0))
a = vignette(split(L, R, .5, 50), 90); d = ImageDraw.Draw(a)
text(d, (40, 40), '3 FAILURES.', 150, PAPER)
text(d, (W - 40, H - 40), '$1.6 BILLION.', 150, MUS, 'rd')
save(a, 'thumbnail-a.jpg')

# B: same pair, three red X's over Falcon 1, the claim on one ink band along the bottom
b = vignette(split(L, R, .5, 50), 70); d = ImageDraw.Draw(b)
for i in range(3): red_x(d, 80 + i * 120, 90, 40)
d.rectangle([0, 548, W, 720], fill=INK)
text(d, (W // 2, 634), '3 FAILURES. $1.6 BILLION.', 118, PAPER, 'mm', 6)
save(b, 'thumbnail-b.jpg')

# C: Starship catch full frame (ship right of centre), Falcon 1 as a crossed-out snapshot, the claim under the ship
c = vignette(crop(SS, 1000, 1920).resize((W, H)).transpose(Image.FLIP_LEFT_RIGHT), 60)
snap = crop(F1, 930, 760, 1080).resize((260, 370)); fr = Image.new('RGB', (284, 394), PAPER); fr.paste(snap, (12, 12))
fr = fr.rotate(-6, expand=True, fillcolor=(0, 0, 0)); mask = fr.convert('L').point(lambda v: 255 if v > 8 else 0)
c.paste(fr, (50, 40), mask); d = ImageDraw.Draw(c); red_x(d, 50 + fr.width // 2, 40 + fr.height // 2, 105, 24)
text(d, (W // 2, 640), '3 FAILURES. $1.6 BILLION.', 112, MUS, 'mm', 8)
save(c, 'thumbnail-c.jpg')
