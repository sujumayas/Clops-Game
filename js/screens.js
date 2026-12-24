/* Everything that is not the room itself: save file, title, castle map, talking, hats, settings, supper. */
(function () {
  "use strict";
  const S = window.ClopsStage, T = window.ClopsStory, I = window.ClopsIcons, A = window.ClopsAudio, LV = window.ClopsLevels;
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])), rich = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>");
  const root = () => $("#screens"), say = (t) => { $("#live").textContent = t; };

  // ---------- save file ----------
  const KEY = "clops.v3", blank = () => ({ v: 3, done: {}, seen: {}, hats: {}, pocket: {}, parcels: {}, last: null, told: 0, set: { music: 0.55, sfx: 0.8, see: 8, pace: 1, calm: matchMedia("(prefers-reduced-motion: reduce)").matches, safe: true, open: false } });
  let save = blank(); try { const q = JSON.parse(localStorage.getItem(KEY)); if (q && q.v === 3) save = Object.assign(blank(), q, { set: Object.assign(blank().set, q.set) }); } catch (e) { /* a fresh start is also fine */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private window: play on */ } };
  const level = (id) => LV.find((l) => l.id === id), floorOf = (id) => T.floors.find((f) => f.key === id[0]), roomsOf = (k) => LV.filter((l) => l.id[0] === k);
  const count = (k) => roomsOf(k).filter((l) => save.done[l.id]).length, OPEN = 5;
  const floorOpen = (k) => { const i = T.floors.findIndex((f) => f.key === k); return save.set.open || i <= 0 || (count(T.floors[i - 1].key) >= OPEN && floorOpen(T.floors[i - 1].key)); };
  const roomOpen = (id) => save.set.open || !!save.done[id] || (floorOpen(id[0]) && Number(id[1]) <= count(id[0]) + 2);
  const seals = () => Object.values(save.done).filter((d) => d.bonus).length, clopsSaved = () => LV.filter((l) => save.done[l.id]).reduce((a, l) => a + l.clops.length, 0), clopsAll = LV.reduce((a, l) => a + l.clops.length, 0);
  const HATS = Object.keys(T.hatNames), hatsOpen = () => Math.min(HATS.length, Math.floor(seals() / 3)), hatOf = (k) => (save.hats[k] && HATS.indexOf(save.hats[k]) < hatsOpen() ? save.hats[k] : null);
  let nameAt = {}; { let n = 0; LV.forEach((l) => { nameAt[l.id] = l.clops.map((c) => (c.k === "button" ? "Button" : T.names[(n++ * 7) % T.names.length])); }); }

  // ---------- small shared bits ----------
  const pic = (who, hat) => { try { return S.portrait(who, hat); } catch (e) { return ""; } };
  const btn = (label, cls, fn, icon) => { const b = el(`<button class="btn ${cls || ""}">${icon ? I.ui[icon] : ""}<span>${label}</span></button>`); b.onclick = (e) => { A.boot(); A.play("click"); fn(e); }; return b; };
  let stack = [];
  function sheet(cls, html, opt = {}) { // a dismissible panel
    const back = document.activeElement, s = el(`<div class="veil ${opt.veil || ""}"><div class="sheet ${cls}" role="dialog" aria-modal="true" tabindex="-1">${opt.locked ? "" : `<button class="x" aria-label="Close">${I.ui.close}</button>`}${html}</div></div>`); root().append(s); const box = $(".sheet", s);
    const me = { el: box, close() { if (!s.isConnected) return; s.classList.add("bye"); setTimeout(() => s.remove(), 180); stack = stack.filter((q) => q !== me); if (back && back.isConnected) back.focus({ preventScroll: true }); if (opt.onclose) opt.onclose(); }, locked: opt.locked };
    if (!opt.locked) { $(".x", s).onclick = () => { A.play("click"); me.close(); }; s.addEventListener("pointerdown", (e) => { if (e.target === s) me.close(); }); } stack.push(me); box.focus({ preventScroll: true }); return me;
  }
  addEventListener("keydown", (e) => { if (e.key === "Tab" && stack.length) { const f = $$("button,input,select,a[href]", stack[stack.length - 1].el).filter((b) => !b.disabled && b.offsetParent); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i < 0 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); } } });

  // A host may pin its own badge over the bottom corner (Netlify's free plan does). Stand on top of it, don't hide it.
  function makeRoom() { const f = document.getElementById("nl-badge-frame"), r = f && f.getBoundingClientRect(), up = r && r.height ? Math.max(0, innerHeight - r.top - 10) : 0; const st = document.documentElement.style; if (up) st.setProperty("--safe-b", up + "px"); else st.removeProperty("--safe-b"); }
  new MutationObserver(() => { makeRoom(); setTimeout(makeRoom, 600); }).observe(document.body, { childList: true }); addEventListener("resize", () => setTimeout(makeRoom, 60)); addEventListener("load", makeRoom);

  // ---------- talking ----------
  const WHO = { pim: "Pim", button: "Button", magister: "The Magister", brunhilda: "Brunhilda Boulderbottom", olga: "Old Olga", pat: "Little Pat", ingrid: "Ingrid (Counting)" };
  let talkKey = null;
  function talk(lines, opt = {}) {
    return new Promise((done) => {
      const d = el(`<div class="talk ${opt.dark ? "dark" : ""}" role="dialog" aria-label="Story"><button class="skip">Skip</button><div class="line"><img alt=""><div class="words"><b class="who"></b><p class="say"></p><p class="foot"></p></div><i class="more"></i></div></div>`); root().append(d); let i = -1, typing = null, full = "", say0 = $(".say", d);
      const end = () => { clearInterval(typing); talkKey = null; d.classList.add("bye"); setTimeout(() => d.remove(), 200); done(); };
      const finish = () => { clearInterval(typing); typing = null; say0.innerHTML = rich(full); d.classList.add("ready"); };
      const next = () => {
        if (typing) return finish(); if (++i >= lines.length) return end(); const [who, text, foot] = lines[i], letter = /^(Dear|Day \d)/.test(text), line = $(".line", d), img = $("img", d); full = text;
        d.classList.remove("ready"); line.className = `line ${who ? "is-" + who : "narr"} ${letter ? "letter" : ""}`; img.src = who ? pic(who, who === "button" ? hatOf("button") : null) : ""; img.hidden = !who; $(".who", d).textContent = who ? WHO[who] : ""; const f = $(".foot", d); f.textContent = foot || ""; f.hidden = !foot; line.style.animation = "none"; void line.offsetWidth; line.style.animation = ""; say(text.replace(/\*/g, ""));
        if (save.set.calm) return finish(); let n = 0; const parts = [...text]; say0.innerHTML = `<span></span><span class="ghost">${rich(text)}</span>`; const vis = say0.firstChild; typing = setInterval(() => { n += 2; vis.textContent = parts.slice(0, n).join(""); say0.lastChild.textContent = parts.slice(n).join(""); if (n % 6 === 0 && /\w/.test(parts[n] || "")) A.play("talk", who); if (n >= parts.length) finish(); }, 26);
      };
      d.onclick = (e) => { A.boot(); if (e.target.closest(".skip")) { end(); return; } next(); }; talkKey = (e) => { if (e.key === "Escape") { end(); return true; } if ([" ", "Enter", "ArrowRight"].includes(e.key)) { if (!e.repeat) next(); return true; } return true; }; next();
    });
  }

  // ---------- a new promise, a new friend ----------
  function cardFace(k, cls = "") { const c = T.cards[k]; return `<div class="card ${cls}" style="--c:${c.color}"><b>${c.name}</b><div class="art">${I.card[k]}</div></div>`; }
  function learn(k) {
    return new Promise((done) => { const c = T.cards[k]; A.play("gift"); const s = sheet("learn", `<p class="kick">Pim says it out loud, to somebody who is looking:</p><h2 class="vow">“${esc(c.promise)}”</h2>${cardFace(k, "big")}<p class="lead"><b>New spell: ${c.name}.</b> ${esc(c.text)}</p>`, { onclose: done }); s.el.style.setProperty("--c", c.color); s.el.append(btn("I promise", "gold", s.close)); $(".gold", s.el).focus({ preventScroll: true }); });
  }
  const KIND = { bloop: "Bloops", eep: "Eeps", dumpling: "Dumplings", nope: "Nopes", zuzu: "Zuzus", zip: "Zips", button: "Button" };
  function meet(k) {
    return new Promise((done) => { const q = T.kinds[k]; const s = sheet("meet", `<img class="mug" alt="" src="${pic(k, hatOf(k))}"><div><p class="kick">You have met</p><h2>${KIND[k]}</h2><p class="lead">${esc(q.rule)}</p><p>${esc(q.more)}</p><p class="likes"><b>Likes:</b> ${esc(q.likes.join(", "))}.</p></div>`, { onclose: done }); $(".sheet > div", s.el.parentNode).append(btn("Pleased to meet you", "gold", s.close)); $(".gold", s.el).focus({ preventScroll: true }); });
  }
  async function prelude(id) { // whatever has to be said before a room can start
    const f = floorOf(id), L = level(id);
    if (!save.seen["in" + f.key]) { await talk(f.intro); save.seen["in" + f.key] = 1; keep(); }
    for (const k of new Set(L.clops.map((c) => c.k))) if (!save.seen["k" + k]) { if (k !== "button") await meet(k); save.seen["k" + k] = 1; keep(); }
    for (const k of new Set(L.hand.concat((L.pages || []).map((p) => p[2])))) if (!save.seen["c" + k]) { await learn(k); save.seen["c" + k] = 1; keep(); }
  }

  // ---------- parcels ----------
  function parcel(k) {
    return new Promise((done) => {
      const i = T.floors.findIndex((f) => f.key === k), from = ["brunhilda", "olga", "pat", "ingrid"][i % 4], known = Object.keys(T.cards).filter((c) => c !== "echo" && save.seen["c" + c]); let r = i * 31 + 7; const pick = []; while (pick.length < 3 && pick.length < known.length) { r = (r * 73 + 41) % 997; const c = known[r % known.length]; if (!pick.includes(c)) pick.push(c); } if (!pick.length) return done();
      const how = ["It came through the window, tied to a boulder.", "It came by pigeon. The pigeon needed a lie down.", "It came by tree. The whole tree.", "It came by post, correctly stamped, in triplicate."][i % 4];
      A.play("gift"); const s = sheet("parcel", `<p class="kick">A parcel from ${WHO[from]}</p><h2>Pick one for your pocket</h2><p class="lead">${how} Pocket spells go in any room, whenever you're stuck. They're spent only if you win with them.</p><div class="three"></div>`, { locked: true }); $(".three", s.el).append(...pick.map((c) => { const b = el(`<button aria-label="${T.cards[c].name}">${cardFace(c)}<small>${esc(T.cards[c].text)}</small></button>`); b.onclick = () => { A.play("cast", c); save.pocket[c] = (save.pocket[c] || 0) + 1; save.parcels[k] = c; keep(); s.close(); done(); }; return b; })); $(".three button", s.el).focus({ preventScroll: true });
    });
  }

  // ---------- title ----------
  const attract = { id: "title", seed: 12, map: ["......", ".#~~#.", ".~G ~.", ".#~~#.", "......"], high: ["000000", "000000", "000000", "000000", "000000"], clops: [{ k: "bloop", x: 0, y: 0, d: 0 }, { k: "dumpling", x: 4, y: 0, d: 0 }, { k: "eep", x: 5, y: 3, d: 1 }, { k: "zip", x: 0, y: 2, d: 3 }], signs: [[0, 0, 0], [5, 0, 1], [5, 4, 2], [0, 4, 3]], hand: [] };
  let titleOn = 0;
  function title() {
    clear(); const mine = ++titleOn; $("#game").innerHTML = ""; document.body.className = "at-title"; S.setHidden(false); A.music("title"); const E = window.ClopsEngine, begun = Object.keys(save.done).length > 0;
    const Lx = JSON.parse(JSON.stringify(attract)); const lv = E.compile(Lx); let st = E.start(lv); S.load(Lx, st, "tower", { hats: (k) => hatOf(k) || ({ dumpling: "pot", nope: null }[k] || null) }); S.forecast(null); const wide = innerWidth > innerHeight; S.shift(wide ? 0.225 : 0, wide ? -0.02 : -0.17); S.setZoom(wide ? 0.92 : 0.95);
    const d = el(`<div class="title"><div class="stackd">${I.logo}<p class="tag">Small. Round. One eye each. <b>All going home.</b></p><nav></nav><p class="tiny">${begun ? `${clopsSaved()} of ${clopsAll} Clops home` : "Undo is free. Nobody is ever really hurt. The mums are watching."}</p></div></div>`); root().append(d);
    const go = () => { titleOn++; if (begun) map(); else window.ClopsGame.open(LV[0].id); }; $("nav", d).append(btn(begun ? "Keep climbing" : "Pick up the mop", "gold huge", go), ...(begun ? [btn("Hats", "", wardrobe, "hat")] : []), btn("Settings", "", settings, "cog")); $(".gold", d).focus({ preventScroll: true });
    (async () => { await new Promise((r) => setTimeout(r, 1300)); while (titleOn === mine && document.body.classList.contains("at-title")) { const ev = [], n = E.step(lv, st, ev); if (E.lost(n)) { st = E.start(lv); S.sync(st); } else { await S.play(st, n, ev, 0.46, {}); st = n; } await new Promise((r) => setTimeout(r, 30)); } })();
  }
  function clear() { stack.slice().forEach((q) => q.close()); root().innerHTML = ""; }

  // ---------- the castle ----------
  function map(focus) {
    titleOn++; clear(); $("#game").innerHTML = ""; document.body.className = "at-map"; S.setHidden(true); S.shift(0, 0); A.music("title");
    const now = focus || save.last || LV[0].id, next = LV.find((l) => !save.done[l.id] && roomOpen(l.id));
    const m = el(`<div class="map"><header class="bar"><button class="round" data-a="title" aria-label="Title screen">${I.ui.back}</button><h2>Castle Overmuch</h2><p class="tally"><span title="Clops home">${I.ui.home}<b>${clopsSaved()}</b>/${clopsAll}</span><span title="Bonus seals">${I.ui.sock}<b>${seals()}</b></span></p><button class="round" data-a="hats" aria-label="Hats">${I.ui.hat}</button><button class="round" data-a="set" aria-label="Settings">${I.ui.cog}</button></header><div class="scroll"><div class="world"><div class="sky">${I.eagle}${I.eagle}${I.eagle}<i class="cloud c1"></i><i class="cloud c2"></i><i class="cloud c3"></i></div><div class="castle"><div class="spire"><i class="flag"></i></div></div><div class="earth"><p>Below here there is only more down.</p></div></div></div></div>`); root().append(m);
    const castle = $(".castle", m);
    T.floors.slice().reverse().forEach((f) => {
      const open = floorOpen(f.key), i = T.floors.indexOf(f), rooms = roomsOf(f.key), n = count(f.key), prev = T.floors[i - 1];
      const s = el(`<section class="floor f-${f.key} ${open ? "" : "shut"}" data-f="${f.key}"><svg class="deco" viewBox="0 0 1000 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${I.deco[f.key]}</svg><div class="plate"><h3>${f.name}</h3><p>${open ? f.sub : `Opens when ${OPEN} rooms below are done (${count(prev.key)} so far)`}</p></div><div class="doors"></div></section>`);
      rooms.forEach((l, j) => {
        const ok = roomOpen(l.id), d = save.done[l.id], R = T.rooms[l.id] || ["?"], star = next && next.id === l.id; const b = el(`<button class="door ${d ? "done" : ""} ${ok ? "" : "locked"} ${star ? "next" : ""}" data-id="${l.id}" ${ok ? "" : "disabled"} aria-label="${esc(ok ? R[0] : "Locked room")}${d ? ", done" : ""}"><span class="arch">${ok ? (d ? `<img alt="" loading="lazy">` : `<b>${j + 1}</b>`) : I.ui.lock}</span><span class="nm">${ok ? esc(R[0]) : "…"}</span>${d && d.bonus ? `<i class="seal">${l.socks ? I.ui.sock : I.ui.spare}</i>` : ""}</button>`);
        if (d) { const k = l.clops[(j * 3) % l.clops.length].k; $("img", b).src = pic(k, hatOf(k)); } b.onclick = () => { A.boot(); A.play("pickup"); window.ClopsGame.open(l.id); }; $(".doors", s).append(b);
      }); if (n === 8) s.classList.add("full"); castle.append(s);
    });
    m.addEventListener("click", (e) => { const a = e.target.closest("[data-a]"); if (!a) return; A.boot(); A.play("click"); ({ title, hats: wardrobe, set: settings })[a.dataset.a](); });
    const t = $(`[data-id="${(next && !focus ? next : { id: now }).id}"]`, m) || $(".door", m), sc = $(".scroll", m), fl = t.closest(".floor"); sc.scrollTop = fl.offsetTop + castle.offsetTop - sc.clientHeight / 2 + fl.offsetHeight / 2; t.focus({ preventScroll: true });
  }

  // ---------- hats ----------
  function wardrobe() {
    let kind = "bloop"; const need = 3 - (seals() % 3), s = sheet("ward", `<h2>The Hat Box</h2><p class="lead">The mums knit one hat for every three bonus seals. ${hatsOpen() >= HATS.length ? "You have them all. Olga is very tired." : `${need} more for the next one.`}</p><div class="who"></div><div class="hats"></div>`);
    const draw = () => { $(".who", s.el).innerHTML = Object.keys(KIND).map((k) => `<button data-k="${k}" class="${k === kind ? "on" : ""}" aria-pressed="${k === kind}"><img alt="" src="${pic(k, hatOf(k))}"><span>${KIND[k]}</span></button>`).join(""); $(".hats", s.el).innerHTML = [`<button data-h="" class="${hatOf(kind) ? "" : "on"}"><img alt="" src="${pic(kind)}"><span>Bare head</span></button>`].concat(HATS.map((h, i) => (i < hatsOpen() ? `<button data-h="${h}" class="${hatOf(kind) === h ? "on" : ""}"><img alt="" src="${pic(kind, h)}"><span>${T.hatNames[h]}</span></button>` : `<button disabled><b class="q">?</b><span>${(i + 1) * 3} seals</span></button>`))).join(""); };
    s.el.addEventListener("click", (e) => { const k = e.target.closest("[data-k]"), h = e.target.closest("[data-h]"); if (k) { kind = k.dataset.k; A.play("click"); draw(); } if (h) { save.hats[kind] = h.dataset.h || null; keep(); A.play("saved", kind); draw(); } }); draw();
  }

  // ---------- settings ----------
  function settings() {
    const q = save.set, seg = (k, list) => `<div class="seg" data-k="${k}">${list.map(([v, l]) => `<button data-v="${v}" class="${String(q[k]) === String(v) ? "on" : ""}" aria-pressed="${String(q[k]) === String(v)}">${l}</button>`).join("")}</div>`, sw = (k, l, sub) => `<label class="sw"><input type="checkbox" data-c="${k}" ${q[k] ? "checked" : ""}><i></i><span>${l}<small>${sub}</small></span></label>`;
    const s = sheet("set", `<h2>Settings</h2><label class="row"><span>Music</span><input type="range" min="0" max="1" step="0.05" value="${q.music}" data-r="music"></label><label class="row"><span>Sounds</span><input type="range" min="0" max="1" step="0.05" value="${q.sfx}" data-r="sfx"></label><div class="row"><span>See the future</span>${seg("see", [[0, "No"], [4, "4 turns"], [8, "8 turns"], [16, "16 turns"]])}</div><div class="row"><span>Walking pace</span>${seg("pace", [[1.5, "Stroll"], [1, "Waddle"], [0.55, "Scamper"]])}</div>${sw("safe", "Button watches out", "Auto-walk stops just before anybody has an adventure.")}${sw("calm", "Calmer motion", "No camera shake, fewer sparkles, instant text.")}${sw("open", "Open every door", "All 64 rooms, any order. No judgement. The castle doesn't keep score.")}<details><summary>Keys</summary><p class="keys"><kbd>Space</kbd> waddle <kbd>F</kbd> auto-walk <kbd>Z</kbd> undo <kbd>Y</kbd> redo <kbd>R</kbd> restart <kbd>1–9</kbd> pick a spell <kbd>Arrows</kbd> aim it <kbd>Esc</kbd> put it back <kbd>Q</kbd><kbd>E</kbd> turn the room <kbd>H</kbd> hint</p></details><p class="tiny"></p>`);
    s.el.addEventListener("input", (e) => { const r = e.target.dataset.r, c = e.target.dataset.c; if (r) q[r] = Number(e.target.value); if (c) q[c] = e.target.checked; apply(); if (r === "sfx") A.play("click"); }); s.el.addEventListener("click", (e) => { const b = e.target.closest(".seg button"); if (!b) return; q[b.parentNode.dataset.k] = Number(b.dataset.v); $$("button", b.parentNode).forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); A.play("click"); apply(); });
    let sure = 0; const rs = btn("Start all over again", "plain", () => { if (!sure++) { $("span", rs).textContent = "Really? Every Clop back to the dungeon?"; return; } const set = save.set; save = blank(); save.set = set; keep(); location.reload(); }); $(".tiny", s.el).append(rs);
    if (document.body.classList.contains("at-map")) { const was = q.open; const o = s.close; s.close = () => { o(); if (q.open !== was) map(); }; $(".x", s.el).onclick = s.close; }
  }
  function apply() { A.set({ music: save.set.music, sfx: save.set.sfx }); S.setCalm(save.set.calm); document.documentElement.classList.toggle("calm", !!save.set.calm); keep(); if (window.ClopsGame && window.ClopsGame.refresh) window.ClopsGame.refresh(); }

  // ---------- supper ----------
  function supper() {
    return new Promise((done) => {
      A.music("ramparts"); const seat = (w, cls = "", hat) => `<figure class="${cls}"><img alt="${esc(WHO[w] || KIND[w])}" src="${pic(w, hat === undefined ? hatOf(w) : hat)}"></figure>`;
      const d = el(`<div class="supper"><div class="lamps">${"<i></i>".repeat(7)}</div><h2>Home for supper</h2><div class="table"><div class="mums">${["brunhilda", "olga", "pat", "ingrid"].map((w) => seat(w, "", null)).join("")}</div><div class="kids">${seat("dumpling")}${seat("eep")}${seat("bloop")}${seat("pim", "tall", null)}${seat("button", "wee")}${seat("nope")}${seat("zuzu")}${seat("zip")}${seat("magister", "tall end", null)}</div><div class="cloth"><span>🥣</span><span>🍞</span><span>🥣</span><span>🥧</span><span>🥣</span><span>🍞</span><span>🥣</span></div></div><p class="lead">${clopsSaved()} Clops came up out of the dungeon. ${clopsSaved() >= clopsAll ? "All of them. Ingrid has checked. Twice." : `There are ${clopsAll - clopsSaved()} still finding their way up, if you've a moment.`}</p><p class="tiny">There was also soup.</p></div>`); d.append(btn("Wash up", "gold", () => { d.remove(); done(); })); root().append(d); $(".gold", d).focus({ preventScroll: true });
    });
  }

  window.ClopsUI = { $, $$, el, esc, rich, say, btn, sheet, talk, learn, meet, prelude, parcel, title, map, wardrobe, settings, supper, apply, clear, pic, cardFace, keep, level, floorOf, roomsOf, count, floorOpen, roomOpen, seals, hatOf, hatsOpen, HATS, KIND, WHO, OPEN, names: nameAt, get save() { return save; }, get modal() { return stack[stack.length - 1]; }, get talkKey() { return talkKey; } };
})();
