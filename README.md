# Clops Demo

This folder contains a dependency-free browser demo for the MVP described in `GAME_PLAN.md`.

## Run

Open `index.html` directly in a browser, or serve the folder with any static file server:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000/clops/` from the repository root.

## Levels

Levels are data-driven and live in `levels.js`. The app can also import and export levels as JSON from the toolbar.

Each level uses map rows plus a tile legend. The built-in Tier 1 legend includes:

- ` ` void / no tile
- `.` stone floor
- `S` start
- `N` nursery goal
- `P` pit, fatal unless bridged
- `H` hidden floor, fatal unless revealed
- `^` spikes, always fatal

Exported levels include their resolved `tiles` legend so they can be imported as self-contained JSON.

## Demo Goal

Use the level selector to play World 1-1 through World 1-11.

- `1` Arcane Bridge: cast on the pit tile before Clops arrive.
- `2` Gentle Breeze: drag from the air tile right of the fork toward the left/down hidden path direction.
- `3` Illumination: reveal the hidden lower path before using it.
- `4` Minor Ward: optional temporary blocker for timing control.
- `R`: restart.
- `P`: pause.
- `Escape`: cancel selected spell.
