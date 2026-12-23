# Clops

## High Concept

An isometric puzzle game where you play as a rogue mage guiding adorable baby cyclopes called "Clops" through treacherous castle dungeons using magic spells. The Clops are tiny, water-drop-shaped creatures with a single expressive eye, each a different vibrant color. They waddle forward mindlessly, completely oblivious to danger, and it's your job to cast spells that reshape the dungeon, protect them from hazards, and lead them to the safety of the Cyclops Nursery hidden deep within the castle.

---

## Core Theme & Aesthetic

### Visual Style
- **Isometric 2.5D** with a charming dark fantasy aesthetic
- Color palette: Dark stone grays and browns for dungeons, contrasted with the Clops' vibrant candy colors (pink, teal, orange, lime, purple, yellow)
- Clops design: Teardrop/water-drop body shape, single large eye taking up 60% of their "face," tiny stubby legs, slight jiggle physics when they move
- Environment: Medieval castle dungeons - torchlit corridors, prison cells, treasure vaults, sewer systems, armories, throne rooms
- Magical effects: Glowing spell circles, particle trails, rune symbols floating in air

### The Clops Personality
- Their single eye is EXTREMELY expressive (wide-eyed wonder, scared squinting, happy crescents, confused blinking)
- They make adorable "blorp" and "meep" sounds
- When happy, they bounce slightly; when scared, they tremble
- They occasionally look directly at the camera with curiosity
- Each color has subtle personality: pink ones are bouncier, blue ones are calmer, etc.

### Audio Design
- Cozy dungeon ambience: distant drips, crackling torches, echoing footsteps
- Clops vocalizations: squeaky, cute, varied by emotion
- Spell casting: satisfying magical whooshes, chimes, and impacts
- Danger: dramatic orchestral stings, rumbling for traps
- Music: Whimsical orchestral with dark undertones (Danny Elfman meets Stardew Valley)

---

## Core Mechanics

