"use strict";

const fs = require("fs");
const vm = require("vm");
const assert = require("assert");

class Element {
  constructor() { this.hidden = false; this.disabled = false; this.dataset = {}; this.style = {}; this.children = []; this.textContent = ""; this.className = ""; this.checked = false; this.width = 1000; this.height = 650; }
  addEventListener() {}
  querySelectorAll() { return []; }
  append(child) { this.children.push(child); }
  focus() {}
  showModal() { this.open = true; }
  close() { this.open = false; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1000, height: 650 }; }
  getContext() { const gradient = { addColorStop() {} }; return new Proxy({}, { get: (target, name) => name === "createLinearGradient" ? () => gradient : target[name] || (() => {}), set: (target, name, value) => { target[name] = value; return true; } }); }
}

const elements = new Map();
const document = { querySelector(selector) { if (!elements.has(selector)) elements.set(selector, new Element()); return elements.get(selector); } };
const sandbox = { console, document, window: null, setTimeout, clearTimeout, setInterval, clearInterval };
sandbox.window = sandbox; sandbox.window.addEventListener = () => {};
vm.createContext(sandbox);
["rooms.js", "game.js"].forEach((file) => vm.runInContext(fs.readFileSync(file, "utf8"), sandbox, { filename: file }));

const debug = sandbox.ClockworkDebug;
const failures = [];
function canonical(state) { const copy = JSON.parse(JSON.stringify(state)); delete copy.message; return copy; }
function solve(roomIndex, configuration, label) {
  debug.loadRoom(roomIndex);
  Object.entries(configuration).forEach(([id, value]) => debug.configure(id, value));
  const outcome = debug.runToEnd(); const state = debug.getState();
  if (outcome !== "success" || !state.clops.every((clop) => clop.status === "saved")) failures.push(`${label} failed at Chime ${state.chime}: ${state.message}`);
  else console.log(`✓ ${label}: solved on Chime ${state.chime}`);
  return state;
}

solve(0, { table: "north" }, "Room 1 authored solution");
solve(1, { liftHigh: "west", bridgeSide: "west", heavyTable: "north" }, "Room 2 coupled solution");
const room3a = solve(2, { sleepyTable: "east", heavyTable: "north" }, "Room 3 heavy-plate solution");
const room3b = solve(2, { sleepyTable: "north", heavyTable: "west" }, "Room 3 sleepy-plate solution");
solve(2, { sleepyTable: "north", heavyTable: "north" }, "Room 3 dual-plate solution");
if (JSON.stringify(room3a.configuration) === JSON.stringify(room3b.configuration)) failures.push("Room 3 solutions are not visibly different configurations.");

debug.loadRoom(1); debug.configure("heavyTable", "north"); debug.step();
const afterOne = canonical(debug.getState()); debug.step(); debug.rewind();
const rewound = canonical(debug.getState());
try { assert.deepStrictEqual(rewound, afterOne); console.log("✓ Rewind restored the exact prior chime snapshot"); }
catch (_) { failures.push("Rewind did not restore the exact previous snapshot."); }

debug.step(); debug.blueprint(); const preserved = debug.getState();
if (preserved.chime !== 0 || preserved.configuration.heavyTable !== "north") failures.push("Return to blueprint did not preserve configuration while resetting execution.");
else console.log("✓ Blueprint return preserved configuration and reset execution");
debug.reset(); const reset = debug.getState();
if (reset.configuration.heavyTable !== "west" || reset.chime !== 0) failures.push("Reset configuration did not restore authored state.");
else console.log("✓ Configuration reset restored the authored state");

debug.loadRoom(0); debug.runToEnd(); const failed = debug.getState();
if (failed.outcome !== "failure" || !/Chime 3/.test(failed.message) || !/unsupported edge/.test(failed.message)) failures.push("Failure did not report its direct cause and chime.");
else console.log("✓ Failure reported its direct cause and chime");

if (failures.length) { console.error(failures.join("\n")); process.exitCode = 1; }
else console.log("All Clockwork Diorama prototype contracts passed.");
