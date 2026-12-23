/* Level workshop. Generates rooms from a recipe, keeps those the solver says are good puzzles.
 * node tools/forge.js <recipe-id|all> [seconds] -> writes candidates JSON to $FORGE_OUT
 */
const fs = require("fs"), path = require("path");
const E = require("../js/engine.js"), { solve, show } = require("./solver.js");
const { T, ST } = E;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function sketch(R, c) {
  const int = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = (a) => a[Math.floor(R() * a.length)];
  const W = int(...c.w), H = int(...c.h), g = [], h = [];
  for (let y = 0; y < H; y++) { g.push(Array(W).fill(" ")); h.push(Array(W).fill(0)); }
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? " " : g[y][x]);
  const rooms = int(...(c.rooms || [2, 4]));
  for (let r = 0; r < rooms; r++) {
    const rw = int(1, Math.min(5, W)), rh = rw === 1 ? int(3, H) : int(1, Math.min(4, H)), x0 = int(0, W - rw), y0 = int(0, H - rh), hh = pick(c.heights || [0]);
    for (let y = y0; y < y0 + rh; y++) for (let x = x0; x < x0 + rw; x++) { g[y][x] = "."; h[y][x] = hh; }
  }
  if (c.solidRoom) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] === " " && R() < c.solidRoom) g[y][x] = ".";
  const blot = (ch, n) => { for (let i = 0; i < n; i++) { const rw = int(1, 3), rh = rw > 1 ? int(1, 2) : int(1, 3), x0 = int(0, W - rw), y0 = int(0, H - rh); for (let y = y0; y < y0 + rh; y++) for (let x = x0; x < x0 + rw; x++) { g[y][x] = ch; h[y][x] = 0; } } };
  if (c.water) blot("~", int(...c.water)); if (c.ice) blot("*", int(...c.ice));
  const floors = (f) => { const o = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] === "." && (!f || f(x, y))) o.push([x, y]); return o; };
  const put = (ch, n, f) => { for (let i = 0; i < n; i++) { const o = floors(f); if (!o.length) return; const [x, y] = pick(o); g[y][x] = ch; } };
  if (c.pillars) put("#", int(...c.pillars));
  if ((c.heights || []).length > 1 && c.stairs !== 0) {
    for (let i = 0; i < (c.stairs || 1); i++) {
      const o = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] === ".") for (let d = 0; d < 4; d++) {
        const ux = x + E.DX[d], uy = y + E.DY[d], bx = x - E.DX[d], by = y - E.DY[d];
        if (at(ux, uy) === "." && at(bx, by) === "." && h[uy][ux] === h[y][x] + 1 && h[by][bx] === h[y][x]) o.push([x, y, d]);
      }
      if (o.length) { const [x, y, d] = pick(o); g[y][x] = ">v<^"[d]; }
    }
  }
  if (c.crack) put("x", int(...c.crack));
  if (c.gate) { put("A", 1); put(pick(c.gate), 1); }
  if (c.gate2) { put("B", 1); put(pick(c.gate2), 1); }
  if (c.vents) put(pick(["p", "q", "s"]), int(...c.vents));
  if (c.belts) for (let i = int(...c.belts); i > 0; i--) { const d = int(0, 3), o = floors(); if (!o.length) break; let [x, y] = pick(o); for (let n = int(1, 3); n > 0 && at(x, y) === "."; n--) { g[y][x] = "rdlu"[d]; x += E.DX[d]; y += E.DY[d]; } }
  put("G", 1);
  const free = floors(), take = () => free.length ? free.splice(Math.floor(R() * free.length), 1)[0] : null;
  const clops = [];
  for (const k of pick(c.clops)) { const p = take(); if (!p) return null; clops.push({ k, x: p[0], y: p[1], d: int(0, 3) }); }
  // a sleeper needs somebody walking its way
  const z = clops.find((q) => q.k === "zuzu"), o = z && clops.find((q) => q !== z);
  if (z) for (let i = 0; i < 20; i++) { const d = int(0, 3), n = int(1, 3), x = z.x - E.DX[d] * n, y = z.y - E.DY[d] * n; if (at(x, y) === "." && !clops.some((q) => q !== o && q.x === x && q.y === y)) { o.x = x; o.y = y; o.d = d; break; } }
  const L = { map: g.map((r) => r.join("")), high: h.map((r) => r.join("")), clops, hand: pick(c.hands).slice() };
  if (c.brooms) { L.brooms = []; for (let i = int(...c.brooms); i > 0; i--) { const p = take(); if (!p) return null; L.brooms.push({ x: p[0], y: p[1], d: int(0, 3) }); } }
  if (c.pages) { const p = take(); if (!p) return null; L.pages = [[p[0], p[1], pick(c.pages)]]; }
  if (free.length < 4) return null;
  return L;
}

