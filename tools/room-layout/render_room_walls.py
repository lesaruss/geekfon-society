"""Render the blockout views for every room of a set: an overhead crop and one eye-level view per facing.

Usage: python3 render_room_walls.py sets/<set>.json <outdir> [width]
Reads the set manifest (rooms, outlines in metres) and the layout it names, builds one camera per room facing, and writes
<outdir>/<room>/<facing>.png (blockout), <facing>-key.png (labelled) and <facing>.json (what is visible where).
These are the keys every painted wall still is checked against (canon canon-geekfon-house-floor1-layout).
"""
import json, math, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from render_layout import render, frame_report, Cam

AXES = {'north': (0, 1), 'south': (0, -1), 'east': (1, 0), 'west': (-1, 0)}
EYE = 1.2          # height of a walk orb on a door, metres
STEP = 0.45        # how far either side of a door to look for the room it joins

def room_at(M, x, y):
    for r in M['rooms']:
        for x0, y0, x1, y1 in r['rects']:
            if x0 <= x <= x1 and y0 <= y <= y1:
                return r['key']
    return None

def facing_of(dx, dy):
    if abs(dx) >= abs(dy):
        return 'east' if dx > 0 else 'west'
    return 'north' if dy > 0 else 'south'

def blockers(L):
    # Tall solid things a line of sight cannot pass: walls, doors, furniture above eye height. Glass is see-through.
    out = []
    for o in L['objects']:
        mn, mx = o['min'], o['max']
        if mx[2] < EYE - 0.1 or mn[2] > EYE + 0.1: continue
        if re.search(r'window|glass|slider|lawn|floor|rug', o['name'], re.I): continue
        out.append((o['name'], mn, mx))
    return out

def hits(a, b, box):
    # Segment a->b against an axis-aligned box (slab test), ignoring the last 5 cm at each end.
    t0, t1 = 0.0, 1.0
    for k in range(3):
        d = b[k] - a[k]
        if abs(d) < 1e-9:
            if a[k] < box[0][k] or a[k] > box[1][k]: return False
            continue
        u, v = (box[0][k] - a[k]) / d, (box[1][k] - a[k]) / d
        if u > v: u, v = v, u
        t0, t1 = max(t0, u), min(t1, v)
        if t0 > t1: return False
    return 0.02 < t0 < 0.98

