"use strict";

const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");

const ui = {
  levelEyebrow: document.querySelector("#levelEyebrow"),
  levelTitle: document.querySelector("#levelTitle"),
  spellbook: document.querySelector("#spellbook"),
  manaFill: document.querySelector("#manaFill"),
  manaText: document.querySelector("#manaText"),
  savedCount: document.querySelector("#savedCount"),
  lostCount: document.querySelector("#lostCount"),
  remainingCount: document.querySelector("#remainingCount"),
  levelStatus: document.querySelector("#levelStatus"),
  objectiveSummary: document.querySelector("#objectiveSummary"),
  objectiveTips: document.querySelector("#objectiveTips"),
  modal: document.querySelector("#modal"),
  modalEyebrow: document.querySelector("#modalEyebrow"),
  modalTitle: document.querySelector("#modalTitle"),
  modalText: document.querySelector("#modalText"),
  modalButton: document.querySelector("#modalButton"),
  levelSelect: document.querySelector("#levelSelect"),
  previousLevelButton: document.querySelector("#previousLevelButton"),
  nextLevelButton: document.querySelector("#nextLevelButton"),
  importButton: document.querySelector("#importButton"),
  exportButton: document.querySelector("#exportButton"),
  importInput: document.querySelector("#importInput"),
  pauseButton: document.querySelector("#pauseButton"),
  restartButton: document.querySelector("#restartButton"),
  cursorHint: document.querySelector("#cursorHint"),
};

const DIRS = {
  east: { x: 1, y: 0, name: "east" },
  west: { x: -1, y: 0, name: "west" },
  south: { x: 0, y: 1, name: "south" },
  north: { x: 0, y: -1, name: "north" },
};

const SPELLS = [
  {
    id: "bridge",
    key: "1",
    name: "Arcane Bridge",
    cost: 20,
    cooldown: 5,
    duration: 8.5,
    color: "#43c9ff",
    description: "Creates a temporary bridge over one pit tile.",
  },
  {
    id: "breeze",
    key: "2",
    name: "Gentle Breeze",
    cost: 10,
    cooldown: 2,
    duration: 0.9,
    color: "#b5f36a",
    description: "Drag to place a permanent directional breeze.",
  },
  {
    id: "light",
    key: "3",
    name: "Illumination",
    cost: 15,
    cooldown: 8,
    duration: 1.1,
    color: "#ffd96c",
    description: "Reveals hidden path tiles around the target.",
  },
  {
    id: "ward",
    key: "4",
    name: "Minor Ward",
    cost: 25,
    cooldown: 6,
    duration: 7,
    color: "#ff8cd6",
    description: "Places a temporary barrier that Clops turn away from.",
  },
];

const CLOP_COLORS = ["#ff8cb7", "#5be0d0", "#ffad45", "#b4f261", "#b79aff", "#ffd765"];
const BREEZE_RADIUS = 1.6;
const DEFAULT_TILE_DEFINITIONS = window.CLOPS_DEFAULT_TILE_DEFINITIONS || {};

const levelCatalog = (window.CLOPS_LEVELS || []).map((level, index) =>
  normalizeLevel(level, `built-in-${index + 1}`),
);
let currentLevelIndex = 0;
let currentLevel = levelCatalog[currentLevelIndex];

const state = {
  phase: "intro",
  time: 0,
  mana: currentLevel?.mana.start || 100,
  maxMana: currentLevel?.mana.max || 150,
  manaRegen: currentLevel?.mana.regen || 5,
  selectedSpell: "bridge",
  hoverTile: null,
  hoverPoint: { x: 0, y: 0 },
  clops: [],
  bridges: new Map(),
  wards: new Map(),
  breezes: [],
  breezeDraft: null,
  revealed: new Set(),
  particles: [],
  pulses: [],
  spellRuntime: new Map(),
  lastFrame: performance.now(),
  message: "Waiting for the mage.",
};

const viewport = {
  width: 960,
  height: 620,
  scale: 1,
  tileW: 72,
  tileH: 36,
  depth: 18,
  originX: 480,
  originY: 86,
};

const randomForTile = (x, y) => {
  const raw = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return raw - Math.floor(raw);
};

const keyOf = (x, y) => `${x},${y}`;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const lerp = (a, b, t) => a + (b - a) * t;

const easeInOut = (t) => t * t * (3 - 2 * t);

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

function mergeTileDefinitions(tiles = {}) {
  const customTiles = tiles && typeof tiles === "object" ? tiles : {};
  return {
    ...cloneJson(DEFAULT_TILE_DEFINITIONS),
    ...cloneJson(customTiles),
  };
}

function normalizeLevel(rawLevel, source = "imported") {
  if (!rawLevel || typeof rawLevel !== "object") {
    throw new Error("Level data must be an object.");
  }

  const width = Number(rawLevel.width);
  const height = Number(rawLevel.height);
  if (!Number.isInteger(width) || width <= 0) throw new Error("Level width must be a positive integer.");
  if (!Number.isInteger(height) || height <= 0) throw new Error("Level height must be a positive integer.");
  if (!Array.isArray(rawLevel.rows) || rawLevel.rows.length !== height) {
    throw new Error("Level rows must match the declared height.");
  }

  const tiles = mergeTileDefinitions(rawLevel.tiles);
  const rows = rawLevel.rows.map((row, y) => {
    if (typeof row !== "string") throw new Error(`Row ${y + 1} must be a string.`);
    if (row.length !== width) throw new Error(`Row ${y + 1} must be exactly ${width} characters.`);
    for (const glyph of row) {
      if (!tiles[glyph]) throw new Error(`Unknown tile glyph "${glyph}" in row ${y + 1}.`);
    }
    return row;
  });

  const startTiles = [];
  const goalTiles = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const definition = tiles[rows[y][x]];
      if (definition.kind === "start") startTiles.push({ x, y });
      if (definition.kind === "goal") goalTiles.push({ x, y });
    }
  }

  if (startTiles.length !== 1) throw new Error("Level must include exactly one start tile.");
  const start = rawLevel.start ? { ...rawLevel.start } : startTiles[0];
  if (!start || !Number.isInteger(start.x) || !Number.isInteger(start.y)) {
    throw new Error("Level must define a valid start position.");
  }
  if (start.x < 0 || start.y < 0 || start.x >= width || start.y >= height) {
    throw new Error("Level start position is outside the map.");
  }
  if (tiles[rows[start.y][start.x]].kind !== "start") {
    throw new Error("Level start position must point at a start tile.");
  }
  if (goalTiles.length === 0) throw new Error("Level must include at least one goal tile.");

  const clopCount = Number(rawLevel.clopCount);
  const requiredSaved = Number(rawLevel.requiredSaved);
  const spawnGap = Number(rawLevel.spawnGap);
  if (!Number.isInteger(clopCount) || clopCount <= 0) throw new Error("clopCount must be a positive integer.");
  if (!Number.isInteger(requiredSaved) || requiredSaved <= 0 || requiredSaved > clopCount) {
    throw new Error("requiredSaved must be between 1 and clopCount.");
  }
  if (!Number.isFinite(spawnGap) || spawnGap <= 0) throw new Error("spawnGap must be a positive number.");

  const allowedSpells = Array.isArray(rawLevel.allowedSpells) ? rawLevel.allowedSpells : SPELLS.map((spell) => spell.id);
  for (const spellId of allowedSpells) {
    if (!getSpell(spellId)) throw new Error(`Unknown spell id "${spellId}".`);
  }

  const mana = {
    start: Number(rawLevel.mana?.start ?? 100),
    max: Number(rawLevel.mana?.max ?? 150),
    regen: Number(rawLevel.mana?.regen ?? 5),
  };
  if (!Number.isFinite(mana.start) || !Number.isFinite(mana.max) || !Number.isFinite(mana.regen)) {
    throw new Error("Level mana values must be numbers.");
  }
  if (mana.max <= 0 || mana.start < 0 || mana.regen < 0) {
    throw new Error("Level mana values must be non-negative, with max greater than zero.");
  }
  mana.start = Math.min(mana.start, mana.max);

  return {
    id: rawLevel.id || `${source}-${Date.now()}`,
    world: rawLevel.world || "Imported Level",
    subtitle: rawLevel.subtitle || "",
    title: rawLevel.title || "Untitled Level",
    width,
    height,
    start: {
      x: start.x,
      y: start.y,
      direction: start.direction || rawLevel.startDirection || "east",
    },
    requiredSaved,
    clopCount,
    spawnGap,
    mana,
    allowedSpells,
    tiles,
    rows,
    intro: rawLevel.intro || {},
    objective: rawLevel.objective || {},
    status: rawLevel.status || {},
  };
}