function replay(L, p, ev) {
  const lv = E.compile(L); let s = E.start(lv); const touched = new Set(), evs = ev || [];
  const mark = () => s.c.forEach((c) => { if (c.st === ST.ACTIVE || c.st === ST.ASLEEP) touched.add(c.p); }); mark();
  for (const m of p) { s = m ? E.cast(lv, s, m[0], m[1], evs) : E.step(lv, s, evs); if (!s) return { won: false, touched, evs }; mark(); if (E.lost(s)) return { won: false, touched, evs }; }
  evs.forEach((e) => { if (e.to != null) touched.add(e.to); if (e.from != null) touched.add(e.from); });
  return { won: E.won(s), touched, evs, s };
}

// is the balloon for the right person?
const lifts = (L, path, kind) => {
  const lv = E.compile(L); let s = E.start(lv), last = null; for (const m of path) { if (m) last = { m, left: s.c.filter((c) => c.st !== ST.SAVED).length }; s = m ? E.cast(lv, s, m[0], m[1]) : E.step(lv, s); }
  return !last || last.m[0] !== "float" || L.clops[last.m[1].c].k !== kind ? 0 : 1 / last.left; // 1 when it is the very last goodbye
};
// somebody has to actually walk through the gate
const usesGate = (L, r) => { return [...L.map.join("")].some((ch, p) => (ch === "A" || ch === "B") && r.touched.has(p)); };
const need = (c, L) => (c.min != null ? c.min : L.hand.length + (L.pages ? L.pages.length : 0));
// Would a plain clop make this room easier? Then the special one is earning its keep.
const cheaper = (M, n) => { const q = solve(M, { first: true, cap: 1500 }); return !!q.best && q.best.used < n; };
function judge(L, c, cap = 60000) {
  const quick = solve(L, { first: true, cap: 6000 });
  if (!quick.best || quick.best.used < need(c, L)) return null;
  if (quick.best.t < (c.t || [5, 30])[0] || quick.best.t > (c.t || [5, 30])[1]) return null;
  const r = replay(L, quick.best.path), kinds = (e) => r.evs.some((z) => z.e === e);
  for (const e of c.must || []) if (e === "gate" ? !usesGate(L, r) : !kinds(e)) return null;
  if (c.lift && lifts(L, quick.best.path, c.lift) < 0.24) return null;
  // personalities must matter: swap each special clop for a plain one and the plan should break
  let matter = 0, odd = 0;
  for (let i = 0; i < L.clops.length; i++) if (!["bloop", "zuzu"].includes(L.clops[i].k)) {
    odd++;
    const M = Object.assign({}, L, { clops: L.clops.map((q, j) => (j === i ? Object.assign({}, q, { k: "bloop" }) : q)) });
    if (!replay(M, quick.best.path).won || cheaper(M, need(c, L))) matter++;
  }
  if (odd && !matter) return null;
  const full = solve(L, { cap }); if (full.capped || full.finals > (c.finals || 6)) return null;
  const lv = E.compile(L); let detour = 0; const goal = [...lv.k].indexOf(T.GOAL);
  L.clops.forEach((q) => { const d = Math.abs(q.x - goal % lv.W) + Math.abs(q.y - (goal / lv.W | 0)); detour += d < 2 ? -2 : 0; });
  let s = E.start(lv), idle = 0; for (let i = 0; i < 14; i++) { s = E.step(lv, s); idle = s.c.filter((q) => q.st === ST.SAVED).length; }
  const tiles = [...lv.k].filter((k) => k !== T.VOID && k !== T.WALL).length;
  const score = Math.log2(full.nodes) * 1.2 - full.finals * 1.1 + (L.clops.length / Math.max(1, quick.best.used)) * 2 + quick.best.t * 0.12 + detour - idle * 2 + matter * 2.5 - (odd - matter) * 1.5
    + new Set(r.evs.map((e) => e.e)).size * 0.5 + (r.touched.size / tiles) * 5 - Math.max(0, tiles - 30) * 0.2;
  return { score, full, best: quick.best, r, tiles };
}

