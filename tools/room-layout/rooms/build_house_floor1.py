"""House first floor, plan v2 (Sean adjustments: double garage north of foyer, guest room with own back entrance, on-model stair) (2026-12-06). Writes rooms/house-floor1.json.
x east, y north, metres. Each room keeps its approved interior; rooms are placed to match
approved connections: foyer front door west, foyer opens south into the kitchen, foyer east door
to the studio corridor, Studio A door on its north wall, Studio C door on its west wall with the
control room behind its south wall and the control room's own back door. Kitchen/living is the
approved room turned 180 degrees so its opening faces the foyer. Studio B turned 180 so its door
faces the corridor."""
import json
O = []; LABELS = []
def box(name, mn, mx, color, **k):
    d = dict(name=name, min=list(mn), max=list(mx), color=color, report=False); d.update(k); O.append(d)
WALL = '#e8e6ea'; EXT = '#cfcbd3'; T = 0.15; TE = 0.3; H = 3.0
def wall_x(y, x0, x1, gaps=(), t=T, color=WALL, h=H):   # wall running east-west at y
    xs = [x0] + [v for g in gaps for v in g] + [x1]
    for a, b in zip(xs[0::2], xs[1::2]):
        if b > a: box('wall', [a, y - t/2, 0], [b, y + t/2, h], color, wall=True)
def wall_y(x, y0, y1, gaps=(), t=T, color=WALL, h=H):   # wall running north-south at x
    ys = [y0] + [v for g in gaps for v in g] + [y1]
    for a, b in zip(ys[0::2], ys[1::2]):
        if b > a: box('wall', [x - t/2, a, 0], [x + t/2, b, h], color, wall=True)
def floor(name, x0, y0, x1, y1, color, label=None):
    box(name, [x0, y0, -0.1], [x1, y1, 0], color)
    if label: LABELS.append((label, (x0 + x1) / 2, (y0 + y1) / 2))
def door(x0, y0, x1, y1, color='#a8642e'):
    box('door', [x0, y0, 0], [x1, y1, 2.1], color, wall=True)
def win(x0, y0, x1, y1):
    box('window', [x0, y0, 0.9], [x1, y1, 2.2], '#9fd3f0', wall=True)

# ---------- outdoor ----------
box('lawn', [-4, -4.5, -0.3], [32, 23, -0.05], '#5f8f4e')
floor('deck', 0, -3.2, 12, 0, '#9a6b45', 'DECK')
floor('front walk', -4, 8.6, 0, 10.1, '#cfc6b8')
box('deck rail S', [0, -3.3, 0], [12, -3.15, 1.0], '#6b4a30', wall=True)
box('deck rail W', [-0.15, -3.3, 0], [0, 0, 1.0], '#6b4a30', wall=True)
box('deck rail E', [12, -3.3, 0], [12.15, 0, 1.0], '#6b4a30', wall=True)
for (px, py) in [(-2.5, -2.5), (14, -2.5), (-2.8, 4), (30, 3), (30, 18), (-2.5, 21.5)]:
    box('palm', [px-0.6, py-0.6, 0], [px+0.6, py+0.6, 4], '#3f7a3a')

# ---------- floors ----------
floor('kitchen floor', 0, 0, 12, 7, '#b9773f', 'KITCHEN + LIVING')
floor('foyer floor', 0, 7, 9, 13, '#c98d4f', 'FOYER')
floor('corridor floor', 9, 11, 19, 13, '#c98d4f', 'HALL')
floor('hall leg floor', 17, 7, 19, 19, '#c98d4f')
floor('back hall floor', 19, 7, 23.5, 10.5, '#c98d4f', 'LAUNDRY')
floor('studio a floor', 9.0, 7, 13.5, 11, '#3a3346', 'STUDIO A')
floor('booth a floor', 13.5, 7, 17, 11, '#2c2638', 'BOOTH A')
floor('booth b floor', 12, 16, 15, 19, '#2c2638', 'BOOTH B')
floor('studio b floor', 9, 13, 15, 19, '#5c4a3e', 'STUDIO B')
floor('confessional floor', 15, 13, 17, 16, '#8a5a3a', 'CONFESSIONAL')
floor('bath floor', 15, 16, 17, 19, '#d9dde2', 'BATH')
floor('studio c floor', 19, 14, 28, 21, '#f4f4f6', 'STUDIO C')
floor('control room floor', 19, 10.5, 23.5, 14.5, '#3a3048', 'CONTROL ROOM')
floor('garage floor', 1, 13, 9, 19.5, '#8d8d92', 'DOUBLE GARAGE')
floor('driveway', -4, 13.3, 1, 19.2, '#bdb6aa')
floor('guest floor', 23.5, 7, 28, 12, '#c9a27a', 'GUEST ROOM')
floor('guest bath floor', 23.5, 12, 28, 14, '#d9dde2', 'GUEST BATH')

