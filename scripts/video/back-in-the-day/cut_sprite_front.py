# Cut the front view (first figure) from each locked sprite sheet onto transparency.
import sys
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB'); W, H = im.size
small = im.resize((W // 4, H // 4), Image.LANCZOS); sp = small.load(); sw, sh = small.size
ink = [any(min(sp[x, y]) < 225 for y in range(0, sh, 2)) for x in range(sw)]
x0 = ink.index(True); x1 = x0
while x1 < sw and (ink[x1] or any(ink[x1:x1 + 6])): x1 += 1  # first figure ends at a 6-column white gap
x1 = min(x1, x0 + int(sw * 0.255))  # figures that touch their neighbor (props, hair) stop at about a fifth of the sheet
fig = small.crop((max(0, x0 - 4), 0, min(sw, x1 + 4), sh))
from PIL import ImageOps
fig = ImageOps.expand(fig, border=3, fill=(255, 255, 255))  # so background boxed in by the crop edge still connects
bgc = (255, 0, 255)
w, h = fig.size
for pt in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
    if sum(fig.getpixel(pt)) > 600: ImageDraw.floodfill(fig, pt, bgc, thresh=40)
a = Image.new('L', fig.size, 255); ap = a.load(); fp = fig.load()
for y in range(h):
    for x in range(w):
        if fp[x, y] == bgc: ap[x, y] = 0
# --pockets: sheet white trapped between arm and leg (full-figure previews only). Limited to the band between waist and shins,
# so white tees, sneakers and props are never touched.
from collections import deque
seen = set() if '--pockets' in sys.argv else None
for y in (range(int(h * 0.42), int(h * 0.85)) if seen is not None else []):
    for x in range(w):
        if (x, y) in seen or ap[x, y] == 0 or min(fp[x, y]) < 248: continue
        q = deque([(x, y)]); reg = []; seen.add((x, y))
        while q:
            cx, cy = q.popleft(); reg.append((cx, cy))
            for nx, ny in ((cx+1, cy), (cx-1, cy), (cx, cy+1), (cx, cy-1)):
                if 0 <= nx < w and int(h * 0.42) <= ny < int(h * 0.85) and (nx, ny) not in seen and ap[nx, ny] and min(fp[nx, ny]) >= 236:
                    seen.add((nx, ny)); q.append((nx, ny))
        if len(reg) > 120:
            for cx, cy in reg: ap[cx, cy] = 0
fig = fig.convert('RGBA'); fig.putalpha(a)
fig = fig.crop(a.getbbox()); fig.save(out); print(out, fig.size)
