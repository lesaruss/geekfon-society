#!/usr/bin/env python3
"""Grid overlay for reading placement anchors: grid.py sheet.png x y w h out.png"""
import sys
from PIL import Image, ImageDraw
s, x, y, w, h, out = sys.argv[1], *map(int, sys.argv[2:6]), sys.argv[6]
c = Image.open(s).convert('RGB').crop((x, y, x + w, y + h)); d = ImageDraw.Draw(c)
for gx in range(0, w, 25):
    d.line((gx, 0, gx, h), fill=(255, 0, 0) if gx % 100 == 0 else (0, 140, 255) if gx % 50 == 0 else (190, 220, 255))
    if gx % 50 == 0: d.text((gx + 2, 2), str(gx), fill='blue')
for gy in range(0, h, 25):
    d.line((0, gy, w, gy), fill=(255, 0, 0) if gy % 100 == 0 else (0, 140, 255) if gy % 50 == 0 else (190, 220, 255))
    if gy % 50 == 0: d.text((2, gy + 2), str(gy), fill='blue')
c.save(out)