# ---------- exterior walls ----------
wall_y(0, 0, 13, gaps=[(1.0, 4.5), (8.6, 10.1)], t=TE, color=EXT)      # west: living windows gap, front door gap
win(-0.15, 1.0, 0.15, 4.5)
box('front door', [-0.15, 8.6, 0], [0.15, 10.1, 2.3], '#7a4520', wall=True)
wall_x(0, 0, 12, gaps=[(2, 5)], t=TE, color=EXT)                         # kitchen south: slider to deck
box('deck slider', [2, -0.1, 0], [5, 0.1, 2.3], '#9fd3f0', wall=True)
wall_y(12, 0, 7, gaps=[(2.6, 4.4)], t=TE, color=EXT); win(11.85, 2.6, 12.15, 4.4)   # sink window
wall_x(7, 12, 17, t=TE, color=EXT)          # south face of studio A strip
wall_x(7, 17, 28, gaps=[(26.6, 27.6)], t=TE, color=EXT)   # back hall + guest room south (guest room's own back door)
box('guest back door', [26.6, 6.88, 0], [27.6, 7.12, 2.1], '#8a5530', wall=True)
floor('guest stoop', 26.3, 5.6, 27.9, 7, '#cfc6b8')
wall_y(28, 7, 21, t=TE, color=EXT)
wall_x(21, 19, 28, t=TE, color=EXT)
wall_x(19, 9, 19, t=TE, color=EXT)
wall_y(9, 13, 19, t=TE, color=EXT)
wall_x(13, 0, 9, gaps=[(1.4, 2.4)])          # foyer north wall: door to the garage west of the stair foot
box('garage entry door', [1.4, 12.95, 0], [2.4, 13.05, 2.1], '#a8642e', wall=True)
wall_y(1, 13, 19.5, gaps=[(13.6, 16.0), (16.6, 19.0)], t=TE, color=EXT)   # garage west wall, two garage doors
for gy in ((13.6, 16.0), (16.6, 19.0)): box('garage door', [0.85, gy[0], 0], [1.15, gy[1], 2.4], '#b8b8bd', wall=True)
wall_x(19.5, 1, 9, t=TE, color=EXT)
wall_y(9, 19, 19.5, t=TE, color=EXT)
for cy0, col in ((13.95, '#8a2f3a'), (16.95, '#e8e4dc')):
    box('car', [2.4, cy0, 0], [7.1, cy0 + 1.85, 1.45], col)
    box('car roof', [3.8, cy0 + 0.2, 1.45], [5.9, cy0 + 1.65, 1.5], '#2a2e36')
box('garage shelves', [8.3, 13.4, 0], [8.85, 19.1, 2.0], '#7a6a58')
wall_y(19, 19, 21, t=TE, color=EXT)

# ---------- foyer ----------
wall_x(7, 0, 12, gaps=[(3.5, 6.5)])          # foyer/kitchen opening (wide)
wall_y(9, 7, 11)                              # foyer east wall below the corridor
box('foyer east door', [8.95, 11.15, 0], [9.05, 12.85, 2.1], '#a8642e', wall=True)   # door frame stub
for i in range(15):
    x = 3.0 + i * 0.3
    box('stair tread', [x, 11.95, 0.18 * (i + 1) - 0.05], [x + 0.26, 12.93, 0.18 * (i + 1)], '#c07a3e')
box('stair landing', [7.5, 11.0, 2.75], [8.93, 12.93, 2.85], '#c07a3e')
box('closet under landing', [7.55, 11.05, 0], [8.9, 11.85, 2.7], '#f2f0f4')
# Sean 2026-12-06 (plan v5): no glass by the stairs. Wood handrail on slim wood posts.
for i in range(10):
    px = 3.05 + i * 0.49
    box(f'stair post {i}', [px, 11.88, 0], [px + 0.05, 11.94, 1.1], '#8a5530')