function getSpell(id) {
  return SPELLS.find((spell) => spell.id === id);
}

function getRuntime(id) {
  return state.spellRuntime.get(id);
}

function getDirection(name) {
  return DIRS[name] || DIRS.east;
}

function getAvailableSpells() {
  return SPELLS.filter((spell) => currentLevel.allowedSpells.includes(spell.id));
}

function isSpellAllowed(id) {
  return currentLevel.allowedSpells.includes(id);
}

function opposite(dir) {
  if (dir.x === 1) return DIRS.west;
  if (dir.x === -1) return DIRS.east;
  if (dir.y === 1) return DIRS.north;
  return DIRS.south;
}

function getTileDefinition(glyph) {
  return currentLevel.tiles[glyph] || null;
}

function getTile(x, y) {
  if (x < 0 || y < 0 || x >= currentLevel.width || y >= currentLevel.height) return null;
  const glyph = currentLevel.rows[y][x];
  const definition = getTileDefinition(glyph);
  if (!definition || definition.kind === "void") return null;
  return { x, y, glyph, definition };
}

function isHiddenRevealed(x, y) {
  return state.revealed.has(keyOf(x, y));
}

function hasBridge(x, y) {
  const bridge = state.bridges.get(keyOf(x, y));
  return Boolean(bridge && bridge.expiresAt > state.time);
}

function hasWard(x, y) {
  const ward = state.wards.get(keyOf(x, y));
  return Boolean(ward && ward.expiresAt > state.time);
}

function isHardBlocked(x, y) {
  const tile = getTile(x, y);
  return !tile || tile.definition.walkable === false || hasWard(x, y);
}

function isStandingOnFatalTile(x, y) {
  const tile = getTile(x, y);
  if (!tile) return false;
  if (tile.definition.fatal === "always") return true;
  if (tile.definition.fatal === "unlessBridge") return !hasBridge(x, y);
  if (tile.definition.fatal === "unlessRevealed") return !isHiddenRevealed(x, y);
  return false;
}

function isWardTarget(tile) {
  if (!tile) return false;
  if (tile.definition.wardable) return true;
  return Boolean(tile.definition.wardableWhenRevealed && isHiddenRevealed(tile.x, tile.y));
}

function isGoalTile(tile) {
  return tile?.definition.kind === "goal";
}

function isBridgeTarget(tile) {
  return Boolean(tile?.definition.bridgeTarget || tile?.definition.fatal === "unlessBridge");
}

function isRevealableTile(tile) {
  return Boolean(tile?.definition.revealable);
}

function resetGame(nextPhase = "intro") {
  state.phase = nextPhase;
  state.time = 0;
  state.mana = currentLevel.mana.start;
  state.maxMana = currentLevel.mana.max;
  state.manaRegen = currentLevel.mana.regen;
  state.selectedSpell = getAvailableSpells()[0]?.id || null;
  state.hoverTile = null;
  const startDir = getDirection(currentLevel.start.direction);
  state.clops = Array.from({ length: currentLevel.clopCount }, (_, index) => ({
    id: index,
    state: "queued",
    color: CLOP_COLORS[index % CLOP_COLORS.length],
    spawnAt: 0.45 + index * currentLevel.spawnGap,
    tile: { x: currentLevel.start.x, y: currentLevel.start.y },
    from: { x: currentLevel.start.x, y: currentLevel.start.y },
    to: { x: currentLevel.start.x, y: currentLevel.start.y },
    dir: startDir,
    pendingDir: null,
    progress: 0,
    wobble: randomForTile(index, 4) * Math.PI * 2,
    blinkAt: 1.2 + randomForTile(index, 9) * 3,
    expression: "curious",
  }));
  state.bridges = new Map();
  state.wards = new Map();
  state.breezes = [];
  state.breezeDraft = null;
  state.revealed = new Set();
  state.particles = [];
  state.pulses = [];
  state.spellRuntime = new Map(getAvailableSpells().map((spell) => [spell.id, { cooldown: 0 }]));
  state.message =
    nextPhase === "playing" ? currentLevel.status.start || "The Clops are waddling." : currentLevel.status.waiting || "Waiting for the mage.";
  updateOverlay();
  updateDom();
}

function startGame() {
  if (state.phase === "won" || state.phase === "lost") {
    resetGame("playing");
  } else {
    state.phase = "playing";
  }
  ui.modal.hidden = true;
  state.lastFrame = performance.now();
  setStatus(currentLevel.status.start || "The Clops are waddling.");
}

function pauseGame() {
  if (state.phase !== "playing") return;
  state.phase = "paused";
  updateOverlay();
}

function resumeGame() {
  if (state.phase !== "paused") return;
  state.phase = "playing";
  ui.modal.hidden = true;
  state.lastFrame = performance.now();
  setStatus("Rescue resumed.");
}

function restartGame() {
  resetGame("playing");
  ui.modal.hidden = true;
  state.lastFrame = performance.now();
  setStatus(currentLevel.status.restart || currentLevel.status.start || "Restarted.");
}

function updateOverlay() {
  if (state.phase === "intro") {
    ui.modal.hidden = false;
    ui.modalEyebrow.textContent = currentLevel.intro.eyebrow || currentLevel.world || "Level";
    ui.modalTitle.textContent = currentLevel.intro.title || currentLevel.title || "Rescue the Clops";
    ui.modalText.textContent =
      currentLevel.intro.text || "Guide the Clops through the dungeon and into the glowing nursery.";
    ui.modalButton.textContent = currentLevel.intro.button || "Start Rescue";
    return;
  }

  if (state.phase === "paused") {
    ui.modal.hidden = false;
    ui.modalEyebrow.textContent = currentLevel.world || "Paused";
    ui.modalTitle.textContent = "Paused";
    ui.modalText.textContent = "The dungeon waits. Resume when you are ready to cast again.";
    ui.modalButton.textContent = "Resume";
    return;
  }

  if (state.phase === "won") {
    const saved = countByState("saved");
    ui.modal.hidden = false;
    ui.modalEyebrow.textContent = currentLevel.world || "Level Complete";
    ui.modalTitle.textContent = saved === currentLevel.clopCount ? "Perfect Rescue" : "Nursery Secured";
    ui.modalText.textContent =
      saved === currentLevel.clopCount
        ? "Every Clops reached the nursery. The rogue mage earns a clean three-star clear."
        : `${saved} Clops reached safety. This level requires ${currentLevel.requiredSaved}.`;
    ui.modalButton.textContent = "Play Again";
    return;
  }

  if (state.phase === "lost") {
    ui.modal.hidden = false;
    ui.modalEyebrow.textContent = currentLevel.world || "Try Again";
    ui.modalTitle.textContent = "Too Many Lost";
    ui.modalText.textContent =
      currentLevel.status.lost || `The nursery needs at least ${currentLevel.requiredSaved} rescues. Restart and try a cleaner route.`;
    ui.modalButton.textContent = "Try Again";
    return;
  }

  ui.modal.hidden = true;
}

