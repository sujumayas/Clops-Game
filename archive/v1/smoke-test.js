"use strict";

// Dependency-free DOM/canvas harness for schema, load-time, and deterministic solution checks.
const fs = require("fs");
const vm = require("vm");

class Element {
  constructor(id = "") { this.id = id; this.hidden = false; this.dataset = {}; this.style = {}; this.children = []; this.elements = {}; this.className = ""; this.textContent = ""; }
  addEventListener() {}
  append(child) { this.children.push(child); }
  focus() {}
  setPointerCapture() {}
  querySelector() { return null; }
  querySelectorAll() { return []; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1024, height: 640 }; }
  getContext() {
    const gradient = { addColorStop() {} };
    return new Proxy({}, { get: (target, name) => name === "createLinearGradient" ? () => gradient : (target[name] || (() => {})), set: (target, name, value) => { target[name] = value; return true; } });
  }
}

const elements = new Map();
const document = {
  body: new Element("body"),
  querySelector(selector) { if (!elements.has(selector)) elements.set(selector, new Element(selector)); return elements.get(selector); },
  querySelectorAll() { return []; },
  createElement() { return new Element(); },
};
document.querySelector("#gameCanvas").width = 1024;
document.querySelector("#gameCanvas").height = 640;

const storage = new Map();
const sandbox = {
  console, document, performance: { now: () => 0 }, requestAnimationFrame() {}, setTimeout(fn) { fn(); }, clearTimeout() {},
  localStorage: { getItem: (k) => storage.get(k) || null, setItem: (k, v) => storage.set(k, v) },
  navigator: { clipboard: { writeText: async () => {} } }, confirm: () => true, prompt: () => "", AudioContext: null,
};
sandbox.window = sandbox;
sandbox.window.addEventListener = () => {};
vm.createContext(sandbox);
["levels.js", "persistence.js", "game.js"].forEach((file) => vm.runInContext(fs.readFileSync(file, "utf8"), sandbox, { filename: file }));

const D = sandbox.ClopsDebug;
const solutions = {
  1: [],
  2: [["bridge", 4, 0]],
  3: [["ward", 5, 1]],
  4: [["breeze", 4, 1, "north"]],
  5: [["light", 4, 0]],
  6: [],
  7: [["bridge", 3, 1], ["ward", 5, 1]],
  8: [["lure", 3, 1], ["breeze", 4, 1, "north"]],
  9: [["wait", 3.5], ["levitate", 2, 0]],
  10: [["bridge", 3, 1], ["light", 4, 0], ["breeze", 5, 1, "north"]],
  11: [["wait", 3.5], ["levitate", 2, 0]],
  12: [["freeze", 4, 0]],
  13: [["wait", 3.5], ["levitate", 2, 0]],
  14: [["freeze", 4, 1], ["breeze", 4, 1, "north"]],
  15: [["freeze", 3, 0], ["freeze", 6, 0]],
  16: [["swap", 3, 0], ["swap", 5, 1]],
  17: [],
  18: [["bridge", 3, 0], ["freeze", 4, 0]],
  19: [["freeze", 3, 1], ["ward", 5, 1], ["breeze", 4, 1, "north"]],
  20: [["bridge", 3, 1], ["light", 4, 0], ["freeze", 5, 1], ["breeze", 4, 1, "north"]],
};

const failures = [];
for (let number = 1; number <= 20; number += 1) {
  D.openLevel(number - 1); D.begin();
  for (const action of solutions[number]) action[0] === "wait" ? D.step(action[1]) : D.cast(action[0], action[1], action[2], action[3]);
  D.step(45);
  const state = D.getRuntime();
  const needed = state.level.starThresholds[2];
  if (state.saved < needed) failures.push(`${number} ${state.level.title}: saved ${state.saved}/${needed}, lost ${state.lost}, phase ${state.phase}`);
  else console.log(`✓ ${String(number).padStart(2, "0")} ${state.level.title}: ${state.saved}/${state.level.clopCount}`);
}
if (failures.length) { console.error(failures.join("\n")); process.exitCode = 1; }
else console.log("All 20 documented three-star routes passed deterministically.");

// Spell contract: invalid casts and a partial swap consume nothing; paused effects do not age.
D.openLevel(1); D.begin();
let contract = D.getRuntime();
D.cast("bridge", 1, 0);
if (contract.scrolls.bridge !== 1) failures.push("Invalid cast consumed a bridge scroll.");
D.pause(); const pausedAt = contract.time; D.cast("bridge", 4, 0); const bridgeUntil = contract.effects.bridges.get("4,0"); D.step(2);
if (contract.time !== pausedAt || contract.effects.bridges.get("4,0") !== bridgeUntil) failures.push("Paused simulation aged a spell effect.");
D.pause(); D.step(1);
if (!(contract.time > pausedAt) || contract.scrolls.bridge !== 0) failures.push("Resume or exhausted inventory contract failed.");
D.openLevel(15); D.begin(); contract = D.getRuntime(); D.cast("swap", 3, 0);
if (contract.scrolls.swap !== 1 || !contract.swapFirst) failures.push("First swap marker consumed its scroll.");
if (failures.length) { console.error(failures.join("\n")); process.exitCode = 1; }
else console.log("Invalid targeting, pause-time casting, exhaustion, and two-stage swap contracts passed.");

if (D.save.unlocked !== 20 || Object.keys(D.save.results).length !== 20) failures.push("Sequential unlocking/results persistence failed.");
const brokenStorage = new Map([[sandbox.ClopsSave.key, "{broken"]]);
const persistenceSandbox = { window: {}, localStorage: { getItem: (k) => brokenStorage.get(k) || null, setItem: (k, v) => brokenStorage.set(k, v) } };
persistenceSandbox.window = persistenceSandbox; vm.createContext(persistenceSandbox);
vm.runInContext(fs.readFileSync("persistence.js", "utf8"), persistenceSandbox, { filename: "persistence.js" });
const recovered = persistenceSandbox.ClopsSave.load();
if (recovered.unlocked !== 1 || recovered.version !== 2) failures.push("Corrupted-save recovery failed.");
persistenceSandbox.ClopsSave.resetProgress(recovered); persistenceSandbox.ClopsSave.resetStats(recovered);
if (recovered.unlocked !== 1 || Object.keys(recovered.results).length || Object.keys(recovered.stats.levels).length) failures.push("Independent reset controls failed.");
if (failures.length) { console.error(failures.join("\n")); process.exitCode = 1; }
else console.log("Sequential unlock, corrupted-save recovery, and independent reset contracts passed.");

if (D.aimDirection(39, -19.5) !== "north" || D.aimDirection(39, 19.5) !== "east" || D.aimDirection(-39, 19.5) !== "south" || D.aimDirection(-39, -19.5) !== "west") failures.push("Isometric Breeze aiming conversion failed.");
D.openLevel(7); D.begin(); D.cast("lure", 4, 1); D.cast("breeze", 4, 1, "north"); D.step(8);
const lureState = D.getRuntime();
if (!lureState.clops.some((clop) => clop.status === "active" && clop.x === 4 && clop.y === 1 && clop.progress === 1)) failures.push("Clops did not wait on the active Lure.");
D.step(30);
if (lureState.saved !== lureState.level.clopCount) failures.push("Level 8 did not leave the Lure via the queued Breeze.");
if (failures.length) { console.error(failures.join("\n")); process.exitCode = 1; }
else console.log("Isometric Breeze aiming and non-oscillating Lure hold/release contracts passed.");
