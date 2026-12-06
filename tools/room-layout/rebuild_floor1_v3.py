import sys, hashlib
from PIL import Image
import numpy as np
q1p, e0p, out = sys.argv[1], sys.argv[2], sys.argv[3]
k = 4800/1400
def X(v): return int(round(v*k))
# v2: q1 with Studio B floor recolored warm brown
im = np.array(Image.open(q1p).convert('RGB')).astype(float)
x0,y0,x1,y1 = [int(v*k) for v in (512,152,738,378)]
reg = im[y0:y1,x0:x1]
med = np.median(im[int(200*k):int(230*k), int(600*k):int(660*k)].reshape(-1,3),axis=0)
m = np.linalg.norm(reg-med,axis=2) < 38
lum = reg.mean(2)/med.mean()
reg[m] = (np.array([92,74,62])[None,:]*lum[m][:,None])
im[y0:y1,x0:x1] = reg
base = im.clip(0,255).astype(np.uint8)
# e0 with Studio A console flipped to face the booth and pushed into the room
e = np.array(Image.open(e0p).convert('RGB')).astype(int)
px0,px1,py0,py1 = X(522),X(608),X(482),X(576)
patch = e[py0:py1,px0:px1].copy(); floor = np.array([63,47,82])
e[X(462):X(577),X(513):X(679)] = floor
mm = patch[:,::-1]; d = np.linalg.norm(mm-floor,axis=2) > 22
nx0 = X(568); sub = e[py0:py1,nx0:nx0+mm.shape[1]]; sub[d] = mm[d]
e = e.clip(0,255).astype(np.uint8)
for a,b,c,dd in [(509,150,741,380),(505,454,820,610)]:
    base[X(b):X(dd),X(a):X(c)] = e[X(b):X(dd),X(a):X(c)]
Image.fromarray(base).save(out)
print(hashlib.md5(base.tobytes()).hexdigest())
