#!/usr/bin/env python3
"""Turn-aware garment print placement for GeekFon character sheets.

Model: the torso is a vertical cylinder. A flat print is wrapped around it,
centered on the garment's center-front (CF) line. Per view we measure four
anchors on the sheet (read off a grid overlay, see grid.py):

  neck_cf   (x, y)  x = MIDDLE OF THE NECK (halfway between the two neck outlines,
                    just above the collar); y = bottom of the collar seam
  waist_cf  (x, y)  optional. Omit it (the default, Sean 2026-12-06): the CF line
                    runs straight down from the center of the chin. Give it only
                    for a body that visibly leans.
  edge_l_x, edge_r_x  torso silhouette at row edge_y (below the sleeves)

From these: silhouette center c and radius R, CF slant (shear), and the body
turn yaw = asin((cf_x - c) / R). Front view gives yaw ~ 0; three-quarter
views give the shift toward the far side and far-side compression for free;
profile and back views hide the print automatically (|angle| > 90 deg).

Print spec (per garment, shared by every view): width_frac = print width as
a fraction of torso width (2R) on the front view; top_frac = gap from neck_cf
to print top as a fraction of 2R. Height keeps the print's aspect.
Shirt shading and folds carry through by multiplying ink by shade/base.
"""
import json, sys, math
import numpy as np
from PIL import Image, ImageFilter

def garment_mask(reg, rule):
    r, g, b = reg[..., 0], reg[..., 1], reg[..., 2]
    if rule == 'pink':
        m = (r > 150) & (r - g > 45) & (b > g) & (r - b > 15)
    elif rule == 'black':
        m = (reg.sum(-1) < 170) & (np.abs(r - b) < 40)
    else:
        raise ValueError(rule)
    im = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.5))
    return np.asarray(im).astype(np.float32) / 255

def place(A, P, view, spec):
    (nx, ny) = view['neck_cf']
    ey, el, er = view['edge_y'], view['edge_l_x'], view['edge_r_x']
    if view.get('waist_cf'):
        wx, wy = view['waist_cf']
        slope = (wx - nx) / (wy - ny)          # CF x drift per pixel down
    else:
        slope = 0.0                            # default: vertical line from the center of the chin
    R = (er - el) / 2
    c_at = lambda y: (el + er) / 2 + slope * (y - ey)   # silhouette center follows the slant
    cf_at = lambda y: nx + slope * (y - ny)
    yaw = math.asin(max(-1, min(1, (cf_at(ey) - c_at(ey)) / R)))
    pw = spec['width_frac'] * 2 * R            # print arc width
    ph = pw * P.height / P.width
    top = ny + spec['top_frac'] * 2 * R
    pr = np.asarray(P.resize((int(round(pw)), int(round(ph))), Image.LANCZOS)).astype(np.float32)
    H, W = pr.shape[:2]
    y0, y1 = int(top), int(top + H)
    x0, x1 = int(c_at(top) - R - 10), int(c_at(top + H) + R + 10)
    x0, x1 = min(x0, int(c_at(top + H) - R - 10)), max(x1, int(c_at(top) + R + 10))
    ys, xs = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    rel = (xs - c_at(ys)) / R
    vis = np.abs(rel) < 0.999
    theta = np.arcsin(np.clip(rel, -0.999, 0.999)) - yaw   # angle from CF on the body
    u = theta * R + W / 2                       # print column
    v = ys - top                                # print row (yaw does not foreshorten height)
    ok = vis & (u >= 0) & (u <= W - 1) & (v >= 0) & (v <= H - 1) & (np.abs(theta + yaw) < math.pi / 2)
    # bilinear sample
    u0 = np.clip(np.floor(u).astype(int), 0, W - 2); v0 = np.clip(np.floor(v).astype(int), 0, H - 2)
    fu = (u - u0)[..., None]; fv = (v - v0)[..., None]
    s = (pr[v0, u0] * (1 - fu) * (1 - fv) + pr[v0, u0 + 1] * fu * (1 - fv) +
         pr[v0 + 1, u0] * (1 - fu) * fv + pr[v0 + 1, u0 + 1] * fu * fv)
    reg = A[y0:y1, x0:x1]
    mask = garment_mask(reg, spec.get('garment', 'pink'))
    base = np.median(reg[mask > 0.9], axis=0)
    shade = reg / base
    al = (s[..., 3:] / 255) * ok[..., None] * mask[..., None]
    ink = np.clip(s[..., :3] * shade, 0, 255)
    A[y0:y1, x0:x1] = reg * (1 - al) + ink * al
    return dict(view=view.get('name'), yaw_deg=round(math.degrees(yaw), 1), R=R,
                print_center_x=round(c_at(top + H / 2) + R * math.sin(yaw), 1),
                cf_x_at_print_center=round(cf_at(top + H / 2), 1), top=round(top, 1), height=H)

def main(cfg_path):
    cfg = json.load(open(cfg_path))
    S = Image.open(cfg['sheet']).convert('RGB'); A = np.asarray(S).astype(np.float32)
    P = Image.open(cfg['print']).convert('RGBA')
    report = []
    for v in cfg['views']:
        ox, oy = v.get('origin', (0, 0))
        vv = dict(v)
        vv['neck_cf'] = (v['neck_cf'][0] + ox, v['neck_cf'][1] + oy)
        if v.get('waist_cf'):
            vv['waist_cf'] = (v['waist_cf'][0] + ox, v['waist_cf'][1] + oy)
        vv['edge_y'] = v['edge_y'] + oy; vv['edge_l_x'] = v['edge_l_x'] + ox; vv['edge_r_x'] = v['edge_r_x'] + ox
        report.append(place(A, P, vv, cfg['spec']))
    Image.fromarray(A.astype(np.uint8)).save(cfg['out'])
    print(json.dumps(report, indent=1))

if __name__ == '__main__':
    main(sys.argv[1])
