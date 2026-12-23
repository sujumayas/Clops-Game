/* Art kit: everything you can see is made here from code. Textures are painted on canvases, props are
 * assembled from primitives and merged into single meshes so a whole furnished room costs a few draw calls. */
(function () {
  "use strict";
  const THREE = window.THREE, C = (h) => new THREE.Color(h);
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  // ---------- painted textures ----------
  const cache = {};
  function paint(key, w, h, draw, rep) {
    if (cache[key]) return cache[key];
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h, rng([...key].reduce((a, x) => a * 31 + x.charCodeAt(0) | 0, 7)));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return (cache[key] = t);
  }
  const shade = (hex, k) => { const c = C(hex); c.multiplyScalar(k); return "#" + c.getHexString(); };
  const speck = (g, w, h, R, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = R() < 0.5 ? `rgba(0,0,0,${a * R()})` : `rgba(255,255,255,${a * R()})`; const s = 1 + R() * 7; g.beginPath(); g.ellipse(R() * w, R() * h, s, s * (0.4 + R() * 0.5), R() * 3, 0, 7); g.fill(); } };
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const stoneBit = (g, x, y, w, h, r, base, R) => {
    const k = 0.86 + R() * 0.26; g.fillStyle = shade(base, k); rrect(g, x, y, w, h, r); g.fill();
    g.save(); g.clip(); g.fillStyle = "rgba(255,255,255,.13)"; g.fillRect(x, y, w, Math.max(3, h * 0.1)); g.fillRect(x, y, Math.max(3, w * 0.05), h); g.fillStyle = "rgba(0,0,0,.16)"; g.fillRect(x, y + h * 0.9, w, h * 0.1);
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(0,0,0,${0.03 + R() * 0.06})`; g.beginPath(); g.ellipse(x + R() * w, y + R() * h, 4 + R() * w * 0.2, 3 + R() * h * 0.12, R() * 3, 0, 7); g.fill(); } g.restore();
  };
  const tops = {
    flag(base, line, v) { return (g, w, h, R) => { g.fillStyle = line; g.fillRect(0, 0, w, h); const m = 7, L = [[[0, 0, 1, 1]], [[0, 0, 0.55, 0.5], [0.55, 0, 0.45, 0.5], [0, 0.5, 0.4, 0.5], [0.4, 0.5, 0.6, 0.5]], [[0, 0, 0.5, 1], [0.5, 0, 0.5, 0.45], [0.5, 0.45, 0.5, 0.55]]][v % 3]; L.forEach(([x, y, a, b]) => stoneBit(g, x * w + m / 2, y * h + m / 2, a * w - m, b * h - m, 14, base, R)); speck(g, w, h, R, 50, 0.1); }; },
    checker(a, b, v) { return (g, w, h, R) => { g.fillStyle = shade(b, 0.6); g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) stoneBit(g, (i % 2) * w / 2 + 3, (i >> 1) * h / 2 + 3, w / 2 - 6, h / 2 - 6, 9, (i % 2) ^ (i >> 1) ^ (v & 1) ? a : b, R); speck(g, w, h, R, 24, 0.07); }; },
    planks(base, v) { return (g, w, h, R) => { g.fillStyle = shade(base, 0.4); g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const y = i * h / 4, c = shade(base, 0.82 + R() * 0.32); g.fillStyle = c; rrect(g, 1, y + 2, w - 2, h / 4 - 4, 6); g.fill(); g.strokeStyle = "rgba(0,0,0,.13)"; g.lineWidth = 2; for (let j = 0; j < 3; j++) { g.beginPath(); const yy = y + 10 + j * 17; g.moveTo(4, yy); g.bezierCurveTo(w * 0.3, yy + R() * 12 - 6, w * 0.6, yy + R() * 12 - 6, w - 4, yy); g.stroke(); } g.fillStyle = "rgba(0,0,0,.35)"; [10, w - 12].forEach((x) => { g.beginPath(); g.arc(x, y + h / 8, 3.4, 0, 7); g.fill(); }); } }; },
    brass(base, v) { return (g, w, h, R) => { g.fillStyle = shade(base, 0.45); g.fillRect(0, 0, w, h); stoneBit(g, 5, 5, w - 10, h - 10, 16, base, R); g.strokeStyle = shade(base, 0.62); g.lineWidth = 5; if (v % 3 === 0) { g.beginPath(); g.arc(w / 2, h / 2, w * 0.27, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * w * 0.27, h / 2 + Math.sin(a) * w * 0.27); g.lineTo(w / 2 + Math.cos(a) * w * 0.34, h / 2 + Math.sin(a) * w * 0.34); g.stroke(); } } else if (v % 3 === 1) { for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(34, i * h / 6); g.lineTo(w - 34, i * h / 6); g.stroke(); } } [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]].forEach(([x, y]) => { g.fillStyle = shade(base, 1.35); g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.arc(x + 2, y + 2, 4, 0, 7); g.fill(); }); }; },
    snow(base, v) { return (g, w, h, R) => { tops.flag(base, shade(base, 0.55), v)(g, w, h, R); g.fillStyle = "#eef4ff"; [[0, 0], [w, h * 0.1 * v], [w * 0.2 * v, h]].forEach(([cx, cy], j) => { g.beginPath(); for (let i = 0; i <= 30; i++) { const a = i / 30 * 6.283, r = w * (0.2 + j * 0.05 + Math.sin(a * 3 + v) * 0.03 + R() * 0.03); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.fill(); }); g.fillStyle = "rgba(140,170,220,.22)"; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(R() * w, R() * h, 12 + R() * 24, 5 + R() * 7, 0.3, 0, 7); g.fill(); } }; },
    star(base, gold, v) { return (g, w, h, R) => { g.fillStyle = shade(base, 0.5); g.fillRect(0, 0, w, h); stoneBit(g, 4, 4, w - 8, h - 8, 12, base, R); g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(R() * w, 0); g.bezierCurveTo(R() * w, h * 0.3, R() * w, h * 0.6, R() * w, h); g.stroke(); } g.strokeStyle = gold; g.fillStyle = gold; g.lineWidth = 4; if (v % 3 === 0) { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? w * 0.1 : i % 4 ? w * 0.2 : w * 0.33; g.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } g.closePath(); g.fill(); } else if (v % 3 === 1) { g.beginPath(); g.arc(w / 2, h / 2, w * 0.3, 0, 7); g.stroke(); g.beginPath(); g.arc(w / 2 + w * 0.3, h / 2, 10, 0, 7); g.fill(); } else for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(20 + R() * (w - 40), 20 + R() * (h - 40), 2 + R() * 5, 0, 7); g.fill(); } }; },
  };
  const sides = {
    brick(base, line) { return (g, w, h, R) => { g.fillStyle = line; g.fillRect(0, 0, w, h); const rows = 6, rh = h / rows; for (let r = 0; r < rows; r++) { const n = 2, off = r % 2 ? -w / n / 2 : 0; for (let i = 0; i <= n; i++) stoneBit(g, off + i * w / n + 3, r * rh + 3, w / n - 6, rh - 6, 8, base, r % 2 && i === n ? rng(r * 7) : r % 2 && i === 0 ? rng(r * 7) : R); } }; },
    books(wood) { return (g, w, h, R) => { g.fillStyle = shade(wood, 0.35); g.fillRect(0, 0, w, h); const cols = ["#a8433f", "#3f6d8f", "#4d8059", "#c49245", "#7a5189", "#d8c7a0", "#365a56", "#b86a4b"]; for (let r = 0; r < 4; r++) { const y = r * h / 4; let x = 6; while (x < w - 14) { const bw = 12 + R() * 16, bh = h / 4 * (0.58 + R() * 0.24), c = cols[Math.floor(R() * cols.length)]; g.fillStyle = c; const by = y + h / 4 - 10 - bh; rrect(g, x, by, Math.min(bw, w - 8 - x), bh, 3); g.fill(); g.fillStyle = "rgba(255,235,180,.6)"; g.fillRect(x + 2, by + bh * 0.2, bw - 4, 3); g.fillRect(x + 2, by + bh * 0.72, bw - 4, 3); g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(x + bw - 4, by, 3, bh); x += bw + 1; } g.fillStyle = wood; g.fillRect(0, y + h / 4 - 11, w, 11); g.fillStyle = "rgba(255,255,255,.15)"; g.fillRect(0, y + h / 4 - 11, w, 3); } g.fillStyle = shade(wood, 0.8); g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h); }; },
    plate(base) { return (g, w, h, R) => { g.fillStyle = shade(base, 0.4); g.fillRect(0, 0, w, h); for (let r = 0; r < 3; r++) { stoneBit(g, 4, r * h / 3 + 4, w - 8, h / 3 - 8, 10, base, R); for (let i = 0; i < 5; i++) { g.fillStyle = shade(base, 1.3); g.beginPath(); g.arc(20 + i * (w - 40) / 4, r * h / 3 + 16, 5, 0, 7); g.fill(); } } }; },
    marble(base, gold) { return (g, w, h, R) => { g.fillStyle = shade(base, 0.7); g.fillRect(0, 0, w, h); for (let r = 0; r < 3; r++) stoneBit(g, 3, r * h / 3 + 3, w - 6, h / 3 - 6, 6, base, R); g.fillStyle = gold; g.fillRect(0, 10, w, 7); g.strokeStyle = "rgba(255,255,255,.1)"; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(R() * w, 0); g.bezierCurveTo(R() * w, h * 0.3, R() * w, h * 0.6, R() * w, h); g.stroke(); } }; },
  };

  // ---------- geometry ----------
  const DEPTH = 3.3;
  // Column with softened edges; sides fade into the dark so rooms feel deep.
  function column(depth, fade) {
    const b = 0.045, o = 0.5, i = o - b, pos = [], uv = [], col = [], idx = []; let n = 0;
    const quad = (pts, uvs, cols) => { pts.forEach((p, k) => { pos.push(...p); uv.push(...uvs[k]); const c = cols[k]; col.push(c, c, c); }); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
    quad([[-i, 0, i], [i, 0, i], [i, 0, -i], [-i, 0, -i]], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1, 1]);
    const groupTop = idx.length;
    [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([nx, nz]) => {
      const tx = nz, tz = -nx, P = (s, r, y) => [nx * r + tx * s, y, nz * r + tz * s], k = nx || nz < 0 ? 0.93 : 1;
      quad([P(-o, o, -b), P(o, o, -b), P(i, i, 0), P(-i, i, 0)], [[0, 0.99], [1, 0.99], [1, 1], [0, 1]], [1.12, 1.12, 1.25, 1.25]);
      const segs = 4; for (let s = 0; s < segs; s++) { const y0 = -b - (depth - b) * s / segs, y1 = -b - (depth - b) * (s + 1) / segs, f = (q) => k * (1 - (1 - fade) * Math.pow(q / segs, 0.75)), v = (y) => 1 + y / 1.5; quad([P(-o, o, y1), P(o, o, y1), P(o, o, y0), P(-o, o, y0)], [[0, v(y1)], [1, v(y1)], [1, v(y0)], [0, v(y0)]], [f(s + 1), f(s + 1), f(s), f(s)]); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.addGroup(0, groupTop, 0); g.addGroup(groupTop, idx.length - groupTop, 1); return g;
  }

  // Collects coloured primitives and bakes them into one mesh.
  class Kit {
    constructor() { this.p = []; this.n = []; this.c = []; this.stack = [new THREE.Matrix4()]; }
    get m() { return this.stack[this.stack.length - 1]; }
    at(x, y, z, ry, s, fn) { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new THREE.Vector3(s || 1, s || 1, s || 1)); this.stack.push(this.m.clone().multiply(m)); fn(this); this.stack.pop(); return this; }
    add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone(), m = this.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
      g.applyMatrix4(m); const P = g.attributes.position.array, N = g.attributes.normal.array, c = C(color);
      for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); } for (let i = 0; i < P.length / 3; i++) this.c.push(c.r, c.g, c.b); g.dispose(); return this;
    }
    box(w, h, d, color, x, y, z, ry = 0, rx = 0, rz = 0) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, rx, ry, rz); }
    cyl(r1, r2, h, color, x, y, z, seg = 12, rx = 0, rz = 0) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), color, x, y + h / 2, z, rx, 0, rz); }
    ball(r, color, x, y, z, sx = 1, sy = sx, sz = sx) { return this.add(new THREE.SphereGeometry(r, 14, 10), color, x, y, z, 0, 0, 0, sx, sy, sz); }
    cone(r, h, color, x, y, z, seg = 10) { return this.add(new THREE.ConeGeometry(r, h, seg), color, x, y + h / 2, z); }
    ring(r, t, color, x, y, z, rx = 0, ry = 0, arc = 6.283) { return this.add(new THREE.TorusGeometry(r, t, 8, 24, arc), color, x, y, z, rx, ry, 0); }
    mesh(opt = {}) {
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
      const m = new THREE.Mesh(g, opt.mat || kitMat); m.castShadow = opt.cast !== false; m.receiveShadow = opt.receive !== false; return m;
    }
  }
  const kitMat = new THREE.MeshLambertMaterial({ vertexColors: true });

  // ---------- props (origin at floor centre, ~1 tile footprint) ----------
  const W = "#8a5a34", WD = "#5d3a22", IRON = "#4a4c5c", GOLD = "#e9b94a", CREAM = "#e8d9b5";
  const props = {
    barrel: (k) => { k.cyl(0.27, 0.27, 0.62, W, 0, 0, 0, 14); k.cyl(0.32, 0.32, 0.3, "#9a6a3e", 0, 0.16, 0, 14); [0.1, 0.46].forEach((y) => k.cyl(0.315, 0.315, 0.06, IRON, 0, y, 0, 14)); k.cyl(0.22, 0.22, 0.02, WD, 0, 0.62, 0, 14); },
    crate: (k, R) => { const s = 0.62; k.box(s, s, s, "#a87443", 0, 0, 0); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, z]) => k.box(0.1, s + 0.03, 0.1, WD, x * s * 0.46, 0, z * s * 0.46)); [0, s - 0.08].forEach((y) => { k.box(s + 0.05, 0.09, 0.1, WD, 0, y, s * 0.46); k.box(s + 0.05, 0.09, 0.1, WD, 0, y, -s * 0.46); k.box(0.1, 0.09, s + 0.05, WD, s * 0.46, y, 0); k.box(0.1, 0.09, s + 0.05, WD, -s * 0.46, y, 0); }); },
    pillar: (k) => { k.box(0.72, 0.14, 0.72, "#9a8f88", 0, 0, 0); k.cyl(0.25, 0.28, 0.62, "#b3a79d", 0, 0.14, 0, 12); k.box(0.62, 0.12, 0.62, "#9a8f88", 0, 0.76, 0); },
    sacks: (k) => { k.ball(0.25, "#d8c39a", -0.14, 0.2, 0.08, 1, 0.9, 1); k.ball(0.25, "#cdb488", 0.17, 0.2, -0.08, 1, 0.95, 1); k.ball(0.22, "#e2d0ac", 0.02, 0.48, 0, 1.05, 0.85, 1); [[-0.14, 0.44, 0.08], [0.17, 0.45, -0.08], [0.02, 0.68, 0]].forEach((p) => k.cone(0.07, 0.12, "#b0915f", ...p, 8)); },
    pots: (k) => { k.cyl(0.3, 0.24, 0.34, "#c0693a", 0, 0, 0, 16); k.ring(0.3, 0.03, "#e39a63", 0, 0.34, 0, Math.PI / 2); k.cyl(0.21, 0.18, 0.24, "#9ba3ad", 0.02, 0.35, 0, 14); k.ring(0.21, 0.025, "#cfd6dd", 0.02, 0.59, 0, Math.PI / 2); k.cyl(0.13, 0.12, 0.14, "#d9a23f", 0, 0.6, 0, 12); k.box(0.3, 0.04, 0.06, "#6f7680", 0.32, 0.5, 0); },
    oven: (k) => { k.box(0.78, 0.7, 0.78, "#a2503a", 0, 0, 0); k.box(0.84, 0.08, 0.84, "#c9785a", 0, 0.7, 0); [0, 1].forEach((i) => { k.at(0, 0, 0, i ? Math.PI / 2 : 0, 1, () => { k.box(0.42, 0.34, 0.04, "#2a1512", 0, 0.12, 0.39); k.box(0.34, 0.2, 0.05, "#ff9b3a", 0, 0.14, 0.395); }); }); k.cyl(0.1, 0.12, 0.3, "#7d3b2b", -0.18, 0.76, -0.18, 8); },
    books: (k, R) => { const cs = ["#a8433f", "#3f6d8f", "#4d8059", "#c49245", "#7a5189"]; for (let i = 0; i < 6; i++) { const w = 0.62 - R() * 0.14, y = i * 0.125; k.at(R() * 0.08 - 0.04, y, R() * 0.08 - 0.04, R() * 0.8 - 0.4, 1, () => { k.box(w, 0.115, w * 0.74, cs[Math.floor(R() * 5)], 0, 0, 0); k.box(w - 0.05, 0.07, w * 0.74 + 0.012, CREAM, 0.03, 0.022, 0); }); } },
    shelf: (k, R) => { k.box(0.86, 0.95, 0.5, "#4c2f1f", 0, 0, 0); const cs = ["#a8433f", "#3f6d8f", "#4d8059", "#c49245", "#7a5189", "#d8c7a0"]; [1, -1].forEach((f) => { for (let r = 0; r < 2; r++) { k.box(0.76, 0.36, 0.02, "#2a1810", 0, 0.08 + r * 0.43, f * 0.25); let x = -0.36; while (x < 0.3) { const w = 0.06 + R() * 0.07, h = 0.24 + R() * 0.1; k.box(w, h, 0.06, cs[Math.floor(R() * 6)], x + w / 2, 0.08 + r * 0.43, f * 0.27); x += w + 0.01; } } }); k.box(0.94, 0.06, 0.58, "#6d4730", 0, 0.95, 0); },
    gearbox: (k) => { k.box(0.7, 0.5, 0.7, "#8a6a35", 0, 0, 0); k.box(0.76, 0.07, 0.76, "#c79a48", 0, 0.5, 0); k.cyl(0.24, 0.24, 0.1, GOLD, 0, 0.57, 0, 10); for (let i = 0; i < 8; i++) k.box(0.09, 0.1, 0.09, GOLD, Math.cos(i * 0.785) * 0.27, 0.57, Math.sin(i * 0.785) * 0.27, -i * 0.785); k.cyl(0.07, 0.07, 0.2, "#6b4e22", 0, 0.6, 0, 8); [0, 1].forEach((i) => k.at(0, 0, 0, i * Math.PI / 2, 1, () => { k.add(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16), "#f4ead0", 0, 0.27, 0.36, Math.PI / 2); k.box(0.02, 0.1, 0.02, "#222", 0, 0.27, 0.395); })); },
    boiler: (k) => { k.cyl(0.32, 0.32, 0.6, "#b0683a", 0, 0.06, 0, 16); k.ball(0.32, "#c67a47", 0, 0.66, 0, 1, 0.55, 1); [0.12, 0.52].forEach((y) => k.cyl(0.335, 0.335, 0.05, GOLD, 0, y, 0, 16)); k.cyl(0.05, 0.05, 0.3, IRON, 0.12, 0.76, 0, 8); },
    merlon: (k) => { k.box(0.86, 0.56, 0.86, "#8792a8", 0, 0, 0); k.box(0.94, 0.12, 0.94, "#a3aec2", 0, 0.56, 0); k.box(0.9, 0.09, 0.9, "#f5f9ff", 0, 0.68, 0); k.ball(0.28, "#f5f9ff", 0.08, 0.72, 0.05, 1.3, 0.35, 1.2); },
    snowclop: (k) => { k.ball(0.32, "#f3f8ff", 0, 0.28, 0); k.ball(0.23, "#ffffff", 0, 0.68, 0); k.ball(0.09, "#20222e", 0.09, 0.72, 0.17); k.ball(0.03, "#fff", 0.13, 0.75, 0.24); k.cone(0.14, 0.2, "#d0483e", 0, 0.86, 0); k.ring(0.2, 0.05, "#d0483e", 0, 0.52, 0, Math.PI / 2); },
    pine: (k) => { k.cyl(0.07, 0.09, 0.2, WD, 0, 0, 0, 8); [[0.38, 0.4, 0.14], [0.3, 0.36, 0.38], [0.2, 0.32, 0.6]].forEach(([r, h, y]) => { k.cone(r, h, "#3d6f5d", 0, y, 0, 9); k.cone(r * 0.72, h * 0.55, "#eef5ff", 0, y + h * 0.47, 0, 9); }); },
    globe: (k) => { k.cyl(0.2, 0.28, 0.1, "#5b3c7a", 0, 0, 0, 14); k.cyl(0.04, 0.04, 0.2, GOLD, 0, 0.1, 0, 8); k.ball(0.26, "#4f9fc7", 0, 0.5, 0); k.ball(0.262, "#7dbb6f", 0.05, 0.53, 0.05, 0.94, 0.7, 0.96); k.ring(0.33, 0.025, GOLD, 0, 0.5, 0, 0.4, 0.5); },
    crystal: (k) => { [[0, 0, 0.2, 0.86, "#a78bfa"], [0.2, 0.1, 0.12, 0.5, "#8be0f5"], [-0.18, 0.12, 0.13, 0.56, "#d08bfa"], [0.02, -0.2, 0.1, 0.4, "#8baafa"]].forEach(([x, z, r, h, c]) => { k.cyl(r, r * 0.8, h * 0.7, c, x, 0, z, 6); k.cone(r, h * 0.3, shade(c, 1.2), x, h * 0.7, z, 6); }); k.box(0.62, 0.06, 0.62, "#4a3d78", 0, 0, 0); },
    lantern: (k) => { k.box(0.6, 0.18, 0.6, "#c9b79a", 0, 0, 0); k.cyl(0.13, 0.2, 0.3, "#d8c8ac", 0, 0.18, 0, 8); k.box(0.36, 0.3, 0.36, "#ffe39a", 0, 0.46, 0); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => k.box(0.06, 0.32, 0.06, "#8a765c", x * 0.18, 0.45, z * 0.18)); k.cone(0.36, 0.22, "#b0603f", 0, 0.76, 0, 4); },
    nest: (k, R) => { for (let i = 0; i < 26; i++) { const a = R() * 6.28, r = 0.26 + R() * 0.08; k.box(0.3, 0.05, 0.05, R() < 0.5 ? "#a07a4a" : "#7d5b35", Math.cos(a) * r, R() * 0.26, Math.sin(a) * r, -a + 1.57 + (R() - 0.5)); } [[0, 0.02], [0.13, -0.07], [-0.12, -0.05]].forEach(([x, z]) => k.ball(0.13, "#f3ead6", x, 0.28, z, 0.85, 1.15, 0.85)); },
    coins: (k, R) => { for (let i = 0; i < 26; i++) { const a = R() * 6.28, r = R() * 0.42; k.cyl(0.06, 0.06, 0.02, R() < 0.7 ? GOLD : "#ffd978", Math.cos(a) * r, Math.max(0, 0.2 - r * 0.45) * R() * 1.4, Math.sin(a) * r, 8, R() * 0.6, R() * 0.6); } },
    bones: (k, R) => { k.ball(0.14, "#e6dcc3", 0, 0.13, 0, 1, 0.92, 1); k.ball(0.055, "#222", 0.02, 0.15, 0.11); for (let i = 0; i < 3; i++) { const a = R() * 3; k.at((R() - 0.5) * 0.6, 0.03, (R() - 0.5) * 0.6, a, 1, () => { k.box(0.3, 0.05, 0.05, "#e6dcc3", 0, 0, 0); k.ball(0.05, "#e6dcc3", 0.15, 0.03, 0.02); k.ball(0.05, "#e6dcc3", -0.15, 0.03, -0.02); }); } },
    stool: (k) => { k.cyl(0.24, 0.22, 0.07, W, 0, 0.34, 0, 12); [0, 2.09, 4.19].forEach((a) => k.cyl(0.035, 0.045, 0.36, WD, Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15, 6)); },
    table: (k) => { k.box(1.3, 0.09, 0.8, W, 0, 0.55, 0); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => k.box(0.1, 0.55, 0.1, WD, x * 0.55, 0, z * 0.3)); k.cyl(0.08, 0.06, 0.16, "#cfd6dd", 0.3, 0.64, 0.1, 10); k.ball(0.14, "#d99a56", -0.2, 0.7, 0, 1.4, 0.7, 1); },
    chest: (k) => { k.box(0.72, 0.3, 0.46, W, 0, 0, 0); k.add(new THREE.CylinderGeometry(0.23, 0.23, 0.72, 12, 1, false, 0, Math.PI), "#9a6a3e", 0, 0.3, 0, 0, 0, Math.PI / 2, 1, 1, 1); [-0.26, 0, 0.26].forEach((x) => k.box(0.06, 0.32, 0.48, GOLD, x, 0, 0)); k.box(0.12, 0.13, 0.05, GOLD, 0, 0.22, 0.24); },
    cheese: (k) => { k.cyl(0.4, 0.4, 0.26, "#f2c14e", 0, 0, 0, 18); k.cyl(0.36, 0.36, 0.02, "#ffe08a", 0, 0.26, 0, 18); [[0.2, 0.1], [-0.15, 0.18], [0, -0.2]].forEach(([x, z]) => k.cyl(0.06, 0.06, 0.02, "#d99f35", x, 0.27, z, 8)); },
    armour: (k) => { k.box(0.5, 0.12, 0.5, "#5c5560", 0, 0, 0); k.cyl(0.13, 0.17, 0.4, "#9aa3b5", 0, 0.12, 0, 10); k.cyl(0.24, 0.16, 0.4, "#b6bfd0", 0, 0.5, 0, 10); k.ball(0.16, "#c8d0df", 0, 1.03, 0); k.box(0.2, 0.04, 0.2, "#22222c", 0, 1.0, 0.06); k.cone(0.07, 0.22, "#c8453c", 0, 1.16, 0); [-1, 1].forEach((s) => k.ball(0.11, "#b6bfd0", s * 0.27, 0.82, 0)); k.cyl(0.02, 0.02, 1.5, W, 0.36, 0, 0.1, 6); k.cone(0.06, 0.2, "#dfe6f2", 0.36, 1.5, 0.1, 6); },
    telescope: (k) => { [0, 2.09, 4.19].forEach((a) => k.add(new THREE.CylinderGeometry(0.03, 0.04, 0.9, 6), WD, Math.cos(a) * 0.2, 0.42, Math.sin(a) * 0.2, Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45)); k.add(new THREE.CylinderGeometry(0.13, 0.17, 0.9, 12), GOLD, 0, 1, 0, 0.9, 0, 0); k.add(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 12), "#8a5cc0", 0, 1.28, 0.36, 0.9, 0, 0); },
    candle: (k) => { k.cyl(0.05, 0.05, 0.3, "#f3ead6", 0, 0, 0, 8); k.add(new THREE.SphereGeometry(0.05, 8, 8), "#ffd873", 0, 0.37, 0, 0, 0, 0, 0.8, 1.5, 0.8); },
    mushrooms: (k, R) => { for (let i = 0; i < 4; i++) { const x = (R() - 0.5) * 0.6, z = (R() - 0.5) * 0.6, s = 0.6 + R() * 0.8; k.cyl(0.04 * s, 0.06 * s, 0.2 * s, "#e8e0cc", x, 0, z, 7); k.ball(0.14 * s, "#5fd3c0", x, 0.2 * s, z, 1, 0.6, 1); } },
    kegs: (k) => { [[-0.33, 0], [0.33, 0], [0, 0.55]].forEach(([x, y]) => { k.add(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 14), W, x, y + 0.3, 0, Math.PI / 2); k.add(new THREE.CylinderGeometry(0.315, 0.315, 0.06, 14), IRON, x, y + 0.3, 0.25, Math.PI / 2); k.add(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 14), "#a8764a", x, y + 0.3, 0.4, Math.PI / 2); k.cyl(0.03, 0.03, 0.08, GOLD, x, y + 0.2, 0.44, 6); }); },
    desk: (k) => { k.box(0.6, 0.62, 0.42, "#5a3a26", 0, 0, 0); k.box(0.74, 0.07, 0.56, "#7a5236", 0, 0.62, 0); k.box(0.24, 0.24, 0.03, GOLD, 0, 0.2, 0.21); },
  };

  Object.assign(window, { ClopsKit: { THREE, C, rng, paint, shade, tops, sides, column, DEPTH, Kit, kitMat, props, rrect, speck } });
})();
