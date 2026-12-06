# Print placement: putting a real merch print on a character sheet

Use this whenever a GeekFon character wears a real store print (band tee, logo).
Don't ask the image model to draw the print. Place the real print file with this tool.

## Why
- Model-drawn prints drift, and so do hand-nudged pastes, especially on turned bodies.
- On a turned body the shirt's center line is no longer the middle of the silhouette.
  It sits toward the far side, and the far half of the print gets squeezed.

## The model
The torso is treated as a vertical cylinder, and the print wraps around it, centered
on the garment's center-front (CF) line. From four anchors per view the tool works out:
- silhouette center `c` and radius `R`, from the torso edges below the sleeves
- CF slant, from the neck CF to the waist CF (bodies lean and twist)
- body turn `yaw = asin((CF - c) / R)`: about 0 for the front view, positive or negative for three-quarter views

It also hides the print automatically past 90 degrees (profile and back views), and
carries shirt shading and folds through the ink (multiply against the shirt's base color).

## Steps (about 5 minutes per sheet)
1. **Grid:** `python3 grid.py sheet.png X Y W H out.png` on each torso. Read off:
   - `neck_cf`: x = the CENTER OF THE CHIN (the middle of the chin's bottom edge,
     NOT the middle of the neck or the shirt); y = the bottom of the collar seam
   - The center line runs STRAIGHT DOWN from the chin (Sean, 2026-12-06).
     `waist_cf` is optional and only for a body that visibly leans.
   - `edge_l_x` / `edge_r_x`: torso outline at a row below the sleeves (`edge_y`)
2. **Config:** one JSON per sheet (see `configs/`). The `spec` is per garment and shared by every view:
   - `width_frac`: print width / torso width (2R)
   - `top_frac`: collar-to-print gap / 2R
   - `garment`: mask rule (`pink`, `black`)
3. **Run:** `python3 place_print.py config.json`. It prints the yaw per view.
4. **PROOF:** draw the CF line on each view, from the center of the chin straight down. The print's center (the nose, for a face
   print) must sit on the line within 2% of torso width. A front view should report
   |yaw| < 3 deg; a three-quarter view usually reports 10 to 30 deg.

## Locked specs
- Roxanne Face Tee on LoLA pink tee: width_frac 0.75, top_frac 0.068
  (print file: geekfon-media/humble-cabbage/print/roxanne-face-line-cream-v1.png)
- Roxanne Face Tee black on Logan (Mr. Russell): width_frac 0.55, top_frac 0.15, garment black
  (print file: geekfon-media/artists/geekfon-society/merch/prints/roxanne-face-front-v2c.png, matches garment card v4)