def portals(M, L):
    """Every way from one room to another: doors (from the layout's door objects) and open gaps (from shared room edges).
    Returns {(from, to): {'at': [x, y, z], 'face': facing on arrival, 'via': name}}."""
    found = {}
    for o in L['objects']:
        if not re.search(r'door|slider', o['name'], re.I) or re.search(r'washer|dryer|frame', o['name'], re.I): continue
        mn, mx = o['min'], o['max']
        cx, cy = (mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2
        thin_x = (mx[0] - mn[0]) < (mx[1] - mn[1])
        for sgn in (1, -1):
            ax, ay = (cx - sgn * STEP, cy) if thin_x else (cx, cy - sgn * STEP)
            bx, by = (cx + sgn * STEP, cy) if thin_x else (cx, cy + sgn * STEP)
            a, b = room_at(M, ax, ay), room_at(M, bx, by)
            if a and b and a != b:
                nrm = [(ax - cx) / STEP, (ay - cy) / STEP]          # unit normal pointing back into room a
                span = [(mn[1], mx[1]) if thin_x else (mn[0], mx[0])][0]
                found[(a, b)] = {'at': [cx, cy, EYE], 'face': facing_of(bx - ax, by - ay), 'via': o['name'], 'door': o['name'],
                                 'nrm': nrm, 'span': span, 'thin_x': thin_x, 'top': mx[2]}
    keys = {r['key']: r for r in M['rooms']}
    solid = blockers(L)
    for r in M['rooms']:
        for to in r['links']:
            if (r['key'], to) in found or to not in keys: continue
            # Open gap: walk the shared edge of the two rooms and take the middle of the longest clear stretch.
            best = None
            for a in r['rects']:
                for b in keys[to]['rects']:
                    for axis in (0, 1):
                        lo_i, hi_i = (0, 2) if axis == 0 else (1, 3)
                        for ea, eb in ((a[hi_i], b[lo_i]), (a[lo_i], b[hi_i])):
                            if abs(ea - eb) > 1e-6: continue
                            o_lo, o_hi = (max(a[1], b[1]), min(a[3], b[3])) if axis == 0 else (max(a[0], b[0]), min(a[2], b[2]))
                            run, runs, t = [], [], o_lo + 0.1
                            while t <= o_hi - 0.1:
                                pt = [ea, t, EYE] if axis == 0 else [t, ea, EYE]
                                free = not any(bx[0] - 0.02 <= pt[0] <= bx2[0] + 0.02 and bx[1] - 0.02 <= pt[1] <= bx2[1] + 0.02 for _, bx, bx2 in solid)
                                if free: run.append(t)
                                elif run: runs.append(run); run = []
                                t += 0.1
                            if run: runs.append(run)
                            if runs:
                                g = max(runs, key=len)
                                if best is None or len(g) > best[0]:
                                    mid = g[len(g) // 2]
                                    sgn = 1 if ea == a[hi_i] else -1
                                    at = [ea, mid, EYE] if axis == 0 else [mid, ea, EYE]
                                    best = (len(g), at, facing_of(sgn, 0) if axis == 0 else facing_of(0, sgn))
            if best:
                at = best[1]; f = best[2]; dx, dy = AXES[f]
                found[(r['key'], to)] = {'at': at, 'face': f, 'via': 'opening', 'door': None, 'nrm': [-dx, -dy],
                                         'span': (at[1] - 0.4, at[1] + 0.4) if dx else (at[0] - 0.4, at[0] + 0.4), 'thin_x': bool(dx), 'top': 2.2}
    # Lines of sight test against everything solid at any height (glass and floors excluded).
    tall = [(o['name'], o['min'], o['max']) for o in L['objects'] if o['max'][2] > 0.25 and not re.search(r'window|glass|slider|lawn|floor|rug', o['name'], re.I)]
    return found, tall

def orbs_for(M, room, cam_cfg, w, h, found, solid, names):
    cam = Cam(cam_cfg, w, h)
    out = []
    items = [(to, p, 'door' if p['door'] else 'opening') for (fr, to), p in found.items() if fr == room['key']]
    items += [(a['to'], {'at': a['at'], 'face': None, 'door': None}, a['kind']) for a in M.get('actions', []) if a['room'] == room['key']]
    for to, p, kind in items:
        if cam_cfg['type'] == 'ortho_top':
            V = cam.view(np.array([p['at']], float)); sx, sy, z = cam.screen(V)
            if not (0 <= sx[0] <= w and 0 <= sy[0] <= h): continue
            px, py = float(sx[0]), float(sy[0])
        else:
            eye = cam_cfg['pos']
            # Try points across the doorway and up its height, pulled 30 cm back into this room, nearest the middle first;
            # the orb goes on the first one the camera can actually see.
            cands = [p['at']]
            if 'span' in p:
                lo, hi = p['span']; mid = (lo + hi) / 2
                offs = sorted([lo + (hi - lo) * k / 6 for k in range(1, 6)], key=lambda t: abs(t - mid))
                zs = [1.2, 1.6, min(1.9, p['top'] - 0.15), 0.9]
                cands = [([p['at'][0], t, zz] if p['thin_x'] else [t, p['at'][1], zz]) for zz in zs for t in offs]
            hit = None
            for c in cands:
                q = list(np.array(c) + np.array([p.get('nrm', [0, 0])[0] * 0.3, p.get('nrm', [0, 0])[1] * 0.3, 0])) if 'nrm' in p else c
                V = cam.view(np.array([q], float)); sx, sy, z = cam.screen(V)
                if z[0] < 0.2 or not (0.03 * w < sx[0] < 0.97 * w and 0.05 * h < sy[0] < 0.95 * h): continue
                if any(hits(eye, q, (bmn, bmx)) for nm, bmn, bmx in solid if nm != p.get('door')): continue
                hit = (float(sx[0]), float(sy[0])); break
            if not hit: continue
            px, py = hit
        label = names.get(to, '') if to else next((a['label'] for a in M.get('actions', []) if a['room'] == room['key'] and a['to'] == to), '')
        note = next((a.get('note') for a in M.get('actions', []) if a['room'] == room['key'] and a['to'] == to and kind == a['kind']), None)
        out.append({'to': to, 'kind': kind, 'label': label, 'face': p['face'], 'x': round(px / w, 4), 'y': round(py / h, 4), **({'note': note} if note else {})})
    return out

def cameras_for(room, W):
    x0, y0, x1, y1 = room['rects'][0]
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    cams = []
    if not room.get('exterior'):
        m = 0.6
        cams.append({'name': 'overhead', 'type': 'ortho_top', 'bounds': [x0 - m, y0 - m, x1 + m, y1 + m], 'cut_height': 1.15,
                     'size': [W, int(W * (y1 - y0 + 2 * m) / (x1 - x0 + 2 * m))]})
    for f in room.get('facings', ['north', 'east', 'south', 'west']):
        dx, dy = AXES[f]
        if room.get('exterior') and room['key'] == 'front':
            pos, look, width, depth = [-3.6, cy, 1.6], [0, cy, 1.5], 6.0, 3.6
        elif dx:   # looking east or west: stand by the opposite wall
            depth, width = x1 - x0, y1 - y0
            sx = x0 + 0.3 if dx > 0 else x1 - 0.3
            pos, look = [sx, cy, 1.6], [sx + dx * depth, cy, 1.4]
        else:
            depth, width = y1 - y0, x1 - x0
            sy = y0 + 0.3 if dy > 0 else y1 - 0.3
            pos, look = [cx, sy, 1.6], [cx, sy + dy * depth, 1.4]
        fov = math.degrees(2 * math.atan((width / 2) / max(depth - 0.3, 0.5)))
        cams.append({'name': f, 'type': 'persp', 'pos': pos, 'look': look, 'fov': round(min(100, max(62, fov)), 1), 'size': [W, W * 9 // 16]})
    return cams

def main(manifest_path, outdir, W=1280):
    here = os.path.dirname(os.path.abspath(manifest_path))
    M = json.load(open(manifest_path))
    L = json.load(open(os.path.join(here, '..', M['layout'])))
    # The plan hides room contents from the frame report (labels come from the plan's label list); wall views report the
    # furniture and doors so the key names what is where. Structure stays unlabelled.
    skip = re.compile(r'wall|floor|lawn|lining|lintel|ceiling|trim|frame|baseboard|rail|post|tread|stoop|driveway|path', re.I)
    for o in L['objects']:
        if o.get('report') is False and not skip.search(o['name']): o['report'] = True
    interior = dict(L, background='#e9eef2')
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
    except Exception: font = ImageFont.load_default()
    found, solid = portals(M, interior)
    names = {r['key']: r['name'] for r in M['rooms']}
    index = {}
    for room in M['rooms']:
        d = os.path.join(outdir, room['key']); os.makedirs(d, exist_ok=True)
        index[room['key']] = []
        for c in cameras_for(room, W):
            w, h = c['size']
            img, ids = render(interior if c['type'] == 'persp' else L, c, w, h)
            Image.fromarray(img).save(f"{d}/{c['name']}.png", optimize=True)
            rep = frame_report(interior, ids, w, h)
            orbs = orbs_for(M, room, c, w, h, found, solid, names)
            json.dump({'camera': c, 'size': [w, h], 'visible': rep, 'orbs': orbs}, open(f"{d}/{c['name']}.json", 'w'), indent=1)
            k = Image.fromarray(img); dr = ImageDraw.Draw(k)
            for r in rep:
                dr.text((r['frame_x'] * w, r['frame_y'] * h), r['label'], fill=(255, 40, 120), font=font, anchor='mm', stroke_width=3, stroke_fill=(255, 255, 255))
            k.save(f"{d}/{c['name']}-key.png", optimize=True)
            index[room['key']].append(c['name'])
            print(room['key'], c['name'], len(rep), 'objects', '->', ','.join(o['to'] or o['kind'] for o in orbs))
    json.dump(index, open(os.path.join(outdir, 'index.json'), 'w'), indent=1)
    # Reachability check: every room must be reachable from the first tour stop by clicking orbs on wall views.
    reach, todo = set(), [M['tour'][0]]
    edges = {}
    for room in M['rooms']:
        for f in index[room['key']]:
            if f == 'overhead': continue
            for o in json.load(open(os.path.join(outdir, room['key'], f + '.json')))['orbs']:
                if o['to']: edges.setdefault(room['key'], set()).add(o['to'])
    while todo:
        k = todo.pop()
        if k in reach: continue
        reach.add(k); todo += list(edges.get(k, ()))
    missing = [r['key'] for r in M['rooms'] if r['key'] not in reach]
    print('reachable by orbs:', len(reach), 'of', len(M['rooms']), '| not reachable:', missing or 'none')
    for (a, b) in sorted(found):
        if b not in edges.get(a, ()): print('  no orb seen for', a, '->', b, '(' + found[(a, b)]['via'] + ')')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1280)
