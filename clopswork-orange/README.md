# Clopswork Orange

An isolated, dependency-free prototype for the Clockwork Diorama version of Clops.

Open `index.html` directly or serve the repository and visit `/clopswork-orange/`.

The prototype contains three rooms testing:

1. A visible deterministic movement rule.
2. Coupled bridges, lifts, and delayed machinery.
3. Simultaneous Clops with multiple successful configurations.

Controls:

- Configure mechanisms only in Blueprint mode.
- **Wind** runs the clock automatically.
- **Pause** stops automatic execution.
- **Step one chime** resolves one deterministic beat.
- **Rewind** restores the exact previous snapshot.
- **Return to blueprint** keeps the configuration but resets execution.
- **Reset configuration** restores the authored starting state.
- Keyboard: `Space` winds/pauses, arrow right steps, arrow left rewinds, and `R` returns to blueprint.

See `CLOCKWORK_DIORAMA_PLAN.md` for the design hypothesis and playtest criteria.
