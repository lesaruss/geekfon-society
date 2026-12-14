#!/usr/bin/env python3
"""Build the paint-pass prompt for one camera from the layout render report.
usage: python3 paint_prompt.py rooms/<room>.json OUTDIR/<camera>.json"""
import json, sys
L = json.load(open(sys.argv[1])); V = json.load(open(sys.argv[2]))
by = {o['name']: o for o in L['objects']}
cam = V['camera']; seen = []
for r in V['visible']:
    d = by[r['object']].get('desc')
    if d and d not in seen: seen.append((r['where'], d))
uniq = []
for w, d in seen:
    if d not in [x[1] for x in uniq]: uniq.append((w, d))
if cam['type'] == 'ortho_top':
    view = ('a strict top-down floor plan seen from directly overhead, ceilings removed, walls cut at chest height and drawn as '
            'thick outlines, every object seen from its top')
else:
    view = 'an eye-level interior view'
lines = '; '.join(f"{w}: {d}" for w, d in uniq)
print(f"Repaint the FIRST image, a 3D blockout of {L['style']['room_name']}, as a finished set plate: {view}. "
      f"The blockout is the layout and it is locked: keep the exact camera, perspective, horizon and framing, and keep every object at "
      f"exactly the position, size and shape the blockout shows. Do not add, remove, move, mirror or resize anything. Only replace the flat grey "
      f"shapes with finished materials and lighting. What is in frame, left to right: {lines}. "
      f"{L['style']['materials']} Match the style of the other reference images: {L['style']['look']} No people. No text, no labels, no logos.")
