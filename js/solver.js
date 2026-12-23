/* Exhaustive solver. Explores every meaningful cast at every moment (lazily: a spell is only tried
 * when a creature is close enough for it to matter) and returns the cheapest solutions first.
 * Used by the level tools and tests in Node, and by the hint button in the browser.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./engine.js"));
  else root.ClopsSolver = factory(root.ClopsEngine);
})(typeof self !== "undefined" ? self : this, function (E) {
"use strict";
const { T, ST } = E;

function options(lv, s) {
  const out = [], seen = new Set();
  const act = []; s.c.forEach((c, i) => { if (c.st === ST.ACTIVE) act.push(i); });
  // a spell is only worth trying where a creature could notice it before its next step
  const special = lv.kinds.includes("zip") || s.b.length || s.k.some((k) => k === T.ICE || k === T.BELT || k === T.WATER) || s.pt.some((p) => p >= 0) || s.hand.hup || s.hand.doors;
  const near = (depth) => {
    const set = new Set();
    const add = (p, d) => { set.add(p); for (let r = 0; r < 4; r++) { let q = E.next(lv, p, r); if (q >= 0) set.add(q); if (depth > 1 && q >= 0 && r === d) { q = E.next(lv, q, r); if (q >= 0) set.add(q); } } };
    act.forEach((i) => add(s.c[i].p, s.c[i].d)); s.b.forEach((b) => add(b.p, b.d)); return set;
  };
  const push = (card, a) => { if (!E.illegal(lv, s, card, a)) out.push([card, a]); };
  for (const card of E.CARDS) {
    if (!(s.hand[card] > 0)) continue;
    const q = E.resolve(s, card); if (!q) continue;
    switch (q) {
      case "nudge": act.forEach((i) => { for (let d = 0; d < 4; d++) if (d !== s.c[i].d || lv.kinds[i] === "nope") push(card, { c: i, d }); }); break;
      case "sign": { const set = special ? near(2) : new Set([...act.map((i) => s.c[i].p), ...s.b.map((b) => b.p)]); set.forEach((p) => { for (let d = 0; d < 4; d++) if (s.sg[p] !== d) push(card, { p, d }); }); break; }
      case "rise": case "sink": near(2).forEach((p) => push(card, { p })); break;
      case "toast": {
        for (let p = 0; p < lv.n; p++) {
          if (E.illegal(lv, s, card, { p })) continue; const x = p % lv.W, y = p / lv.W | 0;
          const sig = act.map((i) => { const c = s.c[i], cx = c.p % lv.W, cy = c.p / lv.W | 0; return c.p === p ? "-" : cx === x ? (cy < y ? 1 : 3) : cy === y ? (cx < x ? 0 : 2) : "-"; }).join("");
          if (/^-*$/.test(sig) || seen.has(card + sig)) continue; seen.add(card + sig); push(card, { p });
        } break;
      }
      case "doors": { const A = new Set(); act.forEach((i) => { let q1 = E.next(lv, s.c[i].p, s.c[i].d); if (q1 >= 0) { A.add(q1); if (special) { q1 = E.next(lv, q1, s.c[i].d); if (q1 >= 0) A.add(q1); } } }); A.forEach((p) => { for (let z = 0; z < lv.n; z++) if (z !== p && !(A.has(z) && z < p)) push(card, { p, q: z }); }); break; }
      case "frost": act.forEach((i) => push(card, { c: i })); s.b.forEach((b, i) => push(card, { b: i })); { const pools = new Set(); near(2).forEach((p) => { if (s.k[p] !== T.WATER || pools.has(p)) return; const todo = [p]; while (todo.length) { const z = todo.pop(); if (s.k[z] !== T.WATER || pools.has(z)) continue; pools.add(z); for (let d = 0; d < 4; d++) { const m = E.next(lv, z, d); if (m >= 0) todo.push(m); } } push(card, { p }); }); } break;
      case "hup": case "float": act.forEach((i) => push(card, { c: i })); break;
      case "swap": s.c.forEach((c, i) => { for (let j = i + 1; j < s.c.length; j++) push(card, { c: i, c2: j }); }); break;
    }
  }
  return out;
}

const mask = (h0, s) => E.CARDS.filter((c) => (h0[c] || 0) - (s.hand[c] || 0) > 0).map((c) => c + (h0[c] - (s.hand[c] || 0))).join("+") || "none";

function solve(level, opt = {}) {
  const cap = opt.cap || 200000, lv = opt.lv || E.compile(level), s0 = opt.from || E.start(lv), t0 = s0.t, until = opt.ms ? Date.now() + opt.ms : 0, all = (1 << (level.socks || []).length) - 1;
  const total = {}; (level.hand || []).concat((level.pages || []).map((p) => p[2])).forEach((c) => { total[c] = (total[c] || 0) + 1; });
  const seen = new Set([E.hash(lv, s0)]), buckets = [[{ s: s0, up: null, m: null }]];
  let nodes = 0, late = false, best = null, sock = null, wins = 0, masks = {}, finals = new Set();
  const path = (n) => { const p = []; for (; n.up; n = n.up) p.push(n.m); return p.reverse(); };
  outer: for (let b = 0; b < buckets.length; b++) {
    const list = buckets[b]; if (!list) continue;
    for (let i = 0; i < list.length; i++) {
      const n = list[i]; if (++nodes > cap || (until && nodes % 64 === 0 && Date.now() > until)) { late = true; break outer; }
      const kids = [[null, E.step(lv, n.s)]];
      for (const m of options(lv, n.s)) kids.push([m, E.cast(lv, n.s, m[0], m[1])]);
      for (const [m, s] of kids) {
        if (!s || E.lost(s) || s.t - t0 > (opt.maxT || 60)) continue;
        const h = E.hash(lv, s); if (seen.has(h)) continue; seen.add(h);
        const node = { s, up: n, m };
        if (E.won(s)) {
          wins++; const mk = mask(total, s); masks[mk] = masks[mk] || { n: 0, used: s.used, t: s.t, sock: false }; masks[mk].n++;
          finals.add(h);
          if (!best) best = node; if (s.socks === all) { masks[mk].sock = true; if (!sock) sock = node; }
          if (opt.first && best && (sock || !all)) break outer; continue;
        }
        const cost = s.used * 200 + s.t; (buckets[cost] = buckets[cost] || []).push(node);
      }
    }
    buckets[b] = null;
  }
  return { nodes, capped: late, wins, masks, finals: finals.size, best: best && { path: path(best), used: best.s.used, t: best.s.t }, sock: sock && { path: path(sock), used: sock.s.used, t: sock.s.t } };
}

function show(level, path) {
  const lv = E.compile(level); let t = 0; const out = [], xy = (p) => `(${p % lv.W},${p / lv.W | 0})`;
  for (const m of path) if (!m) t++; else { const a = m[1]; out.push(`t${t} ${m[0]}${a.c != null ? " #" + a.c + lv.kinds[a.c] : ""}${a.c2 != null ? "<>#" + a.c2 : ""}${a.b != null ? " broom" + a.b : ""}${a.p != null ? xy(a.p) : ""}${a.q != null ? "->" + xy(a.q) : ""}${a.d != null ? "ESWN"[a.d] : ""}`); }
  return out.join(" | ") + ` | done t${t}`;
}

return { solve, show, options };
});
