"""Builds rooms/studio-c.json. Studio C layout v3 (Sean 2026-12-06 control-room direction).
x east, y north, z up, metres. Studio floor x 0..9, y 0..7. Control room behind the
south wall, x 0..4.5, y -3.5..0.5 (front face 0.5 m proud of the south wall, south of the
studio door so the door stays clear)."""
import json
T = 0.15; H = 3.5
O = []
def box(name, mn, mx, color, **k):
    d = dict(name=name, min=mn, max=mx, color=color); d.update(k); O.append(d)
W_ = dict(wall=True)
# floors
box('studio floor', [0,0,-0.1], [9,7,0], '#f2f2f4', label='white floor', report=False)
box('hallway floor', [-2.2,0.6,-0.1], [-T,2.5,0], '#c8874a', label='hall floor', report=False)
box('control room floor', [0,-3.5,-0.1], [4.5,0.35,0], '#3a3048', report=False)
# north + east cyc (seamless white)
box('cyc north', [-T,7,0], [9+T,7+T,H], '#ffffff', label='white cyc', **W_)
box('cyc east', [9,2.5,0], [9+T,7,H], '#ffffff', label='white cyc (east)', **W_)
# east wall south part + south wall: black acoustic
box('black acoustic wall east', [9,0,0], [9+T,2.5,H], '#26232b', label='black acoustic', **W_)
box('south wall', [4.5,-T,0], [9+T,0,H], '#d9d9de', report=False, **W_)
box('black acoustic panels', [4.6,0,0], [9,0.08,2.7], '#2b2830', label='black acoustic panels', **W_)
# west wall with studio door opening y 1.0..2.1
box('west wall a', [-T,-3.5,0], [0,-2.5,H], '#e6e6ea', label='west wall', report=False, **W_)
box('west wall a2', [-T,-1.5,0], [0,1.0,H], '#e6e6ea', label='west wall', report=False, **W_)
box('west wall cr lintel', [-T,-2.5,2.1], [0,-1.5,H], '#e6e6ea', report=False, **W_)
box('west wall b', [-T,2.1,0], [0,7,H], '#e6e6ea', label='west wall', report=False, **W_)
box('west wall lintel', [-T,1.0,2.2], [0,2.1,H], '#e6e6ea', report=False, **W_)
box('studio door frame L', [-T-0.02,0.94,0], [0.03,1.0,2.25], '#9a5a2a', report=False, **W_)
box('studio door frame R', [-T-0.02,2.1,0], [0.03,2.16,2.25], '#9a5a2a', report=False, **W_)
box('studio door frame top', [-T-0.02,0.94,2.2], [0.03,2.16,2.26], '#9a5a2a', report=False, **W_)
box('studio door (open)', [-1.05,0.98,0], [-T,1.03,2.18], '#a8642e', label='STUDIO DOOR', **W_)
box('hallway wall', [-2.35,0.4,0], [-2.2,2.7,H], '#e9e2da', report=False, **W_)
# control room shell
box('control room front L', [0,0.35,0], [0.6,0.5,2.75], '#f4f4f6', label='control room', **W_)
box('control room front R', [3.9,0.35,0], [4.5,0.5,2.75], '#f4f4f6', label='control room', report=False, **W_)
box('control room front sill', [0.6,0.35,0], [3.9,0.5,0.9], '#f4f4f6', report=False, **W_)
box('control room front head', [0.6,0.35,2.2], [3.9,0.5,2.75], '#f4f4f6', report=False, **W_)
box('control window frame', [0.55,0.47,0.85], [3.95,0.53,0.9], '#2a2a30', label='WINDOW', **W_)
box('control room east wall', [4.35,-3.5,0], [4.5,0.35,2.75], '#f4f4f6', report=False, **W_)
box('control room back wall a', [0,-3.65,0], [4.5,-3.5,2.75], '#5a4c6a', report=False, **W_)
# control room door moved to its west wall, onto the hall (Sean 2026-12-06: no door through the laundry)
box('control room door', [-T-0.02,-2.5,0], [0.03,-1.5,2.1], '#8a5530', label='CR DOOR', **W_)
box('control room west lining', [0,-3.5,0], [0.04,-2.5,2.75], '#5a4c6a', report=False, **W_)
box('control room west lining 2', [0,-1.5,0], [0.04,0.35,2.75], '#5a4c6a', report=False, **W_)
box('control room ceiling', [0,-3.65,2.75], [4.5,0.5,2.9], '#f4f4f6', ceiling=True, report=False)
# control room contents
box('console', [1.25,-0.45,0], [3.25,0.2,0.85], '#3c3f4a', label='CONSOLE')
box('console top', [1.3,-0.4,0.85], [3.2,0.15,0.9], '#2fb7a8', report=False)
box('screen', [1.85,0.05,0.9], [2.65,0.15,1.35], '#43e0c8', label='screen', report=False)
box('speaker L', [1.3,0.0,0.9], [1.55,0.2,1.3], '#1d1d22', report=False)
box('speaker R', [2.95,0.0,0.9], [3.2,0.2,1.3], '#1d1d22', report=False)
box('chair 1', [1.6,-1.25,0], [2.1,-0.75,0.95], '#18181c', label='chair')
box('chair 2', [2.4,-1.25,0], [2.9,-0.75,0.95], '#18181c', label='chair')
box('couch seat', [0.35,-3.5,0], [2.75,-2.65,0.45], '#6c6378', label='3-SEAT COUCH')
box('couch back', [0.35,-3.5,0.45], [2.75,-3.25,0.9], '#5f5770', report=False)
box('couch arm L', [0.35,-3.5,0.45], [0.55,-2.65,0.65], '#5f5770', report=False)
box('couch arm R', [2.55,-3.5,0.45], [2.75,-2.65,0.65], '#5f5770', report=False)
# studio kit
box('tripod', [7.25,1.05,0], [7.55,1.35,1.45], '#151518', label='tripod camera')
box('camera body', [7.2,1.0,1.45], [7.6,1.4,1.7], '#101012', report=False)
box('ceiling grid', [-T,-T,H], [9+T,7+T,H+0.1], '#1c1a20', ceiling=True, report=False)
for i in range(4):
    for j in range(3):
        x = 1.2 + i * 2.1; y = 1.8 + j * 1.9
        box(f'light {i}{j}', [x-0.4,y-0.25,H-0.25], [x+0.4,y+0.25,H-0.1], '#ffffff', ceiling=True, report=False)