function setStatus(message) {
  state.message = message;
  ui.levelStatus.textContent = message;
}

function countByState(clopState) {
  return state.clops.filter((clop) => clop.state === clopState).length;
}

function countRemaining() {
  return state.clops.filter((clop) => clop.state === "queued" || clop.state === "walking").length;
}

function buildSpellbook() {
  ui.spellbook.innerHTML = "";
  const spells = getAvailableSpells();
  if (spells.length === 0) {
    const empty = document.createElement("p");
    empty.className = "spellbook-empty";
    empty.textContent = "No spells are available in this level.";
    ui.spellbook.append(empty);
    return;
  }

  for (const spell of spells) {
    const button = document.createElement("button");
    button.className = "spell-card";
    button.type = "button";
    button.dataset.spell = spell.id;
    button.innerHTML = `
      <span class="spell-card__top">
        <span>
          <span class="spell-card__name">${spell.name}</span>
          <span class="spell-card__meta">
            <span>${spell.cost} mana</span>
            <span>${spell.cooldown}s cooldown</span>
          </span>
        </span>
        <span class="spell-card__key">${spell.key}</span>
      </span>
      <p class="spell-card__desc">${spell.description}</p>
      <span class="spell-card__cooldown" aria-hidden="true"></span>
    `;
    button.addEventListener("click", () => selectSpell(spell.id));
    ui.spellbook.append(button);
  }
}

function selectSpell(id) {
  if (!isSpellAllowed(id)) {
    setStatus("That spell is not available in this level.");
    return;
  }
  state.selectedSpell = state.selectedSpell === id ? null : id;
  const spell = getSpell(id);
  setStatus(spell ? `${spell.name} selected.` : "Spell cancelled.");
  updateDom();
}

function updateDom() {
  const saved = countByState("saved");
  const lost = countByState("lost");
  const remaining = countRemaining();

  ui.savedCount.textContent = saved;
  ui.lostCount.textContent = lost;
  ui.remainingCount.textContent = remaining;
  ui.manaText.textContent = `${Math.floor(state.mana)} / ${state.maxMana}`;
  ui.manaFill.style.width = `${(state.mana / state.maxMana) * 100}%`;
  ui.levelStatus.textContent = state.message;
  ui.pauseButton.textContent = state.phase === "paused" ? "Resume" : "Pause";

  for (const button of ui.spellbook.querySelectorAll(".spell-card")) {
    const spell = getSpell(button.dataset.spell);
    const runtime = getRuntime(spell.id);
    const cooldownRatio = runtime ? runtime.cooldown / spell.cooldown : 0;
    const isSelected = state.selectedSpell === spell.id;
    const isDisabled = state.mana < spell.cost || cooldownRatio > 0;

    button.classList.toggle("is-selected", isSelected);
    button.classList.toggle("is-disabled", isDisabled);
    button.setAttribute("aria-pressed", String(isSelected));
    button.querySelector(".spell-card__cooldown").style.height = `${cooldownRatio * 100}%`;
  }
}

function levelLabel(level) {
  return `${level.world}: ${level.title}`;
}

function renderLevelOptions() {
  ui.levelSelect.innerHTML = "";
  levelCatalog.forEach((level, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = levelLabel(level);
    ui.levelSelect.append(option);
  });
  ui.levelSelect.value = String(currentLevelIndex);
  ui.previousLevelButton.disabled = currentLevelIndex === 0;
  ui.nextLevelButton.disabled = currentLevelIndex >= levelCatalog.length - 1;
  ui.exportButton.disabled = !currentLevel;
}

function updateLevelChrome() {
  const eyebrow = [currentLevel.world, currentLevel.subtitle].filter(Boolean).join(": ");
  ui.levelEyebrow.textContent = eyebrow || "Clops";
  ui.levelTitle.textContent = `Clops: ${currentLevel.title}`;
  ui.objectiveSummary.textContent =
    currentLevel.objective.summary ||
    `Save at least ${currentLevel.requiredSaved} of ${currentLevel.clopCount} Clops.`;

  ui.objectiveTips.innerHTML = "";
  const tips = Array.isArray(currentLevel.objective.tips) ? currentLevel.objective.tips : [];
  for (const tip of tips) {
    const item = document.createElement("li");
    item.textContent = tip;
    ui.objectiveTips.append(item);
  }
}

function loadLevel(index, nextPhase = "intro") {
  if (index < 0 || index >= levelCatalog.length) return;
  currentLevelIndex = index;
  currentLevel = levelCatalog[currentLevelIndex];
  renderLevelOptions();
  updateLevelChrome();
  buildSpellbook();
  resetGame(nextPhase);
}

function serializableLevel(level) {
  return {
    id: level.id,
    world: level.world,
    subtitle: level.subtitle,
    title: level.title,
    width: level.width,
    height: level.height,
    start: { ...level.start },
    requiredSaved: level.requiredSaved,
    clopCount: level.clopCount,
    spawnGap: level.spawnGap,
    mana: { ...level.mana },
    allowedSpells: [...level.allowedSpells],
    tiles: cloneJson(level.tiles),
    intro: cloneJson(level.intro),
    objective: cloneJson(level.objective),
    status: cloneJson(level.status),
    rows: [...level.rows],
  };
}

function safeFileName(value) {
  return String(value || "clops-level")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function exportCurrentLevel() {
  const payload = JSON.stringify(serializableLevel(currentLevel), null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeFileName(currentLevel.id || currentLevel.title)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  setStatus(`Exported ${levelLabel(currentLevel)}.`);
}

function importLevelsFromText(text) {
  const parsed = JSON.parse(text);
  const incoming = Array.isArray(parsed) ? parsed : [parsed];
  if (incoming.length === 0) throw new Error("Import file did not contain any levels.");
  return incoming.map((level, index) => normalizeLevel(level, `imported-${index + 1}`));
}

function importLevelFile(file) {
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      const importedLevels = importLevelsFromText(String(reader.result || ""));
      const firstImportedIndex = levelCatalog.length;
      levelCatalog.push(...importedLevels);
      loadLevel(firstImportedIndex, "intro");
      setStatus(`Imported ${importedLevels.length} level${importedLevels.length === 1 ? "" : "s"}.`);
    } catch (error) {
      setStatus(`Import failed: ${error.message}`);
    } finally {
      ui.importInput.value = "";
    }
  });
  reader.addEventListener("error", () => {
    setStatus("Import failed: the file could not be read.");
    ui.importInput.value = "";
  });
  reader.readAsText(file);
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  viewport.width = rect.width;
  viewport.height = rect.height;
  viewport.scale = clamp(Math.min(rect.width / 980, rect.height / 620), 0.72, 1.08);
  viewport.tileW = 72 * viewport.scale;
  viewport.tileH = 36 * viewport.scale;
  viewport.depth = 18 * viewport.scale;
  viewport.originX = rect.width * 0.52;
  viewport.originY = 90 * viewport.scale;
}