### The Clops
- **Behavior**: Waddle forward constantly, turn around when hitting walls
- **Speed**: Slow and bouncy (makes timing easier, adds charm)
- **Awareness**: Zero - they don't see traps, pits, or enemies
- **Social**: Clops near each other form groups and sync their movement
- **Death Conditions**:
  - Fall into pits or chasms
  - Burned by fire/lava
  - Crushed by falling blocks or closing doors
  - Eaten by dungeon creatures
  - Drowned in water (they can't swim!)
  - Impaled by spike traps
  - Frozen and shattered

### Death Animation Philosophy
- Deaths should be cartoonish, not gruesome
- Clops "poof" into colored smoke with a sad squeaky sound
- Their eye floats up briefly as a ghost before fading (cute, not creepy)
- Creates emotional motivation to save them without being disturbing

### The Mage (Player Character)

You are visible in the game as a hooded mage figure standing at a magical podium overlooking each dungeon room. You don't move or interact directly - you cast spells from your position.

- **Mana System**: Spells cost mana; mana regenerates slowly over time
- **Spell Slots**: You have a spellbook with limited spell slots per level
- **Casting**: Click to select spell, click on target location to cast
- **Cooldowns**: Powerful spells have cooldowns after use
- **Line of Sight**: Some spells require clear line of sight to target

---

## The Spellbook (Player Tools)

### Tier 1: Apprentice Spells (Tutorial)

| Spell | Mana Cost | Effect | Cooldown |
|-------|-----------|--------|----------|
| **Arcane Bridge** | 20 | Creates a temporary magical bridge over gaps | 5s |
| **Gentle Breeze** | 10 | Permanent directional breeze placed by dragging from a target point | 2s |
| **Illumination** | 15 | Lights up dark areas, reveals hidden paths | 8s |
| **Minor Ward** | 25 | Creates a small barrier that blocks Clops movement | 6s |

### Tier 2: Journeyman Spells (Unlocked World 2)

| Spell | Mana Cost | Effect | Cooldown |
|-------|-----------|--------|----------|
| **Levitate** | 30 | Lifts Clops over obstacles for 3 seconds | 10s |
| **Freeze** | 25 | Freezes water/lava surfaces to walk on temporarily | 8s |
| **Slow Time** | 40 | Slows all movement in target area by 50% | 15s |
| **Dispel Trap** | 35 | Temporarily disables one mechanical trap | 12s |

### Tier 3: Adept Spells (Unlocked World 3)

| Spell | Mana Cost | Effect | Cooldown |
|-------|-----------|--------|----------|
| **Stone Shape** | 45 | Raises/lowers terrain blocks by one level | 15s |
| **Polymorph** | 50 | Transforms enemy into harmless creature for 10s | 20s |
| **Telekinesis** | 40 | Move objects (crates, keys, levers) remotely | 10s |
| **Sanctuary Bubble** | 60 | Protective sphere around Clops group, lasts 5s | 25s |

### Tier 4: Master Spells (Unlocked World 4)

| Spell | Mana Cost | Effect | Cooldown |
|-------|-----------|--------|----------|
| **Mass Levitate** | 70 | Lift ALL Clops simultaneously for 4 seconds | 30s |
| **Time Rewind** | 80 | Rewind last 3 seconds (limited uses per level) | 45s |
| **Summon Familiar** | 65 | Create helper creature that attracts Clops | 35s |
| **Arcane Explosion** | 75 | Destroy all destructible objects in area | 40s |

### Tier 5: Archmage Spells (Unlocked World 5)

| Spell | Mana Cost | Effect | Cooldown |
|-------|-----------|--------|----------|
| **Reality Shift** | 100 | Rotate entire room 90 degrees | 60s |
| **Duplicate** | 90 | Create temporary clone of one Clops | 45s |
| **Banishment** | 85 | Remove one enemy permanently from level | 50s |
| **Grand Sanctuary** | 120 | All Clops invulnerable for 8 seconds | 90s |

### Spell Upgrade System
- Each spell can be upgraded 3 times using "Arcane Crystals" (collectibles)
- Upgrades reduce mana cost, cooldown, or enhance effect
- Example: Arcane Bridge Level 3 lasts twice as long and is wider

---

## Mana Management

### Base Mana
- Start each level with 100 mana
- Maximum capacity: 150 (upgradeable to 200)
- Regeneration: 5 mana per second (upgradeable to 8)

### Mana Pickups (In-Level)
- **Mana Crystals**: Clops walking over them gives you +30 mana
- **Mana Fountains**: Standing zone that accelerates regen while Clops are in it
- **Spell Scrolls**: One-time use of a spell without mana cost

### Strategic Tension
- Early levels: Mana is plentiful, learn the spells
- Mid levels: Must choose which spells to use efficiently
- Late levels: Mana scarcity creates genuine puzzle pressure
- Bonus challenges: "Low mana" modifiers for extra stars

---

## Level Structure

### World 1: The Prison Depths (Tutorial)
- **Setting**: Dark prison cells, rusty bars, dripping water
- **Hazards**: Simple pits, spike floors, locked doors
- **Enemies**: None (focus on learning spells)
- **Spells Available**: Tier 1 only
- **Levels**: 12
- **Clops per level**: 5-10
- **Save requirement**: 50%
- **Theme**: "Escape from captivity"

### World 2: The Flooded Dungeons
- **Setting**: Partially submerged corridors, waterfalls, drowning hazards
- **Hazards**: Water pools, rising water levels, water currents
- **Enemies**: Giant Rats (patrol paths, eat Clops)
- **Spells Available**: Tier 1-2
- **Levels**: 15
- **Clops per level**: 10-15
- **Save requirement**: 60%
- **Theme**: "Water finds a way"

### World 3: The Forge & Armory
- **Setting**: Weapon racks, anvils, furnaces, molten metal
- **Hazards**: Fire jets, lava channels, falling weapons, hot floors
- **Enemies**: Animated Armors (slow but deadly patrol)
- **Spells Available**: Tier 1-3
- **Levels**: 15
- **Clops per level**: 12-20
- **Save requirement**: 65%
- **Theme**: "Through the fire"

### World 4: The Treasure Vaults
- **Setting**: Gold piles, gem-encrusted walls, elaborate trap rooms
- **Hazards**: Pressure plates, arrow traps, rolling boulders, collapsing floors
- **Enemies**: Mimics (disguised as chests, spring when Clops approach)
- **Spells Available**: Tier 1-4
- **Levels**: 15
- **Clops per level**: 15-25
- **Save requirement**: 70%
- **Theme**: "Greed's deadly price"

### World 5: The Dark Throne
- **Setting**: Grand halls, throne rooms, magical chambers, the Nursery approach
- **Hazards**: All previous hazards combined, plus magical traps
- **Enemies**: Shadow Wraiths (phase through walls, must be banished)
- **Spells Available**: All Tiers
- **Levels**: 18
- **Clops per level**: 20-35
- **Save requirement**: 75%
- **Theme**: "The final journey home"

### Secret World: The Archmage's Tower (Bonus)
- **Unlocked by**: Getting 3 stars on all previous levels
- **Setting**: Impossible geometry, gravity shifts, pure magical chaos
- **Levels**: 10 extremely difficult puzzles
- **Theme**: "Master of magic"

---

## Clops Variants

Each variant has a unique color AND special property:

| Variant | Color | Special Property |
|---------|-------|------------------|
| **Common Clops** | Random pastel | Standard behavior |
| **Bouncy Clops** | Pink | Jumps over small gaps automatically |
| **Sleepy Clops** | Blue | Moves at half speed, easier to manage |
| **Speedy Clops** | Yellow | Moves 50% faster, harder to control |
| **Heavy Clops** | Purple | Triggers pressure plates, sinks in water faster |
| **Floaty Clops** | White/Translucent | Affected less by gravity, floats down slowly |
| **Magnetic Clops** | Metallic Silver | Attracts other Clops nearby, creates groups |
| **Elder Clops** | Gold | Worth 3x points, but moves erratically |
| **Baby Baby Clops** | Tiny, any color | Half size, fits through small gaps |

### Variant Distribution
- Most levels have 70% Common Clops
- Special variants add puzzle complexity
- Some levels require specific variant abilities to complete optimally

---

## Enemies & Creatures

### Hostile Creatures

| Enemy | Behavior | Counter Strategy |
|-------|----------|------------------|
| **Giant Rat** | Patrols, eats Clops on contact | Polymorph, distract with cheese |
| **Animated Armor** | Slow patrol, crushes Clops | Dispel (temporary), avoid timing |
| **Mimic** | Disguised as chest, springs at approach | Telekinesis to trigger from distance |
| **Shadow Wraith** | Phases through walls, chases Clops | Banishment only |
| **Dungeon Spider** | Creates webs that trap Clops | Burn webs with fire spells |
| **Skeleton Guard** | Stands at chokepoints | Can be reassembled if not fully destroyed |

### Neutral Creatures (Can help or hinder)

| Creature | Behavior | Interaction |
|----------|----------|-------------|
| **Dungeon Cat** | Wanders randomly | Clops follow it if nearby (useful!) |
| **Torch Sprite** | Floats near torches | Illuminates dark areas, can be moved |
| **Treasure Goblin** | Runs away with mana crystals | Catch for bonus mana |

---

## Environmental Elements

### Dungeon Features

**Traversal**
- Stone bridges (permanent)
- Wooden bridges (can collapse with weight)
- Ladders (Clops climb automatically)
- Doors (some locked, some timed, some one-way)
- Teleporters (instant transport between pads)
- Conveyor belts (push Clops in set direction)

**Hazards**
- Spike pits (instant death)
- Spike floors (retractable, timed)
- Fire jets (periodic bursts)
- Lava pools (instant death)
- Water pools (Clops drown after 3 seconds)
- Falling ceiling blocks (triggered or timed)
- Arrow traps (shoot from walls)
- Pendulum axes (swing timing puzzle)
- Collapsing floors (weight or time triggered)

**Interactive Objects**
- Levers (activate/deactivate mechanisms)
- Pressure plates (weight-triggered)
- Keys (Clops can carry, opens locked doors)
- Crates (pushable, can block or bridge)
- Torches (light sources, can be extinguished/lit)
- Mirrors (redirect light beams for puzzles)

---

## The Nursery (Goal)

Each level has a "Nursery Portal" - the exit point:

- Glowing magical doorway with soft light
- Clops waddle in and disappear with a happy "bloop!"
- Counter shows how many have reached safety
- Portal can have capacity limits in some levels (forces multiple trips)
- Visual celebration when enough Clops are saved

### Multi-Exit Levels
- Some levels have multiple Nursery Portals
- Different exits might require different Clops variants
- Strategic routing becomes key

---

## Technical Implementation

### Rendering
- Isometric tile-based system (64x32 recommended)
- Multiple height layers for verticality
- Dynamic torch lighting with shadows
- Particle systems for magic effects, dust, drips
- Squash and stretch animation for Clops movement

### Clops Simulation
- Grid-based pathfinding with smooth interpolation
- Simple state machine: Walking, Turning, Falling, Dying, Celebrating
- Group behavior: nearby Clops sync movement timing
- Deterministic movement for puzzle consistency

### Spell System
- Spell effects are discrete game state changes
- Visual effects layer on top of logical effects
- Cooldown and mana tracked per-spell
- Undo system captures state before each spell cast

### Save System
- Level progress saved automatically
- Best scores and times recorded
- Spell upgrades persistent
- Collectible tracking

---

## UI/UX Design

### HUD Elements
- **Spellbook** (left side): Vertical list of available spells with mana cost, cooldown indicator
- **Mana Bar** (top left): Blue bar showing current/max mana with regen indicator
- **Clops Counter** (top right): Saved / Lost / Remaining with cute Clops icons
- **Timer** (optional, for speedruns): Top center
- **Minimap** (bottom right, toggleable): Shows dungeon layout and Clops positions

### Spell Casting Interface
- Click spell in spellbook OR use hotkeys (1-9)
- Mouse cursor changes to spell indicator
- Valid targets highlighted, invalid greyed out
- Click to cast, right-click to cancel
- Spell preview shows effect area

### Accessibility Features
- Colorblind mode (Clops have pattern indicators, not just color)
- Adjustable game speed (0.5x to 2x)
- Spell effect intensity options
- Screen reader support for menus
- Remappable controls

---

## Progression & Meta Game

### Experience & Leveling
- Mage gains XP from saving Clops
- Level up unlocks new spell slots
- Milestone levels unlock new spell tiers

### Collectibles

| Collectible | Location | Reward |
|-------------|----------|--------|
| **Arcane Crystals** | Hidden in levels | Upgrade spells |
| **Lore Scrolls** | Secret areas | Story/worldbuilding |
| **Golden Clops Statues** | Perfect level completion | Cosmetic unlocks |
| **Spell Fragments** | Bonus challenges | Unlock secret spells |

### Star Rating System
- **1 Star**: Save minimum required percentage
- **2 Stars**: Save 85% of Clops
- **3 Stars**: Save ALL Clops + under par time + find hidden crystal

### Unlockables
- **Mage Robes**: Cosmetic outfits for your mage (visible in level intro)
- **Clops Hats**: Tiny hats for your Clops (purely cosmetic, adorable)
- **Dungeon Themes**: Visual reskins for completed worlds
- **Challenge Modifiers**: Hard mode options for replay

### Challenge Modes
- **Pacifist**: No offensive spells allowed
- **Speed Mage**: Half cooldowns, but Clops move 2x speed
- **Mana Drought**: No mana regeneration
- **One Spell Only**: Complete level using single spell type
- **Ironmage**: No Time Rewind spell, deaths permanent

---

## Narrative Framework

### Story Hook
Deep beneath the castle of the Cyclops King, a rogue mage has discovered a terrible secret: the court wizard has been stealing baby cyclopes - the Clops - to fuel dark rituals. Hundreds of the adorable creatures are trapped in the dungeons, wandering mindlessly toward their doom. You were once the court wizard's apprentice, but now you've turned against your master. Using forbidden magic, you must guide the Clops through trap-laden dungeons to the hidden Nursery, where loyal cyclopes wait to carry them to safety. Save the Clops. Defy your master. Become the hero the kingdom needs.

### Character Development
- **The Mage (You)**: Starts hesitant, grows confident in power
- **The Clops**: Innocent, trusting, their safety becomes emotional drive
- **The Court Wizard** (Antagonist): Appears in later worlds, tries to stop you
- **Cyclops Allies**: Grateful parents who provide hints and encouragement

### Environmental Storytelling
- Prison cells show evidence of previous Clops groups
- Notes from other failed rescue attempts
- The dungeon's history revealed through discovered scrolls
- Increasingly elaborate defenses as the Court Wizard notices you

### Emotional Beats
- **World 1**: Discovery - "They're so helpless, I have to save them"
- **World 2**: Determination - "I'm getting better at this"
- **World 3**: Challenge - "The wizard knows I'm here"
- **World 4**: Doubt - "Can I really do this?"
- **World 5**: Triumph - "For the Clops!"

---

## Juice & Polish

### Clops Expressions
The single eye does SO much work:
- **Idle**: Slow blink, looking around curiously
- **Walking**: Determined squint, focused forward
- **Near danger**: Wide-eyed panic, rapid blinking
- **Near other Clops**: Happy crescent eye
- **Entering Nursery**: Joyful eye with sparkle effect
- **Falling**: Cartoonish spiral in eye
- **Saved by spell**: Grateful upward look toward mage

### Screen Effects
- Subtle screen shake when spells cast
- Vignette darkens when Clops in danger
- Golden glow when Clops reach Nursery
- Slow-mo on dramatic near-misses

### Sound Design Details
- Each Clops color has slightly different pitch vocalization
- Spell sounds layer satisfyingly
- Environmental audio responds to events (torch flickers when draft)
- Victory fanfare scales with how many Clops saved

### Particle Systems
- Magic sparkles on all spell effects
- Dust motes in dungeon air
- Water drips and ripples
- Fire embers and smoke
- Clops leave tiny footprints in dust

---

## Development Priorities

### MVP (Vertical Slice)
1. Isometric renderer with basic dungeon tileset
2. Clops AI (walk, turn, fall, die)
3. 4 Tier 1 spells fully functional
4. Mana system
5. 5 tutorial levels
6. Win/lose conditions
7. Basic UI

### Phase 2 (Core Game)
1. All Tier 1-2 spells
2. Worlds 1-2 complete (27 levels)
3. 3 enemy types
4. All hazard types
5. Save system
6. Star rating

### Phase 3 (Full Content)
1. All spell tiers
2. All 5 worlds complete (75 levels)
3. All enemy types
4. Clops variants
5. Collectibles
6. Spell upgrade system

### Phase 4 (Polish)
1. Full narrative integration
2. All juice effects
3. Challenge modes
4. Accessibility features
5. Secret world
6. Achievements

### Phase 5 (Post-Launch)
1. Level editor
2. Community level sharing
3. Seasonal events (Halloween dungeons, etc.)
4. New spell packs (DLC potential)

---

## Inspirations

- **Lemmings** - Core "guide the helpless" gameplay
- **Magicka** - Spell combination and casting feel
- **Dungeon Keeper** - Dungeon aesthetic and creature management
- **Cut the Rope** - Adorable protagonist design, physics puzzles
- **Captain Toad** - Isometric puzzle level design
- **Slime Rancher** - Cute creature appeal
- **The Binding of Isaac** - Dungeon variety (aesthetic, not content)
- **Pikmin** - Managing groups of vulnerable creatures
- **Harry Potter** - Spell casting fantasy

---

## Unique Selling Points

1. **Spell-based Lemmings**: Fresh take on the formula with active magical intervention
2. **Adorable Clops**: Marketable characters with strong visual identity
3. **Dungeon Fantasy Setting**: Underexplored for puzzle games
4. **Mana Economy**: Adds resource management layer to puzzles
5. **Expressive Single Eye**: Unique character design that communicates emotion brilliantly
6. **Mage Power Fantasy**: Feel like a wizard saving innocent creatures

---

## Sample Level: "The Pendulum Corridor" (World 4, Level 8)

**Setup**: Long corridor with 5 swinging pendulum axes. 15 Clops must cross. Two Giant Rats patrol at the end.

**Available Spells**: Slow Time, Levitate, Polymorph, Dispel Trap, Sanctuary Bubble

**Optimal Solution**:
1. Cast Slow Time on first 3 pendulums as Clops enter
2. Wait for first group (5 Clops) to pass
3. Levitate second group (5 Clops) over middle pendulums
4. Polymorph first rat as final group approaches
5. Cast Sanctuary Bubble on final group as they pass second rat
6. All 15 Clops reach Nursery

**Par Time**: 90 seconds
**3-Star Bonus**: Hidden Arcane Crystal behind a destructible wall near the entrance

---

*"A single eye, full of wonder. A thousand spells, full of hope. Save the Clops."*
