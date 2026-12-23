# Why the game is like this

## What was wrong with version one

Version one is in `archive/v1/`. Before replacing it, I measured its 20 levels.

- **There was nowhere to be clever.** Most levels were corridors one or two tiles wide. The spell and the place to use it were usually the only option.
- **Three levels solved themselves** if you did nothing: 1, 6 and 17.
- **The answer was marked.** Selecting a spell made the correct tile glow.
- **It ran in real time without undo.** A good plan could fail on reflexes, and a mistake cost the whole level.
- **Every Clop was the same Clop.** The best idea in the pitch, that you'd love one and be driven up the wall by another, wasn't in the rules.

So the setting, the mage, the Clops and the mothers stayed. The puzzle underneath is new.

## Who it's for

Anyone who likes a puzzle and doesn't like being hurried: roughly 8 to 80. A parent and child on one sofa is the picture I kept in mind. That gives four rules: reading is light, nothing is timed, being stuck never stops you, and there is nothing to buy.

## What I borrowed, and from whom

| Idea | From | Here |
| --- | --- | --- |
| Show the consequences before the player commits | [*Into the Breach*](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-) | Footprints for the next turns, a red cross for trouble, and a live preview while you aim |
| A small hand of cards on an isometric board | [*Golf Peaks*](https://store.steampowered.com/app/923260/Golf_Peaks/) | Every spell is a card, used once. The board can be turned, because counting tiles behind a wall is not a puzzle |
| Several problems open at once | [*A Monster's Expedition*](https://www.gamedeveloper.com/game-platforms/the-relaxing-open-world-puzzle-design-of-i-a-monster-s-expedition-i-) | At least two rooms open on a new floor, 5 of 8 to climb |
| Hints that nudge first, harder branches off to the side | [*Railbound*](https://thegamecrater.com/railbound-pc-review/) | Three-step hints, optional second goals |
| Undo without limits | [players](https://itch.io/post/1642609) asking for it, again and again | Undo, redo and a timeline you can tap |
| Creatures who will not stop walking | [*Lemmings*](https://www.hardcoregaming101.net/lemmings/) | Clops, minus the clock and the pixel-perfect clicking |
| Passengers with habits | [*Cosmic Express*](https://steamcommunity.com/app/583270/reviews/?browsefilter=toprated) | Seven kinds of Clop |
| Footnotes | [Terry Pratchett](https://mattkelland.substack.com/p/footnotes-in-fiction) | Footnotes* |

\* Obviously.

## The three ideas that carry it

**Personalities are rules.** Eep is timid, so ledges are walls to it, which makes it the safest Clop and the hardest to hurry. Nope does the opposite, so you have to lie to it. Zuzu is furniture until somebody walks into it. Each one is a joke first, then a nuisance, then the thing that solves the room.

**Spells are promises.** Pim gets a new one by meaning something: "I'll still be here when I'm not looking" becomes a signpost that never runs out. The Magister has forgotten every spell he knew because he never kept one. The last promise is "I won't hold on too tight", and the last room asks you to use it on the one Clop you have carried all the way up.

**One clear question per room.** A room has few spells and nearly always exactly one way to spend them. The difficulty is in seeing it.

## The curve

Every floor introduces its spells and Clops in small hand-made rooms, where the new thing is the only thing to try. The following rooms combine it with what you already know. A spell or a Clop never turns up before the room that introduces it; the tests check that.

| Floor | New spells | New Clops | New floor |
| --- | --- | --- | --- |
| Deepest Cell | Ahem, Signpost | Bloop | walls, stairs |
| The Damp | Up You Get | Eep | water, levers |
| Kitchens | Smell of Toast | Dumpling | cracked floor, heavy plates, ovens |
| Library | Two Doors | Nope | loose pages |
| Clockworks | One Moment, Please | Zuzu | belts, held gates |
| Ramparts | Hup! | Zip | ice, brooms |
| Observatory | Trade Places, Down We Go | | |
| Tallest Tower | Lighter Thoughts, And Again | Button | |

## Where the rooms come from

I made the teaching rooms and the finale by hand. For the others, `tools/forge.js` invents rooms, and a solver plays every possible game in each. It throws away rooms that solve themselves, rooms with spare spells and rooms where the Clops' habits don't matter, and scores the rest. I picked from the best, trimmed the tiles nobody needed, and fitted them to the story.

`node tests/levels.test.js --deep` proves that each room can be finished and that no cheaper answer exists.

## What nobody has checked yet

No human has played this from bottom to top. The solver can prove a room is fair. It can't prove a room is fun, or that a joke lands. If you test one thing, watch somebody new play the first floor and say nothing. The rooms I'd watch most closely are the first ones on each floor that aren't hand-made: a5, b3, c3, d3, e3 and f3.