function tileToScreen(x, y) {
  return {
    x: viewport.originX + (x - y) * (viewport.tileW / 2),
    y: viewport.originY + (x + y) * (viewport.tileH / 2),
  };
}

function directionToScreenVector(dir) {
  return {
    x: (dir.x - dir.y) * (viewport.tileW / 2),
    y: (dir.x + dir.y) * (viewport.tileH / 2),
  };
}

function dragVectorToDir(dx, dy) {
  if (Math.hypot(dx, dy) < 12) return null;

  const candidates = [DIRS.south, DIRS.east, DIRS.north, DIRS.west];
  let best = candidates[0];
  let bestScore = -Infinity;

  for (const candidate of candidates) {
    const vector = directionToScreenVector(candidate);
    const magnitude = Math.hypot(vector.x, vector.y);
    const score = (dx * vector.x + dy * vector.y) / magnitude;
    if (score > bestScore) {
      best = candidate;
      bestScore = score;
    }
  }

  return best;
}

function directionLabel(dir) {
  if (!dir) return "unset";
  if (dir === DIRS.north) return "right/up";
  if (dir === DIRS.south) return "left/down";
  if (dir === DIRS.east) return "right/down";
  return "left/up";
}

function screenToTile(screenX, screenY) {
  const sx = (screenX - viewport.originX) / (viewport.tileW / 2);
  const sy = (screenY - viewport.originY) / (viewport.tileH / 2);
  const x = Math.round((sx + sy) / 2);
  const y = Math.round((sy - sx) / 2);
  if (x < 0 || y < 0 || x >= currentLevel.width || y >= currentLevel.height) return null;
  return { x, y };
}

function clopPosition(clop) {
  if (clop.state !== "walking") return { ...clop.tile };
  const t = easeInOut(clop.progress);
  return {
    x: lerp(clop.from.x, clop.to.x, t),
    y: lerp(clop.from.y, clop.to.y, t),
  };
}

function spawnClop(clop) {
  clop.state = "walking";
  clop.tile = { x: currentLevel.start.x, y: currentLevel.start.y };
  clop.from = { x: currentLevel.start.x, y: currentLevel.start.y };
  clop.to = { x: currentLevel.start.x, y: currentLevel.start.y };
  clop.progress = 0;
  clop.dir = getDirection(currentLevel.start.direction);
  clop.pendingDir = null;
  chooseNextStep(clop);
  addBurst(currentLevel.start.x, currentLevel.start.y, "#ffd96c", 9);
}

function chooseNextStep(clop) {
  let desired = clop.pendingDir || clop.dir;
  let next = { x: clop.tile.x + desired.x, y: clop.tile.y + desired.y };

  if (clop.pendingDir && isHardBlocked(next.x, next.y)) {
    desired = clop.dir;
    next = { x: clop.tile.x + desired.x, y: clop.tile.y + desired.y };
  }
  clop.pendingDir = null;

  if (isHardBlocked(next.x, next.y)) {
    desired = opposite(clop.dir);
    next = { x: clop.tile.x + desired.x, y: clop.tile.y + desired.y };
  }

  if (isHardBlocked(next.x, next.y)) {
    clop.from = { ...clop.tile };
    clop.to = { ...clop.tile };
    clop.progress = 0;
    clop.dir = opposite(clop.dir);
    return;
  }

  clop.dir = desired;
  clop.from = { ...clop.tile };
  clop.to = next;
  clop.progress = 0;
}

function applyDirectionalInfluence(clop, dir) {
  const target = {
    x: clop.from.x + dir.x,
    y: clop.from.y + dir.y,
  };

  const alreadyHeadingThere = clop.to.x === target.x && clop.to.y === target.y;
  if (alreadyHeadingThere) return;

  const canRerouteImmediately = clop.progress < 0.55 && !isHardBlocked(target.x, target.y);
  if (canRerouteImmediately) {
    clop.tile = { ...clop.from };
    clop.to = target;
    clop.dir = dir;
    clop.pendingDir = null;
    clop.progress = 0.08;
    clop.expression = "happy";
    return;
  }

  clop.pendingDir = dir;
  clop.expression = "happy";
}

function applyBreezeInfluence(clop) {
  if (state.breezes.length === 0) return;

  const position = clopPosition(clop);
  let closest = null;
  let closestDistance = Infinity;

  for (const breeze of state.breezes) {
    const distance = Math.hypot(position.x - breeze.x, position.y - breeze.y);
    if (distance <= BREEZE_RADIUS && distance < closestDistance) {
      closest = breeze;
      closestDistance = distance;
    }
  }

  if (closest) applyDirectionalInfluence(clop, closest.dir);
}

function updateClop(clop, dt) {
  if (clop.state === "queued") {
    if (state.time >= clop.spawnAt) spawnClop(clop);
    return;
  }

  if (clop.state !== "walking") return;

  clop.wobble += dt * 9;
  clop.blinkAt -= dt;
  if (clop.blinkAt <= 0) {
    clop.blinkAt = 2.2 + randomForTile(clop.id, Math.floor(state.time * 10)) * 3.2;
  }

  const nextTile = getTile(clop.to.x, clop.to.y);
  clop.expression =
    nextTile && nextTile.definition.fatal
      ? "worried"
      : "focused";

  applyBreezeInfluence(clop);

  clop.progress += dt * 0.72;

  if (clop.progress < 1) return;

  clop.tile = { ...clop.to };
  clop.progress = 0;

  const tile = getTile(clop.tile.x, clop.tile.y);
  if (!tile) {
    loseClop(clop, "vanished into the dark");
    return;
  }

  if (isGoalTile(tile)) {
    saveClop(clop);
    return;
  }

  if (isStandingOnFatalTile(clop.tile.x, clop.tile.y)) {
    const reason = tile.definition.fatal === "always" ? "popped on spikes" : "fell into danger";
    loseClop(clop, reason);
    return;
  }

  chooseNextStep(clop);
}

function saveClop(clop) {
  clop.state = "saved";
  clop.expression = "happy";
  addBurst(clop.tile.x, clop.tile.y, "#ffd96c", 22);
  setStatus(`${countByState("saved") + 1} Clops saved. Keep going for a perfect rescue.`);
}

function loseClop(clop, reason) {
  clop.state = "lost";
  clop.expression = "lost";
  addBurst(clop.tile.x, clop.tile.y, clop.color, 24);
  setStatus(`A Clops ${reason}.`);
}

function updateGame(dt) {
  state.time += dt;
  state.mana = Math.min(state.maxMana, state.mana + state.manaRegen * dt);

  for (const runtime of state.spellRuntime.values()) {
    runtime.cooldown = Math.max(0, runtime.cooldown - dt);
  }

  for (const [key, bridge] of state.bridges) {
    if (bridge.expiresAt <= state.time) state.bridges.delete(key);
  }

  for (const [key, ward] of state.wards) {
    if (ward.expiresAt <= state.time) state.wards.delete(key);
  }

  state.particles = state.particles.filter((particle) => {
    particle.age += dt;
    particle.z += particle.vz * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    return particle.age < particle.life;
  });

  state.pulses = state.pulses.filter((pulse) => {
    pulse.age += dt;
    return pulse.age < pulse.life;
  });

  for (const clop of state.clops) updateClop(clop, dt);

  const saved = countByState("saved");
  const lost = countByState("lost");
  const remaining = countRemaining();

  if (state.phase === "playing" && saved + remaining < currentLevel.requiredSaved) {
    state.phase = "lost";
    updateOverlay();
  } else if (state.phase === "playing" && remaining === 0 && saved >= currentLevel.requiredSaved) {
    state.phase = "won";
    updateOverlay();
  }
}