box('stair handrail', [3.0, 11.86, 1.1], [7.5, 11.96, 1.16], '#8a5530')
box('coat hooks', [0.15, 7.5, 1.4], [0.3, 8.4, 1.9], '#5c3a22')
for k, c in enumerate(['#5a6b3a', '#b07a45', '#2f2f36']):
    box('jacket', [0.15, 7.55 + k * 0.28, 0.9], [0.45, 7.8 + k * 0.28, 1.8], c)

# ---------- kitchen + living (approved room turned 180 deg) ----------
box('counter E', [11.3, 0.4, 0], [11.85, 6.4, 0.95], '#a8683a'); box('counter E top', [11.3, 0.4, 0.95], [11.85, 6.4, 1.0], '#f2efe8')
box('sink', [11.4, 3.1, 1.0], [11.75, 3.9, 1.02], '#9aa3ad')
box('counter S', [7.0, 0.15, 0], [11.85, 0.7, 0.95], '#a8683a'); box('counter S top', [7.0, 0.15, 0.95], [11.85, 0.7, 1.0], '#f2efe8')
box('stove', [8.9, 0.15, 0], [9.8, 0.75, 1.0], '#c9ccd2')
box('island', [7.4, 2.8, 0], [9.9, 4.2, 0.95], '#d7b07a', label='island')
for sx in (8.0, 9.2): box('stool', [sx - 0.22, 4.5, 0], [sx + 0.22, 4.94, 0.7], '#7a4a2a')
box('rug', [0.8, 0.8, 0], [5.2, 5.2, 0.02], '#d9c9a8')
box('sectional long', [1.2, 1.2, 0], [2.1, 5.0, 0.8], '#c99a5e')
box('sectional short', [2.1, 1.2, 0], [4.6, 2.1, 0.8], '#c99a5e')
box('tv', [0.16, 2.0, 1.0], [0.3, 4.0, 1.7], '#1d1d22')
box('lamp 1', [0.9, 5.3, 0], [1.3, 5.7, 1.6], '#f3e2b0'); box('lamp 2', [4.8, 0.6, 0], [5.2, 1.0, 1.6], '#f3e2b0')
box('easel', [0.5, 0.4, 0], [1.2, 0.6, 1.7], '#f8f8f8')

# ---------- corridor walls ----------
wall_x(11, 9, 19, gaps=[(12.2, 13.3), (17, 19)])     # corridor south (Studio A door at 12.4-13.6)
wall_x(13, 9, 17, gaps=[(11.4, 12.6)])               # corridor north (Studio B door)
wall_y(17, 7, 11)                                     # booth / back hall divider
wall_y(17, 13, 19, gaps=[(14.0, 14.9), (17.1, 18.0)]) # confessional + bath doors onto the hall leg
wall_x(16, 15, 17)
wall_y(15, 13, 19)
wall_y(19, 7, 10.5, gaps=[(8.0, 9.6)]); wall_y(19, 10.5, 14.5, gaps=[(11.5, 12.5)]); wall_y(19, 14.5, 17.0); wall_y(19, 18.1, 19)
box('studio c door', [18.95, 17.0, 0], [19.05, 18.1, 2.1], '#a8642e', wall=True)
box('bath door', [16.95, 17.1, 0], [17.05, 18.0, 2.1], '#a8642e', wall=True)
box('confessional door', [16.95, 14.0, 0], [17.05, 14.9, 2.1], '#a8642e', wall=True)   # Studio C door 15.0-16.1

# ---------- Studio A (door north, console west, booth east, bench south) ----------
wall_y(13.5, 7, 11, gaps=[(7.5, 9.9), (10.05, 10.85)]); win(13.45, 7.5, 13.55, 9.9)
box('booth a door', [13.45, 10.05, 0], [13.55, 10.85, 2.1], '#4a3a52', wall=True)

