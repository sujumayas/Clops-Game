/* Teaching rooms and the finale: designed by hand, verified by the solver. */
const c = (k, x, y, d) => ({ k, x, y, d });
module.exports = {
  // no spells: watch, learn "turn right at walls"
  a1: { map: ["....#", "   . ", "   . ", " G.. ", "   # "], clops: [c("bloop", 1, 0, 0), c("bloop", 0, 0, 0)], hand: [] },
  // one cough at the right moment
  a2: { map: ["..G..", ".....", "....."], clops: [c("bloop", 0, 1, 0)], hand: ["nudge"] },
  // two walkers, one cough: which one needs you?
  a3: { map: ["....#", ".  . ", ".  . ", "...G.", "   . "], clops: [c("bloop", 0, 0, 0), c("bloop", 1, 3, 3)], hand: ["nudge"] },
  // a queue: one arrow serves everybody
  a4: { map: ["......", "   .  ", "  #.# ", "   G  "], clops: [c("bloop", 2, 0, 0), c("bloop", 1, 0, 0), c("bloop", 0, 0, 0)], hand: ["sign"] },
  // floor out of nothing
  b1: { map: ["... ..#", "     . ", "   G.. ", "     # "], clops: [c("bloop", 0, 0, 0), c("bloop", 1, 0, 0)], hand: ["rise"] },
  // the frightened one treats edges as walls and finds its own way home; the brave one needs help
  b2: { map: ["....~", "#  . ", ".~.G.", " ~~  "], clops: [c("eep", 0, 0, 0), c("bloop", 0, 2, 0)], hand: ["rise"] },
  // one smell, three noses
  c1: { map: ["#  .  #", "   .   ", "   .   ", "...G...", "   #   "], clops: [c("bloop", 0, 3, 3), c("bloop", 6, 3, 1), c("bloop", 3, 0, 2)], hand: ["toast"] },
  // cracked floor: fine for some
  c2: { map: ["  #     ", "  .....#", "  .   . ", "...x..G "], clops: [c("dumpling", 0, 3, 0), c("bloop", 1, 3, 0)], hand: ["sign"] },
  d1: { map: ["....   .#", "       . ", "      G. ", "       # "], clops: [c("bloop", 0, 0, 0), c("bloop", 1, 0, 0)], hand: ["doors"] },
  // lie to it
  d2: { map: ["  G  ", ".....", "  .  "], clops: [c("nope", 0, 1, 0), c("bloop", 4, 1, 2)], hand: ["sign", "nudge"] },
  // standing still is a skill: hold the gate open
  e1: { map: ["..a..G", "#    #", "....AG"], clops: [c("bloop", 0, 0, 0), c("bloop", 0, 2, 0)], hand: ["frost"] },
  e2: { map: ["......", "  .  .", "  G...", "     #"], clops: [c("bloop", 0, 0, 0), c("zuzu", 3, 0, 0)], hand: ["sign"] },
  // over, and up
  f1: { map: ["... .G", "      ", "....G "], high: ["000000", "000000", "000110"], clops: [c("bloop", 0, 0, 0), c("bloop", 0, 2, 0)], hand: ["hup", "hup"] },
  f2: { map: [".......", "      .", "  G....", "  .    "], clops: [c("zip", 0, 0, 0), c("bloop", 2, 0, 0)], hand: ["sign", "sign"] },
  // each is on the other one's road
  g1: { map: ["..x..G", "      ", "..OAG "], clops: [c("dumpling", 0, 0, 0), c("bloop", 0, 2, 0)], hand: ["swap"] },
  // come down to where it is
  g3: { map: ["......#", "#    . ", "....G. ", "     # "], high: ["0001000", "0000000", "1000000", "0000000"], clops: [c("bloop", 0, 0, 0), c("eep", 0, 2, 0)], hand: ["sink", "sink"] },
  h1: { map: ["...~~..#", "      . ", "..  G.. ", "      # "], clops: [c("bloop", 0, 0, 0), c("eep", 0, 2, 0)], hand: ["float", "float"] },
  h2: { map: [". . . G"], clops: [c("bloop", 0, 0, 0)], hand: ["rise", "echo", "echo"] },
  // Button takes the long way round, all by itself. By the time it gets to the gap everyone else has gone.
  h8: { map: ["#    .  ", "......# ", "..  .   ", "... .   ", ".#...G  ", ". . .   "], clops: [c("button", 0, 5, 3), c("nope", 4, 4, 1), c("dumpling", 4, 3, 1)], hand: ["sign", "echo", "float"] },
};
if (require.main === module) {
  const { solve, show } = require("./solver.js"), only = process.argv[2] && process.argv[2].split(",");
  for (const [id, L] of Object.entries(module.exports)) { if (only && !only.includes(id)) continue; const r = solve(L, { cap: 60000 }); console.log(id, L.hand.join("+") || "-", "|", r.best ? `used ${r.best.used} ${show(L, r.best.path)}` : "UNSOLVED", "| masks", Object.entries(r.masks).map(([k, v]) => k + "x" + v.n).join(" "), "finals", r.finals); }
}