function castSelectedSpell(tile) {
  if (state.phase !== "playing" || !state.selectedSpell || !tile) return;

  const spell = getSpell(state.selectedSpell);

  if (spell.id === "breeze") {
    setStatus("Drag from any floor or air tile to aim Gentle Breeze.");
    return;
  }

  const runtime = getRuntime(spell.id);
  const target = getTile(tile.x, tile.y);

  if (state.mana < spell.cost) {
    setStatus(`Not enough mana for ${spell.name}.`);
    return;
  }

  if (runtime.cooldown > 0) {
    setStatus(`${spell.name} is cooling down.`);
    return;
  }

  const result = applySpell(spell, target || tile);
  if (!result.success) {
    setStatus(result.message);
    return;
  }

  state.mana -= spell.cost;
  runtime.cooldown = spell.cooldown;
  setStatus(result.message);
  addPulse(tile.x, tile.y, spell.color, spell.duration);
  addBurst(tile.x, tile.y, spell.color, 16);
  updateDom();
}

function placeBreeze(sourceTile, dir) {
  if (state.phase !== "playing" || !sourceTile || !dir) return;

  const spell = getSpell("breeze");
  const runtime = getRuntime(spell.id);

  if (state.mana < spell.cost) {
    setStatus(`Not enough mana for ${spell.name}.`);
    return;
  }

  if (runtime.cooldown > 0) {
    setStatus(`${spell.name} is cooling down.`);
    return;
  }

  const breeze = {
    id: state.time + state.breezes.length,
    x: sourceTile.x,
    y: sourceTile.y,
    dir,
    createdAt: state.time,
  };

  state.breezes.push(breeze);
  state.mana -= spell.cost;
  runtime.cooldown = spell.cooldown;
  setStatus(`Gentle Breeze placed, pushing ${directionLabel(dir)} from its rune.`);
  addPulse(sourceTile.x, sourceTile.y, spell.color, spell.duration);
  addBurst(sourceTile.x, sourceTile.y, spell.color, 14);
  updateDom();
}

function applySpell(spell, target) {
  if (spell.id === "bridge") {
    if (!isBridgeTarget(target)) {
      return { success: false, message: "Arcane Bridge only anchors over pit tiles." };
    }
    state.bridges.set(keyOf(target.x, target.y), {
      x: target.x,
      y: target.y,
      expiresAt: state.time + spell.duration,
    });
    return { success: true, message: "Arcane Bridge woven over the pit." };
  }

  if (spell.id === "light") {
    let revealed = 0;
    for (let y = 0; y < currentLevel.height; y += 1) {
      for (let x = 0; x < currentLevel.width; x += 1) {
        const tile = getTile(x, y);
        if (!tile || !isRevealableTile(tile)) continue;
        const distance = Math.hypot(x - target.x, y - target.y);
        if (distance <= 2.2 && !state.revealed.has(keyOf(x, y))) {
          state.revealed.add(keyOf(x, y));
          revealed += 1;
        }
      }
    }
    if (revealed === 0) {
      return { success: true, message: "Illumination flares, but no new path is revealed." };
    }
    return { success: true, message: `Illumination revealed ${revealed} hidden path tiles.` };
  }

  if (spell.id === "ward") {
    if (!isWardTarget(target)) {
      return { success: false, message: "Minor Ward needs a safe floor tile." };
    }

    const occupied = state.clops.some((clop) => {
      if (clop.state !== "walking") return false;
      const position = clopPosition(clop);
      return Math.hypot(position.x - target.x, position.y - target.y) < 0.45;
    });

    if (occupied) {
      return { success: false, message: "That tile is occupied by a Clops." };
    }

    state.wards.set(keyOf(target.x, target.y), {
      x: target.x,
      y: target.y,
      expiresAt: state.time + spell.duration,
    });
    return { success: true, message: "Minor Ward blocks the path for a few seconds." };
  }

  return { success: false, message: "Unknown spell." };
}

function addPulse(x, y, color, duration) {
  state.pulses.push({
    x,
    y,
    color,
    life: duration,
    age: 0,
  });
}

function addBurst(x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = randomForTile(x + i * 0.17, y + i * 0.31) * Math.PI * 2;
    const speed = 0.18 + randomForTile(x + i, y - i) * 0.42;
    state.particles.push({
      x,
      y,
      z: 10 * viewport.scale + randomForTile(i, x) * 14,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      vz: 16 + randomForTile(y, i) * 28,
      age: 0,
      life: 0.55 + randomForTile(i, y) * 0.55,
      color,
      size: 2 + randomForTile(x, i) * 3,
    });
  }
}

function draw() {
  ctx.clearRect(0, 0, viewport.width, viewport.height);
  drawBackdrop();
  drawDungeon();
  drawMage();
  drawHover();
  drawParticles();
  drawVignette();
}

function drawBackdrop() {
  const gradient = ctx.createLinearGradient(0, 0, viewport.width, viewport.height);
  gradient.addColorStop(0, "#17121b");
  gradient.addColorStop(0.48, "#0c0a12");
  gradient.addColorStop(1, "#06050a");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, viewport.width, viewport.height);

  drawTorchGlow(viewport.width * 0.2, viewport.height * 0.18, 160 * viewport.scale);
  drawTorchGlow(viewport.width * 0.76, viewport.height * 0.34, 190 * viewport.scale);
}

function drawTorchGlow(x, y, radius) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, "rgba(255, 162, 56, 0.24)");
  glow.addColorStop(0.42, "rgba(255, 114, 38, 0.08)");
  glow.addColorStop(1, "rgba(255, 114, 38, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawDungeon() {
  const tiles = [];
  for (let y = 0; y < currentLevel.height; y += 1) {
    for (let x = 0; x < currentLevel.width; x += 1) {
      const tile = getTile(x, y);
      if (tile) tiles.push(tile);
    }
  }

  tiles.sort((a, b) => a.x + a.y - (b.x + b.y));

  for (const tile of tiles) drawTile(tile);
  for (const bridge of state.bridges.values()) drawBridge(bridge);
  for (const ward of state.wards.values()) drawWard(ward);
  for (const breeze of state.breezes) drawBreeze(breeze);

  const clops = state.clops
    .filter((clop) => clop.state === "walking")
    .sort((a, b) => {
      const posA = clopPosition(a);
      const posB = clopPosition(b);
      return posA.x + posA.y - (posB.x + posB.y);
    });

  for (const clop of clops) drawClop(clop);
}

function diamondPath(center, inset = 0) {
  const halfW = viewport.tileW / 2 - inset;
  const halfH = viewport.tileH / 2 - inset / 2;
  ctx.beginPath();
  ctx.moveTo(center.x, center.y - halfH);
  ctx.lineTo(center.x + halfW, center.y);
  ctx.lineTo(center.x, center.y + halfH);
  ctx.lineTo(center.x - halfW, center.y);
  ctx.closePath();
}

