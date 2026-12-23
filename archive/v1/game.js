(function () {
  "use strict";

  const content = window.CLOPS_CONTENT;
  const saveApi = window.ClopsSave;
  const save = saveApi.load();
  save.stats.sessions += 1;
  saveApi.write(save);

  const $ = (selector) => document.querySelector(selector);
  const ui = {
    title: $("#titleScreen"), campaign: $("#campaignScreen"), game: $("#gameScreen"), worldList: $("#worldList"), story: $("#storyCard"),
    continue: $("#continueButton"), newGame: $("#newGameButton"), campaignHome: $("#campaignHomeButton"), map: $("#mapButton"),
    canvas: $("#gameCanvas"), spellbook: $("#spellbook"), levelEyebrow: $("#levelEyebrow"), levelTitle: $("#levelTitle"),
    saved: $("#savedCount"), lost: $("#lostCount"), remaining: $("#remainingCount"), status: $("#levelStatus"), objective: $("#objectiveSummary"), thresholds: $("#thresholds"),
    hintButton: $("#hintButton"), hint: $("#hintText"), pause: $("#pauseButton"), restart: $("#restartButton"), speed: $("#speedButton"), cursorHint: $("#cursorHint"),
    dialog: $("#dialog"), dialogEyebrow: $("#dialogEyebrow"), dialogTitle: $("#dialogTitle"), dialogBody: $("#dialogBody"), dialogActions: $("#dialogActions"),
    settings: $("#settingsDialog"), settingsForm: $("#settingsForm"), exportStats: $("#exportStatsButton"), resetStats: $("#resetStatsButton"), resetProgress: $("#resetProgressButton"),
  };
  const ctx = ui.canvas.getContext("2d");
  const DIRS = { east: { x: 1, y: 0, name: "east" }, south: { x: 0, y: 1, name: "south" }, west: { x: -1, y: 0, name: "west" }, north: { x: 0, y: -1, name: "north" } };
  const DIR_ORDER = [DIRS.east, DIRS.south, DIRS.west, DIRS.north];
  const SPELLS = [
    { id: "bridge", key: "1", icon: "═", name: "Arcane Bridge", help: "Cover one gap for a short time." },
    { id: "breeze", key: "2", icon: "➜", name: "Gentle Breeze", help: "Drag a direction onto a junction." },
    { id: "light", key: "3", icon: "☀", name: "Load-Bearing Illumination", help: "Solidify nearby shadow-floor into hard light." },
    { id: "ward", key: "4", icon: "◇", name: "Minor Ward", help: "Temporarily block and turn Clops." },
    { id: "freeze", key: "5", icon: "❄", name: "Flash Freeze", help: "Freeze nearby water and currents." },
    { id: "levitate", key: "6", icon: "↑", name: "Wobbly Levitation", help: "Float a nearby group over danger." },
    { id: "lure", key: "7", icon: "●", name: "Suspiciously Tasty Lure", help: "Attract and regroup nearby Clops." },
    { id: "swap", key: "8", icon: "⇄", name: "Questionable Swap", help: "Exchange two compatible marked slabs." },
  ];
  const COLORS = ["#ff82ac", "#54ddcf", "#ffac42", "#b5ef62", "#ad91ff", "#ffd45f", "#5db8ff", "#ff7667"];
  const FIXED_STEP = 1 / 30;
  const view = { tileW: 78, tileH: 39, height: 22, originX: 510, originY: 118 };
  let levelIndex = 0;
  let runtime = null;
  let accumulator = 0;
  let lastFrame = performance.now();
  let dragStart = null;
  let audioContext = null;
  let musicNodes = [];

  function key(x, y) { return `${x},${y}`; }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function opposite(d) { return DIR_ORDER[(DIR_ORDER.indexOf(d) + 2) % 4]; }
  function rightOf(d) { return DIR_ORDER[(DIR_ORDER.indexOf(d) + 1) % 4]; }
  function leftOf(d) { return DIR_ORDER[(DIR_ORDER.indexOf(d) + 3) % 4]; }
  function starsFor(level, rescued) { return level.starThresholds.reduce((sum, value) => sum + (rescued >= value ? 1 : 0), 0); }
  function activeClops() { return runtime ? runtime.clops.filter((c) => c.status === "active") : []; }

  function validateContent() {
    if (!content || content.schemaVersion !== 2 || content.levels.length !== 20) throw new Error("Campaign schema must contain exactly twenty v2 levels.");
    const ids = new Set();
    content.levels.forEach((level) => {
      if (ids.has(level.id)) throw new Error(`Duplicate level id ${level.id}`);
      ids.add(level.id);
      if (level.rows.length !== level.height || level.rows.some((r) => r.length !== level.width)) throw new Error(`${level.id}: invalid map dimensions.`);
      const glyphs = level.rows.join("");
      if ((glyphs.match(/S/g) || []).length !== 1 || !glyphs.includes("N")) throw new Error(`${level.id}: needs one start and at least one nursery.`);
      if (level.starThresholds.length !== 3 || level.starThresholds.some((n, i, a) => n < 1 || n > level.clopCount || (i && n < a[i - 1]))) throw new Error(`${level.id}: invalid star thresholds.`);
      Object.keys(level.scrolls).forEach((id) => { if (!SPELLS.some((s) => s.id === id)) throw new Error(`${level.id}: unknown scroll ${id}.`); });
      level.rows.forEach((row) => Array.from(row).forEach((g) => { if (!content.tiles[g]) throw new Error(`${level.id}: unknown tile ${g}.`); }));
    });
  }

  function showScreen(name) {
    ui.title.hidden = name !== "title";
    ui.campaign.hidden = name !== "campaign";
    ui.game.hidden = name !== "game";
    document.body.dataset.screen = name;
  }

  function renderCampaign() {
    ui.story.innerHTML = `<div class="story-portrait" aria-hidden="true">◉</div><div><strong>The rescue so far</strong><p>${save.unlocked === 1 ? "The apprentice has found the prison keys. The Clops have found several obvious hazards." : save.unlocked > 10 ? "The prison is open. The trail continues into the flooded dungeon below." : "The cell doors are opening, one improbable rescue at a time."}</p></div>`;
    ui.worldList.innerHTML = content.worlds.map((world) => {
      const levels = content.levels.filter((level) => level.world === world.id);
      const cards = levels.map((level) => {
        const unlocked = level.number <= save.unlocked;
        const result = save.results[level.id];
        const starText = result ? `${"★".repeat(result.stars)}${"☆".repeat(3 - result.stars)}` : "☆☆☆";
        return `<button class="level-card ${unlocked ? "" : "is-locked"}" data-level="${level.number - 1}" ${unlocked ? "" : "disabled"}><span class="level-number">${String(level.number).padStart(2, "0")}</span><span><strong>${level.title}</strong><small>${unlocked ? `${starText}${result ? ` · best ${result.saved}/${level.clopCount}` : ""}` : "Locked"}</small></span></button>`;
      }).join("");
      const worldUnlocked = levels[0].number <= save.unlocked;
      return `<section class="world-card ${worldUnlocked ? "" : "is-locked"}"><div class="world-heading"><span>World ${world.id}</span><h2>${world.name}</h2><p>${world.blurb}</p></div><div class="level-grid">${cards}</div></section>`;
    }).join("");
    ui.worldList.querySelectorAll("[data-level]").forEach((button) => button.addEventListener("click", () => openLevel(Number(button.dataset.level))));
  }

  function showCampaign() { closeDialog(); runtime = null; renderCampaign(); showScreen("campaign"); }

  function makeRuntime(level) {
    const scrolls = {};
    SPELLS.forEach((spell) => { scrolls[spell.id] = Number(level.scrolls[spell.id] || 0); });
    return {
      level, phase: "ready", time: 0, activeTime: 0, speed: Number(save.settings.speed) || 1, selected: Object.keys(level.scrolls)[0] || null,
      scrolls, saved: 0, lost: 0, clops: [], spawnCount: 0, nextSpawn: 0, message: "Pause whenever you need to plan.",
      effects: { bridges: new Map(), wards: new Map(), breezes: new Map(), frozen: new Map(), lures: [], levitations: [], revealed: new Set() },
      overrides: new Map(), swapFirst: null, gateOpen: false, hintIndex: 0, attemptsRecorded: false,
    };
  }

  function openLevel(index) {
    if (index + 1 > save.unlocked) return;
    levelIndex = index;
    runtime = makeRuntime(content.levels[index]);
    const level = runtime.level;
    const stat = saveApi.levelStat(save, level.id); stat.starts += 1; saveApi.write(save);
    ui.levelEyebrow.textContent = `World ${level.world} · Level ${level.number} · ${level.worldName}`;
    ui.levelTitle.textContent = level.title;
    ui.objective.textContent = level.objective;
    ui.thresholds.innerHTML = level.starThresholds.map((n, i) => `<span>${"★".repeat(i + 1)} ${n} saved</span>`).join("");
    ui.hint.textContent = "";
    renderSpellbook(); updateUi(); showScreen("game"); fitView();
    showDialog("Before the gate opens", level.title, `<p>${level.preDialogue}</p><p><strong>Goal:</strong> ${level.objective}</p>`, [{ label: "Begin rescue", primary: true, action: beginLevel }]);
  }

  function beginLevel() {
    closeDialog(); runtime.phase = "playing"; runtime.message = "The Clops are moving.";
    const stat = saveApi.levelStat(save, runtime.level.id); stat.attempts += 1; saveApi.write(save); runtime.attemptsRecorded = true;
    tone(540, 0.08); startMusic(); updateUi(); ui.canvas.focus();
  }

  function restartLevel() {
    if (!runtime) return;
    const stat = saveApi.levelStat(save, runtime.level.id); stat.restarts += 1; saveApi.write(save);
    const level = runtime.level; runtime = makeRuntime(level); runtime.phase = "playing"; runtime.message = "Restarted in one action.";
    stat.attempts += 1; saveApi.write(save); renderSpellbook(); updateUi(); tone(260, 0.07);
  }

  function tileAt(x, y) {
    if (!runtime || x < 0 || y < 0 || x >= runtime.level.width || y >= runtime.level.height) return null;
    const k = key(x, y); const glyph = runtime.overrides.get(k) || runtime.level.rows[y][x]; const def = content.tiles[glyph];
    if (!def || def.kind === "void") return null;
    return { x, y, glyph, def, elevation: Number(def.elevation || 0) };
  }

  function effectActive(map, x, y) { const until = map.get(key(x, y)); return until != null && until > runtime.time; }
  function isSafe(tile, clop) {
    if (!tile) return false;
    if (tile.def.fatal === "pit" && !effectActive(runtime.effects.bridges, tile.x, tile.y) && !(clop && clop.floatUntil > runtime.time)) return false;
    if (tile.def.fatal === "shadow" && !runtime.effects.revealed.has(key(tile.x, tile.y))) return false;
    if (tile.def.fatal === "water" && !effectActive(runtime.effects.frozen, tile.x, tile.y) && !(clop && clop.floatUntil > runtime.time)) return false;
    if (tile.def.fatal === "spikes" && !(clop && clop.floatUntil > runtime.time)) return false;
    return true;
  }

  function canEnter(tile, from, clop) {
    if (!tile || !tile.def.walkable || effectActive(runtime.effects.wards, tile.x, tile.y)) return false;
    if (tile.def.gated && !runtime.gateOpen) return false;
    const dz = Math.abs(tile.elevation - (from?.elevation || 0));
    if (dz > 1 && !(clop && clop.floatUntil > runtime.time)) return false;
    return true;
  }

  function spawnClop() {
    const l = runtime.level;
    runtime.clops.push({ id: `${l.id}-clop-${runtime.spawnCount}`, color: COLORS[runtime.spawnCount % COLORS.length], x: l.start.x, y: l.start.y, fromX: l.start.x, fromY: l.start.y, toX: l.start.x, toY: l.start.y, progress: 1, dir: DIRS[l.start.direction] || DIRS.east, status: "active", floatUntil: 0, frozenUntil: 0, wobble: runtime.spawnCount * 0.77 });
    runtime.spawnCount += 1; runtime.nextSpawn += l.spawnGap;
  }

  function neighborsFor(clop) {
    const from = tileAt(clop.x, clop.y);
    return DIR_ORDER.map((dir) => ({ dir, tile: tileAt(clop.x + dir.x, clop.y + dir.y) })).filter((entry) => canEnter(entry.tile, from, clop));
  }

  function chooseNext(clop) {
    const here = tileAt(clop.x, clop.y); let desired = null;
    const breeze = runtime.effects.breezes.get(key(clop.x, clop.y)); if (breeze) desired = breeze.dir;
    if (!desired && here?.def.current && !effectActive(runtime.effects.frozen, here.x, here.y)) desired = DIRS[here.def.current];
    const lure = runtime.effects.lures.filter((l) => l.until > runtime.time && distance(l, clop) <= 5).sort((a, b) => distance(a, clop) - distance(b, clop))[0];
    if (lure && distance(lure, clop) < 0.1) return;
    const neighbors = neighborsFor(clop);
    let chosen;
    if (lure) chosen = neighbors.sort((a, b) => distance(a.tile, lure) - distance(b.tile, lure))[0];
    if (!chosen && desired) chosen = neighbors.find((n) => n.dir === desired);
    if (!chosen) {
      const order = [clop.dir, rightOf(clop.dir), leftOf(clop.dir), opposite(clop.dir)];
      chosen = order.map((dir) => neighbors.find((n) => n.dir === dir)).find(Boolean);
    }
    if (!chosen) { clop.dir = opposite(clop.dir); return; }
    clop.dir = chosen.dir; clop.fromX = clop.x; clop.fromY = clop.y; clop.toX = chosen.tile.x; clop.toY = chosen.tile.y; clop.progress = 0;
  }

  function arrive(clop) {
    clop.x = clop.toX; clop.y = clop.toY; const tile = tileAt(clop.x, clop.y);
    if (!isSafe(tile, clop)) {
      clop.status = "lost"; runtime.lost += 1;
      runtime.message = tile.def.fatal === "water" ? "A Clop was swept away in a harmless puff of bubbles." : tile.def.fatal === "shadow" ? "The shadow-floor was still intangible. A Clop fell through its complete lack of building permits." : `A Clop met the ${tile.def.label.toLowerCase()} and poofed.`;
      tone(150, 0.12); return;
    }
    if (tile.def.kind === "goal") { clop.status = "saved"; runtime.saved += 1; runtime.message = "Meep! One more Clop reached the Nursery."; tone(760, 0.1); return; }
    if (tile.def.kind === "switch") { runtime.gateOpen = true; runtime.message = "The floodgate switch clunks open."; tone(420, 0.08); }
    chooseNext(clop);
  }

  function updateClop(clop, dt) {
    if (clop.status !== "active" || clop.frozenUntil > runtime.time) return;
    if (clop.progress >= 1) chooseNext(clop);
    if (clop.progress < 1) {
      const groupOffset = ((Number(clop.id.slice(-1)) || 0) % 3) * 0.015;
      clop.progress = Math.min(1, clop.progress + dt * (0.72 - groupOffset));
      if (clop.progress >= 1) arrive(clop);
    }
  }

  function simulate(dt) {
    if (!runtime || runtime.phase !== "playing") return;
    runtime.time += dt; runtime.activeTime += dt;
    while (runtime.spawnCount < runtime.level.clopCount && runtime.time >= runtime.nextSpawn) spawnClop();
    activeClops().forEach((clop) => updateClop(clop, dt));
    if (runtime.level.floodAt && runtime.time >= runtime.level.floodAt) runtime.level.floodTiles.forEach((p) => runtime.overrides.set(key(p.x, p.y), "W"));
    if (runtime.saved + runtime.lost >= runtime.level.clopCount) finishLevel();
  }

  function finishLevel() {
    if (runtime.phase === "complete") return;
    runtime.phase = "complete"; const level = runtime.level; const stars = starsFor(level, runtime.saved); const cleared = stars > 0;
    const stat = saveApi.levelStat(save, level.id); stat.activeSeconds += Math.round(runtime.activeTime); stat.bestSaved = Math.max(stat.bestSaved, runtime.saved); stat.bestStars = Math.max(stat.bestStars, stars); stat.scrollsRemaining = Object.values(runtime.scrolls).reduce((a, b) => a + b, 0);
    if (cleared) {
      stat.completions += 1; const previous = save.results[level.id] || { saved: 0, stars: 0 }; save.results[level.id] = { saved: Math.max(previous.saved, runtime.saved), stars: Math.max(previous.stars, stars) };
      if (level.number === save.unlocked && level.number < 20) save.unlocked += 1;
    }
    saveApi.write(save);
    const buttons = [{ label: "Retry", action: restartLevel }, { label: "Campaign map", action: showCampaign }];
    if (cleared && level.number < 20) buttons.unshift({ label: "Next rescue", primary: true, action: () => openLevel(levelIndex + 1) });
    if (cleared && level.number === 20) buttons.unshift({ label: "See the ending", primary: true, action: showEnding });
    showDialog(cleared ? `${"★".repeat(stars)}${"☆".repeat(3 - stars)}` : "Rescue incomplete", cleared ? `${runtime.saved} Clops made it!` : "The Nursery is still waiting", `<p>${cleared ? level.postDialogue : `You saved ${runtime.saved}; rescue at least ${level.starThresholds[0]}. Every failure shows its cause, and restart is one action.`}</p><p>Saved ${runtime.saved}/${level.clopCount} · ${Object.values(runtime.scrolls).reduce((a, b) => a + b, 0)} scrolls left</p>`, buttons);
  }

  function validCast(spell, tile, direction) {
    if (!tile) return "Aim at a dungeon tile.";
    const authoredTargets = runtime.level.spellTargets?.[spell];
    if (authoredTargets?.length && !authoredTargets.some((target) => target.x === tile.x && target.y === tile.y)) return `This tutorial scroll is bound to the marked ${SPELLS.find((entry) => entry.id === spell).icon} target.`;
    if (spell === "bridge") return tile.def.bridgeable && !effectActive(runtime.effects.bridges, tile.x, tile.y) ? null : "Arcane Bridge only covers an uncovered gap.";
    if (spell === "ward") return tile.def.walkable && tile.def.kind !== "goal" && !effectActive(runtime.effects.wards, tile.x, tile.y) ? null : "Minor Ward needs an open, traversable tile.";
    if (spell === "breeze") return tile.def.walkable && direction ? null : "Drag from a traversable tile to aim the breeze.";
    if (spell === "light") return tilesInRadius(tile, 2.5).some((t) => t.def.revealable && !runtime.effects.revealed.has(key(t.x, t.y))) ? null : "There is no un-solidified shadow-floor within the spell's area.";
    if (spell === "freeze") return tilesInRadius(tile, 2.2).some((t) => t.def.freezable && !effectActive(runtime.effects.frozen, t.x, t.y)) ? null : "Flash Freeze needs unfrozen water or a current.";
    if (spell === "levitate") return activeClops().some((c) => distance(c, tile) <= 3) ? null : "No active Clops are close enough to levitate.";
    if (spell === "lure") return tile.def.walkable ? null : "The lure needs a traversable tile.";
    if (spell === "swap") return tile.def.swapTag ? null : "Questionable Swap only targets the marked moon and sun slabs.";
    return "That spell is unavailable.";
  }

  function tilesInRadius(center, radius) {
    const result = [];
    for (let y = 0; y < runtime.level.height; y += 1) for (let x = 0; x < runtime.level.width; x += 1) { const t = tileAt(x, y); if (t && distance(t, center) <= radius) result.push(t); }
    return result;
  }

  function castAt(tile, direction) {
    if (!runtime || !runtime.selected || !["playing", "paused"].includes(runtime.phase)) return;
    const id = runtime.selected;
    if (runtime.scrolls[id] <= 0) { setMessage(`No ${SPELLS.find((s) => s.id === id).name} scrolls remain.`); return; }
    const invalid = validCast(id, tile, direction); if (invalid) { setMessage(invalid); tone(190, 0.05); return; }
    const until = runtime.time + runtime.level.effectDuration;
    if (id === "bridge") runtime.effects.bridges.set(key(tile.x, tile.y), until);
    if (id === "ward") runtime.effects.wards.set(key(tile.x, tile.y), until);
    if (id === "breeze") runtime.effects.breezes.set(key(tile.x, tile.y), { dir: direction, until: Infinity });
    if (id === "light") tilesInRadius(tile, 2.5).filter((t) => t.def.revealable).forEach((t) => runtime.effects.revealed.add(key(t.x, t.y)));
    if (id === "freeze") {
      tilesInRadius(tile, 2.2).filter((t) => t.def.freezable).forEach((t) => runtime.effects.frozen.set(key(t.x, t.y), until));
      activeClops().filter((c) => distance(c, tile) < 0.8).forEach((c) => { c.frozenUntil = runtime.time + 1.2; });
    }
    if (id === "levitate") activeClops().filter((c) => distance(c, tile) <= 3).forEach((c) => { c.floatUntil = runtime.time + 12; });
    if (id === "lure") runtime.effects.lures.push({ x: tile.x, y: tile.y, until });
    if (id === "swap") {
      if (!runtime.swapFirst) { runtime.swapFirst = tile; setMessage("First slab marked. Choose its compatible partner; the scroll is not spent yet."); renderSpellbook(); return; }
      if (runtime.swapFirst.x === tile.x && runtime.swapFirst.y === tile.y) { runtime.swapFirst = null; setMessage("Swap cancelled. Choose two different marked slabs."); return; }
      const first = runtime.swapFirst; const firstGlyph = tileAt(first.x, first.y).glyph; const secondGlyph = tile.glyph;
      runtime.overrides.set(key(first.x, first.y), secondGlyph); runtime.overrides.set(key(tile.x, tile.y), firstGlyph); runtime.swapFirst = null;
    }
    runtime.scrolls[id] -= 1; setMessage(`${SPELLS.find((s) => s.id === id).name} cast${runtime.phase === "paused" ? "; its timer begins when play resumes" : ""}.`); tone(620 + SPELLS.findIndex((s) => s.id === id) * 45, 0.09); renderSpellbook(); updateUi();
  }

  function setMessage(text) { if (!runtime) return; runtime.message = text; updateUi(); }
  function togglePause() { if (!runtime || !["playing", "paused"].includes(runtime.phase)) return; runtime.phase = runtime.phase === "playing" ? "paused" : "playing"; setMessage(runtime.phase === "paused" ? "Paused: hazards and Clops are frozen. You may still cast." : "Magic and Clops resume together."); tone(330, 0.05); }
  function cycleSpeed() { if (!runtime) return; const speeds = [0.5, 1, 2]; runtime.speed = speeds[(speeds.indexOf(runtime.speed) + 1) % speeds.length]; save.settings.speed = runtime.speed; saveApi.write(save); updateUi(); }

  function renderSpellbook() {
    if (!runtime) return;
    const available = SPELLS.filter((spell) => runtime.level.scrolls[spell.id]);
    ui.spellbook.innerHTML = available.length ? available.map((spell) => `<button class="spell-card ${runtime.selected === spell.id ? "is-selected" : ""} ${runtime.scrolls[spell.id] <= 0 ? "is-empty" : ""}" data-spell="${spell.id}" aria-pressed="${runtime.selected === spell.id}"><span class="spell-icon" aria-hidden="true">${spell.icon}</span><span><strong>${spell.name}</strong><small>${spell.help}</small></span><b>${runtime.scrolls[spell.id]}</b><kbd>${spell.key}</kbd></button>`).join("") : `<p class="empty-satchel">No scrolls. This room teaches movement and timing.</p>`;
    ui.spellbook.querySelectorAll("[data-spell]").forEach((button) => button.addEventListener("click", () => { runtime.selected = button.dataset.spell; runtime.swapFirst = null; renderSpellbook(); }));
  }

  function updateUi() {
    if (!runtime) return;
    ui.saved.textContent = runtime.saved; ui.lost.textContent = runtime.lost; ui.remaining.textContent = runtime.level.clopCount - runtime.saved - runtime.lost;
    ui.status.textContent = runtime.message; ui.pause.textContent = runtime.phase === "paused" ? "Resume" : "Pause"; ui.speed.textContent = `Speed ${runtime.speed}×`;
  }

  function project(x, y, z = 0) { return { x: view.originX + (x - y) * view.tileW / 2, y: view.originY + (x + y) * view.tileH / 2 - z * view.height }; }
  function fitView() { if (!runtime) return; const l = runtime.level; view.originX = ui.canvas.width / 2 - (l.width - l.height) * view.tileW / 4; view.originY = Math.max(88, 285 - (l.width + l.height) * view.tileH / 4); }
  function screenToTile(px, py) {
    const dx = px - view.originX; const dy = py - view.originY;
    const x = Math.round(dx / view.tileW + dy / view.tileH); const y = Math.round(dy / view.tileH - dx / view.tileW);
    const around = [];
    for (let oy = -1; oy <= 1; oy += 1) for (let ox = -1; ox <= 1; ox += 1) { const t = tileAt(x + ox, y + oy); if (t) { const p = project(t.x, t.y, t.elevation); around.push({ tile: t, d: Math.hypot(px - p.x, py - p.y) }); } }
    return around.sort((a, b) => a.d - b.d)[0]?.tile || null;
  }

  function drawDiamond(p, fill, stroke = "rgba(255,255,255,.12)") {
    ctx.beginPath(); ctx.moveTo(p.x, p.y - view.tileH / 2); ctx.lineTo(p.x + view.tileW / 2, p.y); ctx.lineTo(p.x, p.y + view.tileH / 2); ctx.lineTo(p.x - view.tileW / 2, p.y); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.stroke();
  }

  function tileColor(tile) {
    if (tile.def.kind === "start") return "#5e3d76"; if (tile.def.kind === "goal") return "#4ca97b"; if (tile.def.kind === "pit") return effectActive(runtime.effects.bridges, tile.x, tile.y) ? "#37a9c8" : "#090710";
    if (tile.def.kind === "spikes") return "#7d3542"; if (tile.def.kind === "shyFloor") return runtime.effects.revealed.has(key(tile.x, tile.y)) ? "#7bdbe0" : "#191525";
    if (["water", "current"].includes(tile.def.kind)) return effectActive(runtime.effects.frozen, tile.x, tile.y) ? "#9de4ee" : "#23688a";
    if (tile.def.kind === "ramp") return "#92724f"; if (tile.def.kind === "gate") return runtime.gateOpen ? "#4c8d75" : "#7b4a35"; if (tile.def.kind === "switch") return "#b98937"; if (tile.def.kind === "swap") return tile.glyph === "A" ? "#7c65ab" : "#a56b45";
    return tile.elevation ? "#756a80" : "#514b55";
  }

  function drawTile(tile) {
    const p = project(tile.x, tile.y, tile.elevation); if (tile.elevation) { ctx.fillStyle = "#302c38"; ctx.fillRect(p.x - view.tileW / 2, p.y, view.tileW, tile.elevation * view.height); }
    drawDiamond(p, tileColor(tile));
    if (runtime.selected && runtime.scrolls[runtime.selected] > 0) {
      const previewDirection = runtime.selected === "breeze" ? DIRS.north : null;
      if (!validCast(runtime.selected, tile, previewDirection)) {
        ctx.save(); ctx.strokeStyle = "#8ff4ee"; ctx.lineWidth = 3; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.ellipse(p.x, p.y, view.tileW * .34, view.tileH * .32, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
    }
    ctx.save(); ctx.translate(p.x, p.y + 2); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "bold 16px sans-serif"; ctx.fillStyle = "rgba(255,255,255,.75)";
    let symbol = ""; if (tile.def.kind === "start") symbol = "◉"; if (tile.def.kind === "goal") symbol = "⌂"; if (tile.def.kind === "pit") symbol = effectActive(runtime.effects.bridges, tile.x, tile.y) ? "═" : "◇"; if (tile.def.kind === "spikes") symbol = "△"; if (tile.def.kind === "shyFloor") symbol = runtime.effects.revealed.has(key(tile.x, tile.y)) ? "▦" : "☁"; if (["water", "current"].includes(tile.def.kind)) symbol = effectActive(runtime.effects.frozen, tile.x, tile.y) ? "❄" : tile.def.current ? "≈➜" : "≈"; if (tile.def.kind === "ramp") symbol = "↗"; if (tile.def.kind === "gate") symbol = runtime.gateOpen ? "▱" : "▥"; if (tile.def.kind === "switch") symbol = "⊙"; if (tile.def.kind === "swap") symbol = tile.glyph;
    ctx.fillText(symbol, 0, 0); ctx.restore();
    const ward = runtime.effects.wards.get(key(tile.x, tile.y)); if (ward > runtime.time) { ctx.strokeStyle = ward - runtime.time < 2 ? "#ff9bbf" : "#df78ff"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y - 8, 18, Math.PI, Math.PI * 2); ctx.stroke(); }
    const breeze = runtime.effects.breezes.get(key(tile.x, tile.y)); if (breeze) { ctx.fillStyle = "#c4f277"; ctx.font = "bold 22px sans-serif"; ctx.fillText({ east: "→", west: "←", north: "↑", south: "↓" }[breeze.dir.name], p.x, p.y - 10); }
    runtime.effects.lures.filter((l) => l.until > runtime.time && l.x === tile.x && l.y === tile.y).forEach(() => { ctx.fillStyle = "#ffcb61"; ctx.beginPath(); ctx.arc(p.x, p.y - 13, 7 + Math.sin(runtime.time * 6) * 2, 0, Math.PI * 2); ctx.fill(); });
  }

  function drawClop(clop) {
    if (clop.status !== "active") return; const t = clamp(clop.progress, 0, 1); const x = clop.fromX + (clop.toX - clop.fromX) * t; const y = clop.fromY + (clop.toY - clop.fromY) * t; const a = tileAt(clop.fromX, clop.fromY); const b = tileAt(clop.toX, clop.toY); const z = (a?.elevation || 0) + ((b?.elevation || 0) - (a?.elevation || 0)) * t; const p = project(x, y, z);
    const float = clop.floatUntil > runtime.time ? 13 + Math.sin(runtime.time * 5 + clop.wobble) * 4 : 0; const bob = save.settings.reducedEffects ? 0 : Math.sin(runtime.time * 9 + clop.wobble) * 2;
    ctx.save(); ctx.translate(p.x, p.y - 20 - float + bob); ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(0, 24 + float, 15, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = clop.color; ctx.beginPath(); ctx.moveTo(0, -22); ctx.bezierCurveTo(22, -5, 18, 23, 0, 25); ctx.bezierCurveTo(-18, 23, -22, -5, 0, -22); ctx.fill(); ctx.fillStyle = "#fff8e8"; ctx.beginPath(); ctx.ellipse(0, 2, 11, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#17131d"; ctx.beginPath(); ctx.arc(clop.dir.x * 2, 3 + clop.dir.y * 2, 5, 0, Math.PI * 2); ctx.fill(); if (clop.frozenUntil > runtime.time) { ctx.strokeStyle = "#bff5ff"; ctx.lineWidth = 4; ctx.strokeRect(-16, -22, 32, 48); } ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, ui.canvas.width, ui.canvas.height); const gradient = ctx.createLinearGradient(0, 0, 0, ui.canvas.height); gradient.addColorStop(0, runtime?.level.world === 2 ? "#102a38" : "#211725"); gradient.addColorStop(1, "#09080d"); ctx.fillStyle = gradient; ctx.fillRect(0, 0, ui.canvas.width, ui.canvas.height);
    if (!runtime) return; const tiles = []; for (let y = 0; y < runtime.level.height; y += 1) for (let x = 0; x < runtime.level.width; x += 1) { const t = tileAt(x, y); if (t) tiles.push(t); }
    tiles.sort((a, b) => (a.x + a.y) - (b.x + b.y) || a.elevation - b.elevation).forEach(drawTile);
    runtime.clops.slice().sort((a, b) => (a.x + a.y) - (b.x + b.y)).forEach(drawClop);
  }

  function frame(now) {
    const elapsed = Math.min(0.1, (now - lastFrame) / 1000); lastFrame = now;
    if (runtime?.phase === "playing") { accumulator += elapsed * runtime.speed; while (accumulator >= FIXED_STEP) { simulate(FIXED_STEP); accumulator -= FIXED_STEP; } }
    render(); requestAnimationFrame(frame);
  }

  function pointerPosition(event) { const rect = ui.canvas.getBoundingClientRect(); return { x: (event.clientX - rect.left) * ui.canvas.width / rect.width, y: (event.clientY - rect.top) * ui.canvas.height / rect.height }; }
  function directionFrom(a, b) {
    const screenX = b.x - a.x; const screenY = b.y - a.y;
    if (Math.hypot(screenX, screenY) < 12) return DIRS.north;
    const gridX = screenX / view.tileW + screenY / view.tileH;
    const gridY = screenY / view.tileH - screenX / view.tileW;
    return Math.abs(gridX) > Math.abs(gridY) ? (gridX > 0 ? DIRS.east : DIRS.west) : (gridY > 0 ? DIRS.south : DIRS.north);
  }

  function showDialog(eyebrow, title, body, buttons) {
    ui.dialogEyebrow.textContent = eyebrow; ui.dialogTitle.textContent = title; ui.dialogBody.innerHTML = body; ui.dialogActions.innerHTML = "";
    buttons.forEach((spec) => { const button = document.createElement("button"); button.type = "button"; button.className = spec.primary ? "primary-button" : "secondary-button"; button.textContent = spec.label; button.addEventListener("click", () => { closeDialog(); spec.action(); }); ui.dialogActions.append(button); });
    ui.dialog.hidden = false; setTimeout(() => ui.dialogActions.querySelector("button")?.focus(), 0);
  }
  function closeDialog() { ui.dialog.hidden = true; }
  function showEnding() {
    const actions = [{ label: "Return to the castle map", primary: true, action: showCampaign }, { label: "Credits", action: showCredits }];
    if (window.CLOPS_SURVEY_URL) actions.push({ label: "Share feedback", action: () => window.open(window.CLOPS_SURVEY_URL, "_blank", "noopener") });
    showDialog("Demo complete · 20 rescues", "The Nursery Below", `<div class="ending-art" aria-hidden="true">◉ ◉ ◉ ◉ ◉</div><p>The Court Wizard's grand plan ends beneath a giggling heap of Clops. The apprentice opens every Nursery gate—and, somewhere higher in the castle, something much larger answers.</p><p><strong>Thank you for playing.</strong> Your playtest summary stays on this device unless you copy it from Settings.${window.CLOPS_SURVEY_URL ? " An optional feedback survey is available below." : " A survey link can be configured in index.html for public playtests."}</p>`, actions);
  }
  function showCredits() { showDialog("Credits", "Made with small spells", "<p>Design, code, and temporary art: the Clops demo team.<br>Sounds: generated live with the Web Audio API.<br>No telemetry leaves your browser.</p>", [{ label: "Back to map", primary: true, action: showCampaign }]); }

  function tone(frequency, seconds) {
    if (save.settings.muted || save.settings.effects <= 0) return;
    try { audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)(); const oscillator = audioContext.createOscillator(); const gain = audioContext.createGain(); oscillator.frequency.value = frequency; oscillator.type = "sine"; gain.gain.value = Number(save.settings.effects) * 0.08; gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + seconds); oscillator.connect(gain).connect(audioContext.destination); oscillator.start(); oscillator.stop(audioContext.currentTime + seconds); } catch (_) { /* Audio is optional. */ }
  }

  function startMusic() {
    if (save.settings.muted || save.settings.music <= 0 || musicNodes.length) return;
    try {
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      const gain = audioContext.createGain(); const low = audioContext.createOscillator(); const high = audioContext.createOscillator();
      gain.gain.value = Number(save.settings.music) * 0.018; low.type = "triangle"; high.type = "sine"; low.frequency.value = runtime?.level.world === 2 ? 82 : 110; high.frequency.value = low.frequency.value * 1.5;
      low.connect(gain); high.connect(gain); gain.connect(audioContext.destination); low.start(); high.start(); musicNodes = [low, high, gain];
    } catch (_) { musicNodes = []; }
  }
  function syncMusic() { if (!musicNodes.length) { startMusic(); return; } musicNodes[2].gain.value = save.settings.muted ? 0 : Number(save.settings.music) * 0.018; }

  function openSettings() {
    const f = ui.settingsForm.elements; f.music.value = save.settings.music; f.effects.value = save.settings.effects; f.muted.checked = save.settings.muted; f.reducedEffects.checked = save.settings.reducedEffects; f.speed.value = String(save.settings.speed); ui.settings.hidden = false; setTimeout(() => f.music.focus(), 0);
  }
  function persistSettings() { const f = ui.settingsForm.elements; save.settings = { music: Number(f.music.value), effects: Number(f.effects.value), muted: f.muted.checked, reducedEffects: f.reducedEffects.checked, speed: Number(f.speed.value) }; saveApi.write(save); if (runtime) runtime.speed = save.settings.speed; syncMusic(); }

  ui.continue.addEventListener("click", showCampaign);
  ui.newGame.addEventListener("click", () => showDialog("New rescue", "Start from the first cell?", "<p>This resets campaign stars and unlocking. Settings and local playtest statistics remain.</p>", [{ label: "Reset and begin", primary: true, action: () => { saveApi.resetProgress(save); renderCampaign(); openLevel(0); } }, { label: "Cancel", action: () => {} }]));
  ui.campaignHome.addEventListener("click", () => showScreen("title")); ui.map.addEventListener("click", showCampaign); ui.restart.addEventListener("click", restartLevel); ui.pause.addEventListener("click", togglePause); ui.speed.addEventListener("click", cycleSpeed);
  ui.hintButton.addEventListener("click", () => { if (!runtime) return; const hints = runtime.level.hints; ui.hint.textContent = hints[Math.min(runtime.hintIndex, hints.length - 1)]; runtime.hintIndex += 1; });
  document.querySelectorAll("[data-open-settings]").forEach((b) => b.addEventListener("click", openSettings));
  ui.settingsForm.addEventListener("input", persistSettings); ui.settingsForm.addEventListener("submit", (e) => { e.preventDefault(); persistSettings(); ui.settings.hidden = true; });
  ui.exportStats.addEventListener("click", async () => { const text = saveApi.exportSummary(save); try { await navigator.clipboard.writeText(text); ui.exportStats.textContent = "Copied"; } catch (_) { window.prompt("Copy your local playtest summary:", text); } });
  ui.resetStats.addEventListener("click", () => { if (window.confirm("Reset only local playtest statistics?")) { saveApi.resetStats(save); ui.resetStats.textContent = "Statistics reset"; } });
  ui.resetProgress.addEventListener("click", () => { if (window.confirm("Reset all level unlocks and stars?")) { saveApi.resetProgress(save); ui.resetProgress.textContent = "Progress reset"; } });
  ui.canvas.addEventListener("pointerdown", (event) => { dragStart = pointerPosition(event); ui.canvas.setPointerCapture(event.pointerId); });
  ui.canvas.addEventListener("pointerup", (event) => { if (!dragStart) return; const end = pointerPosition(event); const tile = screenToTile(dragStart.x, dragStart.y); castAt(tile, runtime?.selected === "breeze" ? directionFrom(dragStart, end) : null); dragStart = null; });
  ui.canvas.addEventListener("pointermove", (event) => { if (!runtime?.selected) { ui.cursorHint.hidden = true; return; } const p = pointerPosition(event); const tile = screenToTile(p.x, p.y); ui.cursorHint.hidden = !tile; if (tile) { ui.cursorHint.textContent = `${tile.def.label} · ${runtime.selected === "breeze" ? "drag to aim" : "click to cast"}`; const rect = ui.canvas.getBoundingClientRect(); ui.cursorHint.style.left = `${event.clientX - rect.left + 12}px`; ui.cursorHint.style.top = `${event.clientY - rect.top + 12}px`; } });
  window.addEventListener("keydown", (event) => {
    if (ui.settings.hidden === false || ui.dialog.hidden === false && event.key !== "Escape") return;
    const spell = SPELLS.find((s) => s.key === event.key); if (spell && runtime?.level.scrolls[spell.id]) { runtime.selected = spell.id; runtime.swapFirst = null; renderSpellbook(); }
    if (event.key.toLowerCase() === "p" || event.key === " ") { event.preventDefault(); togglePause(); } if (event.key.toLowerCase() === "r") restartLevel(); if (event.key.toLowerCase() === "f") cycleSpeed(); if (event.key === "Escape") { runtime && (runtime.swapFirst = null); closeDialog(); ui.settings.hidden = true; }
  });
  window.addEventListener("resize", fitView);

  try { validateContent(); } catch (error) { document.body.innerHTML = `<main class="fatal"><h1>Campaign data error</h1><pre>${error.message}</pre></main>`; throw error; }
  ui.continue.textContent = save.unlocked > 1 ? `Continue · Level ${save.unlocked}` : "Begin rescue";
  showScreen("title"); requestAnimationFrame(frame);
  window.ClopsDebug = {
    content, save, openLevel, getRuntime: () => runtime, validateContent,
    begin: beginLevel,
    pause: togglePause,
    cast(spell, x, y, direction) { runtime.selected = spell; castAt(tileAt(x, y), direction ? DIRS[direction] : null); },
    step(seconds) { const ticks = Math.ceil(seconds / FIXED_STEP); for (let i = 0; i < ticks; i += 1) simulate(FIXED_STEP); },
    aimDirection(dx, dy) { return directionFrom({ x: 0, y: 0 }, { x: dx, y: dy }).name; },
  };
})();
