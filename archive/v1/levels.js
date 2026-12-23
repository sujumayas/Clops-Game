(function () {
  "use strict";

  const TILES = {
    " ": { kind: "void", walkable: false, label: "Void" },
    ".": { kind: "floor", walkable: true, wardable: true, label: "Stone" },
    S: { kind: "start", walkable: true, wardable: true, label: "Cell door" },
    N: { kind: "goal", walkable: true, label: "Nursery" },
    P: { kind: "pit", walkable: true, fatal: "pit", bridgeable: true, label: "Gap" },
    X: { kind: "spikes", walkable: true, fatal: "spikes", wardable: true, label: "Spikes" },
    H: { kind: "shyFloor", walkable: true, fatal: "shadow", revealable: true, label: "Shy shadow-floor" },
    W: { kind: "water", walkable: true, fatal: "water", freezable: true, label: "Deep water" },
    C: { kind: "current", walkable: true, fatal: "water", freezable: true, current: "east", label: "Current" },
    U: { kind: "ramp", walkable: true, wardable: true, label: "Ramp" },
    E: { kind: "floor", walkable: true, wardable: true, elevation: 1, label: "Raised walk" },
    G: { kind: "gate", walkable: true, gated: true, label: "Flood gate" },
    T: { kind: "switch", walkable: true, wardable: true, label: "Switch" },
    A: { kind: "swap", walkable: true, swapTag: "path", wardable: true, label: "Moon slab" },
    B: { kind: "swap", walkable: false, swapTag: "path", label: "Sun slab" },
  };

  const worlds = [
    { id: 1, name: "The Prison Depths", blurb: "Cells, ledges, and the Court Wizard's worst filing system." },
    { id: 2, name: "The Flooded Dungeons", blurb: "The lower castle is sinking. The Nursery is down there somewhere." },
  ];

  const specs = [
    ["The Escape Route", ["S.........N"], {}, "The corridor is safe. Let the Clops show you how badly they need supervision.", ["Run, pause, and restart are always available."]],
    ["Mind the Gap", ["S...P.....N"], { bridge: 1 }, "Cover the broken floor with one Arcane Bridge.", ["Pause first if you want time to aim."]],
    ["Wrong Way, Clops", ["    .....N", "S....X    "], { ward: 1 }, "Cast Minor Ward directly on the marked spike tile. The Clops will turn north onto the upper passage.", ["Target the glowing △ spikes—not the floor before them.", "The Ward blocks danger; it does not make spikes safe to cross."]],
    ["A Helpful Draft", ["    .....N", "S....X    "], { breeze: 1 }, "Aim a Gentle Breeze north at the junction before the spikes.", ["Drag from the junction toward the upper path."]],
    ["Load-Bearing Light", ["S..HHHH..N"], { light: 1 }, "Cast Load-Bearing Illumination over the shadow-floor. The whole area becomes solid hard-light stone.", ["The dark tiles are made of shy shadow, not missing information.", "Light is structural under Apprentice Building Code §1: ‘Looks sturdy enough.’"]],
    ["Upstairs, Somehow", ["N", "E", "E", "E", "U", ".", ".", "S"], {}, "Watch the Clops approach from the south: flat stone, then ramp, then the raised walkway.", ["The square immediately before the ↗ ramp is ordinary ground-level stone.", "Ramps connect paths exactly one elevation step apart; the Nursery end includes a safe drop."]],
    ["Hold That Thought", ["    .....N", "S..P.X    "], { bridge: 1, ward: 1 }, "Bridge the gap, then ward the spikes to turn the group.", ["Paused casting does not start effect timers."]],
    ["Split Decision", ["    EEEEE.N", "S....X     "], { lure: 1, breeze: 1 }, "Put both runes on the marked junction: the Lure holds everyone together, then the Breeze sends the group onto the raised route when the snack stops smelling suspicious.", ["Cast the Lure on the glowing junction immediately before the spikes.", "Drag a Breeze from that same junction toward the raised tile. It waits underneath the Lure.", "Clops now wait on a Lure instead of pacing around it; when it expires, the queued Breeze takes over."]],
    ["The Apprentice’s Shortcut", ["S..PWW...N"], { levitate: 1, bridge: 1 }, "Levitate across both hazards, or bridge the gap and risk the long wet edge.", ["Levitation affects a nearby group, not a tile."]],
    ["Prison Break", ["   HHH...N", "S..P..X   "], { bridge: 1, breeze: 1, light: 1, ward: 1, lure: 1 }, "Use the prison lessons together and reach the Court Wizard's lift.", ["Reveal above the junction, bridge early, then redirect."]],
    ["Wet Feet", ["S..C......N"], { levitate: 1 }, "The current is deep enough to sweep a Clop away. Float the group over it.", ["Currents are water hazards unless frozen or floated."]],
    ["Cold Comfort", ["S..WWW...N"], { freeze: 1 }, "Freeze the crossing. It will not stay polite forever.", ["Flash Freeze affects connected water near the target."]],
    ["Wobbly Crossing", ["S..WWWW..N"], { levitate: 1 }, "Keep the group close and levitate them across deep water.", ["Cast near the Clops; they float for a fixed duration."]],
    ["Against the Current", ["    .....N", "S...CX    "], { freeze: 1, breeze: 1 }, "Freeze the current and redirect the Clops at the fork.", ["Drag the breeze north from the junction."]],
    ["Ice Has Opinions", ["S..WW.W..N"], { freeze: 2, ward: 1 }, "Two separate pools demand two freezes; delay the second until the group approaches.", ["The ice flashes when it is close to thawing."]],
    ["Trade Places", ["   A      ", "S....B...N"], { swap: 1 }, "Swap the two marked slabs to connect the route.", ["Select Questionable Swap, then click A and B."]],
    ["High Water Mark", ["S..T..G..N"], { breeze: 1 }, "Cross the switch before the flood timer closes the safe route.", ["The switch opens the gate; 2× speed is deterministic too."]],
    ["Two Bad Options", ["S..PWW...N"], { bridge: 1, freeze: 1 }, "Use a bridge and ice instead of levitation on a familiar crossing.", ["Each scroll solves exactly one surface state."]],
    ["The Floodgate Shuffle", ["    EEETG.N", "S..WWX     "], { freeze: 1, lure: 1, breeze: 1, ward: 1 }, "Freeze, regroup, and climb to the floodgate switch.", ["A ward on the spikes gives the breeze a safe turn."]],
    ["The Nursery Below", ["   HHEE.TGN", "S..P.WW.X  "], { bridge: 1, light: 1, freeze: 1, levitate: 1, lure: 1, breeze: 1, ward: 1, swap: 1 }, "Open the final gate and bring the Clops home.", ["Pause. Read the room. Solve one danger at a time."]],
  ];

  const pre = [
    "The apprentice finds an unlocked cell and a trail of tiny footprints.", "A Clop peers into a hole. It has made no deductions.", "The prison signage is technically correct and morally unhelpful.", "A draft carries a distant, indignant ‘meep.’", "The Court Wizard saved money by replacing four floor tiles with darkness. Fortunately, apprentice light is alarmingly load-bearing.", "The stairs were designed by a wizard who disliked knees.", "The Court Wizard's patrol is near. Timing becomes part of the trick.", "Two groups hear the Nursery bell from different ledges.", "There is always a shortcut. There is rarely a sensible shortcut.", "The Court Wizard: ‘You? An apprentice? This should be brief.’",
    "Below the prison, every corridor has become a canal.", "The apprentice remembers one useful thing from elemental theory.", "Levitation is mostly confidence with sparkles.", "The current has strong views about route planning.", "Temporary ice is a promise made by an unreliable person.", "Two enchanted slabs refuse to sit where they are useful.", "The flood is rising toward the last dry gate.", "The satchel contains the wrong answer—and therefore the right puzzle.", "The Nursery bell rings behind three moving gates.", "The Court Wizard reaches the Nursery first. The Clops arrive louder."
  ];

  const post = [
    "The first Clops reaches safety and immediately tries to leave again.", "The bridge holds. The apprentice writes ‘structural magic’ on a future résumé.", "The Clops turn around, surprised by geometry.", "The draft succeeds despite being apologetically gentle.", "The shadow-floor, mortified at being perceived, becomes up to code.", "Everyone reaches the top, including the one who walked sideways.", "The patrol hears only a distant blorp.", "The separated Clops reunite in a pile of relieved squeaks.", "The shortcut was questionable. The result was not.", "The Court Wizard retreats below and pulls the flood lever.",
    "The first flooded hall is behind them.", "The ice creaks, complains, and holds.", "The group lands with eight tiny opinions about flying.", "The current loses the argument.", "Nothing builds trust like crossing ice twice.", "The slabs swap. Neither seems pleased.", "The gate rises just before the water does.", "Scarcity turns out to be another kind of spellbook.", "The Nursery door is close enough to hear.", "The Clops overwhelm the Court Wizard with hugs, noise, and complete tactical incoherence."
  ];

  function normalizeRows(rows) {
    const width = Math.max.apply(null, rows.map((r) => r.length));
    return { width, rows: rows.map((r) => r.padEnd(width, " ")) };
  }

  const levels = specs.map((spec, index) => {
    const map = normalizeRows(spec[1]);
    const levelId = `clops-${String(index + 1).padStart(2, "0")}`;
    const clops = index === 0 ? 4 : index >= 18 ? 8 : index >= 9 ? 7 : 6;
    const required = Math.max(2, clops - 2);
    const world = index < 10 ? 1 : 2;
    const startY = map.rows.findIndex((row) => row.includes("S"));
    const startX = map.rows[startY].indexOf("S");
    return {
      schemaVersion: 2,
      id: levelId,
      number: index + 1,
      world,
      worldName: worlds[world - 1].name,
      title: spec[0],
      width: map.width,
      height: map.rows.length,
      rows: map.rows,
      tiles: TILES,
      start: { x: startX, y: startY, direction: index === 5 ? "north" : "east" },
      clopCount: clops,
      spawnGap: spec[2].levitate ? 0.5 : 0.72,
      scrolls: spec[2],
      spellTargets: index === 2 ? { ward: [{ x: 5, y: 1 }] } : index === 7 ? { lure: [{ x: 4, y: 1 }], breeze: [{ x: 4, y: 1 }] } : {},
      starThresholds: [required, clops - 1, clops],
      objective: spec[3],
      hints: spec[4],
      preDialogue: pre[index],
      postDialogue: post[index],
      effectDuration: index < 10 ? 12 : 16,
      floodAt: index === 16 ? 22 : null,
      floodTiles: index === 16 ? [{ x: 6, y: 0 }] : [],
      objects: map.rows.flatMap((row, y) => Array.from(row).flatMap((glyph, x) => "ABGT".includes(glyph) ? [{ id: `${levelId}-${glyph.toLowerCase()}-${x}-${y}`, glyph, x, y }] : [])),
      documentedSolutions: { minimumClear: Object.keys(spec[2]), threeStar: Object.keys(spec[2]) },
    };
  });

  window.CLOPS_CONTENT = { schemaVersion: 2, tiles: TILES, worlds, levels };
})();
