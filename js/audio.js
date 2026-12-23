/* A tiny orchestra. Music is composed on the fly from per-floor recipes; every sound is synthesised. */
(function () {
  "use strict";
  let ac, master, mus, sfx, wet, vol = { music: 0.6, sfx: 0.8 }, theme = null, nextT = 0, beat = 0, timer = null, muted = false;
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const S = { minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], major: [0, 2, 4, 5, 7, 9, 11], lydian: [0, 2, 4, 6, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10] };
  const TH = { // root, scale, bpm, chords (scale degrees), lead voice, feel
    title: [57, "dorian", 84, [0, 3, 5, 4], "box", 1], dungeon: [50, "dorian", 92, [0, 0, 3, 4], "pluck", 0.9], cellars: [53, "minor", 80, [0, 5, 3, 4], "drop", 0.8], kitchens: [55, "mixo", 116, [0, 3, 0, 4], "oom", 1], library: [52, "dorian", 76, [0, 2, 3, 6], "box", 0.7],
    clockworks: [50, "mixo", 120, [0, 0, 6, 3], "tick", 1], ramparts: [57, "major", 88, [0, 4, 5, 3], "box", 0.9], observatory: [54, "lydian", 70, [0, 1, 4, 2], "drop", 0.7], tower: [55, "major", 96, [0, 4, 5, 3], "pluck", 1.1],
  };
  function boot() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); master = ac.createGain(); const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination); mus = ac.createGain(); sfx = ac.createGain(); mus.connect(master); sfx.connect(master);
    wet = ac.createConvolver(); const len = ac.sampleRate * 1.8, b = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); } wet.buffer = b; const wg = ac.createGain(); wg.gain.value = 0.28; wet.connect(wg); wg.connect(master); apply(); if (!timer) timer = setInterval(tick, 60);
  }
  function apply() { if (!ac) return; master.gain.value = muted ? 0 : 0.9; mus.gain.value = vol.music * 0.42; sfx.gain.value = vol.sfx * 0.75; }
  function voice(f, t, d, o = {}) {
    if (!ac) return; const g = ac.createGain(), q = ac.createOscillator(); q.type = o.type || "sine"; q.frequency.setValueAtTime(f, t); if (o.to) q.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + (o.glide || d)); const v = o.v == null ? 0.2 : o.v; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); let out = g; if (o.lp) { const l = ac.createBiquadFilter(); l.type = "lowpass"; l.frequency.value = o.lp; g.connect(l); out = l; } q.connect(g); out.connect(o.bus || sfx); if (o.wet) out.connect(wet); q.start(t); q.stop(t + d + 0.05);
  }
  function noise(t, d, o = {}) { if (!ac) return; const n = ac.sampleRate * d, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, o.p || 1.5); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = o.type || "bandpass"; f.frequency.setValueAtTime(o.f || 1200, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + d); f.Q.value = o.q || 1; g.gain.value = o.v == null ? 0.2 : o.v; s.connect(f); f.connect(g); g.connect(o.bus || sfx); if (o.wet) g.connect(wet); s.start(t); }
  const inst = {
    box(m, t, v) { voice(N(m + 12), t, 1.1, { v: 0.12 * v, bus: mus, wet: 1 }); voice(N(m + 24), t, 0.5, { v: 0.045 * v, bus: mus, wet: 1 }); },
    pluck(m, t, v) { voice(N(m), t, 0.45, { type: "triangle", v: 0.17 * v, bus: mus, lp: 2200, wet: 1 }); voice(N(m + 12), t, 0.2, { v: 0.05 * v, bus: mus }); },
    drop(m, t, v) { voice(N(m + 12) * 1.02, t, 0.7, { to: N(m + 12), glide: 0.05, v: 0.12 * v, bus: mus, wet: 1 }); },
    oom(m, t, v) { voice(N(m), t, 0.22, { type: "square", v: 0.05 * v, bus: mus, lp: 1500 }); voice(N(m), t, 0.3, { type: "triangle", v: 0.12 * v, bus: mus }); },
    tick(m, t, v) { voice(N(m + 12), t, 0.16, { type: "triangle", v: 0.14 * v, bus: mus, wet: 1 }); noise(t, 0.02, { f: 5200, v: 0.05 * v, bus: mus }); },
  };
  let seed = 1; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; let motif = [];
  function compose() { motif = []; let d = 4; for (let i = 0; i < 16; i++) { const on = i % 4 === 0 ? 0.86 : i % 2 === 0 ? 0.6 : 0.28; if (R() < on) { d = Math.max(0, Math.min(9, d + Math.round((R() - 0.5) * 5))); motif.push(d); } else motif.push(null); } }
  function tick() {
    if (!ac || !theme || document.hidden) return; const [root, sc, bpm, ch, lead, feel] = TH[theme], step = 30 / bpm, sca = S[sc], deg = (d) => root + 12 * Math.floor(d / 7) + sca[((d % 7) + 7) % 7]; if (nextT < ac.currentTime - 0.3) nextT = ac.currentTime + 0.08;
    while (nextT < ac.currentTime + 0.22) {
      const bar = Math.floor(beat / 8), i = beat % 16, c = ch[bar % ch.length], sect = Math.floor(bar / 8) % 4, t = nextT + (beat % 2 ? step * 0.1 : 0);
      if (beat % 128 === 0) compose();
      if (beat % 8 === 0) { voice(N(deg(c) - 12), t, step * 7, { type: "triangle", v: 0.17 * feel, a: 0.03, bus: mus, lp: 500 }); [0, 2, 4].forEach((k) => voice(N(deg(c + k)), t, step * 8, { v: 0.032 * feel, a: 0.35, bus: mus, wet: 1 })); }
      if (beat % 8 === 4) voice(N(deg(c + 4) - 12), t, step * 2.5, { type: "triangle", v: 0.1 * feel, bus: mus, lp: 600 });
      if (lead === "oom" && beat % 2 === 1) [2, 4].forEach((k) => inst.oom(deg(c + k), t, 0.5));
      if (lead === "tick") { noise(t, 0.018, { f: beat % 4 ? 6200 : 3600, v: 0.05, bus: mus, q: 5 }); }
      if (sect !== 3 && motif[i] != null) inst[lead](deg(motif[i] + (bar % 2 ? c % 3 : 0) + 7), t, feel * (0.65 + R() * 0.35)); if (sect === 3 && beat % 2 === 0) inst[lead](deg(c + [0, 2, 4, 7][(beat / 2) % 4] + 7), t, feel * 0.6);
      nextT += step; beat++;
    }
  }
  const pent = [0, 2, 4, 7, 9, 12, 14, 16]; let stepN = 0;
  const V = { bloop: 72, eep: 81, dumpling: 60, nope: 65, zuzu: 70, zip: 79, button: 84 };
  const fx = {
    step(k) { const t = ac.currentTime, m = (V[k] || 72) + pent[stepN++ % 5] - 12; voice(N(m), t, 0.09, { type: "triangle", v: k === "dumpling" ? 0.16 : 0.07, to: N(m) * 1.12 }); if (k === "dumpling") voice(70, t, 0.12, { v: 0.25, to: 45 }); },
    slide() { noise(ac.currentTime, 0.22, { f: 3000, to: 5200, v: 0.06 }); }, bonk(k) { const t = ac.currentTime; voice(190, t, 0.12, { type: "square", v: 0.08, to: 90, lp: 900 }); voice(N((V[k] || 72) + 3), t + 0.05, 0.13, { v: 0.12, to: N((V[k] || 72) - 3) }); },
    turn(k) { const t = ac.currentTime, m = V[k] || 72; if (k === "nope") { voice(N(m), t, 0.14, { type: "sawtooth", v: 0.07, to: N(m - 5), lp: 1400 }); voice(N(m - 2), t + 0.16, 0.2, { type: "sawtooth", v: 0.07, to: N(m - 9), lp: 1400 }); } else { voice(N(m), t, 0.09, { v: 0.13, to: N(m + 5) }); voice(N(m + 7), t + 0.08, 0.12, { v: 0.12, to: N(m + 12) }); } },
    saved(k) { const t = ac.currentTime, m = (V[k] || 72) - 5; [0, 4, 7, 12].forEach((d, i) => voice(N(m + d), t + i * 0.07, 0.4, { v: 0.15, type: "triangle", wet: 1 })); }, lost() { const t = ac.currentTime; voice(700, t, 0.75, { v: 0.16, to: 110, type: "triangle", wet: 1 }); voice(90, t + 0.75, 0.2, { v: 0.25, to: 50 }); },
    sock() { const t = ac.currentTime; [0, 7, 12, 16, 19].forEach((d, i) => voice(N(76 + d), t + i * 0.055, 0.35, { v: 0.1, wet: 1 })); }, page() { const t = ac.currentTime; noise(t, 0.16, { f: 2600, to: 5200, v: 0.13 }); [0, 5, 9].forEach((d, i) => voice(N(79 + d), t + 0.06 + i * 0.06, 0.3, { v: 0.1, wet: 1 })); }, wake() { const t = ac.currentTime; voice(N(64), t, 0.3, { v: 0.14, to: N(76), type: "triangle" }); },
    warp() { const t = ac.currentTime; voice(300, t, 0.3, { v: 0.12, to: 1100, wet: 1 }); voice(1200, t + 0.12, 0.3, { v: 0.08, to: 420, wet: 1 }); }, hup() { voice(260, ac.currentTime, 0.34, { v: 0.2, to: 780, type: "triangle", wet: 1 }); }, lever() { const t = ac.currentTime; noise(t, 0.05, { f: 1500, v: 0.4, q: 4 }); voice(110, t + 0.04, 0.3, { v: 0.25, to: 70, type: "square", lp: 500 }); }, crumble() { const t = ac.currentTime; for (let i = 0; i < 5; i++) noise(t + i * 0.055, 0.14, { f: 300 + Math.random() * 500, v: 0.25, q: 2 }); }, broom() { noise(ac.currentTime, 0.16, { f: 2000, to: 3600, v: 0.05 }); }, stuck() { voice(150, ac.currentTime, 0.18, { type: "square", v: 0.07, to: 120, lp: 700 }); }, pop() { voice(500, ac.currentTime, 0.07, { v: 0.25, to: 1500, type: "square", lp: 2500 }); }, thaw() { const t = ac.currentTime; [0, 1, 2, 3].forEach((i) => voice(1800 + Math.random() * 1800, t + i * 0.035, 0.08, { v: 0.06 })); },
    pickup() { voice(N(76), ac.currentTime, 0.06, { v: 0.09, type: "triangle" }); }, drop() { voice(N(69), ac.currentTime, 0.07, { v: 0.09, type: "triangle", to: N(64) }); }, click() { voice(N(74), ac.currentTime, 0.05, { v: 0.08, type: "triangle" }); }, nope() { const t = ac.currentTime; voice(N(58), t, 0.09, { v: 0.1, type: "square", lp: 900 }); voice(N(54), t + 0.09, 0.14, { v: 0.1, type: "square", lp: 900 }); }, undo() { voice(900, ac.currentTime, 0.13, { v: 0.08, to: 380, type: "triangle" }); noise(ac.currentTime, 0.1, { f: 4000, to: 1500, v: 0.05 }); }, whoa() { const t = ac.currentTime; voice(N(84), t, 0.09, { v: 0.14 }); voice(N(84), t + 0.13, 0.16, { v: 0.14, to: N(88) }); },
    cast(card) { const t = ac.currentTime, b = { nudge: 67, sign: 64, rise: 55, toast: 60, doors: 69, frost: 79, hup: 62, swap: 66, sink: 50, float: 72, echo: 71 }[card] || 65; [0, 7, 12, 19].forEach((d, i) => voice(N(b + d), t + i * 0.045, 0.5, { v: 0.1, type: i % 2 ? "sine" : "triangle", wet: 1 })); if (card === "rise" || card === "sink") { voice(70, t, 0.5, { v: 0.3, to: card === "rise" ? 140 : 40, type: "square", lp: 300 }); } if (card === "frost") for (let i = 0; i < 6; i++) voice(2200 + Math.random() * 2400, t + i * 0.04, 0.15, { v: 0.04, wet: 1 }); if (card === "toast") voice(N(84), t + 0.2, 0.7, { v: 0.12, wet: 1 }); },
    win() { const t = ac.currentTime; [[0, 0], [4, 0.12], [7, 0.24], [12, 0.36], [7, 0.52], [12, 0.62], [16, 0.72], [19, 0.86]].forEach(([d, o]) => { voice(N(67 + d), t + o, 0.55, { v: 0.15, type: "triangle", wet: 1 }); voice(N(55 + d), t + o, 0.4, { v: 0.07, wet: 1 }); }); }, gift() { const t = ac.currentTime; [0, 3, 7, 10, 14, 19].forEach((d, i) => voice(N(72 + d), t + i * 0.06, 0.5, { v: 0.09, wet: 1 })); },
    talk(who) { const t = ac.currentTime, b = { pim: 66, button: 86, magister: 48, brunhilda: 55, olga: 62, pat: 40, ingrid: 64 }[who]; if (b == null) return; const m = b + Math.floor(Math.random() * 5); voice(N(m), t, 0.055, { v: 0.05, type: who === "magister" || who === "pat" ? "square" : "triangle", to: N(m + 2), lp: 1800 }); },
  };
  window.ClopsAudio = { boot, music(t) { if (t === theme) return; theme = t; seed = [...(t || "x")].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 1 || 1; beat = 0; if (ac) { nextT = ac.currentTime + 0.35; } }, play(k, a) { if (ac && fx[k] && !muted) try { fx[k](a); } catch (e) { /* sound is optional */ } }, set(v) { Object.assign(vol, v); if (v.muted != null) muted = v.muted; apply(); } };
})();
