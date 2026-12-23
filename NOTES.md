# Puddleduck Grand Prix — design notes, controls, interfaces

## Design
Top-down 2D canvas kart racer on a sunny seaside boardwalk. Teal sea + foam
edge on one side, warm sand, green infield with palms + striped umbrellas,
grey-blue asphalt with red/white kerbs, white edge lines, chequered
start/finish, grandstand, bunting, rubber-duck mascots. 8 karts (player + 7
AI, distinct colours / duck-helmet drivers). Everything code-drawn, no
external assets, no network. Static files under `game/`, plain JS/CSS,
each < 16KB, opens offline in desktop Chrome at exactly 1280x800.

## Controls
- Arrows / WASD: steer + accelerate + brake/reverse.
- Shift or Z: drift (tighter turn, sparks, small boost on release).
- Space / X / click on canvas: use held item.
- Mouse buttons: Start Race / Play Again / Sound / Restart.
- Hold mouse on canvas: also accelerates.
- P / Esc: pause.  M: mute.  R: restart.

## Positions & laps
One closed track loop: control points -> Catmull-Rom -> precomputed centerline
`track.samples` (points with tangents/normals). Each kart tracks its nearest
sample index (searched near last index). `progress = lap * N + sampleIndex`
decides race position (sort desc). 3 laps; player counts a lap when crossing
the start sample forward. Lateral offset classifies on-track vs kerb vs
off-track (sand/grass = hard slow + rumble). Wrong-way = progress decreasing.

## File interfaces (exact)
`index.html` loads `style.css` and `<script type="module" src="./src/game.js">`.

### audio.js — default export `audio`
- `audio.init()` — create AudioContext on first gesture.
- `audio.engine(speed01)` — engine hum, pitch tracks speed.
- `audio.beep(n)` countdown; `audio.pickup()`; `audio.boost()`; `audio.splat()`;
  `audio.spin()`; `audio.lap()`; `audio.finish()`; `audio.click()`.
- `audio.setMuted(bool)`; `audio.muted` bool.

### track.js — named exports
- `buildTrack()` -> `track`.
- `track`: `{ samples, width }`.
  - `samples`: array of `{ x, y, tx, ty, nx, ny }` (position, unit tangent,
    unit normal), clockwise, closed.
  - `track.pointAt(s)` -> `{x,y}` sampled point (s wrapped).
  - `track.nearest(x, y, lastIdx)` -> `{ idx, dist, side }` (side = signed
    lateral offset, normal direction).
  - `track.N` = samples.length (for progress math).
- `paintTrack(ctx, view)` — asphalt, kerbs, edge lines, chequered line,
  scenery (sea, sand, palms, umbrellas, grandstand, bunting, duck statues,
  foam edge). `view = {x,y,w,h}` camera viewport in world coords.

### render.js — named exports
- `drawKart(ctx, kart)` — body, wheels, duck helmet, colour, spin offset.
- `drawItem(ctx, item, t)` — crates / item icons.
- `drawParticles(ctx, parts)` — sparks, rumble, flames, confetti, splat.
- `drawMinimap(ctx, track, karts, playerIdx, x, y, w, h)`.
- `drawBanner(ctx, text, w, h, sub)` — big banner (GO, LAST LAP, finish flag,
  title NOT drawn by canvas; title overlay is DOM in index.html).
- `ITEM_TYPES` = `{ boost, shield, jam, spring }` (keys).
- `KART_PALETTE` = array of 8 `{name, color, helmet}`.

### game.js — default export (module, runs on import)
- Imports `audio` (default), `buildTrack/paintTrack` (track.js), and render
  named exports + `ITEM_TYPES` + `KART_PALETTE` (render.js).
- Owns: state, physics, AI (racing-line + lateral offset + skill, brake for
  hairpin, mild rubber-band, item use, occasional drift), items (gift crates
  in rows, respawn after ~3s), input, HUD (lap counter, position, timer,
  speedometer, item slot, minimap), countdown 3-2-1-GO, laps, standings,
  finish, shot modes, main requestAnimationFrame loop.
- Shot modes (deterministic, seeded, no title overlay except where noted):
  `?shot=grid` cover; `?shot=race` mid S-curve lap 2/3 pos 3/8;
  `?shot=item` boost vs shield + jam + drift sparks; `?shot=finish` first
  across line + standings + confetti. Shots place karts deterministically
  and render one rich frame without keys.

## main.ts (entry root)
Node 22, stdlib only. `cpSync` `game/` + `screenshots/` beside itself into
`process.env.MAKEFUN_OUTPUT_DIR ?? "/output"`; then write `dossier.json`
there using `buildDossier` from `./vendor/makefun-game.ts` with caps
`{ text_max_bytes:163840, screenshots:{max:4,max_bytes:262144},
game_max_files:993, game_max_bytes:50331648, game_path_max_bytes:1000 }`.
Pass `buildDossier`'s returned bytes directly to `writeFileSync` (never
`JSON.stringify`). Exit non-zero with the error message if it throws. Never
read/modify `vendor/makefun-game.ts`.

## Fix round 1
- `game.js`: raised camera zoom (`Z` 1.5 -> 2.8) so karts render 60-90px long
  and fill the frame. Added a `freeze` flag that stops the physics `update()`
  during shot modes while the render loop still draws (so placed karts stay
  put, particles/banners still animate). `?shot=` now hides the title overlay.
  Each shot sets HUD deterministically: grid = countdown "3" + tight 2-wide
  8-kart grid centred with chequered line in frame; race = LAP 2/3, position
  3rd, timer 1:24, item CHILI, 5+ kart pack near crates; item = player with
  active chili flames + rival with bubble shield + jam splat behind; finish =
  LAP 3/3, position 1st, timer 2:47, winner banner, standings panel with all
  8 names/times, confetti burst. Standings DOM (`#standings`) is now populated
  on finish (both normal play and the shot). Confetti spawns at the player's
  world position. Moved the canvas speedometer up so it no longer overlaps the
  ITEM slot.
- `track.js`: added red/white kerb striping, a start gantry over the finish
  line, and denser seaside scenery (tyre stacks, beach huts, extra palms,
  umbrellas and duck statues).
- `style.css`: title overlay now sits on a subtle transparent card (no olive
  bar), hint text shifted right so the minimap does not cover it, minimap and
  speedometer no longer collide with the HUD slots.
- All four `game/src/*.js` files pass `node --check` and remain under 16KB.

## Fix round 2
- `render.js`: `drawBanner` is now a compact centred pill (~340px) instead of a
  full-width bar and no longer dims the whole scene; added a `yFrac` param to
  position it. Boost flames are larger and brighter with a white core; jam
  splats (`splat` items) render as a glossy red puddle with a highlight, not a
  crate.
- `game.js`: countdown and winner banners moved up so they never cover the
  grid karts; winner banner sits above the standings panel (not behind it).
  ITEM shot now shows 4 karts, timer ~1:58, bigger chili flames, and the jam
  splat placed on track behind the player. RACE shot spawns two rows of item
  crates ahead of the pack. Jam items are flagged `splat` on spawn.
- `track.js`: finish line is now a proper alternating black/white chequer of
  squares across the width. Kerbs now alternate red/white via offset dashes so
  red shows between white segments. Duck statues moved off the asphalt.
- All four `game/src/*.js` files pass `node --check` and remain under 16KB.
