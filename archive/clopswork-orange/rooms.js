(function () {
  "use strict";

  const tiles = {
    floor: { label: "Stone floor", color: "#625867" },
    upper: { label: "Raised floor", color: "#827389", elevation: 2 },
    goal: { label: "Clop cradle", color: "#54b88b", goal: true },
    turn: { label: "Turntable", color: "#d88946", turntable: true },
    plate: { label: "Delayed plate", color: "#d4aa4c", plate: true },
    gate: { label: "Clock gate", color: "#9b5260", gate: true },
    liftWest: { label: "West lift", color: "#6885a8", lift: "west" },
    liftEast: { label: "East lift", color: "#6885a8", lift: "east" },
    bridgeWest: { label: "West bridge socket", color: "#56aeb2", bridge: "west", elevation: 2 },
    bridgeEast: { label: "East bridge socket", color: "#56aeb2", bridge: "east" },
  };

  const rooms = [
    {
      id: "turntable-tea", number: 1, title: "Turntable Tea",
      brief: "One Walker, one decision. Point the brass turntable so the Clop reaches its cradle instead of confidently walking off the workshop.",
      objective: "The pink Walker must reach the green cradle.", maxChimes: 6,
      bounds: { width: 4, height: 4 },
      configuration: { table: "east" },
      controls: [{ id: "table", label: "Brass turntable", type: "direction", options: ["north", "east"], help: "A Clop adopts this facing after arriving." }],
      cells: [
        [1, 0, "goal"], [1, 1, "floor"], [0, 2, "floor"], [1, 2, "turn", { control: "table" }], [2, 2, "floor"],
      ],
      clops: [{ id: "pippa", name: "Pippa", kind: "walker", color: "#ff8cb7", x: 0, y: 2, direction: "east" }],
      solutions: [{ table: "north" }],
    },
    {
      id: "counterweight-courtesy", number: 2, title: "The Counterweight Courtesy",
      brief: "The bridge can serve only one side at a time. Let the Heavy Clop politely operate the delayed machinery after the Walker has crossed.",
      objective: "Both Clops must reach their own cradles. The west route needs the high lift and the bridge first.", maxChimes: 8,
      bounds: { width: 5, height: 7 },
      configuration: { liftHigh: "west", bridgeSide: "west", heavyTable: "west" },
      controls: [
        { id: "liftHigh", label: "Counterweight", type: "choice", options: ["west", "east"], help: "Raising one lift lowers its partner." },
        { id: "bridgeSide", label: "Sliding bridge", type: "choice", options: ["west", "east"], help: "A delayed plate slides it to the opposite socket." },
        { id: "heavyTable", label: "Heavy turntable", type: "direction", options: ["north", "west"], help: "North visits the delayed machinery; west attempts the bridge immediately." },
      ],
      cells: [
        [0, 4, "floor"], [0, 3, "floor"], [0, 2, "liftWest"], [0, 1, "upper", { exitDirection: "east" }], [1, 1, "bridgeWest"], [2, 1, "goal", { goalFor: "pippa" }],
        [4, 6, "floor"], [4, 5, "floor"], [4, 4, "floor"], [4, 3, "turn", { control: "heavyTable" }], [4, 2, "plate", { exitDirection: "south", action: "toggleBridgeAndLifts" }], [3, 3, "bridgeEast"], [2, 3, "goal", { goalFor: "mungo" }],
      ],
      clops: [
        { id: "pippa", name: "Pippa", kind: "walker", color: "#ff8cb7", x: 0, y: 4, direction: "north" },
        { id: "mungo", name: "Mungo", kind: "heavy", color: "#ae91ff", x: 4, y: 6, direction: "north" },
      ],
      solutions: [{ liftHigh: "west", bridgeSide: "west", heavyTable: "north" }],
    },
    {
      id: "one-appointment", number: 3, title: "Three Clops, One Appointment",
      brief: "The central Walker waits at a closed gate. Either assistant can take the long route to a delayed plate while the other takes a short route home.",
      objective: "Open the central gate and deliver all three Clops. There is more than one successful configuration.", maxChimes: 9,
      bounds: { width: 6, height: 5 },
      configuration: { sleepyTable: "east", heavyTable: "west", gateOpen: false },
      controls: [
        { id: "sleepyTable", label: "Sleepy turntable", type: "direction", options: ["north", "east"], help: "North operates the delayed plate; east is the short route." },
        { id: "heavyTable", label: "Heavy turntable", type: "direction", options: ["north", "west"], help: "North operates another delayed plate; west is the short route." },
      ],
      cells: [
        [0, 1, "floor"], [1, 1, "floor"], [2, 1, "gate"], [3, 1, "floor"], [4, 1, "goal", { goalFor: "pip" }],
        [1, 4, "floor"], [1, 3, "turn", { control: "sleepyTable" }], [2, 3, "goal", { goalFor: "snooze" }], [1, 2, "plate", { exitDirection: "west", action: "openGate" }], [0, 2, "goal", { goalFor: "snooze" }],
        [4, 4, "floor"], [4, 3, "turn", { control: "heavyTable" }], [3, 3, "goal", { goalFor: "mungo" }], [4, 2, "plate", { exitDirection: "east", action: "openGate" }], [5, 2, "goal", { goalFor: "mungo" }],
      ],
      clops: [
        { id: "pip", name: "Pip", kind: "walker", color: "#55ddd0", x: 0, y: 1, direction: "east" },
        { id: "snooze", name: "Snooze", kind: "sleepy", color: "#62aef2", x: 1, y: 4, direction: "north" },
        { id: "mungo", name: "Mungo", kind: "heavy", color: "#ae91ff", x: 4, y: 4, direction: "north" },
      ],
      solutions: [
        { sleepyTable: "east", heavyTable: "north" },
        { sleepyTable: "north", heavyTable: "west" },
        { sleepyTable: "north", heavyTable: "north" },
      ],
    },
  ];

  window.CLOCKWORK_CONTENT = { version: 1, tiles, rooms };
})();
