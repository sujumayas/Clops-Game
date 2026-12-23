/* Clops engine: a pure, deterministic, turn-based simulation.
 * No DOM, no randomness, no clock. Runs in the browser, in the solver and in tests.
 *
 * Directions: 0 east(+x) 1 south(+y) 2 west 3 north. "Right turn" is +1.
 *
 * Glyphs:  ' ' void   '.' floor   '#' wall/prop   '~' water   '*' ice
 *          > v < ^ stairs (point uphill; height is the LOW side)
 *          G door home            x cracked floor
 *          a b plates (held)      A gate opened by a, B gate opened by b
 *          1 2 levers (stay on)   (also open A / B)
 *          O heavy plate for A (Dumplings only)
 *          r d l u conveyor belts (east south west north)
 *          p q s oven vents (cycle of 3, offset 0 1 2)
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ClopsEngine = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  const T = { VOID: 0, FLOOR: 1, WALL: 2, WATER: 3, ICE: 4, STAIR: 5, GOAL: 6, CRACK: 7, PLATE: 8, GATE: 9, LEVER: 10, HEAVY: 11, BELT: 12, VENT: 13, DOOR: 14 };
  const GLYPH = {
    " ": [T.VOID, 0], ".": [T.FLOOR, 0], "#": [T.WALL, 0], "~": [T.WATER, 0], "*": [T.ICE, 0],
    ">": [T.STAIR, 0], "v": [T.STAIR, 1], "<": [T.STAIR, 2], "^": [T.STAIR, 3], G: [T.GOAL, 0], x: [T.CRACK, 0],
    a: [T.PLATE, 0], b: [T.PLATE, 1], A: [T.GATE, 0], B: [T.GATE, 1], 1: [T.LEVER, 0], 2: [T.LEVER, 1], O: [T.HEAVY, 0],
    r: [T.BELT, 0], d: [T.BELT, 1], l: [T.BELT, 2], u: [T.BELT, 3], p: [T.VENT, 0], q: [T.VENT, 1], s: [T.VENT, 2],
  };
  const KINDS = ["bloop", "eep", "dumpling", "nope", "zuzu", "zip", "button"];
  const CARDS = ["nudge", "sign", "rise", "toast", "doors", "frost", "hup", "swap", "sink", "float", "echo"];
  const ST = { ACTIVE: 0, SAVED: 1, LOST: 2, ASLEEP: 3 };
  const FREEZE = 3, FLOAT = 3, MAXH = 4;

  function compile(level) {
    const H = level.map.length, W = Math.max(...level.map.map((r) => r.length));
    const n = W * H, k = new Uint8Array(n), v = new Uint8Array(n), h = new Int8Array(n);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const g = GLYPH[level.map[y][x] || " "];
      if (!g) throw new Error(`${level.id || level.name}: unknown glyph "${level.map[y][x]}"`);
      const i = y * W + x; k[i] = g[0]; v[i] = g[1];
      const c = level.high && level.high[y] ? level.high[y][x] : "0";
      h[i] = c && c !== " " ? Number(c) : 0;
    }
    const vents = k.some((q) => q === T.VENT);
    return { W, H, n, k, v, h, vents, sleepy: level.clops.some((c) => c.k === "zuzu"), kinds: level.clops.map((c) => c.k), level };
  }

  function start(lv) {
    const L = lv.level, hand = {};
    (L.hand || []).forEach((c) => { hand[c] = (hand[c] || 0) + 1; });
    const sg = new Int8Array(lv.n).fill(-1);
    (L.signs || []).forEach(([x, y, d]) => { sg[y * lv.W + x] = d; });
    return {
      t: 0, k: lv.k.slice(), h: lv.h.slice(), sg, pt: new Int16Array(lv.n).fill(-1),
      c: L.clops.map((c) => ({ p: c.y * lv.W + c.x, d: c.d, st: c.k === "zuzu" ? ST.ASLEEP : ST.ACTIVE, fz: 0, fl: 0, al: 0 })),
      b: (L.brooms || []).map((b) => ({ p: b.y * lv.W + b.x, d: b.d, fz: 0 })),
      bh: null, latch: 0, socks: 0, pages: 0, hand, last: null, used: 0,
    };
  }

  function clone(s) {
    return {
      t: s.t, k: s.k, h: s.h, sg: s.sg, pt: s.pt, bh: s.bh, // board arrays are copy-on-write, see own()
      c: s.c.map((c) => ({ p: c.p, d: c.d, st: c.st, fz: c.fz, fl: c.fl, al: c.al })), b: s.b.map((b) => ({ p: b.p, d: b.d, fz: b.fz })),
      latch: s.latch, socks: s.socks, pages: s.pages, hand: s.hand, last: s.last, used: s.used,
    };
  }
  const own = (s, f) => { s[f] = s[f].slice(); s.bh = null; };
  const setTile = (s, p, k) => { own(s, "k"); s.k[p] = k; };
  const setSign = (s, p, d) => { own(s, "sg"); s.sg[p] = d; };
  const setHigh = (s, p, h) => { own(s, "h"); s.h[p] = h; };
  const setHand = (s, card, n) => { s.hand = Object.assign({}, s.hand); s.hand[card] = n; };

  function hash(lv, s) {
    let o = lv.vents ? s.t % 3 + "|" : "";
    for (const c of s.c) o += c.st === 1 ? "S;" : c.p + "," + c.d + "," + c.st + "," + c.fz + "," + c.fl + (c.fl ? "," + c.al : "") + ";";
    for (const b of s.b) o += "b" + b.p + "," + b.d + "," + b.fz + ";";
    o += s.latch + "." + s.socks + "." + s.pages + "|";
    for (const q of CARDS) if (s.hand[q]) o += q[0] + q[1] + s.hand[q];
    if (s.hand.echo) o += "!" + s.last;
    o += "|";
    if (s.bh == null) {
      let q = "";
      for (let i = 0; i < lv.n; i++) if (s.k[i] !== lv.k[i] || s.h[i] !== lv.h[i] || s.sg[i] >= 0 || s.pt[i] >= 0) q += i + ":" + s.k[i] + s.h[i] + s.sg[i] + "p" + s.pt[i] + ",";
      s.bh = q;
    }
    return o + s.bh;
  }

  const next = (lv, p, d) => {
    const x = p % lv.W + DX[d], y = (p / lv.W | 0) + DY[d];
    return x < 0 || y < 0 || x >= lv.W || y >= lv.H ? -1 : y * lv.W + x;
  };

  function gatesOpen(lv, s) {
    let m = s.latch;
    s.c.forEach((c, i) => {
      if (c.st === ST.SAVED || c.st === ST.LOST || c.fl) return;
      if (s.k[c.p] === T.PLATE) m |= 1 << lv.v[c.p];
      if (s.k[c.p] === T.HEAVY && lv.kinds[i] === "dumpling") m |= 1 << lv.v[c.p];
    });
    return m;
  }
  const ventOn = (lv, p, t) => (t + lv.v[p]) % 3 === 0;

  // Standing level of a walker leaving tile p in direction d, or -1 when it cannot leave that way.
  function leaveLevel(lv, s, c, d) {
    if (c.fl) return c.al;
    if (s.k[c.p] === T.STAIR) { const u = lv.v[c.p]; return d === u ? s.h[c.p] + 1 : d === (u + 2) % 4 ? s.h[c.p] : -1; }
    return s.h[c.p];
  }

  const solid = (s, q) => {
    for (const o of s.c) if (o.p === q && (o.st === ST.ASLEEP || (o.st === ST.ACTIVE && o.fz > 0))) return true;
    for (const o of s.b) if (o.p === q && o.fz > 0) return true;
    return false;
  };

  // 0 free, 1 blocked. `w` is the frozen world everybody reads from during a tick.
  function blocked(lv, w, gates, c, d, careful) {
    const L = leaveLevel(lv, w, c, d); if (L < 0) return true;
    const q = next(lv, c.p, d);
    if (q < 0) return careful && !c.fl;
    const k = w.k[q], h = w.h[q];
    if (k === T.WALL) return true;
    if (k === T.VOID) return careful && !c.fl;
    if (k === T.GATE && !(gates >> lv.v[q] & 1)) return true;
    if (solid(w, q)) return true;
    if (c.fl) return (k === T.STAIR ? h + 1 : h) > L;
    if (k === T.STAIR) {
      const u = lv.v[q];
      if (d === u) return careful ? L !== h : L < h;
      if (d === (u + 2) % 4) return careful ? L !== h + 1 : L < h + 1;
      return true;
    }
    if (h > L) return true;
    if (careful && (h < L || k === T.WATER)) return true;
    return false;
  }

  function lose(c, why, ev, i) { c.st = ST.LOST; if (ev) ev.push({ e: "lost", i, why, p: c.p }); }

  // Clop i has just come to rest on (or slid across) tile c.p. Returns true if it is finished.
  function arrive(lv, s, c, i, ev, cracks) {
    const kind = lv.kinds[i], k = s.k[c.p];
    if (k === T.GOAL && (!c.fl || c.al >= s.h[c.p])) { c.st = ST.SAVED; c.fl = 0; if (ev) ev.push({ e: "saved", i, p: c.p }); return true; }
    if (c.fl) return false;
    if (k === T.VOID) { lose(c, "void", ev, i); return true; }
    if (k === T.WATER) { lose(c, "water", ev, i); return true; }
    if (k === T.CRACK) { if (kind === "dumpling") { setTile(s, c.p, T.VOID); if (ev) ev.push({ e: "crumble", p: c.p }); lose(c, "crack", ev, i); return true; } if (cracks) cracks.add(c.p); }
    if (k === T.LEVER && !(s.latch >> lv.v[c.p] & 1)) { s.latch |= 1 << lv.v[c.p]; if (ev) ev.push({ e: "lever", p: c.p }); }
    const Lv = lv.level;
    if (Lv.socks) Lv.socks.forEach(([x, y], j) => { if (y * lv.W + x === c.p && !(s.socks >> j & 1)) { s.socks |= 1 << j; if (ev) ev.push({ e: "sock", i, j, p: c.p }); } });
    if (Lv.pages) Lv.pages.forEach(([x, y, card], j) => { if (y * lv.W + x === c.p && !(s.pages >> j & 1)) { s.pages |= 1 << j; setHand(s, card, (s.hand[card] || 0) + 1); if (ev) ev.push({ e: "page", i, j, card, p: c.p }); } });
    if (s.sg[c.p] >= 0) { const d = kind === "nope" ? (s.sg[c.p] + 2) % 4 : s.sg[c.p]; if (d !== c.d && ev) ev.push({ e: "turn", i, d }); c.d = d; }
    return false;
  }

  // One tile of travel in direction c.d, including ice and doors.
  function travel(lv, s, w, gates, c, i, ev, cracks, trail) {
    let guard = 40;
    for (;;) {
      const q = next(lv, c.p, c.d), from = c.p;
      if (q < 0) { if (ev) ev.push({ e: "go", i, from, d: c.d, off: 1 }); if (c.fl) { c.st = ST.LOST; if (ev) ev.push({ e: "lost", i, why: "void", off: 1 }); return true; } c.off = 1; lose(c, "void", ev, i); return true; }
      c.p = q; trail.push(from, q);
      if (ev) ev.push({ e: "go", i, from, to: q, d: c.d, slide: guard < 40 });
      if (arrive(lv, s, c, i, ev, cracks)) return true;
      if (!c.fl && s.pt[c.p] >= 0) { const o = s.pt[c.p]; if (!solid(w, o)) { if (ev) ev.push({ e: "warp", i, from: c.p, to: o }); c.p = o; } }
      if (c.fl || s.k[c.p] !== T.ICE || --guard < 0) return false;
      if (blocked(lv, w, gates, c, c.d, false)) return false;
    }
  }

  function step(lv, s0, ev) {
    const s = clone(s0), w = s0, gates = gatesOpen(lv, w), cracks = new Set(), trails = [];
    s.c.forEach((c, i) => {
      const trail = []; trails.push(trail);
      if (c.st !== ST.ACTIVE) return;
      if (w.k[c.p] === T.CRACK) cracks.add(c.p);
      if (c.fz > 0) { c.fz--; if (ev && !c.fz) ev.push({ e: "thaw", i }); return; }
      const kind = lv.kinds[i], turns = kind === "nope" ? [0, 3, 1, 2] : [0, 1, 3, 2];
      for (let n = kind === "zip" ? 2 : 1; n > 0; n--) {
        const q = next(lv, c.p, c.d);
        if (q >= 0 && lv.sleepy) w.c.forEach((o, j) => {
          if (j !== i && o.p === q && o.st === ST.ASLEEP && s.c[j].st === ST.ASLEEP && leaveLevel(lv, w, c, c.d) >= w.h[q]) { s.c[j].st = ST.ACTIVE; s.c[j].d = c.d; if (ev) ev.push({ e: "wake", i: j, by: i, d: c.d }); }
        });
        let go = -1;
        for (const r of turns) { const d = (c.d + r) % 4; if (!blocked(lv, w, gates, c, d, kind === "eep")) { go = d; break; } }
        if (go < 0) { if (ev) ev.push({ e: "stuck", i }); break; }
        if (go !== c.d) { if (ev) ev.push({ e: "bonk", i, d: go, old: c.d }); c.d = go; }
        if (travel(lv, s, w, gates, c, i, ev, cracks, trail)) break;
      }
    });
    // conveyor belts
    s.c.forEach((c, i) => {
      if (c.st !== ST.ACTIVE && c.st !== ST.ASLEEP || c.fl || s.k[c.p] !== T.BELT) return;
      const keep = c.d; c.d = lv.v[c.p];
      if (!blocked(lv, w, gates, c, c.d, false)) {
        const q = next(lv, c.p, c.d);
        if (q < 0) { c.off = 1; lose(c, "void", ev, i); return; }
        const from = c.p; trails[i].push(from, q); c.p = q; if (ev) ev.push({ e: "belt", i, from, to: q });
        const d0 = c.d; c.d = keep; if (arrive(lv, s, c, i, ev, cracks)) return; void d0;
      } else c.d = keep;
    });
    // balloons
    s.c.forEach((c, i) => { if (c.st === ST.ACTIVE && c.fl) { c.fl--; if (!c.fl) { if (ev) ev.push({ e: "land", i }); arrive(lv, s, c, i, ev, cracks); } } });
    // cracked floors give up once vacated
    cracks.forEach((p) => { if (s.k[p] === T.CRACK && !s.c.some((c) => c.p === p && (c.st === ST.ACTIVE || c.st === ST.ASLEEP) && !c.fl)) { setTile(s, p, T.VOID); if (s.sg[p] >= 0) setSign(s, p, -1); if (ev) ev.push({ e: "crumble", p }); } });
    // brooms
    s.b.forEach((b, j) => {
      if (b.fz > 0) { b.fz--; return; }
      const from = b.p, fake = { p: b.p, d: b.d, fl: 0 };
      const ok = (d) => { if (blocked(lv, w, gates, fake, d, true)) return false; const q = next(lv, b.p, d), k = q < 0 ? 0 : s.k[q]; return q >= 0 && k !== T.VOID && k !== T.WATER && k !== T.GOAL && k !== T.STAIR; };
      let d = b.d; if (!ok(d)) d = (d + 2) % 4;
      if (ok(d)) {
        b.d = d; b.p = next(lv, b.p, d); if (ev) ev.push({ e: "broom", j, from, to: b.p, d });
        if (s.sg[b.p] >= 0) b.d = s.sg[b.p];
      }
      s.c.forEach((c, i) => {
        if (c.st !== ST.ACTIVE || c.fl || c.fz) return;
        let hit = c.p === b.p; const tr = trails[i];
        for (let q = 0; q < tr.length; q += 2) if (tr[q] === b.p && tr[q + 1] === from) hit = true;
        if (hit) lose(c, "broom", ev, i);
      });
    });
    s.t++;
    if (lv.vents) s.c.forEach((c, i) => { if (c.st === ST.ACTIVE && !c.fl && s.k[c.p] === T.VENT && ventOn(lv, c.p, s.t)) lose(c, "vent", ev, i); });
    return s;
  }

  const won = (s) => s.c.every((c) => c.st === ST.SAVED);
  const lost = (s) => s.c.some((c) => c.st === ST.LOST);
  const occupied = (s, p) => s.c.some((c) => c.p === p && (c.st === ST.ACTIVE || c.st === ST.ASLEEP)) || s.b.some((b) => b.p === p);
  const plain = (s, p) => s.k[p] === T.FLOOR && s.pt[p] < 0;
  const movable = (k) => k === T.FLOOR || k === T.CRACK || k === T.PLATE || k === T.HEAVY || k === T.LEVER || k === T.BELT || k === T.VENT || k === T.ICE;
  const resolve = (s, card) => (card === "echo" ? s.last : card);

  // Does casting `card` with action `a` make sense? Returns "" when legal, otherwise a reason key.
  function illegal(lv, s, card, a) {
    const q = resolve(s, card);
    if (!q) return "noecho";
    if (!(s.hand[card] > 0)) return "nocard";
    const c = a.c != null ? s.c[a.c] : null;
    if (c && (c.st === ST.SAVED || c.st === ST.LOST)) return "gone";
    switch (q) {
      case "nudge": return !c ? "needclop" : c.st === ST.ASLEEP ? "asleep" : "";
      case "sign": return a.p == null || !plain(s, a.p) ? "needfloor" : "";
      case "rise": return a.p == null ? "needtile" : s.k[a.p] === T.VOID || s.k[a.p] === T.WATER ? "" : !movable(s.k[a.p]) || s.pt[a.p] >= 0 ? "stubborn" : s.h[a.p] >= MAXH ? "toohigh" : "";
      case "sink": return a.p == null || !movable(s.k[a.p]) || s.pt[a.p] >= 0 ? "stubborn" : "";
      case "toast": return a.p == null || s.k[a.p] === T.VOID || s.k[a.p] === T.WALL ? "needfloor" : "";
      case "doors": return a.p == null || !plain(s, a.p) || occupied(s, a.p) || s.sg[a.p] >= 0 ? "needempty" : a.q == null ? "second" : a.q === a.p || !plain(s, a.q) || occupied(s, a.q) || s.sg[a.q] >= 0 ? "needempty" : "";
      case "frost": return c ? (c.st === ST.ASLEEP ? "asleep" : "") : a.b != null ? "" : a.p != null && s.k[a.p] === T.WATER ? "" : "needcold";
      case "hup": {
        if (!c) return "needclop"; if (c.st === ST.ASLEEP) return "asleep"; if (c.fz) return "frozen"; if (c.fl) return "floating";
        return hupBlocked(lv, s, c, next(lv, c.p, c.d)) ? "headroom" : "";
      }
      case "swap": { if (!c) return "needclop"; if (c.fl) return "floating"; if (a.c2 == null) return "second"; const o = s.c[a.c2]; return a.c2 === a.c || o.st === ST.SAVED || o.st === ST.LOST || o.fl ? "needclop" : ""; }
      case "float": return !c ? "needclop" : c.st === ST.ASLEEP ? "asleep" : lv.kinds[a.c] === "dumpling" ? "pudding" : c.fz ? "frozen" : c.fl ? "floating" : "";
      default: return "nocard";
    }
  }
  function standLevel(lv, s, c) { return s.k[c.p] === T.STAIR ? s.h[c.p] + 1 : s.h[c.p]; }
  function hupBlocked(lv, s, c, q) {
    if (q < 0) return false;
    const k = s.k[q], L = standLevel(lv, s, c);
    if (k === T.WALL || (k === T.GATE && !(gatesOpen(lv, s) >> lv.v[q] & 1)) || solid(s, q)) return true;
    return k !== T.VOID && (k === T.STAIR ? s.h[q] + 1 : s.h[q]) > L + 1;
  }

  function cast(lv, s0, card, a, ev) {
    if (illegal(lv, s0, card, a)) return null;
    const s = clone(s0), q = resolve(s, card);
    setHand(s, card, s.hand[card] - 1); s.used++; s.last = q;
    const c = a.c != null ? s.c[a.c] : null, kind = a.c != null ? lv.kinds[a.c] : "";
    const face = (i, d) => { const D = lv.kinds[i] === "nope" ? (d + 2) % 4 : d; s.c[i].d = D; if (ev) ev.push({ e: "turn", i, d: D, contrary: lv.kinds[i] === "nope" }); };
    const cracks = new Set();
    switch (q) {
      case "nudge": face(a.c, a.d); break;
      case "sign": setSign(s, a.p, a.d); s.c.forEach((o, i) => { if (o.p === a.p && o.st === ST.ACTIVE && !o.fl) face(i, a.d); }); break;
      case "rise":
        if (s.k[a.p] === T.VOID) { setTile(s, a.p, T.FLOOR); setHigh(s, a.p, 0); } else if (s.k[a.p] === T.WATER) setTile(s, a.p, T.FLOOR); else setHigh(s, a.p, s.h[a.p] + 1);
        break;
      case "sink":
        if (s.h[a.p] > 0) setHigh(s, a.p, s.h[a.p] - 1); else { setTile(s, a.p, T.VOID); if (s.sg[a.p] >= 0) setSign(s, a.p, -1); s.c.forEach((o, i) => { if (o.p === a.p && !o.fl && (o.st === ST.ACTIVE || o.st === ST.ASLEEP)) lose(o, "void", ev, i); }); }
        break;
      case "toast": {
        const x = a.p % lv.W, y = a.p / lv.W | 0;
        s.c.forEach((o, i) => {
          if (o.st !== ST.ACTIVE || o.p === a.p) return; const ox = o.p % lv.W, oy = o.p / lv.W | 0;
          if (ox === x) face(i, oy < y ? 1 : 3); else if (oy === y) face(i, ox < x ? 0 : 2);
        }); break;
      }
      case "doors": own(s, "pt"); s.pt[a.p] = a.q; s.pt[a.q] = a.p; break;
      case "frost":
        if (c) c.fz = FREEZE; else if (a.b != null) s.b[a.b].fz = FREEZE;
        else { const todo = [a.p]; while (todo.length) { const p = todo.pop(); if (s.k[p] !== T.WATER) continue; setTile(s, p, T.ICE); for (let d = 0; d < 4; d++) { const m = next(lv, p, d); if (m >= 0) todo.push(m); } } }
        break;
      case "hup": {
        const gates = gatesOpen(lv, s), one = next(lv, c.p, c.d), two = one < 0 ? -1 : next(lv, one, c.d); let to = one, off = one < 0;
        if (kind !== "dumpling" && !off) { if (two < 0) { off = true; } else if (!hupBlocked(lv, s, c, two)) to = two; }
        const from = c.p; if (ev) ev.push({ e: "hup", i: a.c, from, to: off ? -1 : to, d: c.d });
        if (s.k[from] === T.CRACK) cracks.add(from);
        if (off) { c.off = 1; lose(c, "void", ev, a.c); break; }
        c.p = to; if (arrive(lv, s, c, a.c, ev, cracks)) break;
        if (s.pt[c.p] >= 0 && !solid(s, s.pt[c.p])) { if (ev) ev.push({ e: "warp", i: a.c, from: c.p, to: s.pt[c.p] }); c.p = s.pt[c.p]; }
        else if (s.k[c.p] === T.ICE && !blocked(lv, s, gates, c, c.d, false)) travel(lv, s, s, gates, c, a.c, ev, cracks, []);
        break;
      }
      case "swap": { const o = s.c[a.c2], p = c.p; if (ev) ev.push({ e: "swap", i: a.c, j: a.c2, a: c.p, b: o.p }); c.p = o.p; o.p = p; [[c, a.c], [o, a.c2]].forEach(([z, i]) => arrive(lv, s, z, i, ev, cracks)); break; }
      case "float": c.al = standLevel(lv, s, c) + 1; c.fl = FLOAT; if (s.k[c.p] === T.CRACK) cracks.add(c.p); break;
    }
    cracks.forEach((p) => { if (s.k[p] === T.CRACK && !s.c.some((o) => o.p === p && o.st !== ST.SAVED && o.st !== ST.LOST && !o.fl)) { setTile(s, p, T.VOID); if (ev) ev.push({ e: "crumble", p }); } });
    return s;
  }

  return { T, ST, KINDS, CARDS, DX, DY, FREEZE, FLOAT, compile, start, clone, hash, step, cast, illegal, won, lost, gatesOpen, ventOn, next, resolve, occupied, standLevel };
});
