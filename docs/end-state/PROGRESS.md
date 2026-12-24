# Progress

Newest first. To resume: read this, then the `open` and `built` items in `items.json`.

## 2026-12-24: definition

- Every tracked file was read. Each finding was checked by a second reader before it became an item, and two critics then checked the whole definition.
- The Claude Code fix, `e32292e`, was pushed ahead of the definition as its own commit so that it can be merged alone. Leave it as it is.
- Baseline at `e32292e`: drift check, typecheck, tests, build and help pass. `pnpm smoke` cannot run here, because this container may not reach `mcp.saya.computer`.
- Next, in this order: the live check and the offline gate (017, 018); the marketplace description and the client check (024, 020); the contract, the generator and the manifests (003, 042, 025, 023, 040, 041); README and the skill; the offline tests, the version check and CI (016, 044, 019, 034); then an independent review. All of it ships as 0.2.0.