function drawTile(tile) {
  const center = tileToScreen(tile.x, tile.y);
  const shade = randomForTile(tile.x, tile.y);
  const visual = tile.definition.visual;

  if (visual === "pit") {
    drawPit(center);
    return;
  }

  if (isRevealableTile(tile) && !isHiddenRevealed(tile.x, tile.y)) {
    drawHidden(center);
    return;
  }

  const lit = isRevealableTile(tile) && isHiddenRevealed(tile.x, tile.y);
  drawStoneBase(center, shade, lit);

  if (visual === "startRune") drawStartRune(center);
  if (visual === "spikes") drawSpikes(center);
  if (visual === "nursery") drawNursery(center);
  if (lit || visual === "hiddenRevealed") drawRevealedRune(center);
}

function drawStoneBase(center, shade, lit = false) {
  const depth = viewport.depth;
  const left = {
    x: center.x - viewport.tileW / 2,
    y: center.y,
  };
  const right = {
    x: center.x + viewport.tileW / 2,
    y: center.y,
  };
  const bottom = {
    x: center.x,
    y: center.y + viewport.tileH / 2,
  };

  ctx.beginPath();
  ctx.moveTo(left.x, left.y);
  ctx.lineTo(bottom.x, bottom.y);
  ctx.lineTo(bottom.x, bottom.y + depth);
  ctx.lineTo(left.x, left.y + depth);
  ctx.closePath();
  ctx.fillStyle = lit ? "#314c57" : "#403631";
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(right.x, right.y);
  ctx.lineTo(bottom.x, bottom.y);
  ctx.lineTo(bottom.x, bottom.y + depth);
  ctx.lineTo(right.x, right.y + depth);
  ctx.closePath();
  ctx.fillStyle = lit ? "#213a45" : "#2d2726";
  ctx.fill();

  diamondPath(center);
  ctx.fillStyle = lit ? "#496674" : shade > 0.55 ? "#66594d" : "#5a4e45";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 230, 190, 0.16)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.strokeStyle = "rgba(0, 0, 0, 0.14)";
  ctx.lineWidth = 1;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(center.x - viewport.tileW * 0.22, center.y + i * viewport.tileH * 0.12);
    ctx.lineTo(center.x + viewport.tileW * 0.22, center.y + i * viewport.tileH * 0.12);
    ctx.stroke();
  }
}

