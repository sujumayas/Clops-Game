(function () {
  "use strict";

  const content = window.CLOCKWORK_CONTENT;
  const $ = (selector) => document.querySelector(selector);
  const ui = {
    tabs: $("#roomTabs"), roomNumber: $("#roomNumber"), title: $("#roomTitle"), brief: $("#roomBrief"), rules: $("#ruleCards"), controls: $("#configurationControls"), configState: $("#configurationState"), objective: $("#objectiveText"),
    canvas: $("#dioramaCanvas"), timeline: $("#timeline"), message: $("#message"), chime: $("#chimeLabel"), phases: $("#phaseOrder"), wind: $("#windButton"), pause: $("#pauseButton"), step: $("#stepButton"), rewind: $("#rewindButton"), blueprint: $("#blueprintButton"), reset: $("#resetButton"), hover: $("#hoverCard"),
    about: $("#aboutDialog"), aboutButton: $("#aboutButton"), closeAbout: $("#closeAboutButton"), reducedMotion: $("#reducedMotion"),
  };
  const ctx = ui.canvas.getContext("2d");
  const DIR = { north: { x: 0, y: -1 }, east: { x: 1, y: 0 }, south: { x: 0, y: 1 }, west: { x: -1, y: 0 } };
  const DIR_SYMBOL = { north: "↑", east: "→", south: "↓", west: "←" };
  const RULES = {
    walker: { icon: "➜", name: "Walker", text: "Moves one tile forward every chime. Never chooses a direction." },
    heavy: { icon: "⬟", name: "Heavy", text: "Moves like a Walker and operates weight-sensitive machinery." },
    sleepy: { icon: "Z", name: "Sleepy", text: "Moves on odd-numbered chimes and naps on even ones." },
  };
  const view = { tileW: 80, tileH: 40, elevation: 24, originX: 500, originY: 120 };
  let roomIndex = 0;
  let state = null;
  let autoTimer = null;
  let hoveredTile = null;
  let reducedMotion = false;

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function key(x, y) { return `${x},${y}`; }
  function room() { return content.rooms[roomIndex]; }

  function buildCells(definition) {
    const map = new Map();
    definition.cells.forEach(([x, y, type, extra = {}]) => map.set(key(x, y), { x, y, type, ...content.tiles[type], ...extra }));
    return map;
  }

  function freshState(configuration = room().configuration) {
    return {
      roomId: room().id,
      mode: "blueprint",
      chime: 0,
      phase: null,
      configuration: clone(configuration),
      clops: room().clops.map((clop) => ({ ...clone(clop), status: "active", cause: "" })),
      scheduled: [],
      history: [],
      events: [],
      outcome: null,
      message: "Inspect the rules, configure the machine, then wind the room.",
    };
  }

  function tileElevation(tile, currentState = state) {
    if (!tile) return 0;
    if (tile.lift) return currentState.configuration.liftHigh === tile.lift ? 1 : 0;
    return Number(tile.elevation || 0);
  }

  function tileAt(x, y, currentState = state) {
    const tile = buildCells(content.rooms.find((entry) => entry.id === currentState.roomId)).get(key(x, y));
    if (!tile) return null;
    if (tile.bridge && currentState.configuration.bridgeSide !== tile.bridge) return null;
    return tile;
  }

  function snapshot() {
    const { history, ...serializable } = state;
    return clone(serializable);
  }

  function restore(saved) {
    const history = state.history;
    state = { ...clone(saved), history };
    stopAuto(); renderAll();
  }

  function scheduleAction(tile, nextChime) {
    if (!tile.action) return;
    const exists = state.scheduled.some((event) => event.action === tile.action && event.due === nextChime + 1);
    if (!exists) state.scheduled.push({ action: tile.action, due: nextChime + 1, source: tile.label });
  }

  function applyMechanisms(nextChime) {
    const due = state.scheduled.filter((event) => event.due === nextChime);
    state.scheduled = state.scheduled.filter((event) => event.due !== nextChime);
    due.forEach((event) => {
      if (event.action === "openGate") {
        state.configuration.gateOpen = true;
        state.events.push(`Chime ${nextChime}: the delayed plate opened the central gate.`);
      }
      if (event.action === "toggleBridgeAndLifts") {
        state.configuration.bridgeSide = state.configuration.bridgeSide === "west" ? "east" : "west";
        state.configuration.liftHigh = state.configuration.liftHigh === "west" ? "east" : "west";
        state.configuration.heavyTable = "west";
        state.events.push(`Chime ${nextChime}: the bridge slid east while the counterweight lowered the west lift.`);
      }
    });
  }

  function movementIntent(clop, nextChime) {
    if (clop.status !== "active") return { clop, kind: "none" };
    if (clop.kind === "sleepy" && nextChime % 2 === 0) return { clop, kind: "sleep", reason: `${clop.name} naps on even chimes.` };
    const delta = DIR[clop.direction];
    const target = tileAt(clop.x + delta.x, clop.y + delta.y);
    if (!target) return { clop, kind: "fall", x: clop.x + delta.x, y: clop.y + delta.y, reason: `${clop.name} walked from an unsupported edge.` };
    if (target.gate && !state.configuration.gateOpen) return { clop, kind: "wait", reason: `${clop.name} waited at the closed clock gate.` };
    const from = tileAt(clop.x, clop.y);
    if (Math.abs(tileElevation(target) - tileElevation(from)) > 1) return { clop, kind: "wait", reason: `${clop.name} could not climb the two-level height difference.` };
    return { clop, kind: "move", x: target.x, y: target.y, target };
  }

  function performStep() {
    if (state.outcome || state.chime >= room().maxChimes) return false;
    state.history.push(snapshot());
    const nextChime = state.chime + 1;
    state.phase = "mechanisms"; applyMechanisms(nextChime);
    state.phase = "intent"; const intents = state.clops.map((clop) => movementIntent(clop, nextChime));
    const collisions = new Map();
    intents.filter((intent) => intent.kind === "move").forEach((intent) => { const k = key(intent.x, intent.y); collisions.set(k, (collisions.get(k) || 0) + 1); });
    state.phase = "movement";
    intents.forEach((intent) => {
      if (intent.kind === "fall") { intent.clop.status = "failed"; intent.clop.cause = intent.reason; return; }
      if (intent.kind !== "move") return;
      if (collisions.get(key(intent.x, intent.y)) > 1) { intent.clop.cause = `${intent.clop.name} was blocked by a simultaneous arrival.`; return; }
      intent.clop.x = intent.x; intent.clop.y = intent.y; intent.clop.cause = "";
    });
    state.phase = "arrival";
    state.clops.forEach((clop) => {
      if (clop.status !== "active") return;
      const tile = tileAt(clop.x, clop.y);
      if (tile?.turntable) clop.direction = state.configuration[tile.control];
      if (tile?.exitDirection) clop.direction = tile.exitDirection;
      if (tile?.plate) scheduleAction(tile, nextChime);
      if (tile?.goal && (!tile.goalFor || tile.goalFor === clop.id)) { clop.status = "saved"; clop.cause = `${clop.name} reached the correct cradle.`; }
    });
    state.chime = nextChime;
    const failed = state.clops.find((clop) => clop.status === "failed");
    const allSaved = state.clops.every((clop) => clop.status === "saved");
    if (failed) { state.outcome = "failure"; state.mode = "paused"; state.message = `Chime ${nextChime}: ${failed.cause}`; }
    else if (allSaved) { state.outcome = "success"; state.mode = "paused"; state.message = `Solved on Chime ${nextChime}. The machine and every Clop kept their appointment.`; }
    else if (state.chime >= room().maxChimes) {
      const stranded = state.clops.filter((clop) => clop.status === "active").map((clop) => clop.name).join(", ");
      state.outcome = "failure"; state.mode = "paused"; state.message = `Chime ${nextChime}: the clock stopped with ${stranded} still outside their cradles.`;
    } else {
      const notes = intents.filter((intent) => ["wait", "sleep"].includes(intent.kind)).map((intent) => intent.reason);
      state.message = notes.length ? `Chime ${nextChime}: ${notes.join(" ")}` : `Chime ${nextChime} resolved. Every consequence followed the displayed phase order.`;
    }
    state.phase = null; renderAll(); return !state.outcome;
  }

  function wind() {
    if (state.outcome) return;
    if (state.mode === "blueprint") state.mode = "running";
    else state.mode = "running";
    stopAuto(); renderAll();
    const interval = reducedMotion ? 220 : 650;
    autoTimer = window.setInterval(() => { if (!performStep()) stopAuto(); }, interval);
  }

  function stopAuto() { if (autoTimer) window.clearInterval(autoTimer); autoTimer = null; if (state?.mode === "running") state.mode = "paused"; }
  function pause() { stopAuto(); state.message = `Paused after Chime ${state.chime}. Inspect, step, or rewind without time pressure.`; renderAll(); }
  function step() { stopAuto(); if (state.mode === "blueprint") state.mode = "paused"; performStep(); }
  function rewind() { if (!state.history.length) return; const prior = state.history.pop(); restore(prior); state.mode = state.chime ? "paused" : "blueprint"; state.message = state.chime ? `Rewound exactly to the end of Chime ${state.chime}.` : "Rewound to the configured blueprint."; renderAll(); }
  function returnToBlueprint() { stopAuto(); const config = clone(state.configuration); state = freshState(config); state.message = "Execution reset. Your mechanism configuration is preserved."; renderAll(); }
  function resetConfiguration() { stopAuto(); state = freshState(); state.message = "The authored mechanism configuration has been restored."; renderAll(); }

  function setConfiguration(id, value) {
    if (state.mode !== "blueprint") return;
    state.configuration[id] = value; state.message = `Configured ${room().controls.find((control) => control.id === id)?.label || id}: ${value}.`;
    renderAll();
  }

  function cycleControl(id) {
    const control = room().controls.find((entry) => entry.id === id); if (!control || state.mode !== "blueprint") return;
    const current = control.options.indexOf(state.configuration[id]); setConfiguration(id, control.options[(current + 1) % control.options.length]);
  }

  function renderRoomChrome() {
    ui.tabs.innerHTML = content.rooms.map((entry, index) => `<button type="button" data-room="${index}" class="${index === roomIndex ? "is-active" : ""}"><span>Room ${entry.number}</span>${entry.title}</button>`).join("");
    ui.tabs.querySelectorAll("[data-room]").forEach((button) => button.addEventListener("click", () => loadRoom(Number(button.dataset.room))));
    ui.roomNumber.textContent = `Prototype Room ${room().number} of ${content.rooms.length}`; ui.title.textContent = room().title; ui.brief.textContent = room().brief; ui.objective.textContent = room().objective;
    const kinds = [...new Set(room().clops.map((clop) => clop.kind))];
    ui.rules.innerHTML = kinds.map((kind) => `<article><span aria-hidden="true">${RULES[kind].icon}</span><div><strong>${RULES[kind].name}</strong><p>${RULES[kind].text}</p></div></article>`).join("");
  }

  function renderControls() {
    ui.controls.innerHTML = room().controls.map((control) => `<fieldset><legend>${control.label}</legend><div class="segmented">${control.options.map((option) => `<button type="button" data-control="${control.id}" data-value="${option}" class="${state.configuration[control.id] === option ? "is-selected" : ""}" ${state.mode !== "blueprint" ? "disabled" : ""}>${DIR_SYMBOL[option] || option}</button>`).join("")}</div><small>${control.help}</small></fieldset>`).join("");
    ui.controls.querySelectorAll("[data-control]").forEach((button) => button.addEventListener("click", () => setConfiguration(button.dataset.control, button.dataset.value)));
    ui.configState.textContent = state.mode === "blueprint" ? "Blueprint" : state.mode === "running" ? "Wound" : "Paused";
    ui.configState.className = `state-pill state-${state.mode}`;
  }

  function renderTimeline() {
    const max = room().maxChimes; ui.timeline.innerHTML = Array.from({ length: max + 1 }, (_, index) => `<span class="${index < state.chime ? "is-past" : index === state.chime ? "is-current" : ""}">${index === 0 ? "B" : index}</span>`).join("");
    ui.chime.textContent = state.mode === "blueprint" ? "Blueprint" : `Chime ${state.chime} / ${max}`;
  }

  function project(x, y, z = 0) { return { x: view.originX + (x - y) * view.tileW / 2, y: view.originY + (x + y) * view.tileH / 2 - z * view.elevation }; }
  function fitView() { const bounds = room().bounds; view.originX = ui.canvas.width / 2 - (bounds.width - bounds.height) * view.tileW / 4; view.originY = Math.max(115, 300 - (bounds.width + bounds.height) * view.tileH / 4); }
  function diamond(point, fill, stroke = "rgba(255,255,255,.2)") { ctx.beginPath(); ctx.moveTo(point.x, point.y - view.tileH / 2); ctx.lineTo(point.x + view.tileW / 2, point.y); ctx.lineTo(point.x, point.y + view.tileH / 2); ctx.lineTo(point.x - view.tileW / 2, point.y); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.stroke(); }

  function drawTile(tile) {
    const z = tileElevation(tile); const p = project(tile.x, tile.y, z);
    if (z) { ctx.fillStyle = "#302b38"; ctx.beginPath(); ctx.moveTo(p.x - view.tileW / 2, p.y); ctx.lineTo(p.x, p.y + view.tileH / 2); ctx.lineTo(p.x, p.y + view.tileH / 2 + z * view.elevation); ctx.lineTo(p.x - view.tileW / 2, p.y + z * view.elevation); ctx.fill(); ctx.fillStyle = "#3a3342"; ctx.beginPath(); ctx.moveTo(p.x + view.tileW / 2, p.y); ctx.lineTo(p.x, p.y + view.tileH / 2); ctx.lineTo(p.x, p.y + view.tileH / 2 + z * view.elevation); ctx.lineTo(p.x + view.tileW / 2, p.y + z * view.elevation); ctx.fill(); }
    diamond(p, tile.color);
    ctx.save(); ctx.translate(p.x, p.y); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "bold 17px system-ui"; ctx.fillStyle = "#fff5df";
    let symbol = "";
    if (tile.goal) symbol = "⌂"; if (tile.turntable) symbol = `↻ ${DIR_SYMBOL[state.configuration[tile.control]]}`; if (tile.plate) symbol = "◉+1"; if (tile.gate) symbol = state.configuration.gateOpen ? "▱" : "▥"; if (tile.lift) symbol = `${tile.lift === "west" ? "W" : "E"}${state.configuration.liftHigh === tile.lift ? "↑" : "↓"}`; if (tile.bridge) symbol = "═";
    ctx.fillText(symbol, 0, 0); ctx.restore();
    if (hoveredTile && hoveredTile.x === tile.x && hoveredTile.y === tile.y) { ctx.strokeStyle = "#fff3a1"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(p.x, p.y, 31, 13, 0, 0, Math.PI * 2); ctx.stroke(); }
  }

  function predictedIntent(clop) { return movementIntent(clop, state.chime + 1); }
  function drawClop(clop) {
    if (clop.status === "saved") return;
    const tile = tileAt(clop.x, clop.y); const p = project(clop.x, clop.y, tileElevation(tile));
    if (clop.status === "active") {
      const intent = predictedIntent(clop);
      if (intent.kind === "move") { const target = tileAt(intent.x, intent.y); const ghost = project(intent.x, intent.y, tileElevation(target)); ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = `${clop.color}aa`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y - 24); ctx.lineTo(ghost.x, ghost.y - 24); ctx.stroke(); ctx.globalAlpha = .28; ctx.fillStyle = clop.color; ctx.beginPath(); ctx.arc(ghost.x, ghost.y - 25, 12, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    }
    ctx.save(); ctx.translate(p.x, p.y - 26); ctx.globalAlpha = clop.status === "failed" ? .35 : 1; ctx.fillStyle = clop.color; ctx.beginPath(); ctx.moveTo(0, -22); ctx.bezierCurveTo(19, -5, 17, 24, 0, 25); ctx.bezierCurveTo(-17, 24, -19, -5, 0, -22); ctx.fill(); ctx.fillStyle = "#fff9e9"; ctx.beginPath(); ctx.ellipse(0, 2, 10, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#17131b"; ctx.beginPath(); ctx.arc(DIR[clop.direction].x * 3, 3 + DIR[clop.direction].y * 3, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#17131b"; ctx.font = "bold 11px system-ui"; ctx.textAlign = "center"; ctx.fillText(RULES[clop.kind].icon, 0, 40); ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, ui.canvas.width, ui.canvas.height); const gradient = ctx.createLinearGradient(0, 0, 0, ui.canvas.height); gradient.addColorStop(0, "#27202d"); gradient.addColorStop(1, "#0b090d"); ctx.fillStyle = gradient; ctx.fillRect(0, 0, ui.canvas.width, ui.canvas.height);
    const cells = [...buildCells(room()).values()].filter((tile) => !(tile.bridge && state.configuration.bridgeSide !== tile.bridge));
    cells.sort((a, b) => a.x + a.y - b.x - b.y || tileElevation(a) - tileElevation(b)).forEach(drawTile);
    state.clops.slice().sort((a, b) => a.x + a.y - b.x - b.y).forEach(drawClop);
  }

  function renderAll() {
    renderControls(); renderTimeline(); ui.message.textContent = state.message;
    ui.wind.disabled = Boolean(state.outcome) || state.mode === "running"; ui.pause.disabled = state.mode !== "running"; ui.step.disabled = Boolean(state.outcome) || state.mode === "running"; ui.rewind.disabled = !state.history.length || state.mode === "running"; ui.blueprint.disabled = state.mode === "blueprint"; ui.reset.disabled = state.mode === "running";
    ui.wind.textContent = state.mode === "paused" ? "Continue winding" : "Wind"; draw();
  }

  function loadRoom(index) { stopAuto(); roomIndex = index; state = freshState(); fitView(); renderRoomChrome(); renderAll(); }
  function canvasPoint(event) { const rect = ui.canvas.getBoundingClientRect(); return { x: (event.clientX - rect.left) * ui.canvas.width / rect.width, y: (event.clientY - rect.top) * ui.canvas.height / rect.height }; }
  function nearestTile(point) { return [...buildCells(room()).values()].map((tile) => { const p = project(tile.x, tile.y, tileElevation(tile)); return { tile, distance: Math.hypot(point.x - p.x, point.y - p.y) }; }).filter((entry) => entry.distance < 38).sort((a, b) => a.distance - b.distance)[0]?.tile || null; }

  ui.wind.addEventListener("click", wind); ui.pause.addEventListener("click", pause); ui.step.addEventListener("click", step); ui.rewind.addEventListener("click", rewind); ui.blueprint.addEventListener("click", returnToBlueprint); ui.reset.addEventListener("click", resetConfiguration);
  ui.aboutButton.addEventListener("click", () => ui.about.showModal()); ui.closeAbout.addEventListener("click", () => ui.about.close()); ui.reducedMotion.addEventListener("change", () => { reducedMotion = ui.reducedMotion.checked; });
  ui.canvas.addEventListener("mousemove", (event) => { hoveredTile = nearestTile(canvasPoint(event)); ui.hover.hidden = !hoveredTile; if (hoveredTile) { ui.hover.textContent = `${hoveredTile.label}${hoveredTile.control ? ` · click to configure ${hoveredTile.control}` : ""}`; const rect = ui.canvas.getBoundingClientRect(); ui.hover.style.left = `${event.clientX - rect.left + 12}px`; ui.hover.style.top = `${event.clientY - rect.top + 12}px`; } draw(); });
  ui.canvas.addEventListener("mouseleave", () => { hoveredTile = null; ui.hover.hidden = true; draw(); });
  ui.canvas.addEventListener("click", (event) => { const tile = nearestTile(canvasPoint(event)); if (tile?.control) cycleControl(tile.control); });
  window.addEventListener("keydown", (event) => { if (event.key === " ") { event.preventDefault(); state.mode === "running" ? pause() : wind(); } if (event.key === "ArrowRight") step(); if (event.key === "ArrowLeft") rewind(); if (event.key.toLowerCase() === "r") returnToBlueprint(); });
  window.addEventListener("resize", () => { fitView(); draw(); });

  loadRoom(0);
  window.ClockworkDebug = {
    content,
    loadRoom,
    getState: () => clone({ ...state, history: [] }),
    configure: setConfiguration,
    step,
    rewind,
    blueprint: returnToBlueprint,
    reset: resetConfiguration,
    runToEnd(limit = 30) { let count = 0; while (!state.outcome && count < limit) { performStep(); count += 1; } return state.outcome; },
  };
})();
