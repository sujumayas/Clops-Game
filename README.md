# Clops

**A turn-based puzzle game about walking a great many small, round, one-eyed creatures up a very tall castle.**

You are Pim, who mops the dungeon, and who is by accident the only wizard in the building who has ever kept a promise. (That's how spells work. Nobody else noticed.) The Clops are lost. Their mothers are outside. There is a catapult.

64 rooms, 8 floors, 11 spells, 7 kinds of Clop. No ads, no timers, no lives, no shop.

## Play

Play online: <https://clops-castle.netlify.app>

Open `index.html` in any modern browser. There is nothing to install or build.

- `dist/clops.html` is the whole game in one file.
- If your browser is fussy about local files: `python3 -m http.server 8000`, then <http://localhost:8000>.

## How it works

Nothing moves until you press **Waddle**. Then every Clop takes one step forward. At a wall it turns right.

Between steps you may cast as many spells as you like. Each is a card and can be used once. Get everybody to the glowing door.

- Dots show where everyone is about to go. A red cross means somebody is about to have an adventure.
- **Undo** is free and has no limit. You can also tap any dot on the timeline.
- **Hint** works from where you are now. It nudges first, then says which spell, then shows you. If the room can no longer be solved, it tells you how far to rewind.
- Stuck? There is always another room to try, and a floor needs only 5 of its 8 rooms to let you climb.
- Most rooms have a second, harder goal: a lost sock, or finishing with a spell to spare. These earn hats. The hats do nothing. They are very good hats.

| Clop | What it does |
| --- | --- |
| Bloop | Walks off things. Trusts you. |
| Eep | Treats ledges and water as walls. |
| Dumpling | Heavy. Presses big plates, breaks cracked floors. |
| Nope | Turns left at walls. Does the opposite of what a spell points at. |
| Zuzu | Asleep until bumped, then goes the way it was bumped. |
| Zip | Two tiles a turn. |
| Button | Very small. Not on the list. |

### Keys

| Key | |
| --- | --- |
| `Space` | Waddle |
| `F` | Walk on until something needs you |
| `1`–`9`, arrows | Choose a spell, aim it |
| `Z` / `Y` | Undo / redo |
| `R` | Restart |
| `H` | Hint |
| `Q` / `E` | Turn the room |
| `Esc` | Put the spell back, or go to the castle |

Drag a card onto the board, or tap it and then tap a target. Drag the background to turn the room; scroll or pinch to zoom.

## For people who want to change it

| | |
| --- | --- |
| `js/engine.js` | The rules. Pure and deterministic, no drawing. |
| `js/solver.js` | Finds answers. Used by the tools and by the Hint button. |
| `js/levels.js` | All rooms. Generated, don't edit. |
| `js/story.js` | Every word in the game. |
| `js/kit.js`, `actors.js`, `stage.js` | Textures, characters and rooms, all made in code. |
| `js/audio.js` | Music and sound, all made in code. |
| `js/screens.js`, `game.js` | Menus, and playing a room. |
| `tools/handmade.js`, `tools/picks.json` | Where rooms come from. |

```sh
node tests/engine.test.js            # the rules
node tests/levels.test.js --deep     # proves every room can be finished, and with how many spells
node tools/build-levels.js b3,b4     # rebuild some rooms (no names: all of them)
node tools/forge.js d6 60            # look for new rooms for one slot, for 60 seconds
node tools/bundle.js                 # write dist/clops.html
```

Why the game is the way it is: [DESIGN.md](DESIGN.md).

The first version, its level editor and the original concept art are in `archive/`. Fonts are Londrina Solid, Alegreya and Patrick Hand (SIL Open Font License); 3D is [three.js](https://threejs.org) (MIT).
