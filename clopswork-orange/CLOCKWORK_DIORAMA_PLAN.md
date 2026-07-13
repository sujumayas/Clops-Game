# Clopswork Orange: Clockwork Diorama Prototype

## Design sentence

Reconfigure a magical clockwork diorama, wind it, and watch the Clops obey its visible rules.

The Clops are not units the player directs. They are deterministic test pieces that reveal whether the configured machine works.

## Why this prototype exists

The previous Clops implementation treated isometric terrain as a path graph decorated with obstacles. Spells usually matched one obstacle, movement at intersections was artificially intelligent, and pausing offered convenience rather than meaningful planning.

This prototype tests a different core:

- Architecture is the puzzle.
- Clops never choose a route.
- All decisions happen while the clock is stopped.
- Execution is discrete, deterministic, inspectable, and reversible.
- Elevation, linked machinery, timing, and simultaneous consequences justify the isometric view.

The prototype is separate from the existing campaign. No existing progression or save data is reused.

## Player loop

1. **Inspect** the frozen diorama, Clop rules, mechanisms, and clock sequence.
2. **Configure** a limited set of physical controls such as rotators, bridges, and counterweighted lifts.
3. **Wind** the room to execute deterministic clockwork chimes.
4. **Pause or step** through execution to inspect consequences.
5. **Rewind or reset** without penalty, revise the configuration, and test again.

There is no execution-time casting, random movement, mana, cooldowns, or consumable inventory.

## Simulation rules

Every chime resolves in a fixed visible order:

1. Scheduled mechanisms move.
2. Each active Clop declares its movement from its facing and rule.
3. Movement resolves simultaneously.
4. Arrival tiles, plates, gates, collisions, falls, and Nurseries resolve.

The prototype must support complete state snapshots, one-chime stepping, rewind, restart, and deterministic replay.

## Initial Clop rules

- **Walker**: advances one tile in its facing direction each chime; waits at a wall; never selects another direction.
- **Heavy**: follows the Walker rule and holds pressure plates or counterweighted lifts down while occupying them.
- **Sleepy**: follows the Walker rule only on alternating chimes.

All rules must be visible as symbols and plain-language cards before execution.

## Initial architectural verbs

- **Turntable**: the player rotates its outgoing direction while stopped. A Clop arriving on it adopts that direction.
- **Sliding bridge**: the player chooses one of two sockets while stopped; occupying one connection leaves the other open.
- **Counterweighted lifts**: raising one linked lift lowers the other. Heavy Clops can change lift state during execution.
- **Delayed plate**: schedules a linked mechanism change for the following chime.
- **Clock gate**: opens or closes from a linked mechanism state.

Controls are coupled whenever possible. A choice should create both an opportunity and a cost.

## Prototype rooms

### Room 1 — One Rule: Turntable Tea

One Walker, one turntable, and two possible exits. Tests whether facing, turntable configuration, Wind, Step, and Rewind are immediately understandable.

### Room 2 — Coupled Architecture: The Counterweight Courtesy

Two Clops, two linked elevations, one bridge, and a Heavy Clop. Tests whether isometric height and coupled machinery create reasoning unavailable on a flat route graph.

### Room 3 — Simultaneous Consequences: Three Clops, One Appointment

Three Clops with different cadence, a delayed plate, a linked gate, and multiple valid configurations. Tests prediction across several chimes and alternative solutions.

## Interface requirements

- Fixed isometric camera with clear elevation faces and silhouettes.
- Configuration controls attached directly to mechanisms.
- Wind, Pause, Step, Rewind, and Reset Configuration actions.
- A timeline showing completed, current, and upcoming chimes.
- One-step ghost previews for Clops and mechanisms.
- Visible execution phase order.
- Plain-language causal failure messages.
- Keyboard-operable controls and visible focus states.
- Reduced-motion setting.
- No glowing correct-answer target.

## Playtest questions

- Can the player explain why a failed configuration failed?
- Do they inspect the machine before changing it?
- Can they predict at least two chimes ahead by the third room?
- Does elevation materially affect their reasoning?
- Do they understand coupled mechanisms without prose after seeing them once?
- Can different players produce visibly different successful Room 3 configurations?
- Do they describe Clops as parts of the machine rather than units they want to control?
- Do they want another room after finishing the prototype?

## Acceptance criteria

- The three rooms are playable from a new prototype title screen.
- Identical configurations produce identical complete timelines.
- Step-forward and automatic execution produce identical states.
- Rewind restores the exact prior snapshot.
- Reset restores the authored initial configuration in one action.
- No puzzle depends on reaction time or hidden action ordering.
- Every failure reports the direct cause and the relevant chime.
- At least one room has two documented successful configurations.
- The prototype runs as a dependency-free desktop-web build.

## Non-goals

- Rebuilding the twenty-level campaign.
- Final art, narrative, audio, progression, or star scoring.
- Camera rotation or perspective-dependent connectivity.
- More Clop types or mechanisms before the three-room test validates the core.
- Mobile support.

## Decision gate

Do not scale this into a campaign until playtesting shows that configuring, predicting, winding, and revising the diorama is enjoyable without presentation rewards.
