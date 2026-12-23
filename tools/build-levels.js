/* Turns hand-made rooms + curated forge picks into js/levels.js.
 * Every room is re-proved here: solvable, minimal, tidied, with a stored walkthrough for the hint system. */
const fs = require("fs"), path = require("path");
const E = require("../js/engine.js"), { solve, show } = require("./solver.js"), F = require("./forge.js"), hand = require("./handmade.js"), recipes = require("./recipes.js");
const picksFile = path.join(__dirname, "picks.json"), picks = fs.existsSync(picksFile) ? JSON.parse(fs.readFileSync(picksFile, "utf8")) : {};
const FLOORS = "abcdefgh".split("");

const setCell = (L, x, y, ch) => Object.assign({}, L, { map: L.map.map((r, j) => (j === y ? r.slice(0, x) + ch + r.slice(x + 1) : r)) });
function tidy(L) { // remove machinery and stray islands the solution never needs, without opening shortcuts
  const base = solve(L, { cap: 60000 }), n = base.best.used; let t = F.replay(L, base.best.path).touched; const W = L.map[0].length;
  const same = (M) => { if (!F.sane(M)) return false; const r = solve(M, { cap: 60000 }); return r.best && !r.capped && r.best.used === n && r.finals <= base.finals && r.best.t >= base.best.t - 1; };
  L.map.forEach((row, y) => [...row].forEach((ch, x) => {
    const id = y * W + x; if (" .G".includes(ch) || (t.has(id) && !"ab12O".includes(ch))) return;
    if (t.has(id)) return; for (const r of [".", " "]) { const M = setCell(L, x, y, r); if (same(M)) { L = M; break; } }
  }));
  // calm the ground down: any height the puzzle does not need goes back to the common level
  const HW = L.map[0].length, cnt = {}; L.high = (L.high || L.map.map(() => "0".repeat(HW))).map((r) => r.padEnd(HW, "0"));
  L.map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== " " && ch !== "#") cnt[L.high[y][x]] = (cnt[L.high[y][x]] || 0) + 1; }));
  const order = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]), setH = (M, x, y, h) => Object.assign({}, M, { high: M.high.map((r, j) => (j === y ? r.slice(0, x) + h + r.slice(x + 1) : r)) });
  L.map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === " ") return; for (const h of order) { if (L.high[y][x] === h) break; const M = setH(L, x, y, h); if (same(M)) { L = M; break; } } }));
  L.map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === " ") L = setH(L, x, y, "0"); }));
  if (order.length) { const used = new Set(); L.map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== " ") used.add(L.high[y][x]); })); if (used.size === 1 && !used.has("0")) { const M = Object.assign({}, L, { high: L.map.map(() => "0".repeat(HW)) }); if (same(M)) L = M; } }
  // islands: any connected group without clop, goal or solution footprint
  const lv = E.compile(L), seen = new Set(); for (let p = 0; p < lv.n; p++) { if (!lv.k[p] || seen.has(p)) continue; const g = [], todo = [p]; while (todo.length) { const q = todo.pop(); if (q < 0 || seen.has(q) || !lv.k[q]) continue; seen.add(q); g.push(q); for (let d = 0; d < 4; d++) todo.push(E.next(lv, q, d)); } if (g.some((q) => t.has(q) || lv.k[q] === E.T.GOAL)) continue; let M = L; g.forEach((q) => { M = setCell(M, q % W, q / W | 0, " "); }); if (same(M)) L = M; }
  return F.trim(L);
}
function bonus(L) { // a sock somewhere the obvious plan does not go, or: finish with a card to spare
  delete L.socks; const base = solve(L, { cap: 60000 }), lv = E.compile(L), t = F.replay(L, base.best.path).touched; let best = null;
  for (let p = 0; p < lv.n; p++) {
    if (![1, 4, 7, 12].includes(lv.k[p]) || L.clops.some((q) => q.y * lv.W + q.x === p) || (L.pages || []).some((q) => q[1] * lv.W + q[0] === p) || t.has(p)) continue;
    const M = Object.assign({}, L, { socks: [[p % lv.W, p / lv.W | 0]] }), r = solve(M, { cap: 40000 }); if (r.capped || !r.sock) continue;
    const v = r.sock.t - base.best.t + r.sock.used * 2; if (!best || v > best.v) best = { v, socks: M.socks };
  }
  return best;
}
// The cellars are damp: gaps between floors fill up with water. (To a Clop a gap and a puddle are the same mistake.)
function flood(L) {
  const at = (x, y) => (L.map[y] && L.map[y][x] || " "), wet = []; L.map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === " " && [[1, 0], [0, 1], [-1, 0], [0, -1]].filter(([a, b]) => at(x + a, y + b) !== " ").length >= 2) wet.push([x, y]); }));
  wet.forEach(([x, y]) => { L = setCell(L, x, y, "~"); }); return L;
}
const EXTRA = { a: ["nudge", "sign"], b: ["nudge", "rise", "sign"], c: ["nudge", "sign", "toast"], d: ["nudge", "sign", "rise"], e: ["nudge", "sign", "frost"], f: ["nudge", "hup", "sign"], g: ["nudge", "sink", "sign"], h: ["nudge", "sign", "float"] };
// Home only needs the original spells. One extra spell makes room for a second, harder question:
// a sock that takes every spell in the hand, or failing that, a seal for not needing the extra one.
function errand(L, id, par) {
  const R = F.rng([...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7)), lv = E.compile(L), t = F.replay(L, solve(L, { first: true, cap: 80000 }).best.path).touched, spots = []; let best = null, plain = null;
  for (let p = 0; p < lv.n; p++) if ([1, 4, 12].includes(lv.k[p]) && !t.has(p) && !L.clops.some((q) => q.y * lv.W + q.x === p) && !(L.pages || []).some((q) => q[1] * lv.W + q[0] === p)) spots.push(p);
  spots.sort(() => R() - 0.5);
  for (const card of new Set(EXTRA[id[0]])) {
    const hand = L.hand.concat(card), M = Object.assign({}, L, { hand }), r = solve(M, { cap: 9000 }), cheap = Object.values(r.masks).filter((m) => m.used <= par).reduce((a, m) => a + m.n, 0);
    if (r.best && r.best.used < par) continue; if (!plain || cheap < plain.cheap) plain = { card, cheap };
    for (const p of spots.slice(0, 6)) {
      const q = solve(Object.assign({}, M, { socks: [[p % lv.W, p / lv.W | 0]] }), { first: true, cap: 45000 }); if (!q.sock || q.sock.used <= par || q.sock.t > 26) continue;
      const v = Math.log2(q.nodes) - Math.max(0, q.sock.t - 16) * 0.25 + (q.sock.path.filter((m) => m).length > par ? 1 : 0); if (!best || v > best.v) best = { v, card, sock: [p % lv.W, p / lv.W | 0] };
    }
  }
  return best || plain || { card: EXTRA[id[0]][0] };
}
const enc = (p) => { const o = []; let n = 0; p.forEach((m) => { if (!m) n++; else { if (n) o.push(n); n = 0; o.push([m[0], m[1]]); } }); if (n) o.push(n); return o; };

