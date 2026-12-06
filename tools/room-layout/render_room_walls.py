"""Render the blockout views for every room of a set: an overhead crop and one eye-level view per facing.

Usage: python3 render_room_walls.py sets/<set>.json <outdir> [width]
Reads the set manifest (rooms, outlines in metres) and the layout it names, builds one camera per room facing, and writes
<outdir>/<room>/<facing>.png (blockout), <facing>-key.png (labelled) and <facing>.json (what is visible where).
These are the keys every painted wall still is checked against (canon canon-geekfon-house-floor1-layout).
"""
import json, math, os, re, sys
from PIL import Image, ImageDraw, ImageFont
from render_layout import render, frame_report

AXES = {'north': (0, 1), 'south': (0, -1), 'east': (1, 0), 'west': (-1, 0)}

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
    index = {}
    for room in M['rooms']:
        d = os.path.join(outdir, room['key']); os.makedirs(d, exist_ok=True)
        index[room['key']] = []
        for c in cameras_for(room, W):
            w, h = c['size']
            img, ids = render(interior if c['type'] == 'persp' else L, c, w, h)
            Image.fromarray(img).save(f"{d}/{c['name']}.png", optimize=True)
            rep = frame_report(interior, ids, w, h)
            json.dump({'camera': c, 'visible': rep}, open(f"{d}/{c['name']}.json", 'w'), indent=1)
            k = Image.fromarray(img); dr = ImageDraw.Draw(k)
            for r in rep:
                dr.text((r['frame_x'] * w, r['frame_y'] * h), r['label'], fill=(255, 40, 120), font=font, anchor='mm', stroke_width=3, stroke_fill=(255, 255, 255))
            k.save(f"{d}/{c['name']}-key.png", optimize=True)
            index[room['key']].append(c['name'])
            print(room['key'], c['name'], len(rep), 'objects')
    json.dump(index, open(os.path.join(outdir, 'index.json'), 'w'), indent=1)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1280)