const setTile = (L, x, y, ch) => Object.assign({}, L, { map: L.map.map((r, j) => (j === y ? r.slice(0, x) + ch + r.slice(x + 1) : r)) });
function trim(L) { // crop empty margins
  let { map, high } = L; const used = [];
  map.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== " ") used.push([x, y]); }));
  const x0 = Math.min(...used.map((u) => u[0])), x1 = Math.max(...used.map((u) => u[0])), y0 = Math.min(...used.map((u) => u[1])), y1 = Math.max(...used.map((u) => u[1]));
  const cut = (rows) => rows.slice(y0, y1 + 1).map((r) => r.slice(x0, x1 + 1)), mv = (o) => Object.assign({}, o, { x: o.x - x0, y: o.y - y0 }), mt = (a) => [a[0] - x0, a[1] - y0, ...a.slice(2)];
  const M = Object.assign({}, L, { map: cut(map), high: cut(high), clops: L.clops.map(mv) });
  if (L.brooms) M.brooms = L.brooms.map(mv); if (L.pages) M.pages = L.pages.map(mt); if (L.socks) M.socks = L.socks.map(mt);
  return M;
}
// Elegance pass: drop anything the puzzle does not need, unless dropping it opens a shortcut.
function simplify(L, c, j, R) {
  const cells = []; L.map.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== " " && ch !== "G") cells.push([x, y, ch]); }));
  cells.sort(() => R() - 0.5);
  const busy = (x, y) => L.clops.some((q) => q.x === x && q.y === y) || (L.brooms || []).some((q) => q.x === x && q.y === y) || (L.pages || []).some((q) => q[0] === x && q[1] === y);
  for (const [x, y, ch] of cells) {
    const id = y * L.map[0].length + x; if (busy(x, y) || j.r.touched.has(id)) continue;
    if (".".includes(ch) && R() < 0.35) continue; // leave some room for wrong ideas
    const M = setTile(L, x, y, " "), k = judge(M, c);
    if (k && k.full.finals <= j.full.finals && k.score > j.score - 1.2) { L = M; j = Object.assign(k, { score: Math.max(k.score, j.score) }); }
  }
  return [L, j];
}
function addSock(L, c, j) { // hide the sock where the obvious plan does not go
  let best = null; const lv = E.compile(L);
  for (let p = 0; p < lv.n; p++) {
    if (![T.FLOOR, T.CRACK, T.ICE, T.BELT, T.VENT].includes(lv.k[p]) || L.clops.some((q) => q.y * lv.W + q.x === p) || (L.pages || []).some((q) => q[1] * lv.W + q[0] === p)) continue;
    const M = Object.assign({}, L, { socks: [[p % lv.W, p / lv.W | 0]] }), r = solve(M, { cap: 60000 });
    if (r.capped || !r.sock) continue;
    const homes = Object.values(r.masks).filter((m) => m.sock).reduce((a, m) => a + m.n, 0);
    const v = (j.r.touched.has(p) ? -6 : 0) + (r.sock.t - j.best.t) * 0.4 + (r.sock.used - j.best.used) * 3 - homes * 0.4;
    if (!best || v > best.v) best = { v, M, r };
  }
  return best;
}

