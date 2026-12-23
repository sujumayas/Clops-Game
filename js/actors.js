/* The cast. All creatures share one eye rig, because that is rather the point of a cyclops. */
(function () {
  "use strict";
  const { THREE, C, paint, shade, Kit, rng } = window.ClopsKit;
  const LOOK = {
    bloop: { name: "Bloop", body: "#4aa8f7", iris: "#2447b8", w: 1, h: 1, tip: 1 },
    eep: { name: "Eep", body: "#6fd99a", iris: "#1d7a5c", w: 0.88, h: 0.98, tip: 0.35, pupil: 0.62 },
    dumpling: { name: "Dumpling", body: "#ff9a3d", iris: "#8a3a12", w: 1.3, h: 0.98, tip: 0.15 },
    nope: { name: "Nope", body: "#a06be8", iris: "#d13b6e", w: 1, h: 0.92, tip: 0.1, lid: 0.42, tilt: 0.0, mouth: "frown" },
    zuzu: { name: "Zuzu", body: "#f59ac4", iris: "#7b4bb0", w: 1.05, h: 0.95, tip: 0.1, lid: 0.3 },
    zip: { name: "Zip", body: "#ffd83a", iris: "#d9541e", w: 0.82, h: 1.06, tip: 0.5, mouth: "grin" },
    button: { name: "Button", body: "#fff0d2", iris: "#3a6ea8", w: 0.72, h: 0.72, tip: 0.2, pupil: 1.12 },
  };
  let toonMap; const toon = () => { if (!toonMap) { toonMap = new THREE.DataTexture(new Uint8Array([105, 105, 105, 255, 170, 170, 170, 255, 228, 228, 228, 255, 255, 255, 255, 255]), 4, 1); toonMap.minFilter = toonMap.magFilter = THREE.NearestFilter; toonMap.needsUpdate = true; } return toonMap; };
  const mats = {}; const mat = (hex) => mats[hex] || (mats[hex] = new THREE.MeshToonMaterial({ color: C(hex), gradientMap: toon() }));
  const vmat = () => mats._v || (mats._v = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon() }));
  const line = (hex) => mats["l" + hex] || (mats["l" + hex] = new THREE.MeshBasicMaterial({ color: C(hex), side: THREE.BackSide }));

  function eyeTex(iris, pupil) {
    return paint(`eye${iris}${pupil}`, 256, 128, (g, w, h) => {
      g.fillStyle = "#fffdf6"; g.fillRect(0, 0, w, h); const x = w * 0.25, y = h / 2, sx = 0.62; // faces +z on a three.js sphere
      const e = (r, c, dx = 0, dy = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x + dx, y + dy, r * sx * 1.6, r * 1.6, 0, 0, 7); g.fill(); };
      e(23, shade(iris, 0.45)); e(20.5, iris); e(15, shade(iris, 1.5)); e(12.5 * pupil, "#0c0a18"); e(6, "#fff", 9 * sx * 1.6, -14); e(3, "rgba(255,255,255,.85)", -9 * sx * 1.6, 12);
    });
  }
  const mouths = {
    smile: (g) => { g.lineWidth = 8; g.beginPath(); g.arc(64, 40, 26, 0.25, 2.9); g.stroke(); },
    open: (g) => { g.fillStyle = "#7a1f33"; g.beginPath(); g.arc(64, 44, 28, 0, Math.PI); g.closePath(); g.fill(); g.fillStyle = "#ff7d92"; g.beginPath(); g.ellipse(64, 64, 14, 8, 0, 0, 7); g.fill(); g.lineWidth = 6; g.beginPath(); g.arc(64, 44, 28, 0, Math.PI); g.closePath(); g.stroke(); },
    oh: (g) => { g.fillStyle = "#7a1f33"; g.beginPath(); g.ellipse(64, 62, 15, 20, 0, 0, 7); g.fill(); g.lineWidth = 6; g.stroke(); },
    frown: (g) => { g.lineWidth = 9; g.beginPath(); g.arc(64, 88, 28, 3.7, 5.72); g.stroke(); },
    grin: (g) => { g.fillStyle = "#fff"; g.beginPath(); g.moveTo(32, 44); g.quadraticCurveTo(64, 56, 98, 40); g.quadraticCurveTo(92, 82, 62, 82); g.quadraticCurveTo(38, 80, 32, 44); g.fill(); g.lineWidth = 6; g.stroke(); },
    wobble: (g) => { g.lineWidth = 7; g.beginPath(); g.moveTo(36, 62); g.bezierCurveTo(46, 48, 54, 76, 64, 62); g.bezierCurveTo(74, 48, 82, 76, 94, 62); g.stroke(); },
  };
  const mouthTex = (k, col) => paint("mouth" + k + col, 128, 128, (g) => { g.lineCap = g.lineJoin = "round"; g.strokeStyle = col; mouths[k](g); });
  const blush = () => paint("blush", 64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, "rgba(255,90,120,.75)"); r.addColorStop(0.6, "rgba(255,90,120,.4)"); r.addColorStop(1, "rgba(255,90,120,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });

  // Eyeball + lids. eye.look(yaw,pitch) moves the gaze, eye.lid(0..1) closes it.
  function makeEye(r, iris, pupil, lidHex) {
    const g = new THREE.Group(), ball = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), new THREE.MeshBasicMaterial({ map: eyeTex(iris, pupil || 1) }));
    const rim = new THREE.Mesh(new THREE.SphereGeometry(r * 1.09, 22, 16), line(shade(lidHex, 0.36))); rim.position.z = -r * 0.1; g.add(rim, ball);
    const lidG = new THREE.SphereGeometry(r * 1.07, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), up = new THREE.Mesh(lidG, mat(shade(lidHex, 0.94))); up.material.side = THREE.DoubleSide; g.add(up);
    g.ball = ball; g.look = (y, p) => { ball.rotation.set(p, y, 0); }; g.lid = (v) => { up.visible = v > 0.02; up.rotation.x = -1.25 + v * 2.45; }; g.lid(0); return g;
  }

  function bodyGeo(w, h, tip, belly) {
    const pts = [[0, 0], [0.16, 0.0], [0.27, 0.05], [0.335, 0.15], [0.345, 0.27], [0.31, 0.4], [0.24, 0.51], [0.15, 0.59], [0.075, 0.655], [0.03, 0.71], [0, 0.735]].map(([r, y]) => new THREE.Vector2(r * w, y > 0.5 ? (0.5 + (y - 0.5) * (0.45 + tip * 0.8)) * h : y * h));
    const curve = new THREE.SplineCurve(pts).getPoints(22); curve.forEach((p) => { p.x = Math.max(0, p.x); }); const g = new THREE.LatheGeometry(curve, 26), P = g.attributes.position, col = [];
    for (let i = 0; i < P.count; i++) { const y = P.getY(i) / h, t = Math.max(0, y - 0.52); P.setX(i, P.getX(i) + t * t * 2.3 * tip); P.setZ(i, P.getZ(i) - t * t * 1.0 * tip); const s = 0.8 + Math.min(1, y * 1.6) * 0.24 + (belly && P.getZ(i) > 0.1 ? 0.03 : 0); col.push(s, s, s); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }

  const hats = {
    none: null,
    beanie: (k) => { k.add(new THREE.SphereGeometry(0.21, 14, 8, 0, 6.3, 0, 1.57), "#d9504a", 0, 0, 0, 0, 0, 0, 1, 0.95, 1); k.ring(0.2, 0.045, "#f4e4c4", 0, 0.01, 0, Math.PI / 2); k.ball(0.07, "#f4e4c4", 0, 0.23, 0); },
    crown: (k) => { k.cyl(0.17, 0.15, 0.1, "#f2c14e", 0, 0, 0, 10); for (let i = 0; i < 5; i++) k.cone(0.045, 0.12, "#ffd873", Math.cos(i * 1.257) * 0.14, 0.09, Math.sin(i * 1.257) * 0.14, 5); k.ball(0.03, "#e2456b", 0, 0.06, 0.17); },
    propeller: (k) => { k.add(new THREE.SphereGeometry(0.19, 14, 8, 0, 6.3, 0, 1.57), "#3fa9c9"); k.add(new THREE.SphereGeometry(0.192, 14, 8, 0, 1.57, 0, 1.57), "#f2c14e"); k.add(new THREE.SphereGeometry(0.192, 14, 8, 3.14, 1.57, 0, 1.57), "#e2604e"); k.cyl(0.015, 0.015, 0.1, "#444", 0, 0.18, 0, 6); k.box(0.36, 0.02, 0.06, "#fff", 0, 0.28, 0, 0.4); },
    pot: (k) => { k.cyl(0.18, 0.13, 0.2, "#c0693a", 0, -0.02, 0, 12); k.ring(0.18, 0.025, "#d98a5a", 0, 0.18, 0, Math.PI / 2); k.cyl(0.012, 0.012, 0.14, "#4d8059", 0, 0.18, 0, 5); for (let i = 0; i < 6; i++) k.ball(0.045, "#ffb0cd", Math.cos(i * 1.05) * 0.06, 0.35, Math.sin(i * 1.05) * 0.06, 1, 0.5, 1); k.ball(0.035, "#ffd83a", 0, 0.36, 0); },
    wizard: (k) => { k.cyl(0.3, 0.3, 0.025, "#4a3a8c", 0, 0, 0, 18); k.cone(0.19, 0.4, "#5a48a8", 0, 0.02, 0, 14); k.cyl(0.187, 0.19, 0.05, "#f2c14e", 0, 0.02, 0, 14); k.ball(0.03, "#ffd873", 0.07, 0.18, 0.1); },
    teapot: (k) => { k.ball(0.16, "#eef2f7", 0, 0.12, 0, 1.1, 0.85, 1.1); k.ball(0.04, "#d9504a", 0, 0.28, 0); k.add(new THREE.CylinderGeometry(0.02, 0.04, 0.16, 7), "#eef2f7", 0.2, 0.15, 0, 0, 0, -0.9); k.ring(0.08, 0.02, "#eef2f7", -0.19, 0.13, 0); k.cyl(0.1, 0.12, 0.02, "#7db7e0", 0, 0.12, 0, 12); },
    antlers: (k) => { [-1, 1].forEach((s) => { k.add(new THREE.CylinderGeometry(0.02, 0.03, 0.26, 6), "#8a5a34", s * 0.11, 0.1, 0, 0, 0, -s * 0.6); k.add(new THREE.CylinderGeometry(0.015, 0.02, 0.14, 6), "#8a5a34", s * 0.23, 0.2, 0, 0, 0, s * 0.3); k.add(new THREE.CylinderGeometry(0.015, 0.02, 0.12, 6), "#8a5a34", s * 0.14, 0.2, 0, 0, 0, s * 0.35); }); },
    duck: (k) => { k.ball(0.13, "#ffd83a", 0, 0.1, -0.02, 1, 0.8, 1.25); k.ball(0.085, "#ffd83a", 0, 0.24, 0.08); k.add(new THREE.ConeGeometry(0.035, 0.09, 6), "#f2843a", 0, 0.23, 0.18, 1.57); k.ball(0.014, "#222", 0.045, 0.265, 0.15); k.ball(0.014, "#222", -0.045, 0.265, 0.15); },
    colander: (k) => { k.add(new THREE.SphereGeometry(0.23, 16, 8, 0, 6.3, 0, 1.4), "#b9c2cf"); k.ring(0.225, 0.02, "#d9e0ea", 0, 0.03, 0, Math.PI / 2); for (let i = 0; i < 10; i++) k.ball(0.016, "#4a5262", Math.cos(i * 0.628) * 0.19, 0.13, Math.sin(i * 0.628) * 0.19); [-1, 1].forEach((s) => k.ring(0.05, 0.015, "#d9e0ea", s * 0.26, 0.04, 0, Math.PI / 2)); },
  };

  function makeClop(kind, hat) {
    const L = LOOK[kind], g = new THREE.Group(), rig = new THREE.Group(), dark = shade(L.body, 0.32); g.add(rig);
    const geo = bodyGeo(L.w, L.h, L.tip, true), bm = new THREE.MeshToonMaterial({ color: C(L.body), vertexColors: true, gradientMap: toon() }), body = new THREE.Mesh(geo, bm); body.castShadow = true; body.position.y = 0.05;
    const out = new THREE.Mesh(geo, line(dark)); out.position.y = 0.045; out.scale.set(1.075, 1.05, 1.075); rig.add(body, out);
    const er = 0.158 * (kind === "eep" ? 1.14 : kind === "button" ? 0.92 : 1), eye = makeEye(er, L.iris, L.pupil, L.body); eye.position.set(0, 0.335 * L.h + 0.04, 0.33 * L.w - 0.112); rig.add(eye);
    const mk = (tex, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); rig.add(m); return m; };
    const mouth = mk(mouthTex(L.mouth || "open", dark), 0.2); mouth.position.set(0, 0.145 * L.h + 0.04, 0.336 * L.w); mouth.rotation.x = 0.12;
    [-1, 1].forEach((s) => { const b = mk(blush(), 0.12); b.position.set(s * 0.175 * L.w, 0.19 * L.h + 0.05, 0.296 * L.w); b.rotation.y = s * 0.6; });
    const feet = [], arms = [], fg = new THREE.SphereGeometry(0.078, 12, 8);
    [-1, 1].forEach((s) => { const f = new THREE.Group(), m = new THREE.Mesh(fg, mat(shade(L.body, 0.72))), o = new THREE.Mesh(fg, line(dark)); m.scale.set(1, 0.7, 1.35); o.scale.set(1.2, 0.88, 1.52); f.add(m, o); f.position.set(s * 0.14 * L.w, 0.05, 0.05); m.castShadow = true; rig.add(f); feet.push(f);
      const a = new THREE.Group(), am = new THREE.Mesh(fg, mat(shade(L.body, 0.9))), ao = new THREE.Mesh(fg, line(dark)); am.scale.set(0.68, 1.05, 0.72); ao.scale.set(0.88, 1.25, 0.92); am.position.y = ao.position.y = -0.05; a.add(am, ao); a.position.set(s * 0.335 * L.w, 0.28 * L.h, 0.04); a.rotation.z = s * 0.5; rig.add(a); arms.push(a); });
    const k = new Kit(), top = 0.05 + (0.5 + 0.235 * (0.45 + L.tip * 0.8)) * L.h;
    if (kind === "eep") { k.cyl(0.013, 0.018, 0.12, "#3c8a54", 0, top - 0.04, 0, 6); k.ball(0.075, "#8fe05c", 0.06, top + 0.1, 0, 1.2, 0.35, 0.7); k.ball(0.06, "#6cc948", -0.055, top + 0.085, 0, 1.2, 0.35, 0.7); }
    if (kind === "dumpling") { k.box(0.22, 0.12, 0.02, "#fff6e4", 0, 0.045, 0.425, 0, 0.35); k.ring(0.4, 0.014, "#fff6e4", 0, 0.235, 0, Math.PI / 2); k.ball(0.025, "#d9504a", -0.04, 0.13, 0.45); k.ball(0.018, "#c78b3a", 0.05, 0.1, 0.44); if (!hat) { k.ball(0.06, "#ff9a3d", 0, top, 0); k.ball(0.045, "#ffb468", 0, top + 0.07, 0); } }
    if (kind === "nope") { k.add(new THREE.BoxGeometry(0.17, 0.055, 0.06), "#3b1c63", -0.075, 0.53, 0.3, 0, 0, -0.35); k.add(new THREE.BoxGeometry(0.17, 0.055, 0.06), "#3b1c63", 0.075, 0.53, 0.3, 0, 0, 0.35); [-1, 1].forEach((s) => k.add(new THREE.ConeGeometry(0.05, 0.15, 8), "#f1e3c8", s * 0.17, 0.58, 0, 0, 0, -s * 0.45)); }
    if (kind === "zuzu" && !hat) { k.add(new THREE.ConeGeometry(0.2, 0.3, 14), "#6a8fe0", 0.05, top + 0.05, -0.02, 0, 0, -0.35); k.ring(0.2, 0.04, "#fff", 0, top - 0.06, 0, Math.PI / 2, 0); k.add(new THREE.CylinderGeometry(0.03, 0.1, 0.2, 10), "#6a8fe0", 0.17, top + 0.15, -0.02, 0, 0, -1.5); k.ball(0.05, "#fff", 0.28, top + 0.1, -0.02); }
    if (kind === "zip") { [-1, 1].forEach((s) => { k.add(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 5), "#5b4310", s * 0.07, top + 0.04, 0, 0, 0, -s * 0.4); k.ball(0.04, "#ff5a3a", s * 0.12, top + 0.14, 0); }); k.add(new THREE.TorusGeometry(0.283, 0.028, 6, 22), "#e2456b", 0, 0.2, 0, Math.PI / 2); k.add(new THREE.ConeGeometry(0.07, 0.24, 5), "#e2456b", 0, 0.2, -0.36, -1.9); }
    if (kind === "button") { k.add(new THREE.CylinderGeometry(0.105, 0.105, 0.035, 18), "#e2604e", 0.02, top + 0.0, 0.03, 0.35, 0, -0.1); [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => k.add(new THREE.CylinderGeometry(0.015, 0.015, 0.045, 6), "#5d1f1a", 0.02 + a * 0.03, top + 0.004 + b * -0.012, 0.03 + b * 0.03, 0.35)); }
    if (hat && hats[hat]) k.at(0, top - 0.1 - (kind === "bloop" ? 0.05 : 0), 0, 0, kind === "dumpling" ? 1.15 : kind === "button" ? 0.7 : 0.95, () => hats[hat](k));
    if (k.p.length) { const m = k.mesh({ mat: vmat() }); m.receiveShadow = false; rig.add(m); }
    const phase = Math.random() * 9; let blinkAt = 1 + Math.random() * 3, mood = "", base = L.lid || 0;
    Object.assign(g, { rig, eye, mouth, kind, feet, arms, body, sleeping: false, frozen: false });
    g.setMood = (m) => { if (m === mood) return; mood = m; mouth.material.map = mouthTex({ happy: "open", scared: "wobble", oh: "oh", calm: L.mouth || "open", sleep: "smile", cross: "frown" }[m] || L.mouth || "open", dark); mouth.material.needsUpdate = true; };
    g.tick = (t, walking) => { // idle life
      if (g.frozen) return; const s = Math.sin(t * 3 + phase);
      if (g.sleeping) { rig.scale.set(1.05 + s * 0.03, 0.9 - s * 0.05, 1.05 + s * 0.03); eye.lid(1); rig.rotation.z = 0.14; return; }
      if (!walking) { rig.scale.set(1 - s * 0.018, 1 + s * 0.028, 1 - s * 0.018); rig.rotation.z = s * 0.02; feet.forEach((f) => { f.position.y = 0.05; f.position.z = 0.05; }); if (kind === "eep") rig.position.x = Math.sin(t * 40) * 0.006; if (kind === "zip") rig.position.y = Math.abs(Math.sin(t * 9 + phase)) * 0.045; }
      arms.forEach((a, i) => { const q = i ? 1 : -1; a.rotation.z = q * (kind === "eep" ? 2.2 : 0.5 + Math.sin(t * 5 + phase) * 0.12); a.rotation.x = kind === "eep" ? -0.7 : 0; });
      if (t > blinkAt) { const q = (t - blinkAt) / 0.16; eye.lid(q < 1 ? Math.max(base, Math.sin(q * Math.PI)) : base); if (q >= 1) blinkAt = t + 1.4 + Math.random() * 4; } else eye.lid(mood === "scared" ? 0 : base);
      eye.look(Math.sin(t * 0.7 + phase) * 0.22, Math.sin(t * 0.9 + phase * 2) * 0.1);
    };
    g.setFrozen = (v) => { if (g.frozen === v) return; g.frozen = v; if (v) { const k2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.88, 0.8), new THREE.MeshPhongMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.45, shininess: 90, specular: 0xffffff, depthWrite: false })); k2.position.y = 0.44; k2.name = "ice"; g.add(k2); } else { const o = g.getObjectByName("ice"); if (o) g.remove(o); } };
    g.dispose = () => { geo.dispose(); bm.dispose(); };
    return g;
  }

  function makePim() {
    const g = new THREE.Group(), k = new Kit(), navy = "#34407e", trim = "#e9b94a";
    k.cone(0.46, 1.0, navy, 0, 0, 0, 18); k.cyl(0.462, 0.47, 0.06, trim, 0, 0, 0, 18); k.ball(0.25, "#f1c9a2", 0, 0.98, 0.02); k.ball(0.05, "#e8a57f", 0, 0.95, 0.27); k.ring(0.21, 0.07, "#28315f", 0, 0.8, 0, Math.PI / 2);
    k.ball(0.033, "#2a1c16", -0.09, 1.02, 0.235); k.ball(0.033, "#2a1c16", 0.09, 1.02, 0.235); k.ball(0.011, "#fff", -0.08, 1.035, 0.265); k.ball(0.011, "#fff", 0.1, 1.035, 0.265);
    [-0.09, 0.09].forEach((x) => k.add(new THREE.BoxGeometry(0.1, 0.022, 0.02), "#6b3f22", x, 1.095, 0.23, 0, 0, x * 2)); k.add(new THREE.TorusGeometry(0.06, 0.012, 5, 10, 2.4), "#8a4632", 0, 0.915, 0.245, 0.1, 0, 3.5);
    for (let i = 0; i < 7; i++) k.ball(0.075, "#8a5230", Math.cos(i * 0.5 + 3.3) * 0.21, 1.08, Math.sin(i * 0.5 + 3.3) * 0.21 + 0.02); [-1, 1].forEach((s) => k.ball(0.05, "#8a5230", s * 0.2, 1.1, 0.12)); k.ball(0.055, "#f1c9a2", -0.25, 0.97, 0); k.ball(0.055, "#f1c9a2", 0.25, 0.97, 0);
    for (let i = 0; i < 3; i++) k.ball(0.028, trim, 0, 0.3 + i * 0.16, 0.36 - i * 0.075); g.add(k.mesh({ mat: vmat() }));
    const hat = new THREE.Group(), h = new Kit(); h.cyl(0.42, 0.42, 0.04, "#28315f", 0, 0, 0, 20); h.cyl(0.21, 0.26, 0.22, navy, 0, 0.03, 0, 16); h.cyl(0.255, 0.264, 0.06, trim, 0, 0.03, 0, 16); h.add(new THREE.CylinderGeometry(0.12, 0.21, 0.22, 14), navy, 0.03, 0.35, -0.02, 0, 0, -0.18); h.add(new THREE.CylinderGeometry(0.04, 0.12, 0.24, 12), navy, 0.12, 0.54, -0.04, 0, 0, -0.55); h.ball(0.055, trim, 0.23, 0.63, -0.05); h.add(new THREE.BoxGeometry(0.11, 0.11, 0.02), "#7a86c8", -0.12, 0.17, 0.215, -0.1, -0.5, 0.2); hat.add(h.mesh({ mat: vmat() })); hat.position.y = 1.14; hat.rotation.x = -0.1; g.add(hat);
    const arm = (s) => { const a = new THREE.Group(), q = new Kit(); q.add(new THREE.ConeGeometry(0.13, 0.42, 10), navy, 0, -0.18, 0); q.ball(0.07, "#f1c9a2", 0, -0.42, 0); a.add(q.mesh({ mat: vmat() })); a.position.set(s * 0.22, 0.76, 0.04); a.rotation.z = s * 0.45; g.add(a); return a; };
    const L = arm(-1), Rr = arm(1), mop = new Kit(); mop.cyl(0.022, 0.022, 1.5, "#a9764a", 0, -0.75, 0, 7); for (let i = 0; i < 12; i++) mop.add(new THREE.CylinderGeometry(0.02, 0.035, 0.3, 5), i % 2 ? "#e8e4da" : "#cfc8b8", Math.cos(i * 0.52) * 0.09, 0.82, Math.sin(i * 0.52) * 0.09, Math.sin(i * 0.52) * 0.5, 0, -Math.cos(i * 0.52) * 0.5); mop.cyl(0.05, 0.05, 0.08, trim, 0, 0.68, 0, 8); const mm = mop.mesh({ mat: vmat() }); mm.position.set(0, -0.42, 0.03); Rr.add(mm);
    let cast = 0; g.cast = () => { cast = 1; };
    g.tick = (t, dt) => { cast = Math.max(0, cast - dt * 1.6); const e = Math.sin(cast * Math.PI); Rr.rotation.x = -0.35 - e * 1.7; Rr.rotation.z = 0.4 - e * 0.3; mm.rotation.x = 0.35 + e * 0.9; L.rotation.x = Math.sin(t * 1.6) * 0.06 - e * 1.2; g.position.y = (g.baseY || 0) + e * 0.12; hat.rotation.z = Math.sin(t * 1.3) * 0.02 - e * 0.12; };
    g.hat = hat; return g;
  }

  const MUMS = {
    brunhilda: { name: "Brunhilda Boulderbottom", skin: "#e58a62", iris: "#5b3a1e", hair: "#c8453c", dress: "#3f6d8f", style: "bun" },
    olga: { name: "Olga Nan-of-Nine", skin: "#a9c98a", iris: "#4b6b2a", hair: "#e9e6f0", dress: "#8a5aa0", style: "curlers" },
    pat: { name: "Little Pat", skin: "#8fb8e0", iris: "#23406e", hair: "#3b2a4a", dress: "#e2a13c", style: "braids" },
    ingrid: { name: "Ingrid Twice-Knocks", skin: "#d99ac0", iris: "#7a2350", hair: "#f2c14e", dress: "#3d8a72", style: "bob" },
  };
  function makeMum(id) {
    const M = MUMS[id], g = new THREE.Group(), k = new Kit();
    k.cone(0.85, 1.5, M.dress, 0, -0.55, 0, 20); k.ball(0.52, M.dress, 0, 0.4, 0, 1.15, 0.8, 0.9); k.box(0.62, 0.9, 0.05, "#fff3dc", 0, -0.45, 0.6, 0, -0.42); k.cyl(0.2, 0.24, 0.24, M.skin, 0, 0.72, 0, 12); k.ball(0.55, M.skin, 0, 1.28, 0, 1, 1.02, 0.94);
    [-1, 1].forEach((s) => { k.ball(0.11, M.skin, s * 0.55, 1.24, 0); k.ball(0.04, "#ffd873", s * 0.57, 1.1, 0.03); k.add(new THREE.CylinderGeometry(0.14, 0.12, 0.7, 10), M.dress, s * 0.62, 0.22, 0.1, -0.3, 0, s * 0.35); k.ball(0.15, M.skin, s * 0.72, -0.14, 0.24); });
    k.add(new THREE.TorusGeometry(0.13, 0.028, 6, 14, 2.5), "#a8324a", 0, 0.99, 0.49, -0.1, 0, 3.45);
    k.add(new THREE.SphereGeometry(0.585, 20, 12, 0, 6.3, 0, 1.12), M.hair, 0, 1.31, -0.05);
    if (M.style === "bun") { k.ball(0.26, M.hair, 0, 1.98, -0.08); k.add(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 6), "#e8d9b5", 0, 1.98, -0.05, 0, 0, 1.2); }
    if (M.style === "curlers") for (let i = 0; i < 9; i++) { const a = i * 0.7; k.add(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 9), i % 2 ? "#ff9fc0" : "#8fd0e8", Math.cos(a) * 0.36, 1.76 - (i % 3) * 0.05, Math.sin(a) * 0.32 - 0.05, 0, a, 1.57); }
    if (M.style === "braids") [-1, 1].forEach((s) => { for (let i = 0; i < 5; i++) k.ball(0.13 - i * 0.01, M.hair, s * (0.52 + i * 0.03), 1.05 - i * 0.18, 0.12); k.ball(0.07, "#e2456b", s * 0.65, 0.2, 0.12); });
    if (M.style === "bob") [-1, 1].forEach((s) => k.ball(0.22, M.hair, s * 0.46, 1.05, -0.08, 0.8, 1.5, 1));
    g.add(k.mesh({ mat: vmat() })); const eye = makeEye(0.27, M.iris, 1, M.skin); eye.position.set(0, 1.33, 0.36); eye.lid(0.22); g.add(eye); const l = new Kit(); for (let i = -2; i <= 2; i++) l.add(new THREE.ConeGeometry(0.018, 0.13, 5), "#2a1c28", i * 0.1, 1.61 - Math.abs(i) * 0.035, 0.53, 0.5, 0, -i * 0.3); g.add(l.mesh({ mat: vmat() })); g.eye = eye; g.tick = (t) => { eye.look(Math.sin(t) * 0.1, 0); }; return g;
  }
  function makeMagister() {
    const g = new THREE.Group(), k = new Kit(), red = "#7a2242";
    k.cone(0.55, 1.6, red, 0, -0.4, 0, 20); k.ball(0.36, "#8f2b4e", 0, 0.72, 0, 1.2, 0.6, 0.9); [-1, 1].forEach((s) => k.add(new THREE.ConeGeometry(0.2, 0.55, 8), "#f2c14e", s * 0.42, 0.78, 0, 0, 0, -s * 1.1)); k.ball(0.3, "#ecd3b8", 0, 1.12, 0, 0.88, 1.12, 0.9); k.add(new THREE.ConeGeometry(0.055, 0.26, 7), "#e2b596", 0, 1.08, 0.33, 1.4);
    [-1, 1].forEach((s) => { k.ball(0.05, "#fff", s * 0.105, 1.17, 0.235); k.ball(0.024, "#241524", s * 0.105, 1.165, 0.28); k.add(new THREE.BoxGeometry(0.14, 0.03, 0.03), "#ded6ce", s * 0.11, 1.265, 0.25, 0, 0, s * 0.35); k.add(new THREE.ConeGeometry(0.045, 0.3, 7), "#ded6ce", s * 0.1, 0.96, 0.25, 0, 0, s * 1.9); });
    k.cone(0.2, 0.72, "#ded6ce", 0, 0.3, 0.2, 10); const b = new Kit(); k.add(new THREE.ConeGeometry(0.2, 0.62, 10), "#ded6ce", 0, 0.68, 0.2, Math.PI - 0.1);
    k.cyl(0.5, 0.5, 0.04, red, 0, 1.38, 0, 20); k.cone(0.3, 0.95, red, 0, 1.4, 0, 16); k.cyl(0.29, 0.31, 0.1, "#f2c14e", 0, 1.41, 0, 16); k.ball(0.09, "#8be0f5", 0, 1.48, 0.3); for (let i = 0; i < 5; i++) k.ball(0.03, "#f2c14e", Math.cos(i * 1.9) * 0.18, 1.6 + i * 0.1, Math.sin(i * 1.9) * 0.18); void b; g.add(k.mesh({ mat: vmat() })); g.tick = () => {}; return g;
  }
  function makeEagle(s = 1) {
    const g = new THREE.Group(), k = new Kit(); k.ball(0.6, "#7a4a2a", 0, 0, 0, 0.8, 0.75, 1.5); k.ball(0.36, "#fff7e6", 0, 0.32, 0.95); k.add(new THREE.ConeGeometry(0.13, 0.42, 8), "#f2a83a", 0, 0.24, 1.36, 1.85); [-1, 1].forEach((q) => { k.ball(0.055, "#222", q * 0.19, 0.42, 1.2); k.add(new THREE.BoxGeometry(0.18, 0.04, 0.06), "#5d3a22", q * 0.18, 0.5, 1.22, 0, 0, q * 0.4); k.cyl(0.06, 0.08, 0.35, "#f2a83a", q * 0.25, -0.75, 0.1, 6); }); k.add(new THREE.BoxGeometry(0.7, 0.07, 0.8), "#fff7e6", 0, 0.05, -1.15, 0.15); g.add(k.mesh({ mat: vmat() }));
    const wings = [-1, 1].map((q) => { const w = new THREE.Group(), z = new Kit(); z.add(new THREE.BoxGeometry(1.5, 0.09, 0.95), "#8a5633", q * 0.8, 0, 0); for (let i = 0; i < 4; i++) z.add(new THREE.BoxGeometry(0.7, 0.06, 0.2), "#5d3a22", q * 1.75, 0, 0.35 - i * 0.24, 0, q * (0.1 - i * 0.12) * -1); w.add(z.mesh({ mat: vmat() })); w.position.set(q * 0.35, 0.15, 0.1); g.add(w); return w; });
    g.scale.setScalar(s); g.tick = (t) => { const a = Math.sin(t * 5) * 0.45; wings[0].rotation.z = -a; wings[1].rotation.z = a; }; return g;
  }
  function makeBroom() {
    const g = new THREE.Group(), k = new Kit(); k.cyl(0.025, 0.025, 0.75, "#a9764a", 0, 0.3, 0, 7); k.cyl(0.06, 0.24, 0.32, "#e2b95a", 0, 0.03, 0, 12); k.cyl(0.075, 0.09, 0.07, "#c8453c", 0, 0.32, 0, 10); for (let i = 0; i < 9; i++) k.add(new THREE.CylinderGeometry(0.012, 0.02, 0.16, 4), "#c99a3f", Math.cos(i * 0.7) * 0.2, 0.06, Math.sin(i * 0.7) * 0.2); k.ball(0.06, "#fff", -0.055, 0.66, 0.05); k.ball(0.06, "#fff", 0.055, 0.66, 0.05); k.ball(0.028, "#111", -0.045, 0.66, 0.1); k.ball(0.028, "#111", 0.045, 0.66, 0.1); k.add(new THREE.BoxGeometry(0.1, 0.025, 0.03), "#5d3a22", -0.06, 0.74, 0.07, 0, 0, -0.4); k.add(new THREE.BoxGeometry(0.1, 0.025, 0.03), "#5d3a22", 0.06, 0.74, 0.07, 0, 0, 0.4);
    const rig = new THREE.Group(); rig.add(k.mesh({ mat: vmat() })); g.add(rig); g.rig = rig; g.setFrozen = makeClop.prototype && function () {}; const ice = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1, 0.6), new THREE.MeshPhongMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.45, depthWrite: false })); ice.position.y = 0.5; ice.visible = false; g.add(ice); g.setFrozen = (v) => { g.frozen = v; ice.visible = v; }; g.tick = (t) => { if (!g.frozen) { rig.rotation.x = Math.sin(t * 9) * 0.16; rig.rotation.y = Math.sin(t * 4.5) * 0.3; } }; return g;
  }

  window.ClopsActors = { LOOK, MUMS, hats, makeClop, makePim, makeMum, makeMagister, makeEagle, makeBroom, mat, vmat };
})();