function build(id) {
  const made = !!hand[id]; let L;
  if (made) L = JSON.parse(JSON.stringify(hand[id])); else { const p = picks[id]; if (!p) return null; L = tidy(JSON.parse(JSON.stringify(p))); }
  const W = Math.max(...L.map.map((r) => r.length)); L.map = L.map.map((r) => r.padEnd(W, " ")); L.high = (L.high || L.map.map(() => "")).map((r) => r.padEnd(W, "0"));
  if (id[0] === "b" && !made) L = flood(L);
  if (L.high.every((r) => /^0*$/.test(r))) delete L.high; delete L.addWall;
  let tight = solve(L, { cap: 80000 }), par = tight.best.used, kind = "";
  if (L.hand.length || (L.pages || []).length) {
    if (!made) {
      const b = bonus(L); if (b) { L.socks = b.socks; kind = "sock"; }
      else { const e = errand(L, id, par); L.hand = L.hand.concat(e.card); if (e.sock) { L.socks = [e.sock]; kind = "errand +" + e.card; } else { L.par = par; kind = "thrift +" + e.card; } }
    }
  }
  const r = solve(L, { first: true, cap: 80000 }), S = (L.socks ? r.sock : null) || tight.best;
  const out = { id, seed: [...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 997, map: L.map, high: L.high, clops: L.clops, brooms: L.brooms, pages: L.pages, socks: L.socks, par: L.par, hand: L.hand.slice().sort((a, b) => E.CARDS.indexOf(a) - E.CARDS.indexOf(b)), sol: enc(S.path) };
  Object.keys(out).forEach((k) => out[k] === undefined && delete out[k]);
  const chk = F.replay(out, S.path); if (!chk.won) throw new Error(id + " stored solution fails");
  return { out, info: `${id} ${made ? "hand" : "forged"} ${L.clops.map((q) => q.k).join("/")} [${out.hand}] par ${par} turns ${tight.best.t} finals ${tight.finals} nodes ${tight.nodes} ${kind} :: ${show(out, S.path)}` };
}
module.exports = { build, tidy, enc, bonus };
if (require.main === module) {
  // node tools/build-levels.js            every room
  // node tools/build-levels.js b3,b4      just these, merged into the current js/levels.js
  // node tools/build-levels.js --one b3   (internal) one room as JSON
  const cp = require("child_process"), args = process.argv.slice(2), file = path.join(__dirname, "../js/levels.js");
  if (args[0] === "--one") process.stdout.write(JSON.stringify(build(args[1])));
  else {
    const all = []; FLOORS.forEach((f) => { for (let i = 1; i <= 8; i++) all.push(f + i); }); const ids = args[0] ? args[0].split(",") : all, res = {}; let live = 0, i = 0;
    const old = {}; if (args[0] && fs.existsSync(file)) require(file).forEach((l) => { old[l.id] = l; });
    const go = () => { while (live < 4 && i < ids.length) { const id = ids[i++]; live++; cp.execFile(process.execPath, [__filename, "--one", id], { maxBuffer: 1e7 }, (err, so, se) => { live--; if (err) console.log(id, "ERR", se.split("\n").find((l) => /Error/.test(l))); else { const r = JSON.parse(so); if (r) { res[id] = r; console.log(r.info); } else console.log(id, "missing"); } if (i >= ids.length && !live) done(); else go(); }); } };
    const done = () => {
      const list = all.map((q) => (res[q] ? res[q].out : old[q])).filter(Boolean), body = list.map((l) => "    " + JSON.stringify(l)).join(",\n");
      fs.writeFileSync(file, `/* GENERATED by tools/build-levels.js. Edit tools/handmade.js or tools/picks.json, then rebuild. */\n(function (root, data) {\n  if (typeof module === "object" && module.exports) module.exports = data; else root.ClopsLevels = data;\n})(typeof self !== "undefined" ? self : this, [\n${body}\n]);\n`);
      console.log("rooms:", list.length);
    }; go();
  }
}
