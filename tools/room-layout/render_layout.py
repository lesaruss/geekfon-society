#!/usr/bin/env python3
"""Room layout -> blockout renders. One layout file is the single source of truth
for a room; every camera (overhead + walls) is drawn from the same 3D boxes, so
objects cannot move between views.

usage: python3 render_layout.py rooms/<room>.json OUTDIR
writes OUTDIR/<camera>.png (clean blockout, no text: the paint reference)
       OUTDIR/<camera>-key.png (same with object labels: for PROOF only)
       OUTDIR/<camera>.json (what is visible, where in frame: feeds the prompt + PROOF)
Coordinates: metres, x = east, y = north, z = up.
"""
import json, math, sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

def hexrgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i+2], 16) for i in (0, 2, 4)], float)

def box_tris(mn, mx):
    x0, y0, z0 = mn; x1, y1, z1 = mx
    v = np.array([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]], float)
    faces = [((0,1,2,3),'bottom'),((4,5,6,7),'top'),((0,1,5,4),'south'),((2,3,7,6),'north'),((1,2,6,5),'east'),((3,0,4,7),'west')]
    out = []
    for (a,b,c,d), side in faces:
        out.append((v[[a,b,c]], side)); out.append((v[[a,c,d]], side))
    return out

SHADE = {'top': 1.0, 'bottom': 0.55, 'north': 0.86, 'south': 0.86, 'east': 0.72, 'west': 0.72}

class Cam:
    def __init__(self, c, W, H):
        self.W, self.H, self.type = W, H, c['type']
        if self.type == 'ortho_top':
            x0, y0, x1, y1 = c['bounds']
            s = min(W / (x1 - x0), H / (y1 - y0))
            self.s = s; self.cx = (x0 + x1) / 2; self.cy = (y0 + y1) / 2
        else:
            p = np.array(c['pos'], float); t = np.array(c['look'], float)
            f = t - p; f /= np.linalg.norm(f)
            r = np.cross(f, [0, 0, 1]); r /= np.linalg.norm(r)
            u = np.cross(r, f)
            self.p, self.R = p, np.stack([r, u, f])
            self.fx = (W / 2) / math.tan(math.radians(c['fov']) / 2)
    def view(self, P):
        if self.type == 'ortho_top':
            return np.stack([P[:,0], P[:,1], 100 - P[:,2]], 1)
        return (P - self.p) @ self.R.T          # x right, y up, z forward
    def screen(self, V):
        if self.type == 'ortho_top':
            sx = self.W / 2 + (V[:,0] - self.cx) * self.s
            sy = self.H / 2 - (V[:,1] - self.cy) * self.s
            return sx, sy, V[:,2]
        sx = self.W / 2 + self.fx * V[:,0] / V[:,2]
        sy = self.H / 2 - self.fx * V[:,1] / V[:,2]
        return sx, sy, V[:,2]

def clip_near(V, near=0.05):
    out = []
    n = len(V)
    for i in range(n):
        a, b = V[i], V[(i + 1) % n]
        ia, ib = a[2] >= near, b[2] >= near
        if ia: out.append(a)
        if ia != ib:
            t = (near - a[2]) / (b[2] - a[2]); out.append(a + t * (b - a))
    return out

