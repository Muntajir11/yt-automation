# Episode 27 thumbnails from the user's screenshot of the official trailer thumbnail (thumb-ref.png):
# crop the picture out of the YouTube page, paint out "FINAL TRAILER" and the 3:16 badge, scale to 1280x720,
# and set our own two lines right of the divider, in the original's layout. No generated imagery.
# Run with the scratch venv python from studio/episode-27:  python thumbs/make_thumbs.py
import os
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

EP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = cv2.imread(os.path.join(EP, 'thumb-ref.png'))
crop = src[0:268, 52:530]                       # the thumbnail, inside its rounded corners, above the red progress bar
mask = np.zeros(crop.shape[:2], np.uint8)
cv2.rectangle(mask, (250, 200), (400, 262), 255, -1)   # "FINAL TRAILER" (crop coordinates)
cv2.rectangle(mask, (434, 236), (478, 264), 255, -1)   # the 3:16 duration badge
clean = cv2.inpaint(crop, mask, 9, cv2.INPAINT_TELEA)
big = Image.fromarray(cv2.cvtColor(clean, cv2.COLOR_BGR2RGB)).resize((1280, 720), Image.LANCZOS)
big = big.filter(ImageFilter.UnsharpMask(radius=2.2, percent=90, threshold=2))
# grade: punchier contrast and colour, darker edges, a bright pool on Doom's mask so the face pops at feed size
from PIL import ImageEnhance
big = ImageEnhance.Contrast(big).enhance(1.35); big = ImageEnhance.Color(big).enhance(1.15)
yy, xx = np.mgrid[0:720, 0:1280]
vig = 1 - .55 * np.clip(np.hypot((xx - 640) / 900, (yy - 330) / 560), 0, 1) ** 1.6         # edge darkening
face = 1 + .45 * np.exp(-(((xx - 815) / 150) ** 2 + ((yy - 190) / 150) ** 2))             # light on the mask
big = Image.fromarray(np.clip(np.array(big).astype(float) * (vig * face)[..., None], 0, 255).astype(np.uint8))
S = 1280 / 478                                  # crop -> output scale
FONT = 'C:/Windows/Fonts/seguibl.ttf'   # Segoe UI Black: heavy, reads at feed size

def make(lines, out, color=(255, 212, 0)):
    im = big.copy(); d = ImageDraw.Draw(im)
    x0, maxw = int(258 * S), int(205 * S)
    size = 92                                   # a bit bigger than the original's; smaller only if a line is too wide
    while max(d.textlength(l, font=ImageFont.truetype(FONT, size)) for l in lines) > maxw + 60: size -= 2
    f = ImageFont.truetype(FONT, size)
    for i, l in enumerate(lines):               # baselines so the two lines span the logo's height (caps ~548-690 px)
        base = 600 + i * size * .95
        d.text((x0 + 6, base + 8), l, font=f, fill=(0, 0, 0), anchor='ls', stroke_width=7, stroke_fill=(0, 0, 0))   # hard shadow
        d.text((x0, base), l, font=f, fill=color, anchor='ls', stroke_width=6, stroke_fill=(0, 0, 0))                # yellow, black outline
    im.save(out, quality=92)
    assert os.path.getsize(out) < 2_000_000 and Image.open(out).size == (1280, 720)
    print(out, size, 'px')

F = os.path.join(EP, 'final')
make(['NO', 'SCRIPT'], os.path.join(F, 'thumbnail.jpg'))
make(['$500M', 'NO SCRIPT'], os.path.join(F, 'thumbnail-b.jpg'))
make(['HOW IT', 'WAS MADE'], os.path.join(F, 'thumbnail-c.jpg'))
