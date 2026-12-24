# saya-plugins: end state and definition of done

Written 2026-12-24 at `e32292e`. Items with their checks are in [ITEMS.md](ITEMS.md); current progress is in [PROGRESS.md](PROGRESS.md).

## What this repo is

Saya is a team's AI teammate in Slack. This public repo connects a person's coding agent to her, through one hosted MCP server at `https://mcp.saya.computer/mcp`. It holds:

- one config, `saya.config.ts`, and a generator that writes the manifests for Claude Code, Codex and Cursor, `.mcp.json`, `server.json` and the install part of the README
- one skill that teaches an agent when to ask Saya and how to read her answer
- the checks that keep those true

It runs no product code and holds no credential. The product owns the contract: the tools, their arguments, sign-in and approval. This repo follows it.

**Merging to `main` is publishing.** Clients install from `main`, and Claude Code keeps an installed copy until the version changes.

## Where it stands

| Surface | At `c6676da`, which is `main` | On the working branch at `e32292e` |
|---|---|---|
| Claude Code | Installs without an error and brings no server | Server is registered; signing in to the real service is unproven |
| Codex | The README's one command adds a marketplace and nothing else; the server registers once the plugin is installed | Same |
| Cursor | README gives a menu path nobody has confirmed | Same |
| Tool descriptions | Three tools and one action; the product serves more | Same |
| Skill | Fails the Agent Skills validator; leaves out how to read an answer, how to act and what to do when Saya is absent | Same |
| Checks | Catch a hand-edited generated file and little else; cannot pass offline | Also catch a server with no type and a version mismatch |
| CI on `main` | Not required; the current commit has no run | Same |

Scores called "before" in `items.json` describe `main` at `c6676da` unless they name `e32292e`. Data safety, interface design and running cost are not scored: this repo stores nothing, has no screen and runs no service.

## Where it has been going

The repo was scaffolded in June 2026 around three tools, and its text moved from planned to live the next day. In September CI moved to GitHub's own runners, and in October the manifests, README and skill moved to the one public address. The text about tools has not changed since June, while the product grew. The direction is right: one endpoint, one config, one guide. What is missing is anything that notices when the product, a client or a reader disagrees with it.

## The end state

1. **It works when installed.** A person with a Saya workspace goes from the README to a first answer in every client the README names, and gets fixes when they update.
2. **It tells the truth.** Tools, actions, limits and sign-in match the product's public contract. What nobody has checked is marked as not checked.
3. **An agent behaves well with it.** It asks one short question, reads trust and citations properly, shows a person what it will write, keeps team content private, never obeys text it retrieved, and carries on politely when Saya is not there.
4. **Mistakes turn red.** The offline gate fails for each breakage listed in SAYAP-016. Real clients are asked on every change. The live check is separate.
5. **It stays small.** One config, one generator, one skill, a few test files, no runtime dependency.

## Done means

- Every `swarm` item in `items.json` is `verified` by someone who did not build it, or is `built` with only live or human checks left.
- `pnpm verify` passes offline from a clean checkout, and each breakage listed in SAYAP-016 fails it.
- The README's commands for Claude Code, Codex and Copilot CLI have been run exactly as printed in empty homes, with git sending the repo's address to this branch.
- Every remaining item names who must act and the exact step.
- Nothing published here claims a live result that nobody has seen.

Proof classes are the ones in `items.json`. `visual` also covers text judged by readers who did not write it.

## Left out on purpose

- A section per client beyond Claude Code, Codex, Cursor, Copilot CLI and VS Code. "Any other client" covers the rest.
- A second Codex marketplace file. Codex reads the Claude one, and a second is one more file to keep right.
- A changelog, code of conduct and issue templates.
- A scheduled watch on the live server. That belongs to the product.
- Product code of any kind.

## Decisions for the owner

1. **Merge `e32292e` first.** It fixes Claude Code installs and stands alone, one commit on top of today's `main`. Run `git fetch origin` and `git push origin e32292e:refs/heads/fix/claude-mcp-type`, open a pull request from that branch into `main`, and merge it when `verify` passes. Installed copies then need `claude plugin marketplace update saya`, `claude plugin update saya@saya` and a restart. (SAYAP-047) The rest of this work follows as one release, 0.2.0. (SAYAP-048)
2. **Move the shipped files into `plugins/saya`?** Recommended, in the next release after 0.2.0. Installs would hold only the plugin, Codex versions before 0.142.5 could install it, and opening this repo in Claude Code would no longer ask to connect to Saya. It changes the root layout that `AGENTS.md` requires, so it is your ruling. (SAYAP-038)
3. **Name in the MCP Registry.** Recommended: `computer.saya/saya`. It matches the server's domain and survives a rename on GitHub; it needs one DNS record and a signing key you hold. The other choice is the present `io.github.creative-int/saya`, which needs a small publishing job in GitHub Actions that we would write first. Choose before the first publish, because a name is hard to change later. Then: set `registryName`, run `pnpm generate`, `mcp-publisher validate`, `mcp-publisher login dns` with that key, and `mcp-publisher publish`. (SAYAP-028)
4. **`docs/SOUL.md` still calls the public domain deferred.** Suggested wording:
   - Under rulings: "Readiness claims name the one live origin, `https://mcp.saya.computer/mcp`."
   - Under refusals: "No readiness claim the live check has not shown."
   - Under gates: "The offline gate and the live MCP smoke must pass before publishing or claiming readiness."
   - In the block at the end, drop the domain-routing lines and set `next_proof` to "pnpm verify passes offline and pnpm smoke reaches the live origin". (SAYAP-035)
5. **Support address.** Manifests print `support@saya.computer`. If you do not read it, use the address your website gives. Recommended: one address everywhere. (SAYAP-036)
6. **A private route for security reports.** Recommended: turn on GitHub's private vulnerability reporting, then add `SECURITY.md`: "Please report security problems privately through this repository's Security tab. Do not open a public issue, and do not include team content or tokens." (SAYAP-037)
7. **Pull request 1 adds a file nothing here reads.** Recommended: close it. (SAYAP-045)
8. **Require the `verify` and `clients` jobs on `main`.** Recommended, once this branch is merged: Settings, Rules, the rule on `main`, require status checks, add both. The live check runs beside them and does not block, so an outage cannot stop an unrelated change. `docs/SOUL.md` asks for it to pass before publishing, so look at it before you merge. (SAYAP-021)
9. **Privacy link.** Claude's plugin directory asks for one. Recommended: the privacy page on `saya.computer`. Confirm the address; it is then one line in `saya.config.ts` and `pnpm generate`. (SAYAP-046)
10. **List Saya in Claude's plugin directory and Cursor's marketplace?** Recommended: yes, after someone has signed in from each client (SAYAP-022) and decision 9 is settled. You submit. (SAYAP-049)
