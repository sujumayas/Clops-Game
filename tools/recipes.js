/* One recipe per forged room. The hand-made teaching rooms live directly in js/levels.js. */
const flat = { w: [5, 7], h: [4, 6], heights: [0], pillars: [1, 4] };
const tall = { w: [5, 7], h: [5, 7], heights: [0, 1], stairs: 2, pillars: [0, 3] };
const R = (...a) => Object.assign({}, ...a);
module.exports = {
  // 1 dungeon: nudge, sign
  a5: R(flat, { clops: [["bloop", "bloop"]], hands: [["sign"]], t: [6, 16] }),
  a6: R(tall, { clops: [["bloop", "bloop"]], hands: [["sign", "nudge"]], t: [6, 18] }),
  a7: R(tall, { clops: [["bloop", "bloop", "bloop"]], hands: [["sign", "sign"]], t: [7, 20] }),
  a8: R(tall, { clops: [["bloop", "bloop", "bloop"]], hands: [["sign", "sign", "nudge"]], t: [8, 22] }),
  // 2 cellars: rise, eep, water, levers
  b3: R(flat, { water: [1, 2], clops: [["eep", "bloop"]], hands: [["rise", "sign"]], t: [6, 18] }),
  b4: R(tall, { water: [1, 2], clops: [["eep", "bloop"]], hands: [["rise", "rise"]], t: [6, 18] }),
  b5: R(tall, { water: [1, 2], gate: ["1"], must: ["lever"], clops: [["eep", "bloop"]], hands: [["rise", "sign"]], t: [7, 20] }),
  b6: R(tall, { heights: [0, 1, 2], water: [1, 2], clops: [["eep", "eep", "bloop"]], hands: [["rise", "sign"], ["rise", "rise", "sign"]], t: [7, 20] }),
  b7: R(tall, { water: [1, 2], gate: ["1", "a"], must: ["gate"], clops: [["eep", "bloop", "bloop"], ["eep", "bloop"]], hands: [["rise", "sign"], ["rise", "nudge"]], t: [8, 24] }),
  b8: R(tall, { heights: [0, 1, 2], water: [1, 3], gate: ["1"], must: ["lever", "gate"], clops: [["eep", "eep", "bloop"], ["eep", "bloop"]], hands: [["rise", "sign"], ["rise", "rise"]], t: [9, 28] }),
  // 3 kitchens: toast, dumpling, crack, vents, heavy plate
  c3: R(flat, { crack: [1, 4], clops: [["dumpling", "bloop"]], hands: [["toast", "sign"]], t: [6, 18] }),
  c4: R(tall, { gate: ["O"], must: ["gate"], clops: [["dumpling", "bloop"], ["dumpling", "eep"]], hands: [["toast", "sign"]], t: [6, 20] }),
  c5: R(flat, { vents: [2, 4], clops: [["bloop", "eep", "bloop"]], hands: [["toast", "sign"]], t: [6, 20] }),
  c6: R(tall, { crack: [1, 4], clops: [["dumpling", "eep", "bloop"]], hands: [["toast", "rise"], ["toast", "sign"]], t: [7, 20] }),
  c7: R(tall, { gate: ["O", "a"], must: ["gate"], vents: [0, 3], clops: [["dumpling", "bloop", "eep"]], hands: [["toast", "sign"], ["toast", "nudge"]], t: [8, 24] }),
  c8: R(tall, { crack: [1, 4], gate: ["O", "1"], must: ["gate"], clops: [["dumpling", "eep", "bloop"]], hands: [["toast", "rise"], ["toast", "sign"], ["toast", "rise", "sign"]], t: [8, 26] }),
  // 4 library: doors, nope, pages
  d3: R(flat, { clops: [["nope", "bloop"]], hands: [["sign"], ["sign", "toast"]], t: [6, 18] }),
  d4: R(tall, { clops: [["nope", "bloop"]], hands: [["doors"], ["doors", "sign"]], must: ["warp"], t: [6, 18] }),
  d5: R(flat, { pages: ["sign", "rise", "toast"], must: ["page"], clops: [["nope", "bloop"], ["bloop", "eep"]], hands: [["sign"], ["doors"]], t: [7, 20] }),
  d6: R(tall, { clops: [["nope", "bloop", "dumpling"]], hands: [["toast", "sign"], ["toast", "rise"]], t: [7, 20] }),
  d7: R(tall, { heights: [0, 1, 2], pages: ["sign", "rise"], must: ["page", "warp"], clops: [["nope", "bloop"], ["nope", "eep"]], hands: [["doors"], ["doors", "nudge"]], t: [7, 22] }),
  d8: R(tall, { gate: ["1", "a"], must: ["warp", "gate"], clops: [["nope", "bloop", "eep"], ["nope", "bloop"]], hands: [["doors", "sign"], ["doors", "toast"], ["doors", "rise"]], t: [8, 24] }),
  // 5 clockworks: frost, zuzu, belts
  e3: R(flat, { clops: [["zuzu", "bloop"]], must: ["wake"], hands: [["sign", "frost"], ["sign", "sign"]], t: [6, 20] }),
  e4: R(flat, { belts: [1, 3], must: ["belt"], clops: [["bloop", "bloop"], ["bloop", "eep"]], hands: [["sign", "frost"], ["frost", "nudge"]], t: [6, 20] }),
  e5: R(tall, { gate: ["a"], must: ["gate"], clops: [["bloop", "bloop"], ["bloop", "nope"], ["bloop", "eep"]], hands: [["frost", "sign"]], t: [7, 20] }),
  e6: R(tall, { belts: [1, 2], must: ["wake", "belt"], clops: [["zuzu", "bloop", "nope"], ["zuzu", "bloop", "dumpling"]], hands: [["frost", "sign"], ["frost", "rise"]], t: [7, 22] }),
  e7: R(tall, { gate: ["a", "O"], must: ["wake", "gate"], clops: [["zuzu", "dumpling"], ["zuzu", "bloop", "eep"]], hands: [["frost", "sign"], ["frost", "toast"]], t: [8, 24] }),
  e8: R(tall, { belts: [1, 2], gate: ["a"], must: ["wake", "gate"], clops: [["zuzu", "nope", "bloop"], ["zuzu", "dumpling", "eep"]], hands: [["frost", "sign"], ["frost", "rise"], ["frost", "toast"]], t: [8, 26] }),
  // 6 ramparts: hup, zip, ice, brooms
  f3: R(flat, { ice: [1, 3], clops: [["bloop", "zip"], ["bloop", "bloop"]], hands: [["sign", "hup"]], t: [5, 18] }),
  f4: R(flat, { brooms: [1, 1], must: ["broom"], clops: [["bloop", "zip"], ["bloop", "eep"]], hands: [["sign", "hup"], ["sign", "frost"]], t: [6, 18] }),
  f5: R(tall, { heights: [0, 1, 2], clops: [["zip", "dumpling"], ["zip", "bloop"]], hands: [["hup", "sign"], ["hup", "hup"]], must: ["hup"], t: [6, 18] }),
  f6: R(tall, { ice: [1, 2], water: [0, 1], clops: [["zip", "bloop", "eep"]], hands: [["hup", "sign", "frost"], ["hup", "sign"]], t: [7, 20] }),
  f7: R(tall, { brooms: [1, 2], must: ["broom"], clops: [["zip", "nope", "bloop"]], hands: [["hup", "sign"], ["hup", "toast"], ["sign", "frost"]], t: [7, 22] }),
  f8: R(tall, { ice: [1, 2], brooms: [1, 1], clops: [["zip", "zuzu", "eep"], ["zip", "dumpling", "bloop"]], hands: [["hup", "sign"], ["hup", "frost"], ["hup", "sign", "frost"]], t: [7, 24] }),
  // 7 observatory: swap, sink, gates
  g3: R(tall, { clops: [["dumpling", "eep"], ["nope", "bloop"]], hands: [["swap", "sign"]], must: ["swap"], t: [6, 18] }),
  g4: R(tall, { heights: [0, 1, 2], stairs: 1, clops: [["bloop", "eep"], ["bloop", "nope"]], hands: [["sink", "sign"], ["sink", "rise"]], t: [6, 18] }),
  g5: R(tall, { gate: ["O", "a"], clops: [["dumpling", "zip"], ["dumpling", "eep"]], hands: [["swap", "sign"], ["swap", "sink"]], must: ["swap", "gate"], t: [7, 20] }),
  g6: R(tall, { clops: [["zuzu", "nope", "zip"], ["zuzu", "bloop", "eep"]], hands: [["swap", "sign"], ["swap", "toast"]], must: ["swap", "wake"], t: [7, 22] }),
  g7: R(tall, { heights: [0, 1, 2], brooms: [1, 1], clops: [["zip", "eep", "bloop"], ["nope", "dumpling"]], hands: [["swap", "sink", "sign"], ["sink", "sign"]], t: [7, 22] }),
  g8: R(tall, { gate: ["O"], pages: ["sign", "rise"], must: ["swap", "page", "gate"], clops: [["dumpling", "nope", "bloop"], ["dumpling", "zip"], ["dumpling", "eep"]], hands: [["swap"], ["swap", "sink"], ["swap", "sign"]], t: [8, 26] }),
  h8: { w: [6, 7], h: [6, 7], heights: [0, 0, 1], stairs: 1, solidRoom: 0.35, pillars: [1, 3], must: ["land"], lift: "button", sock: false, clops: [["button", "dumpling", "nope", "zip"], ["button", "dumpling", "nope", "eep"], ["button", "zip", "nope", "eep"]], hands: [["float", "toast"], ["float", "sign"], ["float", "echo"]], t: [5, 24] },
  // 8 tower: float, echo, everything
  h3: R(tall, { heights: [0, 1, 2], clops: [["bloop", "eep"], ["zip", "bloop"]], hands: [["float", "sign"], ["float", "nudge"]], t: [6, 18] }),
  h4: R(tall, { clops: [["bloop", "nope"], ["bloop", "eep"]], hands: [["sign", "echo"], ["rise", "echo"], ["hup", "echo"]], t: [6, 20] }),
  h5: R(tall, { water: [1, 2], belts: [0, 2], clops: [["zip", "nope", "eep"], ["zip", "nope", "bloop"]], hands: [["float", "sign", "echo"], ["float", "toast"]], t: [7, 22] }),
  h6: R(tall, { heights: [0, 1, 2], gate: ["O", "a"], must: ["gate"], clops: [["dumpling", "eep", "zip"], ["dumpling", "nope"]], hands: [["swap", "float", "sign"], ["doors", "float"], ["frost", "float"]], t: [7, 24] }),
  h7: R(tall, { brooms: [0, 1], clops: [["zuzu", "nope", "zip"], ["zuzu", "dumpling", "bloop"], ["zuzu", "nope", "eep"]], hands: [["toast", "echo"], ["float", "sign"], ["frost", "echo"], ["swap", "echo"]], must: ["wake"], t: [8, 26] }),
};
