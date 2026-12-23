/* node tools/curate.js <id> : tidies every forged candidate for a room and prints what is left, so a person can choose. */
const fs = require("fs"), { solve, show } = require("./solver.js"), B = require("./build-levels.js"), dir = process.env.FORGE_OUT, id = process.argv[2], lim = Number(process.argv[3] || 6);
const src = JSON.parse(fs.readFileSync(`${dir}/${id}.json`)).out.slice(0, lim), out = [];
src.forEach((o, i) => { let L = B.tidy(JSON.parse(JSON.stringify(o.L))); const b = B.bonus(L); if (b) L.socks = b.socks; const r = solve(L, { cap: 60000 }), W = L.map[0].length; out.push({ i, L, score: o.score });
  console.log(`\n${id}#${i} ${o.score.toFixed(1)} [${L.hand}] nodes ${r.nodes} t${r.best.t} finals ${r.finals} masks ${Object.values(r.masks).map((v) => v.n)} ${L.clops.map((c) => c.k + "@" + c.x + "," + c.y + "ESWN"[c.d])} ${L.brooms ? "brooms " + JSON.stringify(L.brooms) : ""}${L.pages ? "pages " + JSON.stringify(L.pages) : ""} sock ${b ? b.socks[0] + " +" + b.v : "-"}`);
  L.map.forEach((m, y) => console.log("  |" + m + "|  " + (/[1-9]/.test(L.high.join("")) ? L.high[y] : ""))); console.log("  ", show(L, r.best.path)); });
fs.writeFileSync(`${dir}/tidy-${id}.json`, JSON.stringify(out));