def render(layout, cam_cfg, W, H):
    cam = Cam(cam_cfg, W, H)
    zbuf = np.full((H, W), np.inf); img = np.zeros((H, W, 3)); ids = np.full((H, W), -1)
    bg = hexrgb(layout.get('background', '#2a2630')); img[:] = bg
    cut = cam_cfg.get('cut_height')
    objs = layout['objects']
    for oi, o in enumerate(objs):
        if cam_cfg['name'] in o.get('hide_in', []): continue
        if cam_cfg['type'] == 'ortho_top' and o.get('ceiling'): continue
        mn, mx = list(o['min']), list(o['max'])
        if cut is not None and o.get('wall'):
            if mn[2] >= cut: continue
            mx[2] = min(mx[2], cut)
        col = hexrgb(o['color'])
        for tri, side in box_tris(mn, mx):
            V = cam.view(tri)
            poly = clip_near(list(V)) if cam.type != 'ortho_top' else list(V)
            if len(poly) < 3: continue
            P = np.array(poly)
            sx, sy, sz = cam.screen(P)
            shade = SHADE[side]
            for k in range(1, len(P) - 1):
                tx = np.array([sx[0], sx[k], sx[k+1]]); ty = np.array([sy[0], sy[k], sy[k+1]]); tz = np.array([sz[0], sz[k], sz[k+1]])
                xmin = max(int(np.floor(tx.min())), 0); xmax = min(int(np.ceil(tx.max())), W - 1)
                ymin = max(int(np.floor(ty.min())), 0); ymax = min(int(np.ceil(ty.max())), H - 1)
                if xmin > xmax or ymin > ymax: continue
                gx, gy = np.meshgrid(np.arange(xmin, xmax + 1) + 0.5, np.arange(ymin, ymax + 1) + 0.5)
                d = (ty[1]-ty[2])*(tx[0]-tx[2]) + (tx[2]-tx[1])*(ty[0]-ty[2])
                if abs(d) < 1e-9: continue
                l0 = ((ty[1]-ty[2])*(gx-tx[2]) + (tx[2]-tx[1])*(gy-ty[2])) / d
                l1 = ((ty[2]-ty[0])*(gx-tx[2]) + (tx[0]-tx[2])*(gy-ty[2])) / d
                l2 = 1 - l0 - l1
                m = (l0 >= -1e-6) & (l1 >= -1e-6) & (l2 >= -1e-6)
                if not m.any(): continue
                if cam.type == 'ortho_top':
                    z = l0*tz[0] + l1*tz[1] + l2*tz[2]
                else:   # perspective-correct depth
                    z = 1.0 / (l0/tz[0] + l1/tz[1] + l2/tz[2])
                sub = zbuf[ymin:ymax+1, xmin:xmax+1]
                w = m & (z < sub - 1e-4)
                sub[w] = z[w]
                img[ymin:ymax+1, xmin:xmax+1][w] = col * shade
                ids[ymin:ymax+1, xmin:xmax+1][w] = oi
    # cel-style outlines where the object id changes or depth jumps
    e = np.zeros((H, W), bool)
    e[:, 1:] |= ids[:, 1:] != ids[:, :-1]; e[1:, :] |= ids[1:, :] != ids[:-1, :]
    zf = np.where(np.isinf(zbuf), 1e4, zbuf)
    rel = lambda a, b: np.abs(a - b) / np.minimum(a, b)
    e[:, 1:] |= rel(zf[:, 1:], zf[:, :-1]) > 0.04; e[1:, :] |= rel(zf[1:, :], zf[:-1, :]) > 0.04
    e2 = e.copy(); e2[1:] |= e[:-1]; e2[:, 1:] |= e[:, :-1]; e2[:-1] |= e[1:]; e2[:, :-1] |= e[:, 1:]
    img[e2] = (20, 18, 24)
    return img.clip(0, 255).astype(np.uint8), ids

def frame_report(layout, ids, W, H):
    rep = []
    for oi, o in enumerate(layout['objects']):
        if o.get('report') is False: continue
        ys, xs = np.nonzero(ids == oi)
        if len(xs) < 0.0004 * W * H: continue
        cx, cy = xs.mean() / W, ys.mean() / H
        horiz = 'left' if cx < 0.36 else ('right' if cx > 0.64 else 'center')
        rep.append({'object': o['name'], 'label': o.get('label', o['name']), 'frame_x': round(cx, 2),
                    'frame_y': round(cy, 2), 'where': horiz, 'coverage': round(len(xs) / (W * H), 3),
                    'bbox': [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]})
    return sorted(rep, key=lambda r: r['frame_x'])

def main(path, outdir):
    L = json.load(open(path)); os.makedirs(outdir, exist_ok=True)
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
    except Exception: font = ImageFont.load_default()
    for c in L['cameras']:
        W, H = c.get('size', [1600, 900])
        img, ids = render(L, c, W, H)
        Image.fromarray(img).save(f"{outdir}/{c['name']}.png")
        rep = frame_report(L, ids, W, H)
        json.dump({'camera': c, 'visible': rep}, open(f"{outdir}/{c['name']}.json", 'w'), indent=1)
        k = Image.fromarray(img); d = ImageDraw.Draw(k)
        for r in rep:
            x, y = r['frame_x'] * W, r['frame_y'] * H
            d.text((x, y), r['label'], fill=(255, 40, 120), font=font, anchor='mm', stroke_width=3, stroke_fill=(255, 255, 255))
        k.save(f"{outdir}/{c['name']}-key.png")
        print(c['name'], [f"{r['label']}:{r['where']}" for r in rep])

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
