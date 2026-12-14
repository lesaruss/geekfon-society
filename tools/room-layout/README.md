# Room layout: one locked layout, every angle consistent

Use this for every GeekFon set before rendering any view of it. (BOSS, Sean 2026-12-06,
after the Studio C control room and foyer stair drifted between angles.)

## Why views drift (root cause)
- The image model has no 3D memory. Each angle is a fresh guess from flat pictures plus words.
- Translating a floor plan into per-view words by hand ("facing south, left is east") invites
  mirror errors, and "edit" passes repaint more than they are asked to.
- The fix that worked on Oct 23 (Studio B, hallway, girls room rebuilt from 3D blockouts) was
  never saved as a tool, so it was not reused.

## The method
1. **Layout file** (`rooms/build_<room>.py` writes `rooms/<room>.json`): every wall, door, window
   and piece of furniture as a box in metres (x east, y north, z up). This file is the single
   source of truth. Sean approves the layout, not a painting.
2. **Blockouts**: `python3 render_layout.py rooms/<room>.json OUT` draws every camera from the same
   boxes: `<cam>.png` (paint reference, no text), `<cam>-key.png` (labelled, for PROOF),
   `<cam>.json` (what is in frame, left/center/right).
3. **Paint pass**: nano_banana_pro 4k, FIRST reference = the blockout, then style references.
   Prompt from `python3 paint_prompt.py rooms/<room>.json OUT/<cam>.json`. Style references must
   not show an older layout of the same room (the model copies layout from them). Say "style
   references are for drawing style and materials only, never for layout".
4. **PROOF**: put each painting next to its `-key.png`. Every labelled object must be present, at
   the same place, and nothing extra. Fail = re-paint from the blockout, never "edit" the painting.
5. **Change requests** change the layout file, re-render the blockouts, re-paint every affected
   view. Never patch one painting by itself.

## Lessons from the Studio C pilot (2026-12-06)
- Place each camera so every key object is clearly visible in the blockout. An object hidden
  behind a wall gets invented somewhere else (the control room back door appeared on the wrong
  side until the south camera moved 1.3 m west so the door showed through the window).
- Never use a flawed painting as a reference for its own fix: the model copies the flaw back.
- A small wrong patch on a finished plate can be painted out locally (sample the surrounding
  color) instead of re-generating.

## Uploading blockouts
upload.higgsfield.ai is blocked from the Claude container, so run the same script in the
Higgsfield sandbox (`sandbox_exec`), check md5 against the local render, and PUT from there.

## Studio A cameras (GeekFon News, Riku, 2026-12-06)
`cameras/studio-a-geekfon-news-riku.json` holds the six Studio A cameras used for the Riku news clip. To render them,
copy `rooms/house-floor1.json`, replace its `cameras` with that list, and run `render_layout.py`. Blockouts live in
geekfon-media `artists/geekfon-society/series/sets/house/blockouts/studio-a/`. Upload from the container with the
storage-sign edge function (error_registry STORAGE-UPLOAD-PGNET-JSONB-LIMITATION), then media_import_url into Higgsfield.

## Layout change log
- v4 (Sean 2026-12-06): Studio A gets the engineer's computer: a compact high-end desktop (Mac Studio style, drawn
  unbranded) on a side table left of the chair so artists plug in their own hard drives, a keyboard and mouse, and a
  display on its own silver stand with a round cutout (Sean's reference photos), standing on the table's south edge
  facing the chair. The booth window stays clear. The painted plan plate
  (floor1-plan-v5) predates this and does not show it.
