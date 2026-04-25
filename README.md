# Clops

![Clops: Apprentice Trial screenshot](./Clops.png)

**Clops** is a tiny, dependency-free browser puzzle game about rescuing baby cyclopes from a dungeon. They waddle forward without thinking, and you play the mage trying to keep them alive with bridges, breezes, wards, and a little illumination.

This repo is built to be easy to open, play, remix, and share with friends. There is no build step and no package install.

## Play

Open `index.html` directly in a browser.

If your browser blocks local file features, serve the folder with any static file server:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000/`.

## Game

The current build includes the first World 1 arc, **The Prison Depths**, with 11 built-in apprentice levels plus an exported World 1-12 JSON example. Each level asks you to save enough Clops before they wander into pits, spikes, or hidden hazards.

You do not control the Clops directly. Instead, you spend mana to cast spells onto the dungeon:

- **Arcane Bridge** creates a temporary bridge over one pit tile.
- **Gentle Breeze** places a permanent directional push by dragging on the map.
- **Illumination** reveals hidden path tiles around the target.
- **Minor Ward** places a temporary barrier that Clops turn away from.

## Controls

- `1` select Arcane Bridge.
- `2` select Gentle Breeze.
- `3` select Illumination.
- `4` select Minor Ward.
- Click the dungeon to cast the selected spell.
- Drag while using Gentle Breeze to choose its direction.
- `P` pauses or resumes the level.
- `R` restarts the level.
- `Escape` cancels the selected spell.

## Level Editing

Levels are data-driven and live in `levels.js`. The toolbar can also import and export levels as JSON, which makes it easy to pass level ideas around without changing code.

Each level uses map rows plus a tile legend. The built-in Tier 1 legend includes:

- ` ` void / no tile
- `.` stone floor
- `S` start
- `N` nursery goal
- `P` pit, fatal unless bridged
- `H` hidden floor, fatal unless revealed
- `^` spikes, always fatal

Exported levels include their resolved `tiles` legend so they can be imported as self-contained JSON.

## Project Files

- `index.html` contains the game shell.
- `styles.css` handles layout and UI styling.
- `game.js` contains the game loop, rendering, input, spells, and Clops behavior.
- `levels.js` defines the built-in levels.
- `world-1-12.json` is an exported example level.
- `GAME_PLAN.md` captures the larger design direction for the game.

## Contributing

This is a small personal game, but friendly contributions are welcome. Good first contributions include:

- new World 1 level layouts
- tuning spell costs, cooldowns, and level objectives
- accessibility fixes
- small visual polish
- bug fixes with a short note about how to reproduce the issue

Please keep changes lightweight and browser-native unless a dependency clearly earns its place.

## License

Add a license before publishing the repository publicly. If you want friends to freely play, fork, and modify the game, an OSI-approved license such as MIT is a simple default.