// Cheap fitness used while climbing: how close is this room to being a real puzzle?
function rough(L, c) {
  const q = solve(L, { first: true, cap: 1800 }); if (!q.best) return null;
  const n = need(c, L), r = replay(L, q.best.path); let f = Math.min(q.best.used, n) * 4 + Math.min(q.best.t, 16) * 0.15 + Math.min(r.touched.size, 18) * 0.15, ok = q.best.used >= n, odd = 0, matter = 0;
  for (const e of c.must || []) if (e === "gate" ? usesGate(L, r) : r.evs.some((z) => z.e === e)) f += 3; else ok = false;
  L.clops.forEach((o, i) => { if (o.k === "bloop" || o.k === "zuzu") return; odd++; const M = Object.assign({}, L, { clops: L.clops.map((z, j) => (j === i ? Object.assign({}, z, { k: "bloop" }) : z)) }); if (!replay(M, q.best.path).won || (o.k === "dumpling" && cheaper(M, n))) { f += 2; matter++; } });
  if (odd && !matter) ok = false;
  if (c.lift) { const z = lifts(L, q.best.path, c.lift); f += z * 8; if (z < 0.3) ok = false; }
  const [lo, hi] = c.t || [5, 30]; if (q.best.t < lo || q.best.t > hi) ok = false;
  return { f, ok };
}
function mutate(L, R, c) {
  const W = L.map[0].length, H = L.map.length, int = (n) => Math.floor(R() * n), M = JSON.parse(JSON.stringify(L)), g = M.map.map((r) => [...r]), h = M.high.map((r) => [...r]);
  const taken = (x, y) => M.clops.some((q) => q.x === x && q.y === y) || (M.brooms || []).some((q) => q.x === x && q.y === y) || (M.pages || []).some((q) => q[0] === x && q[1] === y);
  for (let n = 1 + int(3); n > 0; n--) {
    const x = int(W), y = int(H), k = R();
    if (k < 0.5) { if (g[y][x] === "G" || "ABOab12".includes(g[y][x]) || taken(x, y)) continue; const pool = [".", ".", ".", " ", " ", "#", c.water ? "~" : ".", c.ice ? "*" : " ", c.crack ? "x" : ".", c.vents ? "pqs"[int(3)] : ".", c.belts ? "rdlu"[int(4)] : " ", c.stairs ? "><^v"[int(4)] : "."]; g[y][x] = pool[int(pool.length)]; }
    else if (k < 0.6) { if ((c.heights || []).length > 1) h[y][x] = String(c.heights[int(c.heights.length)]); }
    else if (k < 0.72) { const x2 = int(W), y2 = int(H); if (taken(x, y) || taken(x2, y2)) continue; [g[y][x], g[y2][x2]] = [g[y2][x2], g[y][x]]; }
    else if (k < 0.86) { const q = M.clops[int(M.clops.length)]; if (".x*".includes(g[y][x]) && !taken(x, y)) { q.x = x; q.y = y; } }
    else if (k < 0.96) M.clops[int(M.clops.length)].d = int(4);
    else if (M.brooms && M.brooms.length) { const q = M.brooms[int(M.brooms.length)]; if (g[y][x] === "." && !taken(x, y)) { q.x = x; q.y = y; } q.d = int(4); }
    else if (M.pages && g[y][x] === "." && !taken(x, y)) { M.pages[0][0] = x; M.pages[0][1] = y; }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (" ~*#".includes(g[y][x])) h[y][x] = "0"; // hazards & props sit at ground level
  M.map = g.map((r) => r.join("")); M.high = h.map((r) => r.join("")); return M;
}
// Stairs must make architectural sense: something to stand on at both ends.
function sane(L) {
  const lv = E.compile(L);
  for (let p = 0; p < lv.n; p++) if (lv.k[p] === T.STAIR) {
    const u = E.next(lv, p, lv.v[p]), b = E.next(lv, p, (lv.v[p] + 2) % 4), okk = (k) => k !== T.VOID && k !== T.WALL && k !== T.STAIR && k !== T.WATER;
    if (u < 0 || b < 0 || !okk(lv.k[u]) || !okk(lv.k[b]) || lv.h[u] !== lv.h[p] + 1 || lv.h[b] !== lv.h[p]) return false;
  }
  return true;
}

function run(id, c, seconds, seed) {
  const R = rng(seed), t0 = Date.now(), pool = []; let tried = 0, climbs = 0; const late = () => Date.now() - t0 > seconds * 1000;
  while (!late()) {
    let L = sketch(R, c), q = null; if (!L || !sane(L)) continue; tried++; q = rough(L, c); if (!q) continue; climbs++;
    for (let i = 0, dull = 0; i < 160 && dull < 50 && !q.ok && !late(); i++, dull++) { const M = mutate(L, R, c); if (!sane(M)) continue; const m = rough(M, c); if (m && (m.f > q.f || m.ok || (m.f > q.f - 0.3 && R() < 0.3))) { if (m.f > q.f) dull = 0; L = M; q = m; } }
    if (!q.ok) continue;
    let j = null; for (let i = 0; i < 110 && !late(); i++) { const M = i ? mutate(L, R, c) : L; if (!sane(M)) continue; const m = judge(M, c, 25000); if (m && (!j || m.score > j.score)) { L = M; j = m; } }
    if (j) pool.push([L, j]);
  }
  pool.sort((a, b) => b[1].score - a[1].score);
  const out = [];
  for (let [L, j] of pool.slice(0, 5)) {
    [L, j] = simplify(L, c, j, R); L = trim(L); if (!sane(L)) continue; j = judge(L, c) || j; let sock = null;
    if (c.sock !== false) { sock = addSock(L, c, j); if (sock) L = sock.M; }
    out.push({ score: j.score, L, sol: show(L, j.best.path), sockSol: sock && show(L, sock.r.sock.path), finals: j.full.finals, nodes: j.full.nodes, masks: Object.keys(j.full.masks) });
  }
  out.sort((a, b) => b.score - a.score); return { id, tried, climbs, found: pool.length, out };
}

module.exports = { sketch, judge, replay, simplify, addSock, trim, run, rng, sane };
if (require.main === module) {
  const recipes = require("./recipes.js"), dir = process.env.FORGE_OUT || "/tmp/forge", secs = Number(process.argv[3] || 60); fs.mkdirSync(dir, { recursive: true });
  const ids = process.argv[2] === "all" ? Object.keys(recipes) : process.argv[2].split(",");
  for (const id of ids) { if (process.env.HANDS) recipes[id].hands = [process.env.HANDS.split(",")]; const r = run(id, recipes[id], secs, Number(process.env.SEED || 1) * 7919 + [...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 7)); fs.writeFileSync(path.join(dir, id + ".json"), JSON.stringify(r)); console.log(id, "tried", r.tried, "climbs", r.climbs, "found", r.found, r.out[0] && r.out[0].score.toFixed(1)); }
}
