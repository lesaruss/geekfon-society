# Shot 02: put a game screen on the den TV (shot 01) with a CRT look. Corners are in 1400-wide thumbnail coordinates
# (top-left, top-right, bottom-right, bottom-left of the glass), checked by eye on den v3 (job 6ee8eff6), 2026-12-04.
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
den_p, screen_p, out_p = sys.argv[1:4]
C = [(371.7, 182.7), (518.3, 218.3), (521.7, 345), (368.3, 326.7)]
den = Image.open(den_p).convert('RGB'); W, H = den.size; s = W / 1400
dst = [(x * s, y * s) for x, y in C]
scr = Image.open(screen_p).convert('RGB')
# CRT treatment on the flat screen first: scanlines, slight bloom, cool tint, vignette
sw, sh = scr.size
bloom = scr.filter(ImageFilter.GaussianBlur(6)); scr = ImageChops.screen(scr, Image.blend(Image.new('RGB', scr.size), bloom, 0.35))
lines = Image.new('L', scr.size, 255); d = ImageDraw.Draw(lines)
for y in range(0, sh, 4): d.line([(0, y), (sw, y)], fill=190, width=1)
scr = Image.composite(scr, Image.new('RGB', scr.size), lines)
scr = Image.blend(scr, Image.new('RGB', scr.size, (120, 200, 255)), 0.10)
vig = Image.new('L', scr.size, 0); ImageDraw.Draw(vig).ellipse([-sw * 0.15, -sh * 0.2, sw * 1.15, sh * 1.2], fill=255)
scr = Image.composite(scr, Image.blend(scr, Image.new('RGB', scr.size), 0.45), vig.filter(ImageFilter.GaussianBlur(sw // 10)))
# Perspective warp: solve the homography mapping output pixels back to screen pixels
src = [(0, 0), (sw, 0), (sw, sh), (0, sh)]
A, b = [], []
for (X, Y), (x, y) in zip(dst, src):
    A += [[X, Y, 1, 0, 0, 0, -x * X, -x * Y], [0, 0, 0, X, Y, 1, -y * X, -y * Y]]; b += [x, y]
coef = np.linalg.solve(np.array(A, float), np.array(b, float)).tolist()
warped = scr.transform((W, H), Image.PERSPECTIVE, coef, Image.BICUBIC)
mask = Image.new('L', (W, H), 0); ImageDraw.Draw(mask).polygon(dst, fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(3 * s))
out = den.copy(); out.paste(warped, (0, 0), mask)
# glass glare: a soft diagonal highlight over the screen
glare = Image.new('L', (W, H), 0); g = ImageDraw.Draw(glare)
g.polygon([dst[0], ((dst[0][0] + dst[1][0]) / 2, (dst[0][1] + dst[1][1]) / 2), ((dst[0][0] + dst[3][0]) / 2, (dst[0][1] + dst[3][1]) / 2)], fill=40)
glare = ImageChops.multiply(glare.filter(ImageFilter.GaussianBlur(20 * s)), mask)
out = Image.composite(Image.new('RGB', (W, H), (255, 255, 255)), out, glare)
out.save(out_p, quality=92); print(out.size)
