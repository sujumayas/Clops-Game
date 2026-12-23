# Clops: The Nursery Below

**Clops** is a dependency-free, desktop-browser puzzle game about guiding a procession of cheerfully oblivious baby cyclopes through an isometric dungeon.

This playable demo contains 20 levels across two worlds:

- **The Prison Depths** teaches autonomous movement, gaps, redirection, hidden paths, elevation, regrouping, and timing.
- **The Flooded Dungeons** adds water, currents, freezing, levitation, swap slabs, switches, gates, and a multi-stage finale.

## Play

Open `index.html` directly, or serve the folder locally:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.

## Rules

Clops walk on their own. Each level gives you a small, exact inventory of one-use spell scrolls. Valid casts consume one scroll; invalid casts explain the targeting rule and consume nothing.

- **Arcane Bridge** covers a gap temporarily.
- **Gentle Breeze** adds a directional influence to a tile. Drag to aim.
- **Load-Bearing Illumination** permanently solidifies nearby shy shadow-floor into hard-light stone.
- **Minor Ward** temporarily blocks a tile and turns Clops away.
- **Flash Freeze** temporarily freezes water and currents.
- **Wobbly Levitation** floats a nearby group over danger and elevation.
- **Suspiciously Tasty Lure** attracts nearby Clops to a rune.
- **Questionable Swap** exchanges two compatible marked slabs.

Stars are based only on the number of Clops rescued. The three thresholds are shown before and during every level.

## Controls

- `1`–`8`: select a supplied scroll.
- Click a marked tile to cast; drag when aiming Gentle Breeze.
- `P` or `Space`: pause/resume. You can select, preview, and cast while paused.
- `R`: restart in one action.
- `F`: cycle 0.5×, 1×, and 2× speed.
- `Escape`: cancel a partial swap or close a dialog.

## Saves, accessibility, and privacy

Campaign progress, best rescue results, settings, and aggregate playtest statistics are stored locally in versioned `localStorage`. Settings can reset progress or statistics independently and copy the playtest summary. Nothing is transmitted automatically.

Menus are keyboard-operable, hazards and spells use symbols in addition to color, focus states are visible, and reduced-effects mode respects the system reduced-motion preference.

## Project files

- `index.html` — semantic screens and dialogs.
- `styles.css` — responsive campaign/game presentation.
- `levels.js` — tile schema and the 20-level authored campaign.
- `persistence.js` — versioned progress, settings, and local statistics.
- `game.js` — fixed-step simulation, spell validation/effects, rendering, UI flow, and audio cues.

The game has no runtime dependencies or build step. A small debug surface is available as `window.ClopsDebug` for local validation; public level import/export controls are intentionally omitted.

## License

Add a license before publishing the repository publicly.
