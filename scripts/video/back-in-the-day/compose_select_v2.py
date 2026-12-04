# Character select screen v2 (2026-12-04): built only from the LOCKED 16-bit models in the Model Room (gfs_identity_refs, status locked).
# Inputs: a folder of front-view cutouts (cut_sprite_front.py <sheet> cut_<key>.png). No Rustblood Prophets (held for the New Year storyboard).
import sys, os
from PIL import Image, ImageDraw, ImageFont
D, OUT = sys.argv[1], sys.argv[2]
W, H = 1920, 1080
FONT = next(p for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSansMono-Bold.ttf'] if os.path.exists(p))
def ptext(txt, px, scale, color, shadow=(0, 0, 0)):
    f = ImageFont.truetype(FONT, px); l, t, r, b = f.getbbox(txt); w, h = r - l + 2, b - t + 2
    im = Image.new('RGBA', (w + 1, h + 1), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.fontmode = '1'
    d.text((1 - l, 1 - t), txt, font=f, fill=shadow); d.text((-l, -t), txt, font=f, fill=color)
    return im.resize((im.width * scale, im.height * scale), Image.NEAREST)
def cut(k): return Image.open(os.path.join(D, f'cut_{k}.png')).convert('RGBA')
bg = Image.new('RGB', (W, H), (14, 12, 38)); d = ImageDraw.Draw(bg)
for y in range(0, H, 8):
    if (y // 8) % 2 == 0: d.rectangle([0, y, W, y + 3], fill=(18, 16, 48))
import random; random.seed(7)
for _ in range(160):
    x, y = random.randrange(W), random.randrange(H); s = random.choice([4, 4, 8])
    d.rectangle([x, y, x + s - 1, y + s - 1], fill=random.choice([(90, 90, 160), (140, 140, 220), (200, 200, 255)]))
title = ptext('CHOOSE YOUR ARTIST', 14, 5, (255, 214, 64), (120, 40, 90)); bg.paste(title, ((W - title.width) // 2, 36), title)
# Left: big preview of the selected artist (Logan, cover look)
d.rectangle([60, 160, 640, 1020], fill=(8, 8, 24), outline=(255, 214, 64), width=8)
for i in range(6): d.rectangle([140 + i * 4, 820 + i * 6, 560 - i * 4, 826 + i * 6], fill=(40 + i * 10, 30 + i * 6, 90 + i * 12))  # stage
big = cut('mr_russell'); sc = 640 / big.height; big = big.resize((int(big.width * sc), 640), Image.NEAREST)
bg.paste(big, (60 + (580 - big.width) // 2, 190), big)
nm = ptext('LOGAN RUSSELL', 12, 4, (255, 255, 255)); bg.paste(nm, (60 + (580 - nm.width) // 2, 880), nm)
tag = ptext('HIP-HOP', 10, 3, (120, 230, 220)); bg.paste(tag, (60 + (580 - tag.width) // 2, 950), tag)
order = [('mr_russell', 'LOGAN'), ('lola', 'LOLA'), ('roxanne', 'ROXANNE'), ('riku', 'RIKU'), ('lex', 'LEX'),
         ('likkle_bro', 'LIKKLE BRO'), ('likkle_sis', 'LIKKLE SIS'), ('nilo_wave', 'NILO WAVE'), ('vuka', 'VUKA'), ('aoi', 'AOI'),
         ('ren', 'REN'), ('momo', 'MOMO'), ('vera', 'VERA'), ('straight', 'STRAIGHT'), ('narrow', 'NARROW')]
TILE = [(40, 52, 120), (70, 36, 110), (24, 78, 96)]
T, GX, GY = 200, 36, 84; X0 = 640 + (1280 - (5 * T + 4 * GX)) // 2; Y0 = 190
for k, (key, name) in enumerate(order):
    c, r = k % 5, k // 5; x = X0 + c * (T + GX); y = Y0 + r * (T + GY)
    tile = Image.new('RGBA', (T, T), TILE[(c + r) % 3] + (255,))
    td = ImageDraw.Draw(tile)
    for yy in range(0, T, 8): td.rectangle([0, yy, T, yy + 1], fill=tuple(min(255, v + 14) for v in TILE[(c + r) % 3]) + (255,))
    fig = cut(key); a = fig.getchannel('A'); top = a.crop((0, 0, fig.width, int(fig.height * 0.16))).load()
    cols = [x for x in range(fig.width) for y in range(0, int(fig.height * 0.16), 3) if top[x, y] > 0]
    hx = sum(cols) // len(cols); S = 240  # head-and-shoulders square centered on the head
    bust = Image.new('RGBA', (S, S), (0, 0, 0, 0)); bust.paste(fig.crop((hx - S // 2, 0, hx + S // 2, S)), (0, 0))
    s = (T - 12) / bust.width; bust = bust.resize((T - 12, int(bust.height * s)), Image.NEAREST)
    tile.alpha_composite(bust, (6, T - bust.height if bust.height < T else 0))
    d.rectangle([x - 6, y - 6, x + T + 5, y + T + 5], fill=(0, 0, 0)); bg.paste(tile.convert('RGB'), (x, y))
    d.rectangle([x - 6, y - 6, x + T + 5, y + T + 5], outline=(90, 90, 150), width=4)
    lbl = ptext(name, 9, 3, (255, 255, 255))
    if lbl.width > T + GX - 4: lbl = lbl.resize((T + GX - 4, lbl.height), Image.NEAREST)
    bg.paste(lbl, (x + (T - lbl.width) // 2, y + T + 30), lbl)
    if key == 'mr_russell':
        for i in range(3): d.rectangle([x - 14 - i * 4, y - 14 - i * 4, x + T + 13 + i * 4, y + T + 13 + i * 4], outline=(255, 214, 64) if i != 1 else (255, 90, 40), width=4)
        p1 = ptext('1P', 10, 3, (255, 90, 40)); bg.paste(p1, (x - 18, y - 52), p1)
bg.save(OUT, quality=92); print(bg.size)
