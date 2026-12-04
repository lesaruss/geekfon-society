# House dance shots (18H, 19H, 20H), rebuilt 2026-12-04 from an empty set plus on-model singles: every figure comes from a
# generation of at most 3 characters made against their locked base looks (Model Room), cut from white and placed here.
# Usage: compose_house.py <pieces_dir> <out_dir>. Pieces: plate18.png plate19.png logan.png lola.png g1.png g2.png g3.png g4.png
import sys, os
from collections import deque
from PIL import Image, ImageDraw, ImageFilter, ImageOps
P, OUT = sys.argv[1], sys.argv[2]

def cutout(path):
    """White background to alpha: flood from the padded border, then drop big pure-white pockets (gaps between limbs)."""
    im = Image.open(path).convert('RGB'); w0, h0 = im.size
    sm = ImageOps.expand(im.resize((w0 // 3, h0 // 3), Image.LANCZOS), border=2, fill=(255, 255, 255))
    w, h = sm.size; px = sm.load()
    a = [[255] * w for _ in range(h)]
    def bgish(c): return min(c) >= 232
    q = deque([(0, 0)]); a[0][0] = 0
    while q:
        x, y = q.popleft()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and a[ny][nx] and bgish(px[nx, ny]): a[ny][nx] = 0; q.append((nx, ny))
    seen = [[False] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            if seen[y][x] or not a[y][x] or min(px[x, y]) < 250: continue
            reg = [(x, y)]; seen[y][x] = True; q = deque([(x, y)]); touches_dark = 0
            while q:
                cx, cy = q.popleft()
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx] and a[ny][nx]:
                        if min(px[nx, ny]) >= 244: seen[ny][nx] = True; q.append((nx, ny)); reg.append((nx, ny))
            if len(reg) > 1500:  # a pocket of page white, far bigger than a shirt highlight at this scale
                for cx, cy in reg: a[cy][cx] = 0
    m = Image.new('L', (w, h)); m.putdata([v for row in a for v in row])
    m = m.crop((2, 2, w - 2, h - 2)).resize((w0, h0), Image.LANCZOS).filter(ImageFilter.MinFilter(3))
    out = im.convert('RGBA'); out.putalpha(m); return out

def split(img, n=3):
    """Split a group cutout into n single figures at the empty columns between them, left to right. Where two figures touch
    (hair, a prop), cut at the column with the least ink near each expected boundary."""
    parts = split_gaps(img)
    if len(parts) == n: return parts
    a = img.getchannel('A'); w, h = a.size; ap = a.resize((w // 4, h // 4)).load(); sw, sh = w // 4, h // 4
    dens = [sum(1 for y in range(sh) if ap[x, y] > 40) for x in range(sw)]
    xs = [x for x in range(sw) if dens[x]]; L, R = xs[0], xs[-1]
    cuts = [L]
    for k in range(1, n):
        c = L + (R - L) * k / n; lo, hi = int(c - (R - L) * 0.12), int(c + (R - L) * 0.12)
        cuts.append(min(range(lo, hi), key=lambda x: dens[x]))
    cuts.append(R + 1)
    out = [img.crop((cuts[i] * 4, 0, cuts[i + 1] * 4, h)) for i in range(n)]
    return [f.crop(f.getchannel('A').getbbox()) for f in out]

def split_gaps(img):
    a = img.getchannel('A'); w, h = a.size; ap = a.resize((w // 4, h // 4)).load(); sw, sh = w // 4, h // 4
    ink = [any(ap[x, y] > 40 for y in range(sh)) for x in range(sw)]
    figs, x = [], 0
    while x < sw:
        if ink[x]:
            x0 = x
            while x < sw and any(ink[x:x + 3]): x += 1
            if x - x0 > 15: figs.append(img.crop((x0 * 4, 0, x * 4, h)))
        x += 1
    return [f.crop(f.getchannel('A').getbbox()) for f in figs]

def place(canvas, fig, cx, feet, height):
    s = height / fig.height; f = fig.resize((max(1, int(fig.width * s)), int(height)), Image.LANCZOS)
    sh = Image.new('L', canvas.size, 0); W = f.width
    ImageDraw.Draw(sh).ellipse([cx - W * 0.42, feet - height * 0.025, cx + W * 0.42, feet + height * 0.025], fill=110)
    canvas.paste((30, 20, 40), (0, 0), sh.filter(ImageFilter.GaussianBlur(height * 0.012)))
    canvas.alpha_composite(f, (int(cx - f.width / 2), int(feet - f.height)))

cache = {}
def piece(name):
    if name not in cache: cache[name] = cutout(os.path.join(P, name + '.png'))
    return cache[name]
fig = {'logan': piece('logan'), 'lola': piece('lola')}
for g, names in [('g1', ['lex', 'likkle_bro', 'likkle_sis']), ('g2', ['roxanne', 'riku', 'nilo_wave']),
                 ('g3', ['aoi', 'ren', 'momo']), ('g4', ['vera', 'straight', 'narrow'])]:
    parts = split(piece(g)); assert len(parts) == 3, (g, len(parts)); fig.update(zip(names, parts))

def scene(plate, back, front, out, back_h=0.50, back_feet=0.78, front_h=0.74, front_feet=0.97):
    pl = Image.open(os.path.join(P, plate)).convert('RGBA'); W, H = pl.size
    for name, xf in back: place(pl, fig[name], xf * W, back_feet * H + (abs(xf - 0.5) * 0.06 * H), back_h * H)
    for name, xf, hf in front: place(pl, fig[name], xf * W, front_feet * H, hf * H)
    pl.convert('RGB').save(os.path.join(OUT, out), quality=92); print(out)

scene('plate18.png', [('lola', .07), ('lex', .16), ('likkle_bro', .25), ('likkle_sis', .33), ('roxanne', .41),
                      ('vera', .62), ('ren', .71), ('aoi', .80), ('momo', .91)],
      [('logan', .51, .76)], '18-dance-logan-house-v5.jpg')
scene('plate19.png', [('logan', .08), ('lex', .17), ('likkle_bro', .26), ('likkle_sis', .35),
                      ('roxanne', .63), ('riku', .72), ('nilo_wave', .81), ('straight', .89), ('narrow', .96)],
      [('lola', .50, .76)], '19-dance-lola-house-v5.jpg')
# 20H: two rows, the back row raised and staggered into the gaps of the front row so every face reads.
scene('plate18.png', [('aoi', .06), ('ren', .18), ('momo', .30), ('vera', .42), ('riku', .58), ('nilo_wave', .70), ('straight', .82), ('narrow', .94)],
      [('likkle_sis', .12, .56), ('lex', .26, .58), ('logan', .42, .60), ('lola', .58, .59), ('roxanne', .73, .58), ('likkle_bro', .88, .57)],
      '20-dance-crew-house-v4.jpg', back_h=0.40, back_feet=0.62, front_feet=0.98)