box('studio a door', [12.2, 10.9, 0], [13.3, 11.0, 2.1], '#4a3a52', wall=True)
box('red light', [12.6, 10.85, 2.2], [12.9, 11.0, 2.4], '#ff3344')
box('console A', [12.5, 7.6, 0], [13.42, 9.8, 0.95], '#3c3f4a', label='console')
box('console A top', [12.55, 7.7, 0.95], [13.37, 9.7, 1.0], '#2fb7a8')
box('chair A', [11.7, 8.45, 0], [12.2, 8.95, 0.95], '#18181c')
box('sectional A long', [9.12, 7.8, 0], [9.95, 10.85, 0.8], '#6c6378'); box('sectional A return', [9.95, 7.8, 0], [11.1, 8.6, 0.8], '#6c6378')
box('bench A', [11.3, 7.15, 0], [12.4, 7.6, 0.75], '#b07a50')
# Engineer's computer (Sean 2026-12-06, refs: compact square silver desktop with vented base, front ports and a power
# light; display on its own silver stand with a round cutout). Side table left of the chair; artists plug in their own
# hard drives. The display stands on the table's south edge facing the chair. Booth window stays clear. Draw unbranded.
box('computer table A', [11.55, 7.65, 0], [12.45, 8.35, 0.72], '#2a2a30', label='computer table')
box('display stand A', [11.94, 7.7, 0.72], [12.06, 7.82, 0.95], '#c9ccd2')
box('monitor A', [11.68, 7.7, 0.92], [12.32, 7.76, 1.3], '#1a2a3a', label='display')
box('desktop computer A', [12.18, 7.95, 0.72], [12.4, 8.17, 0.82], '#c9ccd2', label='desktop computer')
box('hard drive A', [12.2, 8.2, 0.72], [12.32, 8.32, 0.75], '#5a5f6a', label='hard drive')
box('keyboard A', [11.7, 7.98, 0.72], [12.12, 8.14, 0.74], '#d8dade')
box('booth a mic 1', [15.0, 8.6, 0], [15.3, 8.9, 1.6], '#111114'); box('booth a mic 2', [15.9, 9.6, 0], [16.2, 9.9, 1.6], '#111114')
box('booth a keyboard', [14.0, 7.3, 0], [15.6, 7.75, 0.9], '#26262c'); box('keys', [14.05, 7.35, 0.9], [15.55, 7.55, 0.92], '#f4f4f4')
box('booth a amp', [16.1, 7.3, 0], [16.75, 7.8, 0.7], '#3a2a20'); box('booth a stool', [14.4, 9.9, 0], [14.8, 10.3, 0.7], '#7a4a2a')
box('booth a foam', [16.8, 7.2, 0], [16.9, 10.8, 2.6], '#2b2830', wall=True); 
for i in range(5): box('frame', [9.7 + i * 0.65, 7.1, 1.5], [10.2 + i * 0.65, 7.18, 1.9], '#e8d3a8', wall=True)

# ---------- Studio B (turned 180: door + window south onto the corridor) ----------
box('studio b door', [11.4, 13.0, 0], [12.6, 13.1, 2.1], '#4a3a52', wall=True)
box('producer desk', [12.65, 15.2, 0], [14.55, 15.92, 0.8], '#6a4a35'); box('desk screen', [13.2, 15.7, 0.8], [14.0, 15.85, 1.3], '#43e0c8')
box('desk chair', [13.35, 14.4, 0], [13.85, 14.9, 0.95], '#18181c')
wall_x(16, 12, 15, gaps=[(12.6, 14.6)]); win(12.6, 15.95, 14.6, 16.05)
wall_y(12, 16, 19, gaps=[(17.8, 18.7)]); box('booth b door', [11.95, 17.8, 0], [12.05, 18.7, 2.1], '#4a3a52', wall=True)
box('booth b mic', [13.4, 17.3, 0], [13.7, 17.6, 1.6], '#111114'); box('booth b stool', [13.9, 17.9, 0], [14.3, 18.3, 0.7], '#7a4a2a')
box('booth b guitar stand', [14.3, 16.4, 0], [14.7, 16.8, 1.0], '#a8642e'); box('booth b foam', [14.85, 16.1, 0], [14.92, 18.9, 2.6], '#2b2830', wall=True)
box('sofa B', [9.2, 14.0, 0], [10.1, 16.6, 0.8], '#6d5f8a')

box('armchair', [9.3, 17.6, 0], [10.2, 18.6, 0.8], '#8a6f9a')

# ---------- confessional, bath ----------
box('backdrop', [15.08, 13.2, 0], [15.2, 15.8, 2.4], '#f08a2c')
box('cream sofa', [15.25, 13.8, 0], [16.0, 15.2, 0.75], '#efe2c8')
box('conf camera', [16.4, 14.3, 0], [16.7, 14.6, 1.4], '#151518')
box('tub', [15.1, 18.1, 0], [16.9, 18.9, 0.55], '#ffffff'); box('vanity', [15.1, 16.1, 0], [16.0, 16.6, 0.85], '#cfd5db')
box('toilet', [16.3, 16.1, 0], [16.8, 16.8, 0.45], '#ffffff')

