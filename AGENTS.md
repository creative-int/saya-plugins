# Saya plugins: agent guide

This public repo connects coding agents to Saya, a team's AI teammate in Slack,
through one hosted MCP server. It holds the plugin manifests for Claude Code,
Codex and Cursor, `.mcp.json`, the MCP Registry entry `server.json`, and one skill,
`saya-team-brain`. The connection is the product here, and the skill is its guide.

## The one rule: generate, don't hand-edit

`saya.config.ts` is the **single source of truth** for our words, the address and
the version. `tooling/contract/saya-mcp.json` pins the names of the tools the
server offers. `tooling/generate.ts` writes everything else from those two:

```sh
pnpm generate     # write every generated file
pnpm verify       # drift check, typecheck, tests and help, all offline
```

- **Generated, never edit:** `.mcp.json`, `.claude-plugin/*`, `.codex-plugin/*`,
  `.cursor-plugin/*`, `server.json`, and the `AUTO-GENERATED` blocks in `README.md`.
- **Written by hand:** the rest of `README.md`, `skills/`, this file.
- **Sealed:** `docs/SOUL.md`. Only the owner edits it.

## Releasing

**Merging to `main` publishes.** Clients install from `main`, and there is no other
release step.

Claude Code keeps an installed plugin until its version changes. When you change a
file that people install (`.mcp.json`, a manifest, `skills/` or `assets/`), raise
`version` in `saya.config.ts` and `package.json` in the same change.
`pnpm check:version origin/main` tells you when you forgot.

## What each check proves

| Command | Proves | Needs |
| --- | --- | --- |
| `pnpm verify` | The files are right and agree with each other | Nothing, works offline |
| `pnpm check:clients` | Real Claude Code and Codex install the plugin and see the server and the skill | npm, never Saya |
| `pnpm check:version` | A change to installed files has a new version | Git history |
| `pnpm smoke` | The live address answers as Saya and offers sign-in | The live server |

Claim only what a check has shown. A signed-in answer from the real Saya is claimed
only from a dated line in `docs/end-state/PROGRESS.md`.

## Changing things

- **A tool's wording:** edit it in `saya.config.ts`, then run `pnpm generate`.
- **The tool list:** it follows the product. Change the contract file only from a
  real tool list, and set `readAt` and `source` to say when and how you read it.
  The generator stops when a tool has no wording or wording has no tool.
- **A client:** add its steps to `installClients` in `tooling/clients.ts`, and its
  manifest to `tooling/render.ts` if it needs one. Run the steps as printed before you
  say they were checked.
- **The skill:** keep every rule the tests look for. An agent cannot
  guess any of them.

## Never publish

Never put a token, team content, or a path, commit or plan from a private
repository in this repo.

## Platform posture

tooling — saya plugins repo; no product runtime surface.

## Repository shape

This repo uses the `agent-plugin-companion` profile, not the full app layout. It
must keep:

- `AGENTS.md` plus `CLAUDE.md -> AGENTS.md`
- `README.md`, `LICENSE`, `package.json`, `pnpm-lock.yaml`, `tsconfig.json`,
  `.nvmrc`, `.gitignore`, `.github/workflows/verify.yml`
- `saya.config.ts`, `tooling/` and `skills/`
- the generated client files: `.mcp.json`, `server.json`, `.claude-plugin/`,
  `.codex-plugin/`, `.cursor-plugin/`

It leaves out on purpose: `apps/`, `packages/`, `TESTING.md`, `knip.json`,
`codecov.yml`, `biome.json`, `turbo.json`, `pnpm-workspace.yaml` and `.npmrc`,
until it grows into a workspace or needs a private package.