DESC = {
 'white cyc': 'the seamless white cyclorama wall with a smooth curved cove where it meets the floor',
 'white cyc (east)': 'the seamless white cyclorama continuing along the east wall',
 'black acoustic': 'a wall of black square acoustic foam panels',
 'black acoustic panels': 'a wall of black square acoustic foam panels',
 'STUDIO DOOR': 'the warm wood studio doorway, its wooden door standing open, wood floor of the hallway beyond',
 'control room': 'the control room: a closed white box built into the back corner, smooth white walls, dark trim',
 'WINDOW': 'a wide glass window in the control room front wall with a dark frame and a soft reflection, looking into the dim purple-lit control room',
 'CONSOLE': 'ONE mixing console centered right behind the window, facing the window, glowing teal faders and one screen, a monitor speaker at each end',
 'chair': 'an office chair behind the console',
 '3-SEAT COUCH': 'a three-seat sofa against the control room back wall, facing the window',
 'CR DOOR': 'the control room\'s own wooden door in its left side wall, opening onto the hallway, closed',
 'tripod camera': 'a camera on a tripod',
}
for o in O:
    if o.get('label') in DESC: o['desc'] = DESC[o['label']]
cams = [
 {"name":"overhead","type":"ortho_top","bounds":[-2.5,-4.0,9.5,7.5],"cut_height":1.2,"size":[1600,1534]},
 {"name":"north","type":"persp","pos":[4.5,1.3,1.6],"look":[4.5,7,1.5],"fov":72},
 {"name":"south","type":"persp","pos":[3.3,6.4,1.6],"look":[3.9,0,1.35],"fov":72},
 {"name":"west","type":"persp","pos":[8.0,4.4,1.6],"look":[0,1.6,1.35],"fov":72},
 {"name":"east","type":"persp","pos":[1.2,4.2,1.6],"look":[9,3.6,1.4],"fov":72},
]
json.dump({"room":"studio-c","version":4,"style":{"room_name":"Studio C, the white room","materials":"Studio: bright clean white light, white floor, black ceiling lighting grid with white panel lights. Control room interior: dim purple light with teal screen glow.","look":"hard-cel anime comic illustration, thick uniform black outlines, flat color fills, crisp two-tone shadows."},"background":"#2a2630","objects":O,"cameras":cams}, open('rooms/studio-c.json','w'), indent=1)