# ---------- Studio C + control room (from the locked studio-c layout, offset 19,14) ----------
SC = json.load(open('rooms/studio-c.json'))
skip = ('hallway floor', 'hallway wall', 'studio floor', 'control room floor', 'west wall a', 'west wall b',
        'west wall lintel', 'cyc north', 'black acoustic wall east', 'control room ceiling', 'ceiling grid',
        'studio door (open)', 'studio door frame L', 'studio door frame R', 'studio door frame top')
for o in SC['objects']:
    if o['name'] in skip or o['name'].startswith('light'): continue
    d = dict(o); d['min'] = [o['min'][0] + 19, o['min'][1] + 14, o['min'][2]]; d['max'] = [o['max'][0] + 19, o['max'][1] + 14, o['max'][2]]
    d['report'] = False; O.append(d)
wall_y(28 - 0.4, 14, 16.5, t=0.1, color='#26232b')   # black acoustic on east wall south part
box('cyc N', [19, 20.85, 0], [28, 20.9, H], '#ffffff', wall=True)

# ---------- back hall, garage ----------
wall_x(10.5, 17, 19)
wall_y(23.5, 7, 14, gaps=[(8.4, 9.3)]); box('guest inner door', [23.45, 8.4, 0], [23.55, 9.3, 2.1], '#8a5530', wall=True)     # guest suite is private: no door to the laundry
# laundry / mudroom (Sean 2026-12-06: where do they do laundry)
box('washer', [19.2, 7.2, 0], [19.9, 7.9, 0.9], '#f4f5f7'); box('washer door', [19.35, 7.35, 0.9], [19.75, 7.75, 0.92], '#9fb8d0')
box('dryer', [20.0, 7.2, 0], [20.7, 7.9, 0.9], '#f4f5f7'); box('dryer door', [20.15, 7.35, 0.9], [20.55, 7.75, 0.92], '#9fb8d0')
box('folding counter', [20.8, 7.2, 0], [22.5, 7.85, 0.9], '#d9c9a8')
box('utility sink', [22.6, 7.2, 0], [23.3, 7.85, 0.9], '#cfd5db'); box('sink basin', [22.7, 7.3, 0.9], [23.2, 7.75, 0.91], '#8f9aa5')
box('laundry baskets', [19.3, 9.6, 0], [20.0, 10.2, 0.55], '#c99a5e')
wall_x(14, 23.5, 28)
wall_x(12, 23.5, 28, gaps=[(24.0, 24.8)])
box('guest bed', [25.8, 8.9, 0], [27.85, 10.6, 0.55], '#efe6d8'); box('guest blanket', [25.8, 8.9, 0.55], [27.0, 10.6, 0.6], '#6d8fb0')
box('pillows', [27.35, 9.05, 0.55], [27.8, 10.45, 0.68], '#ffffff')
box('nightstand', [27.3, 8.35, 0], [27.85, 8.8, 0.55], '#8a6a4a'); box('nightstand', [27.3, 10.7, 0], [27.85, 11.15, 0.55], '#8a6a4a')
box('dresser', [24.2, 7.2, 0], [25.8, 7.75, 1.8], '#8a6a4a')
box('guest rug', [24.6, 8.4, 0], [25.7, 11.2, 0.01], '#d9c9a8')
box('shower', [26.6, 12.1, 0], [27.85, 13.85, 0.1], '#bcd6e6'); box('shower glass', [26.55, 12.1, 0], [26.6, 13.85, 2.0], '#bfe3f2', wall=True)
box('guest toilet', [25.6, 13.3, 0], [26.05, 13.85, 0.45], '#ffffff')
box('guest vanity', [24.9, 13.3, 0], [25.5, 13.85, 0.85], '#cfd5db')

cams = [{"name": "floor1_overhead", "type": "ortho_top", "bounds": [-4, -4.5, 32, 23], "cut_height": 1.15, "size": [2000, 1528]}]
json.dump({"room": "house-floor1", "version": 4, "background": "#5f8f4e", "objects": O, "labels": LABELS, "cameras": cams},
          open('rooms/house-floor1.json', 'w'), indent=1)
print(len(O), 'boxes')
