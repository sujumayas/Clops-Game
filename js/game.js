/* A room in play: casting, waddling, undoing, and being gently told what is about to go wrong. */
(function () {
  "use strict";
  const E = window.ClopsEngine, S = window.ClopsStage, V = window.ClopsSolver, T = window.ClopsStory, I = window.ClopsIcons, A = window.ClopsAudio, U = window.ClopsUI, { $, $$, el, esc, rich, btn, sheet } = U, { ST } = E;
  const pickOne = (a, n) => a[Math.abs(n == null ? Math.floor(Math.random() * a.length) : n) % a.length];
  let L, lv, id, hist = [], at = 0, sel = null, anim = false, running = false, queue = null, epoch = 0, over = false, hover = null, danger = null, hud = null, tipNow = null, hintLv = 0, hintKey = "", looped = false, barkAt = 0, tries = 0;
  const cur = () => hist[at].s, names = () => U.names[id], playing = () => document.body.classList.contains("at-room");
  const AIM = { nudge: ["clop", "dir"], sign: ["tile", "dir"], rise: ["tile"], sink: ["tile"], toast: ["tile"], doors: ["tile", "tile"], frost: ["cold"], hup: ["clop"], float: ["clop"], swap: ["clop", "clop"] };
  const NO = { noecho: "There's nothing to do again yet. Cast something first.", needclop: "That one wants a Clop.", asleep: "It's asleep. It can't hear you. That's rather the point of asleep.", needfloor: "That needs plain, honest floor.", needtile: "That needs a bit of castle.", stubborn: "That bit won't budge. It's load-bearing, or thinks it is.", toohigh: "That's as high as floors go.", needempty: "Somebody's using that. Pick an empty bit of floor.", needcold: "Freeze a Clop, a broom or some water.", frozen: "It's waiting. Let it finish waiting.", floating: "It's floating. Let it land.", headroom: "Something's in the way of that jump.", pudding: "It ate the balloon.", gone: "That one's already off.", nocard: "You haven't got one of those left." };

  // ---------- opening a room ----------
  async function open(rid) {
    const mine = ++epoch; closeBarks(); id = rid; L = U.level(id); lv = E.compile(L); U.clear(); S.setHidden(false); document.body.className = "at-room"; const f = U.floorOf(id); hist = [{ s: E.start(lv) }]; at = 0; sel = null; anim = running = over = false; queue = null; looped = false; hintLv = 0; tries = 0; U.save.last = id; U.keep(); tipNow = null; S.clearDir(); S.targets(null); S.hoverAt(null);
    A.music(f.id); S.load(L, cur(), f.id, { hats: (k) => U.hatOf(k), noHelper: L.clops.some((c) => c.k === "button") }); build(); frameRoom(); $("#game").classList.add("hush"); await U.prelude(id); if (mine !== epoch) return; $("#game").classList.remove("hush"); U.say(`${T.rooms[id][0]}. ${L.clops.length} Clops.`); refresh();
  }
  function frameRoom() { const w = innerWidth, h = innerHeight, tall = h > w; S.shift(0, tall ? 0.1 : -0.015); S.setZoom(tall ? 0.98 : h < 520 ? 1.12 : 1.02); }
  addEventListener("resize", () => { if (playing()) { frameRoom(); refresh(); } });

  function build() {
    const R = T.rooms[id], f = U.floorOf(id), g = $("#game"); g.innerHTML = "";
    hud = el(`<div class="hud"><header class="top"><button class="round" data-a="map" aria-label="Back to the castle map">${I.ui.map}</button><div class="name"><small>${f.name} · ${id[1]}</small><h2>${esc(R[0])}</h2><p>${esc(R[1])}</p></div><div class="right"><button class="round" data-a="left" aria-label="Turn the room left">${I.ui.turnl}</button><button class="round" data-a="right" aria-label="Turn the room right">${I.ui.turnr}</button><button class="round" data-a="set" aria-label="Settings">${I.ui.cog}</button></div></header>
      <ul class="crew"></ul><div class="goal"></div><div class="tip" hidden></div><div class="barks" aria-hidden="true"></div>
      <footer class="low"><div class="line" aria-label="Timeline"></div><div class="row"><div class="grp"><button class="tool" data-a="undo" aria-label="Undo (Z)">${I.ui.undo}<span>Undo</span></button><button class="tool" data-a="again" aria-label="Restart (R)">${I.ui.again}<span>Restart</span></button><button class="tool" data-a="hint" aria-label="Hint (H)">${I.ui.hint}<span>Hint</span></button></div><div class="hand"></div><div class="grp go"><button class="tool" data-a="run" aria-label="Auto-walk (F)">${I.ui.run}<span>Walk</span></button><button class="big" data-a="step" aria-label="Waddle one step (Space)">${I.ui.step}<span>Waddle</span></button></div></div></footer></div>`);
    g.append(hud); $(".crew", hud).innerHTML = L.clops.map((c, i) => `<li><button data-c="${i}" aria-label="${esc(names()[i])}, ${T.kinds[c.k].rule}"><img alt="" src="${U.pic(c.k, U.hatOf(c.k))}"><span>${esc(names()[i])}</span></button></li>`).join("");
    const G = $(".goal", hud); if (L.socks) G.innerHTML = `${I.ui.sock}<span>Bring the sock too</span>`; else if (L.par != null) G.innerHTML = `${I.ui.spare}<span>Finish with a spell to spare</span>`; else G.remove();
    hud.addEventListener("click", (e) => { const a = e.target.closest("[data-a]"), c = e.target.closest("[data-c]"), k = e.target.closest("[data-card]"), t = e.target.closest("[data-t]"); A.boot(); if (a) act(a.dataset.a); else if (c) info({ c: Number(c.dataset.c) }); else if (t) jump(Number(t.dataset.t)); else if (k && !k.dataset.dragged) choose(k.dataset.card); });
    $(".hand", hud).addEventListener("pointerdown", dragCard);
  }
  function act(a) {
    if (U.modal || U.talkKey) return;
    ({ step: () => { running = false; step(); }, run: toggleRun, undo, redo, again: restart, hint, set: U.settings, map: () => { epoch++; running = false; U.map(id); }, left: () => { A.play("click"); S.rotate(-1); setTimeout(place, 420); }, right: () => { A.play("click"); S.rotate(1); setTimeout(place, 420); }, bag })[a]();
  }

  // ---------- drawing the state of things ----------
  function refresh() {
    if (!playing() || !hud) return; const s = cur(), save = U.save; danger = null; const see = save.set.see;
    if (!anim) { const alt = preview(), base = alt || s; const r = S.forecast(over ? null : base, see || 0); danger = !over ? nextDeath(s, 1) : null; if (alt && r) void r; }
    const H = $(".hand", hud), list = E.CARDS.filter((c) => s.hand[c] > 0), pk = Object.entries(save.pocket).filter(([, n]) => n > 0).length; let n = 0;
    H.innerHTML = list.map((c) => { const q = T.cards[c], on = sel && sel.card === c, res = E.resolve(s, c); return `<button class="card ${on ? "on" : ""} ${c === "echo" && !res ? "dim" : ""}" data-card="${c}" style="--c:${q.color};--i:${n}" aria-pressed="${!!on}" title="${esc(q.text)}"><b>${q.name}</b><span class="art">${c === "echo" && res ? I.card[res] : I.card[c]}</span>${s.hand[c] > 1 ? `<i class="n">x${s.hand[c]}</i>` : ""}<kbd>${++n}</kbd></button>`; }).join("") + (!list.length ? `<p class="none">${L.hand.length ? "No spells left. Just feet." : "No spells yet. Just feet."}</p>` : "") + (pk && !over ? `<button class="pouch" data-a="bag" aria-label="Pocket spells">${I.ui.bag}<span>Pocket</span></button>` : "");
    $$(".crew li", hud).forEach((li, i) => { const c = s.c[i]; li.className = ["", "home", "gone", "zz"][c.st] + (c.fz ? " cold" : "") + (c.fl ? " up" : ""); });
    $(".line", hud).innerHTML = hist.length > 1 ? hist.map((h, i) => `<button data-t="${i}" class="${i === at ? "now" : ""} ${i > at ? "later" : ""} ${h.m ? "cast" : ""}" ${h.m && h.m[0] ? `style="--c:${T.cards[h.m[0]].color}"` : ""} aria-label="Go to moment ${i}"></button>`).join("") : "";
    const b = $(".big", hud); b.classList.toggle("bad", danger != null && !over); $("span", b).textContent = danger != null && !over ? "Uh-oh" : "Waddle"; b.disabled = over; $('[data-a="undo"]', hud).disabled = !at; $('[data-a="again"]', hud).disabled = !at; const rn = $('[data-a="run"]', hud); rn.disabled = over; rn.innerHTML = running ? `${I.ui.stop}<span>Stop</span>` : `${I.ui.run}<span>Walk</span>`; rn.classList.toggle("on", running);
    aimMarks(); if (!anim) coach();
  }
  function nextDeath(s, n) { for (let i = 0; i < n; i++) { s = E.step(lv, s); if (E.lost(s)) return i; } return null; }
  function place() { if (tipNow) tip(tipNow.text, tipNow.o); }

  // ---------- moving through time ----------
  function push(s, m) { hist.length = at + 1; hist.push({ s, m }); at++; }
  const pace = () => (running ? 0.25 : 0.33) * U.save.set.pace;
  async function step() {
    if (!playing() || over || U.modal || U.talkKey) return; if (anim) { queue = step; return; } drop(); const b = cur(), ev = [], n = E.step(lv, b, ev); push(n, null); await show(b, n, ev, pace(), false);
  }
  async function show(b, n, ev, dur, casting) {
    const mine = epoch; anim = true; hintLv = 0; closeTip(); S.forecast(null); refresh(); await S.play(b, n, ev, dur, { cue, cast: casting }); if (mine !== epoch) return; anim = false; settle(ev);
  }
  function settle(ev) {
    const s = cur(); if (E.lost(s)) { running = false; queue = null; return failed(ev); } if (E.won(s)) { running = false; queue = null; over = true; refresh(); const mine = epoch; setTimeout(() => { if (mine === epoch && over) won(); }, 750); return; }
    if (ev.some((e) => e.e === "page")) { running = false; const c = ev.find((e) => e.e === "page").card, mine = epoch; if (!U.save.seen["c" + c]) { U.learn(c).then(() => { U.save.seen["c" + c] = 1; U.keep(); if (mine === epoch) refresh(); }); } else tip(`A loose page! It says **${T.cards[c].name}**, and now so do you.`, { ok: 1 }); }
    const h = E.hash(lv, s), dup = hist.slice(0, at).some((q) => E.hash(lv, q.s) === h); if (dup && !looped && at > 5) { looped = true; running = false; tip(pickOne(T.barks.loop) + " Try a spell, or **undo** a bit.", { ok: 1 }); } else if (dup && running) running = false;
    if (running) { if (U.save.set.safe && nextDeath(s, 1) != null) { running = false; A.play("whoa"); refresh(); tip(pickOne(T.barks.whoa), { ok: 1 }); return; } refresh(); step(); return; }
    refresh(); if (queue) { const q = queue; queue = null; q(); }
  }
  function toggleRun() { if (over) return; if (running) { running = false; refresh(); return; } if (nextDeath(cur(), 1) != null && U.save.set.safe) { A.play("whoa"); tip(pickOne(T.barks.whoa) + " Press **Waddle** if you really want to see.", { ok: 1 }); return; } running = true; if (!anim) step(); else refresh(); }
  function jump(i) { if (i === at || i < 0 || i >= hist.length) return; epoch++; anim = running = over = false; queue = null; hintLv = 0; at = i; drop(true); closeTip(); $$(".oops", hud).forEach((q) => q.remove()); S.sync(cur()); A.play("undo"); refresh(); }
  const undo = () => jump(at - 1), redo = () => jump(at + 1), restart = () => { if (at) { tries++; looped = false; jump(0); } };

  // ---------- casting ----------
  const aimOf = () => sel && AIM[E.resolve(cur(), sel.card)];
  function choose(c) {
    if (over || U.modal || U.talkKey) return; if (anim) { queue = () => choose(c); return; } running = false; if (sel && sel.card === c) { A.play("drop"); drop(); return; } if (!(cur().hand[c] > 0)) return; if (!E.resolve(cur(), c)) { nope("noecho"); return; }
    sel = { card: c, a: {}, step: 0 }; hover = null; S.clearDir(); A.play("pickup"); refresh(); const q = T.cards[E.resolve(cur(), c)], k = aimOf(); if (!(T.coach[id] && !U.save.done[id])) tip(`**${T.cards[c].name}.** ${q.text}`, { quiet: 1 }); U.say(`${T.cards[c].name}. Choose ${k[0] === "clop" ? "a Clop" : "a tile"}.`);
  }
  function drop(silent) { if (!sel) return; sel = null; hover = null; S.clearDir(); S.targets(null); S.hoverAt(null); if (tipNow && tipNow.o.quiet) closeTip(); if (!silent && !anim) refresh(); }
  function nope(r) { A.play("nope"); if (NO[r]) tip(NO[r], { ok: 1, brief: 1 }); }
  // turn whatever is under the pointer into an answer for the current question
  function answer(r) {
    const want = aimOf()[sel.step], s = cur(); if (want === "dir") return r.dir != null ? { d: r.dir } : null;
    if (want === "clop") { let c = r.c; if (c == null && r.p != null) { c = s.c.findIndex((q) => q.p === r.p && (q.st === ST.ACTIVE || q.st === ST.ASLEEP)); if (c < 0) c = null; } return c == null ? null : sel.step ? { c2: c } : { c }; }
    if (want === "tile") { const p = r.p != null ? r.p : r.c != null ? s.c[r.c].p : r.b != null ? s.b[r.b].p : null; return p == null ? null : sel.step ? { q: p } : { p }; }
    if (r.c != null) return { c: r.c }; if (r.b != null) return { b: r.b }; return r.p != null ? { p: r.p } : null;
  }
  const full = (a) => Object.assign({ d: 0 }, sel.a, a), why = (a) => { const q = E.illegal(lv, cur(), sel.card, full(a)); return q === "second" ? "" : q; };
  function options() { const s = cur(), want = aimOf()[sel.step], out = []; if (want === "dir") return out; if (want !== "tile") s.c.forEach((c, i) => { const a = sel.step ? { c2: i } : { c: i }; if (!why(a) && !(sel.step && sel.a.c === i)) out.push({ c: i }); }); if (want === "cold") s.b.forEach((b, i) => out.push({ b: i })); if (want === "tile" || want === "cold") for (let p = 0; p < lv.n; p++) if (!why(sel.step ? { q: p } : { p })) out.push({ p }); return out; }
  function aimMarks() { if (!sel || anim) { S.targets(null); return; } const o = options(); S.targets(o, T.cards[E.resolve(cur(), sel.card)].color); }
  function preview() { if (!sel || !hover) return null; const a = Object.assign({}, sel.a, hover), k = aimOf(); if (sel.step < k.length - 1) return null; if (E.illegal(lv, cur(), sel.card, a)) return null; return E.cast(lv, cur(), sel.card, a); }
  function give(ans) { // one answer to "where?"
    const bad = why(ans); if (bad) { nope(bad); return false; } Object.assign(sel.a, ans); sel.step++; hover = null; const k = aimOf();
    if (sel.step >= k.length) { fire(sel.card, sel.a); return true; } A.play("pickup"); if (k[sel.step] === "dir") { const p = sel.a.p != null ? sel.a.p : cur().c[sel.a.c].p; S.askDir(p); if (!(T.coach[id] && !U.save.done[id])) tip(sel.card === "nudge" || E.resolve(cur(), sel.card) === "nudge" ? "Which way should it go?" + (lv.kinds[sel.a.c] === "nope" ? " (It'll do the opposite.)" : "") : "Which way should the sign point?", { quiet: 1 }); } else tip(k[0] === "clop" ? "...and who with?" : "...and where does the other one go?", { quiet: 1 }); refresh(); return true;
  }
  function fire(card, a) {
    const b = cur(), ev = [], what = E.resolve(b, card), n = E.cast(lv, b, card, a, ev); if (!n) { nope(E.illegal(lv, b, card, a)); return; }
    sel = null; hover = null; S.clearDir(); S.targets(null); S.hoverAt(null); S.forecast(null); closeTip(); push(n, [card, a]); anim = true; const mine = epoch, col = T.cards[what].color; refresh(); let gone = false;
    S.zap(S.worldOf(a), col, () => { if (mine !== epoch || gone) return; gone = true; A.play("cast", what); if (what === "float" || what === "toast") someone(what === "float" ? "float" : "", a.c); show(b, n, ev, 0.4, true); });
  }

  // ---------- pointer ----------
  const cv = $("#stage"); let down = null, card = null;
  const over3d = (e) => S.pick(e.clientX, e.clientY, aimOf() && aimOf()[sel.step] === "tile" ? "tile" : null);
  function look(r) { // hovering
    if (!sel) return; const a = r && answer(r), key = JSON.stringify(a), was = JSON.stringify(hover); if (key === was) return; hover = a && !why(a) ? a : null; const p = hover && (hover.p != null ? hover.p : hover.q != null ? hover.q : hover.c != null ? cur().c[hover.c].p : hover.c2 != null ? cur().c[hover.c2].p : hover.b != null ? cur().b[hover.b].p : null); S.hoverAt(p != null ? { p } : null, T.cards[E.resolve(cur(), sel.card)].color); if (!anim && !over) S.forecast(preview() || cur(), U.save.set.see);
  }
  // two fingers: zoom
  const fingers = new Map(); let pinch = 0; const apart = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  cv.addEventListener("pointerdown", (e) => { if (e.pointerType !== "touch") return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) { pinch = apart(); if (down) { if (down.spin) S.snap(); down = null; } } }, true);
  cv.addEventListener("pointermove", (e) => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2 && playing()) { const d = apart(); if (pinch > 0 && d > 0) S.zoomBy(d / pinch); pinch = d; } }, true);
  ["pointerup", "pointercancel"].forEach((n) => cv.addEventListener(n, (e) => { fingers.delete(e.pointerId); }, true));
  cv.addEventListener("pointerdown", (e) => { if (fingers.size > 1) return; A.boot(); if (!playing() || U.modal || U.talkKey) return; cv.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, id: e.pointerId, r: over3d(e), aim: false, spin: 0 };
    if (sel && !anim && down.r.dir == null && e.button === 0) { const k = aimOf(); if (k[1] === "dir") { sel.step = 0; const a = answer(down.r); S.clearDir(); if (a && !why(a)) { sel.a = {}; give(a); down.aim = true; } else if (sel.a.p != null || sel.a.c != null) { sel.a = {}; refresh(); } } } });
  cv.addEventListener("pointermove", (e) => {
    if (!playing()) return; if (down && down.id !== e.pointerId) return;
    if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y; if (down.aim) { if (Math.hypot(dx, dy) > 22) { const p = sel && (sel.a.p != null ? sel.a.p : cur().c[sel.a.c].p), d = sel ? S.pickDir(p, e.clientX, e.clientY) : -1; look(d >= 0 ? { dir: d } : null); down.dir = d; } return; } if (Math.hypot(dx, dy) > 12 || down.spin) { S.spin(-(dx - down.spin) * 0.008); down.spin = dx || 0.01; closeBarks(); } return; }
    if (e.pointerType === "mouse") { const r = over3d(e); look(r); cv.style.cursor = r.dir != null || (sel ? hover : r.c != null || r.b != null) ? "pointer" : "default"; }
  });
  cv.addEventListener("pointerup", (e) => {
    if (!down || down.id !== e.pointerId) return; const D = down; down = null; if (!playing() || U.modal) return; if (D.spin) { S.snap(); setTimeout(place, 420); return; } if (anim || over) return;
    if (D.aim) { if (sel && D.dir != null && D.dir >= 0) give({ d: D.dir }); return; } const r = over3d(e);
    if (!sel) { if (r.c != null || r.b != null || r.p != null) info(r); else closeTip(); return; } const a = answer(r); if (!a) { if (r.p == null && r.c == null) drop(); else nope(aimOf()[sel.step] === "clop" ? "needclop" : "needtile"); return; } give(a);
  });
  cv.addEventListener("pointercancel", () => { if (down && down.spin) S.snap(); down = null; });
  cv.addEventListener("wheel", (e) => { if (!playing()) return; e.preventDefault(); S.zoomBy(e.deltaY < 0 ? 1.08 : 0.93); }, { passive: false }); cv.addEventListener("contextmenu", (e) => { e.preventDefault(); drop(); });
  function dragCard(e) { // pull a card straight onto the floor
    const b = e.target.closest("[data-card]"); if (!b || anim || over) return; const k = b.dataset.card, x0 = e.clientX, y0 = e.clientY; delete b.dataset.dragged; let ghost = null;
    const mv = (v) => { if (!ghost && Math.hypot(v.clientX - x0, v.clientY - y0) > 14) { if (!sel || sel.card !== k) choose(k); if (!sel) { off(); return; } ghost = el(`<div class="ghostcard" style="--c:${T.cards[k].color}">${I.card[k]}</div>`); document.body.append(ghost); card = true; } if (ghost) { v.preventDefault(); ghost.style.transform = `translate(${v.clientX}px,${v.clientY}px)`; look(S.pick(v.clientX, v.clientY, aimOf()[0] === "tile" ? "tile" : null)); } };
    const up = (v) => { off(); if (!ghost) return; ghost.remove(); card = null; const live = $(`[data-card="${k}"]`, hud); if (live) { live.dataset.dragged = 1; setTimeout(() => { delete live.dataset.dragged; }, 50); } if (!sel || v.type === "pointercancel") return; const r = S.pick(v.clientX, v.clientY, aimOf()[0] === "tile" ? "tile" : null), a = document.elementFromPoint(v.clientX, v.clientY) === cv && answer(r); if (a) give(a); else drop(); }, off = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); };
    addEventListener("pointermove", mv, { passive: false }); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  }

  // ---------- keys ----------
  addEventListener("keydown", (e) => {
    A.boot(); if (e.ctrlKey && e.key.toLowerCase() === "z") { e.preventDefault(); if (playing()) undo(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; if (U.talkKey) { if (U.talkKey(e)) e.preventDefault(); return; }
    if (U.modal) { if (e.key === "Escape" && !U.modal.locked) U.modal.close(); return; } if (!playing()) { if (e.key === "Escape" && document.body.classList.contains("at-map")) U.title(); return; } const k = e.key.toLowerCase(), onBtn = document.activeElement && document.activeElement.closest && document.activeElement.closest("button");
    if (e.key === "Enter" && onBtn) return; const n = Number(e.key); if (n >= 1) { const c = E.CARDS.filter((q) => cur().hand[q] > 0)[n - 1]; if (c) choose(c); return; }
    if (k.startsWith("arrow")) { e.preventDefault(); if (sel && !anim) aimKey(k.slice(5)); return; } const f = { " ": () => act("step"), z: undo, u: undo, backspace: undo, y: redo, r: () => act("again"), f: () => { if (!e.repeat) act("run"); }, h: () => act("hint"), q: () => act("left"), e: () => act("right"), escape: () => { if (sel) drop(); else if (tipNow) closeTip(); else act("map"); }, enter: () => { if (sel && hover) give(hover); else act("step"); } }[k]; if (f) { e.preventDefault(); if (onBtn) onBtn.blur(); f(); }
  });
  function aimKey(w) {
    const want = { up: [1, 1], right: [1, -1], down: [-1, -1], left: [-1, 1] }[w]; let best = 0, bv = -9; for (let d = 0; d < 4; d++) { const [x, y] = S.screenDir(d), v = x * want[0] + y * want[1]; if (v > bv) { bv = v; best = d; } }
    if (aimOf()[sel.step] === "dir") { give({ d: best }); return; } const o = options(); if (!o.length) return; const pos = (q) => (q.p != null ? q.p : q.c != null ? cur().c[q.c].p : cur().b[q.b].p), h = hover && o.find((q) => (q.c != null && (q.c === hover.c || q.c === hover.c2)) || (q.p != null && (q.p === hover.p || q.p === hover.q)) || (q.b != null && q.b === hover.b)); let t = o[0]; if (h) { const p = pos(h), x = p % lv.W, y = p / lv.W | 0; let bs = 1e9; o.forEach((q) => { if (q === h) return; const z = pos(q), dx = z % lv.W - x, dy = (z / lv.W | 0) - y, along = dx * E.DX[best] + dy * E.DY[best], side = Math.abs(dx * E.DY[best]) + Math.abs(dy * E.DX[best]); if (along > 0 && along + side * 2.5 < bs) { bs = along + side * 2.5; t = q; } }); if (bs === 1e9) t = h; } look(t);
  }

  // ---------- speech ----------
  function tip(text, o = {}) {
    if (!hud) return; const t = $(".tip", hud); tipNow = { text, o }; t.hidden = false; t.className = "tip" + (o.point ? " pointed" : ""); t.innerHTML = `<p>${rich(text)}</p>`; if (o.acts) { const r = el(`<div class="acts"></div>`); r.append(...o.acts); t.append(r); } $$(".beg", hud).forEach((q) => q.classList.remove("beg")); clearTimeout(tip.t); if (o.brief) tip.t = setTimeout(closeTip, 3200);
    const q = { step: ".big", card: ".hand .card", undo: '[data-a="undo"]' }[o.point], z = q && $(q, hud); t.style.left = t.style.top = ""; t.style.setProperty("--a", "50%"); if (z) { z.classList.add("beg"); const r = z.getBoundingClientRect(), w = t.offsetWidth, x = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)); t.style.left = x + "px"; t.style.bottom = innerHeight - r.top + 16 + "px"; t.style.setProperty("--a", r.left + r.width / 2 - x + "px"); } else if (innerHeight > innerWidth) t.style.bottom = innerHeight - $(".low", hud).getBoundingClientRect().top + 8 + "px"; else { t.style.bottom = "auto"; t.style.top = `calc(${innerWidth < 1100 ? 70 : 16}px + var(--safe-t))`; } U.say(text.replace(/\*\*/g, ""));
  }
  function closeTip() { tipNow = null; clearTimeout(tip.t); if (!hud) return; $(".tip", hud).hidden = true; $$(".beg", hud).forEach((q) => q.classList.remove("beg")); }
  function coach() {
    const c = T.coach[id]; if (!c || U.save.done[id] || over || (tipNow && !tipNow.o.coach) || sel && sel.step) return; const s = cur(), k = c.find((q) => s.t >= q.t[0] && s.t <= q.t[1] && (q.used == null || q.used === s.used)); if (k) { if (sel && k.point === "card") tip(aimOf()[0] === "clop" ? "Now tap the Clop, then an arrow." : aimOf()[1] === "dir" ? "Tap a tile, then tap an arrow." : "Now tap a glowing tile.", { coach: 1 }); else tip(k.text, { coach: 1, point: k.point }); } else if (tipNow && tipNow.o.coach) closeTip();
  }
  const bubbles = []; function closeBarks() { bubbles.splice(0).forEach((b) => b.n.remove()); }
  function bark(i, text, force) { if (!text || !hud || !L.clops[i] || (!force && performance.now() - barkAt < 2400)) return; barkAt = performance.now(); closeBarks(); const n = el(`<div class="bark"><b>${esc(names()[i])}</b>${esc(text)}</div>`); $(".barks", hud).append(n); bubbles.push({ n, i, until: performance.now() + 1700 + text.length * 22 }); }
  function someone(key, i) { const b = T.barks[key], k = i != null && lv.kinds[i]; if (!b || !k) return; const list = b[k] || b["*"]; if (list) bark(i, pickOne(list)); }
  S.onFrame(() => { for (let q = bubbles.length - 1; q >= 0; q--) { const b = bubbles[q]; if (performance.now() > b.until || !playing()) { b.n.remove(); bubbles.splice(q, 1); continue; } const p = S.screenOf({ c: b.i }), w = b.n.offsetWidth / 2 + 8; b.n.style.transform = `translate(${Math.max(w, Math.min(innerWidth - w, p.x))}px,${Math.max(110, p.y - 12)}px) translate(-50%,-100%)`; } });
  function cue(k, e) { const kind = e.i != null ? lv.kinds[e.i] : null; A.play(k, kind); if (k === "bonk" ? Math.random() < 0.3 : k === "turn" ? kind === "nope" || Math.random() < 0.3 : ["wake", "sock", "page", "hup"].includes(k) || (k === "saved" && Math.random() < 0.5)) someone(k, e.i); }

  const TILE = { [E.T.WALL]: ["Not Floor", "Clops turn at these. Architecture is mostly this."], [E.T.WATER]: ["Water", "Wet all the way down. Clops go in it sideways. Eeps know better."], [E.T.ICE]: ["Ice", "Whoever steps on it keeps sliding until something stops them."], [E.T.STAIR]: ["Stairs", "Up at one end, down at the other. Clops can hop down any height, but only climb by stairs."], [E.T.GOAL]: ["The Way Up", "Get everybody here. In any order. In one piece."], [E.T.CRACK]: ["Cracked floor", "Holds one crossing. Dumplings go straight through."], [E.T.PLATE]: ["Pressure plate", "The gate is open for as long as somebody's standing on this."], [E.T.GATE]: ["Gate", "A wall that can be talked round. Find its plate or lever."], [E.T.LEVER]: ["Lever", "Step on it once and the gate stays open for good."], [E.T.HEAVY]: ["Heavy plate", "Only a Dumpling can press this. Everybody's the right size for something."], [E.T.BELT]: ["Moving floor", "Carries whoever's on it one tile at the end of every turn."], [E.T.VENT]: ["Oven vent", "Burps fire every third turn. Watch it, count it, don't stand on it."] };
  function info(r) {
    if (sel) return; if (r.c != null) { const k = lv.kinds[r.c], q = T.kinds[k], c = cur().c[r.c]; A.play("talk", "button"); tip(`**${names()[r.c]}**, a ${U.KIND[k].replace(/s$/, "")}. ${q.rule} ${c.st === ST.ASLEEP ? "Currently asleep." : c.fz ? `Waiting, ${c.fz} more.` : c.fl ? `Floating, ${c.fl} more.` : "Likes " + pickOne(q.likes, r.c + at) + "."}`, { ok: 1 }); return; }
    if (r.b != null) { tip("**Broom.** Sweeps to and fro, one tile a turn, and tidies away any Clop it meets. Obeys signposts. Can be frozen.", { ok: 1 }); return; } const s = cur(), k = s.k[r.p]; if (s.pt[r.p] >= 0) tip("**Door.** In here, out there.", { ok: 1 }); else if (s.sg[r.p] >= 0) tip("**Signpost.** Turns everyone who steps on it. Nopes go the other way.", { ok: 1 }); else if (TILE[k]) tip(`**${TILE[k][0]}.** ${TILE[k][1]}`, { ok: 1 }); else closeTip();
  }

  // ---------- pocket ----------
  function bag() {
    const own = Object.entries(U.save.pocket).filter(([, n]) => n > 0), s = sheet("parcel", `<h2>Pockets</h2><p class="lead">Slip one into your hand for this room. It's only spent if you win with it, and it hides the bonus seal.</p><div class="three"></div>`);
    $(".three", s.el).append(...own.map(([c, n]) => { const inUse = hist.slice(0, at + 1).filter((h) => h.pk === c).length, b = el(`<button ${n - inUse < 1 ? "disabled" : ""}>${U.cardFace(c)}<small>${n - inUse} left</small></button>`); b.onclick = () => { s.close(); const q = E.clone(cur()); q.hand = Object.assign({}, q.hand, { [c]: (q.hand[c] || 0) + 1 }); push(q, ["" , {}]); hist[at].m = [c]; hist[at].pk = c; A.play("gift"); refresh(); }; return b; }));
  }

  // ---------- hints: a small, honest solver under a hat ----------
  function words(card, a) {
    const s = cur(), w = E.resolve(s, card), nm = (i) => names()[i], dirs = a.d != null ? { near: ["up and right", "down and right", "down and left", "up and left"] } : null; let where = ""; if (a.c != null) where = ` on **${nm(a.c)}**`; if (a.c2 != null) where = `: **${nm(a.c)}** and **${nm(a.c2)}**`; if (a.b != null) where = " on the **broom**"; if (a.p != null) where = " on the glowing tile"; if (a.q != null) where = " on the two glowing tiles"; void w; let d = ""; if (dirs) { const [x, y] = S.screenDir(a.d); d = `, pointing **${y > 0 ? "up" : "down"} and ${x > 0 ? "right" : "left"}**`; } return `**${T.cards[card].name}**${where}${d}`;
  }
  function hint() {
    if (over || anim || U.modal) return; running = false; drop(); const s = cur(), key = E.hash(lv, s); if (hintKey !== key) { hintLv = 0; hintKey = key; } tip("Button is thinking. You can hear it.", {}); const mine = epoch;
    setTimeout(() => {
      if (mine !== epoch) return; const plan = findPlan(s); if (!plan) return lostCause(); const i = plan.findIndex((m) => m); const ok = btn("Thanks", "", closeTip);
      if (i < 0) { tip("Blorp! *(They'll all make it from here. Just keep waddling.)*".replace(/\*/g, ""), { acts: [btn("Off we go", "gold", () => { closeTip(); toggleRun(); })] }); return; } const [c, a] = plan[i], more = btn("A bit more", "gold", () => { hintLv++; hint(); });
      const when = i === 0 ? "right now" : `after **${i}** more waddle${i > 1 ? "s" : ""}`; A.play("talk", "button");
      if (hintLv === 0) tip(`Still possible from here. The next thing that matters is **${T.cards[c].name}**.`, { acts: [ok, more] }); else if (hintLv === 1) tip(`**${T.cards[c].name}**, ${when}.`, { acts: [ok, more] });
      else { const m = []; if (a.p != null) m.push({ p: a.p }); if (a.q != null) m.push({ p: a.q }); if (a.c != null) m.push({ c: a.c }); if (a.c2 != null) m.push({ c: a.c2 }); if (a.b != null) m.push({ b: a.b }); tip(`${words(c, a)}, ${when}.`, { acts: [ok, btn("Show me", "gold", () => { closeTip(); follow(plan.slice(0, i + 1)); })] }); S.targets(m, "#8ff0c0"); }
    }, 60);
  }
  const plans = new Map(); // state -> remaining plan
  function stored() { const p = []; L.sol.forEach((q) => { if (typeof q === "number") for (let i = 0; i < q; i++) p.push(null); else p.push(q); }); return p; }
  function findPlan(s, ms = 1400) {
    const key = id + E.hash(lv, s); if (plans.has(key)) return plans.get(key); let z = E.start(lv); const p = stored(); for (let i = 0; i <= p.length; i++) { const k = id + E.hash(lv, z); if (!plans.has(k)) plans.set(k, p.slice(i)); if (i < p.length) z = p[i] ? E.cast(lv, z, p[i][0], p[i][1]) : E.step(lv, z); } if (plans.has(key)) return plans.get(key);
    const r = V.solve(L, { lv, from: s, first: true, cap: 60000, ms, maxT: 45 }), out = r.best ? (r.sock || r.best).path : null; if (out || !r.capped) plans.set(key, out); return out;
  }
  async function follow(list) { const mine = epoch; for (const m of list) { if (mine !== epoch || over) return; if (m) fire(m[0], m[1]); else step(); await new Promise((r) => { const w = () => (mine !== epoch || !anim ? r() : setTimeout(w, 30)); setTimeout(w, 40); }); } }
  function lostCause() {
    let i = at - 1; const t0 = performance.now(); while (i > 0 && !findPlan(hist[i].s, 350)) { i--; if (performance.now() - t0 > 2600) { i = 0; break; } } i = Math.max(0, i); A.play("whoa"); tip("Button shakes its whole self. **You can't get there from here.** That's fine, you can get there from " + (i ? "a bit earlier." : "the beginning."), { acts: [btn("Let me look", "", closeTip), btn(i ? `Rewind ${at - i}` : "Back to the start", "gold", () => { jump(i); })] });
  }

  // ---------- endings, small ----------
  function failed(ev) {
    over = true; refresh(); const e = ev.find((q) => q.e === "lost") || { why: "void", i: 0 }; $$(".oops", hud).forEach((q) => q.remove()); const o = el(`<div class="oops" role="status"><h3>${esc(names()[e.i])} had an adventure</h3><p>${esc(pickOne(T.barks.lost[e.why] || T.barks.lost.void))}</p><div class="acts"></div></div>`);
    $(".acts", o).append(btn("Undo", "gold", undo, "undo"), btn("Restart", "", restart, "again")); hud.append(o); U.say(o.textContent);
  }
  function won() {
    const s = cur(), save = U.save, R = T.rooms[id], pk = hist.slice(0, at + 1).filter((h) => h.pk).map((h) => h.pk), sock = !!L.socks && s.socks === (1 << L.socks.length) - 1 && !pk.length, spare = L.par != null && s.used <= L.par && !pk.length, got = sock || spare, old = save.done[id], h0 = U.hatsOpen(), first = !old; pk.forEach((c) => { save.pocket[c]--; });
    const was = T.floors.map((f) => U.floorOpen(f.key)); save.done[id] = { bonus: (old && old.bonus) || got ? 1 : 0, t: old && old.t ? Math.min(old.t, s.t) : s.t }; U.keep(); A.play("win"); const h1 = U.hatsOpen(), lists = U.level(id), nx = nextRoom(), final = id === "h8";
    const bonus = L.socks || L.par != null ? `<li class="${got ? "got" : ""}">${L.socks ? I.ui.sock : I.ui.spare}<span>${got ? (L.socks ? "And the sock" : "With a spell to spare") : L.socks ? "The sock's still down there" : "Every spell used"}</span></li>` : "";
    const o = sheet("won", `<p class="kick">${esc(R[0])}</p><h2>${lists.clops.length === 1 ? "Home!" : "Everybody home!"}</h2><ul class="seals"><li class="got">${I.ui.home}<span>${lists.clops.length} Clop${lists.clops.length > 1 ? "s" : ""}, ${s.t} waddles</span></li>${bonus}</ul>${final ? "" : `<div class="note"><img alt="" src="${U.pic(R[2])}"><p>${esc(R[3])}<br><b>— ${U.WHO[R[2]]}</b></p></div>`}${h1 > h0 ? `<p class="newhat"><img alt="" src="${U.pic("bloop", U.HATS[h1 - 1])}"><span><b>New hat: ${T.hatNames[U.HATS[h1 - 1]]}</b>Try it on in the Hat Box, on the castle map.</span></p>` : ""}<div class="acts"></div>`, { locked: true, veil: "soft" });
    const go = async (where) => { o.close(); const mine = ++epoch; await wrap(first, was); if (mine !== epoch) return; if (where === "next" && nx) open(nx); else if (where === "again") open(id); else U.map(id); };
    $(".acts", o.el).append(btn("Castle", "", () => go("map"), "map"), btn("Again", "", () => { o.close(); jump(0); }, "again"), btn(final && first ? "..." : nx ? "Onward" : "Castle", "gold", () => go(nx && !(final && first) ? "next" : "map"))); $(".gold", o.el).focus({ preventScroll: true });
  }
  function nextRoom() { const all = window.ClopsLevels, i = all.findIndex((l) => l.id === id); for (let q = i + 1; q < all.length; q++) if (!U.save.done[all[q].id] && U.roomOpen(all[q].id)) return all[q].id; const e = all.find((l) => !U.save.done[l.id] && U.roomOpen(l.id)); return e ? e.id : null; }
  async function wrap(first, was) { // story that a victory sets off
    const f = U.floorOf(id), save = U.save; if (id === "h8" && first) { await U.talk(f.outro, { dark: 1 }); await U.supper(); save.seen.outh = 1; U.keep(); return; }
    if (f.key !== "h" && !save.seen["out" + f.key] && U.count(f.key) >= U.OPEN) { save.seen["out" + f.key] = 1; U.keep(); await U.talk(f.outro); if (!save.parcels[f.key]) await U.parcel(f.key); } void was;
  }

  window.ClopsGame = { open, refresh() { if (playing() && !anim) refresh(); }, get state() { return { id, at, s: hist[at] && cur(), over, anim, sel, L }; }, act, choose, fire: (c, a) => fire(c, a) };
  S.init(cv); U.apply(); (document.fonts ? Promise.race([Promise.all(["400 20px 'Londrina Solid'", "900 20px 'Londrina Solid'", "400 20px Alegreya", "italic 400 20px Alegreya", "700 20px Alegreya", "400 20px 'Patrick Hand'"].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {}) : Promise.resolve()).then(() => U.title());
})();