function drawPit(center) {
  diamondPath(center);
  const abyss = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, viewport.tileW * 0.62);
  abyss.addColorStop(0, "#02030a");
  abyss.addColorStop(0.65, "#090b18");
  abyss.addColorStop(1, "#2d252b");
  ctx.fillStyle = abyss;
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 226, 179, 0.13)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawHidden(center) {
  drawPit(center);
  ctx.save();
  diamondPath(center, 7 * viewport.scale);
  ctx.strokeStyle = "rgba(67, 201, 255, 0.26)";
  ctx.setLineDash([3 * viewport.scale, 5 * viewport.scale]);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawStartRune(center) {
  ctx.save();
  ctx.translate(center.x, center.y - 2 * viewport.scale);
  ctx.strokeStyle = "rgba(255, 217, 108, 0.72)";
  ctx.lineWidth = 2 * viewport.scale;
  ctx.beginPath();
  ctx.arc(0, 0, 11 * viewport.scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-8 * viewport.scale, 0);
  ctx.lineTo(8 * viewport.scale, 0);
  ctx.moveTo(0, -8 * viewport.scale);
  ctx.lineTo(0, 8 * viewport.scale);
  ctx.stroke();
  ctx.restore();
}

function drawRevealedRune(center) {
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.strokeStyle = "rgba(139, 236, 255, 0.8)";
  ctx.lineWidth = 2 * viewport.scale;
  ctx.beginPath();
  ctx.arc(0, 0, 10 * viewport.scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-12 * viewport.scale, 0);
  ctx.lineTo(12 * viewport.scale, 0);
  ctx.moveTo(0, -6 * viewport.scale);
  ctx.lineTo(0, 6 * viewport.scale);
  ctx.stroke();
  ctx.restore();
}

function drawSpikes(center) {
  ctx.save();
  ctx.translate(center.x, center.y - 2 * viewport.scale);
  for (let i = -2; i <= 2; i += 1) {
    const x = i * 7 * viewport.scale;
    ctx.beginPath();
    ctx.moveTo(x, -10 * viewport.scale);
    ctx.lineTo(x + 5 * viewport.scale, 6 * viewport.scale);
    ctx.lineTo(x - 5 * viewport.scale, 6 * viewport.scale);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? "#d7d5cf" : "#a7b0b7";
    ctx.fill();
    ctx.strokeStyle = "rgba(44, 27, 22, 0.58)";
    ctx.stroke();
  }
  ctx.restore();
}

function drawNursery(center) {
  ctx.save();
  const glow = ctx.createRadialGradient(center.x, center.y - 20 * viewport.scale, 0, center.x, center.y, 78 * viewport.scale);
  glow.addColorStop(0, "rgba(255, 211, 93, 0.62)");
  glow.addColorStop(0.45, "rgba(255, 139, 43, 0.22)");
  glow.addColorStop(1, "rgba(255, 139, 43, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(center.x - 90 * viewport.scale, center.y - 100 * viewport.scale, 180 * viewport.scale, 160 * viewport.scale);

  ctx.translate(center.x, center.y - 20 * viewport.scale);
  ctx.lineWidth = 8 * viewport.scale;
  ctx.strokeStyle = "#ffcf5c";
  ctx.beginPath();
  ctx.ellipse(0, 0, 22 * viewport.scale, 36 * viewport.scale, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3 * viewport.scale;
  ctx.strokeStyle = "#fff1a8";
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 183, 56, 0.34)";
  ctx.fill();
  ctx.restore();
}

function drawBridge(bridge) {
  if (bridge.expiresAt <= state.time) return;
  const center = tileToScreen(bridge.x, bridge.y);
  const remaining = (bridge.expiresAt - state.time) / getSpell("bridge").duration;

  ctx.save();
  diamondPath(center, 4 * viewport.scale);
  ctx.fillStyle = `rgba(67, 201, 255, ${0.16 + remaining * 0.2})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(157, 239, 255, ${0.55 + remaining * 0.35})`;
  ctx.lineWidth = 2 * viewport.scale;
  ctx.stroke();

  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(center.x - viewport.tileW * 0.28, center.y + i * viewport.tileH * 0.08);
    ctx.lineTo(center.x + viewport.tileW * 0.28, center.y + i * viewport.tileH * 0.08);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWard(ward) {
  if (ward.expiresAt <= state.time) return;
  const center = tileToScreen(ward.x, ward.y);
  const pulse = 0.72 + Math.sin(state.time * 7) * 0.12;

  ctx.save();
  ctx.translate(center.x, center.y - 16 * viewport.scale);
  ctx.strokeStyle = `rgba(255, 140, 214, ${pulse})`;
  ctx.fillStyle = "rgba(255, 140, 214, 0.12)";
  ctx.lineWidth = 3 * viewport.scale;
  ctx.beginPath();
  ctx.ellipse(0, 0, 18 * viewport.scale, 28 * viewport.scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBreeze(breeze) {
  const center = tileToScreen(breeze.x, breeze.y);
  const pulse = 0.74 + Math.sin(state.time * 5 + breeze.x) * 0.12;

  ctx.save();
  ctx.translate(center.x, center.y - 7 * viewport.scale);

  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 34 * viewport.scale);
  glow.addColorStop(0, `rgba(181, 243, 106, ${0.26 * pulse})`);
  glow.addColorStop(1, "rgba(181, 243, 106, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-42 * viewport.scale, -42 * viewport.scale, 84 * viewport.scale, 84 * viewport.scale);

  ctx.strokeStyle = `rgba(181, 243, 106, ${pulse})`;
  ctx.lineWidth = 2.5 * viewport.scale;
  ctx.beginPath();
  ctx.ellipse(0, 0, 20 * viewport.scale, 10 * viewport.scale, 0, 0, Math.PI * 2);
  ctx.stroke();

  drawDirectionalArrow({ x: 0, y: 0 }, breeze.dir, "#b5f36a", 1);
  ctx.restore();
}

function drawClop(clop) {
  const position = clopPosition(clop);
  const screen = tileToScreen(position.x, position.y);
  const bob = Math.sin(clop.wobble) * 3.2 * viewport.scale;
  const size = 0.74 * viewport.scale;
  const dirOffset = { x: clop.dir.x * 3 * viewport.scale, y: clop.dir.y * 2 * viewport.scale };
  const blinking = clop.blinkAt < 0.12;

  ctx.save();
  ctx.translate(screen.x, screen.y - 18 * viewport.scale + bob);
  ctx.scale(size, size);

  ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 33, 23, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = clop.color;
  ctx.strokeStyle = "rgba(45, 22, 38, 0.62)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.bezierCurveTo(31, -24, 34, 17, 14, 31);
  ctx.bezierCurveTo(4, 39, -14, 38, -24, 25);
  ctx.bezierCurveTo(-39, 6, -29, -25, 0, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
  ctx.beginPath();
  ctx.ellipse(-8, -20, 10, 5, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = shadeColor(clop.color, -24);
  ctx.beginPath();
  ctx.ellipse(-12, 33, 7, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(13, 33, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawClopEye(clop, blinking, dirOffset);

  ctx.restore();
}

function drawClopEye(clop, blinking, dirOffset) {
  if (blinking) {
    ctx.strokeStyle = "#372333";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-16, -3);
    ctx.quadraticCurveTo(0, 4, 16, -3);
    ctx.stroke();
    return;
  }

  const worriedScale = clop.expression === "worried" ? 1.12 : 1;
  ctx.fillStyle = "#fff8ee";
  ctx.strokeStyle = "rgba(52, 32, 45, 0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -5, 18 * worriedScale, 17 * worriedScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#237bd1";
  ctx.beginPath();
  ctx.ellipse(dirOffset.x, -4 + dirOffset.y, 8, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#07122c";
  ctx.beginPath();
  ctx.ellipse(dirOffset.x + 1, -3 + dirOffset.y, 4.8, 5.7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(dirOffset.x - 2, -9 + dirOffset.y, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

function shadeColor(hex, percent) {
  const numeric = parseInt(hex.replace("#", ""), 16);
  const amount = Math.round(2.55 * percent);
  const r = clamp((numeric >> 16) + amount, 0, 255);
  const g = clamp(((numeric >> 8) & 0xff) + amount, 0, 255);
  const b = clamp((numeric & 0xff) + amount, 0, 255);
  return `#${(0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)}`;
}

function drawMage() {
  const x = 88 * viewport.scale;
  const y = viewport.height - 90 * viewport.scale;

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
  ctx.beginPath();
  ctx.ellipse(26 * viewport.scale, 37 * viewport.scale, 58 * viewport.scale, 17 * viewport.scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#3a2c2f";
  ctx.fillRect(32 * viewport.scale, -2 * viewport.scale, 66 * viewport.scale, 52 * viewport.scale);
  ctx.strokeStyle = "#b87a2c";
  ctx.lineWidth = 3 * viewport.scale;
  ctx.strokeRect(32 * viewport.scale, -2 * viewport.scale, 66 * viewport.scale, 52 * viewport.scale);

  ctx.fillStyle = "#161526";
  ctx.beginPath();
  ctx.moveTo(0, 38 * viewport.scale);
  ctx.quadraticCurveTo(9 * viewport.scale, -38 * viewport.scale, 45 * viewport.scale, -58 * viewport.scale);
  ctx.quadraticCurveTo(78 * viewport.scale, -25 * viewport.scale, 62 * viewport.scale, 45 * viewport.scale);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#d07c35";
  ctx.lineWidth = 2 * viewport.scale;
  ctx.stroke();

  const glow = ctx.createRadialGradient(92 * viewport.scale, -18 * viewport.scale, 0, 92 * viewport.scale, -18 * viewport.scale, 54 * viewport.scale);
  glow.addColorStop(0, "rgba(67, 201, 255, 0.8)");
  glow.addColorStop(0.36, "rgba(67, 201, 255, 0.2)");
  glow.addColorStop(1, "rgba(67, 201, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(38 * viewport.scale, -72 * viewport.scale, 108 * viewport.scale, 108 * viewport.scale);

  ctx.strokeStyle = "rgba(160, 239, 255, 0.9)";
  ctx.lineWidth = 2 * viewport.scale;
  ctx.beginPath();
  ctx.arc(92 * viewport.scale, -18 * viewport.scale, 18 * viewport.scale, 0, Math.PI * 2);
  ctx.moveTo(74 * viewport.scale, -18 * viewport.scale);
  ctx.lineTo(110 * viewport.scale, -18 * viewport.scale);
  ctx.moveTo(92 * viewport.scale, -36 * viewport.scale);
  ctx.lineTo(92 * viewport.scale, 0);
  ctx.stroke();

  ctx.restore();
}

function drawDirectionalArrow(center, dir, color, alpha = 1) {
  const vector = directionToScreenVector(dir);
  const angle = Math.atan2(vector.y, vector.x);
  const scale = viewport.scale;

  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.rotate(angle);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.strokeStyle = "rgba(20, 28, 16, 0.58)";
  ctx.lineWidth = 2 * scale;
  ctx.beginPath();
  ctx.moveTo(-19 * scale, -7 * scale);
  ctx.lineTo(7 * scale, -7 * scale);
  ctx.lineTo(7 * scale, -15 * scale);
  ctx.lineTo(25 * scale, 0);
  ctx.lineTo(7 * scale, 15 * scale);
  ctx.lineTo(7 * scale, 7 * scale);
  ctx.lineTo(-19 * scale, 7 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHover() {
  if ((!state.hoverTile && !state.breezeDraft) || !state.selectedSpell || state.phase !== "playing") return;
  const spell = getSpell(state.selectedSpell);
  const hoverTile = state.hoverTile || state.breezeDraft.tile;
  const center = tileToScreen(hoverTile.x, hoverTile.y);
  const validity = validateSpellTarget(spell, hoverTile);

  ctx.save();
  diamondPath(center, 2 * viewport.scale);
  ctx.strokeStyle = validity.valid ? spell.color : "rgba(255, 108, 76, 0.78)";
  ctx.lineWidth = 3 * viewport.scale;
  ctx.stroke();

  if (spell.id === "breeze") {
    const draft = state.breezeDraft;
    if (draft) {
      const sourceCenter = tileToScreen(draft.tile.x, draft.tile.y);
      const dir = draft.dir || DIRS.south;
      diamondPath(sourceCenter, 2 * viewport.scale);
      ctx.strokeStyle = spell.color;
      ctx.stroke();
      drawDirectionalArrow(sourceCenter, dir, spell.color, draft.dir ? 0.88 : 0.42);
    } else {
      drawDirectionalArrow(center, DIRS.south, spell.color, 0.5);
    }
  }

  ctx.restore();
}

function validateSpellTarget(spell, tile) {
  const target = getTile(tile.x, tile.y);
  if (spell.id === "bridge") {
    return {
      valid: isBridgeTarget(target),
      label: isBridgeTarget(target) ? "Bridge this pit" : "Bridge needs a pit",
    };
  }
  if (spell.id === "ward") {
    return {
      valid: isWardTarget(target),
      label: isWardTarget(target) ? "Place ward" : "Ward needs safe floor",
    };
  }
  if (spell.id === "light") {
    return { valid: Boolean(tile), label: "Reveal hidden paths nearby" };
  }
  if (spell.id === "breeze") {
    return { valid: Boolean(tile), label: "Drag from here to aim Gentle Breeze" };
  }
  return { valid: false, label: "" };
}

function drawParticles() {
  for (const pulse of state.pulses) {
    const center = tileToScreen(pulse.x, pulse.y);
    const ratio = pulse.age / pulse.life;
    ctx.save();
    ctx.globalAlpha = 1 - ratio;
    ctx.strokeStyle = pulse.color;
    ctx.lineWidth = 3 * viewport.scale;
    ctx.beginPath();
    ctx.ellipse(center.x, center.y, (16 + ratio * 52) * viewport.scale, (8 + ratio * 26) * viewport.scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const particle of state.particles) {
    const center = tileToScreen(particle.x, particle.y);
    const ratio = particle.age / particle.life;
    ctx.save();
    ctx.globalAlpha = 1 - ratio;
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(center.x, center.y - particle.z * viewport.scale, particle.size * viewport.scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawVignette() {
  const gradient = ctx.createRadialGradient(
    viewport.width / 2,
    viewport.height / 2,
    viewport.height * 0.22,
    viewport.width / 2,
    viewport.height / 2,
    viewport.height * 0.78,
  );
  gradient.addColorStop(0, "rgba(0, 0, 0, 0)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0.46)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, viewport.width, viewport.height);
}

function updateCursorHint(event) {
  if (state.breezeDraft) {
    ui.cursorHint.hidden = false;
    ui.cursorHint.textContent = state.breezeDraft.dir
      ? `Release to place breeze: ${directionLabel(state.breezeDraft.dir)}`
      : "Drag to aim Gentle Breeze";
    ui.cursorHint.style.left = `${event.clientX - canvas.getBoundingClientRect().left}px`;
    ui.cursorHint.style.top = `${event.clientY - canvas.getBoundingClientRect().top}px`;
    return;
  }

  if (!state.selectedSpell || !state.hoverTile || state.phase !== "playing") {
    ui.cursorHint.hidden = true;
    return;
  }

  const spell = getSpell(state.selectedSpell);
  const validation = validateSpellTarget(spell, state.hoverTile);
  ui.cursorHint.hidden = false;
  ui.cursorHint.textContent = validation.label;
  ui.cursorHint.style.left = `${event.clientX - canvas.getBoundingClientRect().left}px`;
  ui.cursorHint.style.top = `${event.clientY - canvas.getBoundingClientRect().top}px`;
}

function onCanvasMove(event) {
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  state.hoverPoint = { x, y };
  state.hoverTile = screenToTile(x, y);

  if (state.breezeDraft) {
    const sourceCenter = tileToScreen(state.breezeDraft.tile.x, state.breezeDraft.tile.y);
    state.breezeDraft.currentPoint = { x, y };
    state.breezeDraft.dir = dragVectorToDir(x - sourceCenter.x, y - sourceCenter.y);
  }

  updateCursorHint(event);
}

function onCanvasPointerDown(event) {
  if (state.phase !== "playing" || state.selectedSpell !== "breeze") return;

  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const tile = screenToTile(x, y);
  if (!tile) return;

  event.preventDefault();
  canvas.setPointerCapture(event.pointerId);
  state.breezeDraft = {
    tile,
    currentPoint: { x, y },
    dir: null,
  };
  setStatus("Drag to aim Gentle Breeze, then release.");
  updateCursorHint(event);
}

function onCanvasPointerUp(event) {
  if (!state.breezeDraft) return;

  const draft = state.breezeDraft;
  const dir = draft.dir;
  state.breezeDraft = null;

  if (canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }

  if (!dir) {
    setStatus("Breeze cancelled. Drag farther to choose a direction.");
    updateCursorHint(event);
    return;
  }

  placeBreeze(draft.tile, dir);
  updateCursorHint(event);
}

function onCanvasClick(event) {
  if (state.phase !== "playing") return;
  if (state.selectedSpell === "breeze") return;

  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const tile = screenToTile(x, y);
  castSelectedSpell(tile);
}

function onKeyDown(event) {
  const spell = SPELLS.find((item) => item.key === event.key);
  if (spell) {
    event.preventDefault();
    if (!isSpellAllowed(spell.id)) {
      setStatus(`${spell.name} is not available in this level.`);
      return;
    }
    selectSpell(spell.id);
    return;
  }

  if (event.key === "Escape") {
    state.selectedSpell = null;
    setStatus("Spell cancelled.");
    updateDom();
    return;
  }

  if (event.key.toLowerCase() === "r") {
    restartGame();
    return;
  }

  if (event.key.toLowerCase() === "p") {
    state.phase === "paused" ? resumeGame() : pauseGame();
  }
}

function loop(now) {
  const dt = Math.min((now - state.lastFrame) / 1000, 0.05);
  state.lastFrame = now;

  if (state.phase === "playing") updateGame(dt);
  draw();
  updateDom();

  requestAnimationFrame(loop);
}

ui.modalButton.addEventListener("click", () => {
  if (state.phase === "paused") {
    resumeGame();
  } else {
    startGame();
  }
});

ui.pauseButton.addEventListener("click", () => {
  state.phase === "paused" ? resumeGame() : pauseGame();
});

ui.restartButton.addEventListener("click", restartGame);
ui.levelSelect.addEventListener("change", () => loadLevel(Number(ui.levelSelect.value), "intro"));
ui.previousLevelButton.addEventListener("click", () => loadLevel(currentLevelIndex - 1, "intro"));
ui.nextLevelButton.addEventListener("click", () => loadLevel(currentLevelIndex + 1, "intro"));
ui.importButton.addEventListener("click", () => ui.importInput.click());
ui.exportButton.addEventListener("click", exportCurrentLevel);
ui.importInput.addEventListener("change", () => {
  const file = ui.importInput.files?.[0];
  if (file) importLevelFile(file);
});
canvas.addEventListener("pointerdown", onCanvasPointerDown);
canvas.addEventListener("pointermove", onCanvasMove);
canvas.addEventListener("pointerup", onCanvasPointerUp);
canvas.addEventListener("pointercancel", onCanvasPointerUp);
canvas.addEventListener("mouseleave", () => {
  state.hoverTile = null;
  if (!state.breezeDraft) ui.cursorHint.hidden = true;
});
canvas.addEventListener("click", onCanvasClick);
window.addEventListener("keydown", onKeyDown);
window.addEventListener("resize", resizeCanvas);

resizeCanvas();
loadLevel(0, "intro");
requestAnimationFrame(loop);
