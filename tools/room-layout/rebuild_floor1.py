#!/usr/bin/env python3
"""Rebuild the locked house first-floor painting (v5) from its source generations.
usage: python3 rebuild_floor1.py q1.png e0.png f1.png out.png
q1 = full paint (job 9851dfde), e0 = studio booths edit (job 8f9a076d), f1 = doors/desks edit (job 635a3005).
Every step after the generations is deterministic; prints an md5 of the pixels to verify."""
import sys, hashlib
from PIL import Image, ImageDraw
import numpy as np
q1p, e0p, f1p, out = sys.argv[1:5]
k = 4800/1400
def X(v): return int(round(v*k))
# v2: Studio B floor recolored warm brown
im = np.array(Image.open(q1p).convert('RGB')).astype(float)
x0,y0,x1,y1 = [int(v*k) for v in (512,152,738,378)]
reg = im[y0:y1,x0:x1]
med = np.median(im[int(200*k):int(230*k), int(600*k):int(660*k)].reshape(-1,3),axis=0)
m = np.linalg.norm(reg-med,axis=2) < 38
lum = reg.mean(2)/med.mean()
reg[m] = (np.array([92,74,62])[None,:]*lum[m][:,None])
im[y0:y1,x0:x1] = reg
base = im.clip(0,255).astype(np.uint8)
# v3: booths from e0, Studio A console flipped to face the booth
e = np.array(Image.open(e0p).convert('RGB')).astype(int)
px0,px1,py0,py1 = X(522),X(608),X(482),X(576)
patch = e[py0:py1,px0:px1].copy(); floor = np.array([63,47,82])
e[X(462):X(577),X(513):X(679)] = floor
mm = patch[:,::-1]; d = np.linalg.norm(mm-floor,axis=2) > 22
nx0 = X(568); sub = e[py0:py1,nx0:nx0+mm.shape[1]]; sub[d] = mm[d]
e = e.clip(0,255).astype(np.uint8)
for a,b,c,dd in [(509,150,741,380),(505,454,820,610)]:
    base[X(b):X(dd),X(a):X(c)] = e[X(b):X(dd),X(a):X(c)]
# v4: doors, desks against booth windows, sectional, guest door from f1
f = np.array(Image.open(f1p).convert('RGB'))
for a,b,c,dd in [(505,140,950,322),(505,322,893,614),(893,470,1250,618),(1065,338,1250,470)]:
    base[X(b):X(dd),X(a):X(c)] = f[X(b):X(dd),X(a):X(c)]
# v5: stair glass band -> wood floor (plank-aligned), control room back door closed, new control room door on hall
im = base
y0,y1,x0,x1,sh = X(424.5),X(463),X(268),X(452),135
im[y0:y1,x0:x1] = im[y0+sh:y1+sh,x0:x1]
gy0,gy1,g0,g1 = X(471),X(488),X(1016),X(1059)
im[gy0:gy1,g0:g1] = im[gy0:gy1,X(965):X(965)+(g1-g0)]
purple = np.median(im[X(440):X(460),X(1000):X(1050)].reshape(-1,3),axis=0).astype(np.uint8)
band = im[X(468):X(475),g0:g1]; lm = band.astype(int).sum(2) > purple.astype(int).sum()+25; band[lm] = purple
wx0,wx1,dy0,dy1 = X(890.5),X(899.5),X(400),X(436)
fl = np.median(im[X(410):X(430),X(905):X(930)].reshape(-1,3),axis=0).astype(np.uint8)
im[dy0:dy1,wx0:wx1] = fl
pil = Image.fromarray(im); dr = ImageDraw.Draw(pil)
L = dy1-dy0; hx, hy = wx1, dy0
dr.rectangle([wx0-4,dy0-14,wx1+4,dy0],fill=(245,245,248),outline=(20,18,24),width=5)
dr.rectangle([wx0-4,dy1,wx1+4,dy1+14],fill=(245,245,248),outline=(20,18,24),width=5)
dr.rectangle([hx,hy,hx+L,hy+16],fill=(168,100,46),outline=(20,18,24),width=5)
dr.arc([hx-L,hy-L,hx+L,hy+L],start=0,end=90,fill=(20,18,24),width=5)
im = np.array(pil)
y0,y1 = X(462),X(465.5)
im[y0:y1,x0:x1] = im[y0+sh:y1+sh,x0:x1].copy()
Image.fromarray(im).save(out)
print(hashlib.md5(im.tobytes()).hexdigest())
