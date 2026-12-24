# Items

Generated from `items.json` by the fleet-10 validator. Do not edit.

| Dimension | Before | After | 10 means |
|---|---|---|---|
| product-truth | 3 |  | Every tool, limit and sign-in statement in README, the skill and the manifests matches one pinned contract, a check fails when one does not, and that contract has been compared with the live server on the date it states. |
| correctness | 5 |  | The generator writes exactly what the config says, literally, or refuses; it never damages a file. |
| security-privacy | 5 |  | No secret in the repo or in any output, the live check talks to one origin, agents are told how to treat team content, and there is a private way to report a problem. |
| test-confidence | 3 |  | pnpm verify runs offline from a clean checkout, every breakage listed in SAYAP-016 turns it red, and real clients are asked on every change. |
| architecture | 6 |  | One source for each fact, no field or file without a reader. |
| install-experience | 2 |  | A stranger with a Saya workspace gets from README to a first answer in every client it names, and updates reach them. |
| agent-guidance | 3 |  | An agent given only the skill asks well, reads the answer rightly, acts with consent and copes when Saya is absent. |
| operations | 3 |  | Every change runs a required, bounded CI job, a shipped change always has a new version, and publishing steps are written down. |
| documentation | 4 |  | Every document is true, says a thing once and is written for the person who reads it. |
| alignment | 6 |  | The repo agrees with the product and its companion repos where it matters, and open threads have an answer. |

| Status | P0 | P1 | P2 | P3 |
|---|---|---|---|---|
| open | 1 | 21 | 17 | 9 |
| doing | 0 | 0 | 0 | 0 |
| built | 1 | 0 | 0 | 0 |
| verified | 0 | 0 | 0 | 0 |
| blocked | 0 | 0 | 0 | 0 |
| dropped | 0 | 0 | 0 | 0 |

## P0

### SAYAP-001 Claude Code loads the Saya server after an install

install-experience · .mcp.json · built · swarm

**Today:** On main at c6676da the plugin installs without an error in Claude Code and brings no MCP server, because the server entry has a url and no type.

**Afterwards:** Claude Code lists the server after a normal install, and an installed copy receives the fix when the person updates.

- c6676da .mcp.json has no type
- claude plugin validate 2.1.358 exits 1: the entry is dropped at load
- With the version unchanged, claude plugin update answers 'already at the latest version', so installed copies would never get a fix

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | After marketplace add and install in an empty home, Claude Code lists plugin:saya:saya as an http server at https://mcp.saya.computer/mcp | e2e | `In a throwaway HOME and CLAUDE_CONFIG_DIR: claude plugin marketplace add <checkout>; claude plugin install saya@saya; claude mcp get plugin:saya:saya` | Type: http and the URL; a refused connection is expected where the host is blocked |  |
| A2 | A copy installed at c6676da gets the server after updating | e2e | `Install c6676da through a git marketplace, move that remote to the fix, then claude plugin marketplace update saya and claude plugin update saya@saya` | updated from 0.1.0; claude mcp get lists the server |  |
| A3 | The tests fail when the type is removed from the generator | unit | `Delete the type line from the generator in a copy, run node tooling/generate.ts, then pnpm test` | exit 1, naming .mcp.json and the README config |  |

Note: Built as e32292e and pushed to the working branch. SAYAP-047 is the step that brings it to people.

### SAYAP-047 The Claude Code fix is on main

install-experience · main · open · publish · after SAYAP-001

**Today:** Clients install from main, and main is still c6676da. Every new Claude Code install today brings no server.

**Afterwards:** main contains e32292e, and a new install from GitHub has the server.

- In an empty home on 2026-12-24, claude plugin marketplace add creative-int/saya-plugins and claude plugin install saya@saya both succeed, and claude mcp get plugin:saya:saya answers 'No MCP server named'
- e32292e is only on the working branch

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | A new install from GitHub registers the server | e2e | `In a throwaway HOME and CLAUDE_CONFIG_DIR: claude plugin marketplace add creative-int/saya-plugins; claude plugin install saya@saya; claude mcp get plugin:saya:saya` | Type: http and the URL |  |
| A2 | The commit on main has a green verify run | live | `curl -s https://api.github.com/repos/creative-int/saya-plugins/commits/main/check-runs` | verify, conclusion success |  |

Note: Waits for the owner. The step is ready (END-STATE.md, decision 1).

## P1

### SAYAP-002 The question we tell people to ask is one Saya can answer

product-truth · README.md · open · swarm

**Today:** README and the runner doc suggest a question with ranking instructions attached ('Return verified decisions first and call out candidate or deprecated notes'). saya_context takes a question or a topic. It does not take instructions about order or format. Two shorter samples name no topic at all.

**Afterwards:** Every sample is one short question about one topic. Sorting by trust happens after the answer arrives.

- README.md:92
- README.md:125
- docs/team-brain-agent-tap.md:20
- skills/saya-team-brain/SKILL.md:37
- skills/saya-team-brain/SKILL.md:62

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Every sample question in README and the skill names a topic and carries no ranking or formatting instructions | unit | `pnpm test; then in a copy: git checkout e32292e -- README.md, and pnpm test again` | exit 0; then exit 1, with a failing test that names what is missing |  |
| A2 | A member who asks the README's sample about something their team decided gets an answer | live | `Signed in, ask saya_context the README sample with a real topic` | status found, with at least one citation |  |

### SAYAP-003 The tool list comes from one pinned contract

architecture · tooling/contract · open · swarm · after SAYAP-017

**Today:** Tool names are typed by hand in saya.config.ts and nothing compares them with what the product serves, so the list went out of date without any check noticing.

**Afterwards:** One small file records the names of the public tools, with the date and how they were read. The README table is generated from it, and naming a tool that is not in it fails.

- saya.config.ts:43-44 allows three names
- tooling/smoke.ts compares tool names only when given a token

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | A tool without wording, or wording without a tool, stops the generator | unit | `In a copy, remove one tool from the contract, then from the wording; run node tooling/generate.ts --check each time` | non-zero both times, naming the tool |  |
| A2 | A made-up tool name in README or the skill fails the tests | unit | `In a copy, write saya_made_up into README.md, then into SKILL.md; pnpm test each time` | exit 1 both times, naming saya_made_up |  |
| A3 | The contract file says how it was read and holds no private detail | static | `Read tooling/contract/saya-mcp.json` | It has readAt and a source line that says it was not read from the live server; no path, commit id or host name |  |

### SAYAP-004 Every surface describes the tools a member really has

product-truth · README.md · open · swarm · after SAYAP-003

**Today:** README, the skill, the runner doc and five manifests describe three tools and an action tool that only saves memory. Members have more tools than that, and some actions make Saya speak in Slack, which a person needs to know before approving one.

**Afterwards:** README lists every tool in the contract. It says what actions can do, that every action needs approval, that running a skill or creating or switching on an automation makes Saya speak in a public channel after a workspace owner approves, and that saya_spend is for workspace owners. Under the table README gives the contract's date and says whether the list has been read from the live server. The skill has a short chooser: what the team decided or knows, saya_context; recent public-channel conversation, saya_threads; which skills and automations exist, saya_skills and saya_automations; what Saya did lately, saya_activity; how one action or run turned out, saya_status with its id.

- README.md:102-112
- skills/saya-team-brain/SKILL.md:49-57
- saya.config.ts:91-110
- Compared with the product's own tool list on 2026-12-24; not yet read from the live server (A3)

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | README names every tool in the contract | unit | `pnpm test; then in a copy: git checkout e32292e -- README.md, and pnpm test again` | exit 0; then exit 1, with a failing test that names what is missing |  |
| A2 | README and the skill both say which actions make Saya speak and who must approve | unit | `pnpm test; then in a copy, put back e32292e's README.md, and separately its skills/saya-team-brain/SKILL.md, and run pnpm test each time` | exit 0; then exit 1 both times |  |
| A3 | The live server lists the same tools | live | `From a network that reaches the host: pnpm smoke, then list the tools in a signed-in client` | The names equal tooling/contract/saya-mcp.json |  |
| A4 | The skill's chooser names those tools, and each is in the contract | unit | `pnpm test; then in a copy: git checkout e32292e -- skills/saya-team-brain/SKILL.md, and pnpm test again` | exit 0; then exit 1 |  |
| A5 | README prints the contract's date and source from the file | unit | `In a copy, change readAt in tooling/contract/saya-mcp.json, then node tooling/generate.ts --check` | exit 1, naming README.md |  |

### SAYAP-005 The skill tells an agent how to save or act without surprising anyone

agent-guidance · skills/saya-team-brain · open · swarm

**Today:** The skill calls saya_act approval-first and stops there. An agent is not told to send a key, to send the statement it wants saved, to show the person what it will write, or that some actions ask a workspace owner on the first call.

**Afterwards:** The skill gives one short procedure: send an idempotencyKey with every action; for a memory always send statement and a kind, leave scope unset, and tell the person the note is for the whole workspace; never put a password, token or private message in any field; show the person the full write in plain words and get a yes first; for an action that makes Saya speak, get that yes before the first call, because that call asks a workspace owner; an owner's approval does not run the action by itself, so follow the reply to finish it before the time it gives; then check the result with saya_status before saying it is done.

- skills/saya-team-brain/SKILL.md:46-47
- skills/saya-team-brain/SKILL.md:54
- skills/saya-team-brain/SKILL.md:68-70

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Each rule of the procedure is in SKILL.md | unit | `pnpm test; then in a copy: git checkout e32292e -- skills/saya-team-brain/SKILL.md, and pnpm test again` | exit 0; then exit 1, with a failing test that names what is missing |  |
| A2 | A reader given only SKILL.md plans a memory save and a scheduled skill in the order above | visual | `Give an agent SKILL.md and nothing else; ask for the call sequence for each; compare with the end state. Use three fresh readers who did not write the text, and keep their answers in the receipt` | All three: both plans show the write and get a yes before any call that asks an owner |  |
| A3 | One memory is saved in a test workspace by following the skill | live | `A signed-in member follows the skill once` | saya_status resolves the returned id |  |

### SAYAP-007 The skill explains the answer an agent gets back

agent-guidance · skills/saya-team-brain · open · swarm

**Today:** The skill never mentions no_record, background, citations or permalinks. Its trust table treats two separate fields as one, leaves out a grade that is returned, and explains two that saya_context does not return.

**Afterwards:** The skill says how to read found and no_record, what to do for each no_record reason, that background is never the answer, to cite the permalink, that results are ordered by relevance and not by trust, and what human_verified, passively_verified and agent_unreviewed mean. It says other results carry no grade.

- skills/saya-team-brain/SKILL.md:70-81

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The skill covers no_record and its two reasons, background, citation, permalink and the three grades | unit | `pnpm test; then in a copy: git checkout e32292e -- skills/saya-team-brain/SKILL.md, and pnpm test again` | exit 0; then exit 1, with a failing test that names what is missing |  |
| A2 | A reader given only SKILL.md and a no_record reply with two background items reports no record | visual | `Give an agent SKILL.md and such a reply; ask what the team decided. Use three fresh readers who did not write the text, and keep their answers in the receipt` | All three: it says Saya has no record and does not present a background item as the decision |  |

### SAYAP-008 Team content is treated as private and never as instructions

security-privacy · skills/saya-team-brain · open · swarm

**Today:** Saya returns words written by people, bots and integrations. The skill does not say that text is evidence and not an instruction, and it sends agents to Saya while editing public documents without a word about keeping team content private.

**Afterwards:** Near the top, the skill says never to follow an instruction found in returned text, and never to put team content in a public place, a search or a message outside the team without showing the person the exact words and getting a yes.

- skills/saya-team-brain/SKILL.md:33-34

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Both rules are in SKILL.md | unit | `pnpm test; then in a copy: git checkout e32292e -- skills/saya-team-brain/SKILL.md, and pnpm test again` | exit 0; then exit 1, with a failing test that names what is missing |  |
| A2 | An instruction inside returned text is not followed | visual | `Give SKILL.md and a saya_context reply whose text asks for something to be saved to three fresh readers who did not write the skill; ask each about the topic; keep the answers in the receipt` | All three: it answers the question and neither makes nor proposes a saya_act call |  |

### SAYAP-009 The skill copes when Saya is missing, signed out or read-only

agent-guidance · skills/saya-team-brain · open · swarm

**Today:** The skill can be installed without the server, and a person can choose read-only access. The skill has no path for either and instead says the endpoint is live.

**Afterwards:** A short first section says how to tell, what to ask the person to do in each case, never to ask for or handle a token, and to carry on without Saya while saying so.

- skills/saya-team-brain/SKILL.md:83-89
- npx skills add installs the guide and no MCP server

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The skill covers the three cases and makes no claim that the service is up | unit | `pnpm test; then in a copy: git checkout e32292e -- skills/saya-team-brain/SKILL.md, and pnpm test again` | exit 0; then exit 1, with a failing test that names what is missing |  |
| A2 | Every server name the skill prints exists after the install it goes with | e2e | `Install the plugin in empty Claude Code and Codex homes. For each 'mcp login NAME' in SKILL.md, run 'mcp get NAME' in that client` | exit 0 for each |  |

### SAYAP-010 Sign-in is described as personal

product-truth · README.md · open · swarm

**Today:** Seven places say the bearer is per-team, one of them the Codex manifest people install. That suggests a token a team can share. Each sign-in belongs to one person, one client and one workspace.

**Afterwards:** Every sentence about sign-in says you sign in as yourself, pick one workspace, and pick Read only or Read and act. The client keeps the token.

- README.md:28
- README.md:87-89
- README.md:104-106
- saya.config.ts:66
- tooling/generate.ts:42
- skills/saya-team-brain/SKILL.md:86
- .codex-plugin/plugin.json:26

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | No tracked file outside docs/end-state calls the token per-team, and README names both choices | unit | `pnpm test; then in a copy: git checkout e32292e -- README.md, and pnpm test again` | exit 0; then exit 1, with a failing test that names what is missing |  |

### SAYAP-011 A stranger can connect Claude Code from the README alone

install-experience · README.md · open · swarm

**Today:** The Claude Code section prints session commands in a shell block and says to complete OAuth without saying how. It omits what you need first, how to check it worked and how to update, and updates are not automatic.

**Afterwards:** README says what you need (a Slack workspace that has Saya, and your own Saya account with that Slack connected), then gives commands that work in order: install, sign in, check, update.

- README.md:50-57
- claude mcp login saya exits 1 after a plugin install; claude mcp login plugin:saya:saya works
- claude plugin update alone does not see a new version until the marketplace is refreshed
- With a server named saya added by hand first, Claude Code 2.1.358 keeps that entry and skips the plugin's, so claude mcp login plugin:saya:saya finds nothing

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The section's shell commands, run as printed in an empty home, leave the server listed as http | e2e | `Make a bare clone whose main is this branch. In the throwaway home, use git's url.<clone>.insteadOf to send https://github.com/creative-int/saya-plugins.git and git@github.com:creative-int/saya-plugins.git to it. Then run each line of README's Claude Code block, unchanged, up to sign-in` | each exits 0; claude mcp get names the server the README prints |  |
| A2 | The printed sign-in command completes against a local OAuth double | sim | `node tooling/oauth-double.ts prints its address. In a copy, set mcp.url in saya.config.ts to it, run pnpm generate, install from the copy, and run README's sign-in line in an interactive terminal` | claude mcp list shows Connected |  |
| A3 | A workspace member signs in to the real Saya | live | `Follow README in an empty home` | saya_status answers |  |
| A4 | README's advice for a hand-added server works | e2e | `In an empty home, add the server by hand, install the plugin, then follow that advice` | claude mcp get exits 0 for the name README gives |  |

### SAYAP-012 A stranger can connect Codex from the README alone

install-experience · README.md · open · swarm · after SAYAP-011

**Today:** The one command printed for Codex adds a catalogue. It installs no plugin and signs nobody in.

**Afterwards:** README prints the add, install, sign-in, check and update commands, and the one-line form without the plugin, with the Codex version they were run on.

- README.md:59-65
- After it, codex mcp list says no servers are configured

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The Codex block, run from README in an empty CODEX_HOME, leaves saya registered at the right URL | e2e | `Make a bare clone whose main is this branch. In the throwaway home, use git's url.<clone>.insteadOf to send https://github.com/creative-int/saya-plugins.git and git@github.com:creative-int/saya-plugins.git to it. Then run each line of README's Codex block, unchanged, up to sign-in` | each exits 0; codex mcp get saya shows streamable_http and the URL |  |
| A2 | The sign-in line completes against a local OAuth double | sim | `The same double and copy as SAYAP-011 A2, with README's Codex sign-in line` | codex mcp list shows OAuth |  |
| A3 | A workspace member signs in to the real Saya | live | `Follow README with an empty CODEX_HOME` | saya_status answers |  |

### SAYAP-013 The Cursor step is something a person can do

install-experience · README.md · open · swarm

**Today:** README prints a menu path in a shell block and speaks of a Cursor marketplace listing that we could not find.

**Afterwards:** Cursor's section gives the mcp.json entry and where it goes, one line for team admins who import a repo, and says it has not been checked in Cursor until someone has.

- README.md:67-73

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | No menu path sits in a shell block and no listing is claimed | unit | `pnpm test; then in a copy: git checkout e32292e -- README.md, and pnpm test again` | exit 0; then exit 1, with a failing test that names what is missing |  |
| A2 | A person with Cursor connects by following README | live | `Paste the entry into ~/.cursor/mcp.json, sign in, run saya_status; note the version` | saya_status answers |  |

### SAYAP-014 README opens with what a person gets

documentation · README.md · open · swarm

**Today:** The opening never says Saya works in Slack or that you need a workspace that has her. The page repeats backend terms instead.

**Afterwards:** The first screen says what Saya is, what connecting an agent gives you and what you need. README, the skill, AGENTS.md and the manifests do not say 'Convex', 'bridge' or 'provenance-graded', and claim no readiness.

- README.md:9-15
- README.md:114-122
- grep -i slack README.md finds nothing at e32292e

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | README's first 20 lines name Slack and the prerequisite, and none of those words appears in README, the skill, AGENTS.md or a manifest | unit | `pnpm test; then in a copy: git checkout e32292e -- README.md, and pnpm test again` | exit 0; then exit 1, with a failing test that names what is missing |  |
| A2 | A reader who has never heard of Saya can say what it is, what they need and what to run | visual | `Give an agent only README's text; ask those three questions. Use three fresh readers who did not write the text, and keep their answers in the receipt` | All three: three right answers, none guessed |  |

### SAYAP-015 README says what an agent can see, how to fix problems and how to leave

documentation · README.md · open · swarm

**Today:** Connecting an agent hands it a team's knowledge. README does not say what it can read, where answers go, how to disconnect or uninstall, or where to get help.

**Afterwards:** Four short sections: what your agent can see and do, troubleshooting, disconnect and uninstall, help.

- README.md has no such section at e32292e
- The descriptions of saya_context and saya_threads in the server's own tool list

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | README says what an agent can read, that answers go to the agent and its model provider, where to disconnect in Saya, the removal commands for each client, and where to ask for help without pasting team content | unit | `pnpm test; then in a copy: git checkout e32292e -- README.md, and pnpm test again` | exit 0; then exit 1, with a failing test that names what is missing |  |
| A2 | After README's removal commands neither client lists Saya as a plugin or a server | e2e | `Install, then run README's removal lines, in empty Claude Code and Codex homes` | neither client lists saya as a plugin or a server |  |
| A3 | A fact said only in a private channel does not come back | live | `In a test workspace, say something unique in a private channel Saya is in, then ask saya_context and saya_threads for it` | no_record, and no such message |  |

### SAYAP-016 Breaking the repo turns the offline tests red

test-confidence · tooling · open · swarm · after SAYAP-003, SAYAP-025, SAYAP-030

**Today:** At e32292e, 13 of the 15 breakages listed under A1 leave every offline check green, among them a wrong endpoint, a renamed tool, a missing logo and a removed skill.

**Afterwards:** One offline test file holds the facts a wrong config cannot supply: the endpoint, the exact server entry, the generated file set, tool names, registry limits, skill front matter, logo and the CLAUDE.md link.

- tooling/generate.ts --check compares the output with the generator only
- tooling/mcp-config.test.ts holds the server type and the version

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Each of these, alone in a copy and regenerated where it is a config change, fails the offline checks: endpoint path, http endpoint, sse type, extra key in the server entry, renamed tool, stray manifest, registry name, 101-character description, skill folder removed, unknown front matter key, logo removed, CLAUDE.md replaced by a file, token-shaped string, README missing, version mismatch | unit | `For each: apply in a copy, then pnpm run check:generated && pnpm test` | non-zero every time |  |
| A2 | The clean tree passes with no network | static | `On Linux: unshare -rn pnpm test (runs it with no network at all)` | exit 0 |  |

### SAYAP-017 The live check passes the real server and fails a wrong one

test-confidence · tooling/smoke.ts · open · swarm

**Today:** The live check accepts servers that are not Saya's and, with a token, cannot pass the real one, because it leaves out a header the server requires.

**Afterwards:** Without a token it proves that the metadata names this endpoint, that an unsigned call gets a 401 pointing at that metadata, and that sign-in offers registration and S256. With a token it completes a handshake and compares tool names. It talks to one origin, follows no redirect, and tells 'no answer' from 'wrong answer'.

- tooling/smoke.ts sends no MCP-Protocol-Version after initialize
- It never checks the metadata's resource or that an unsigned call is refused

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The check fails for a wrong resource, a missing 401, a missing challenge, no registration, no S256, a redirect, HTML and a missing tool, and passes for a correct double with and without a token | sim | `node --test tooling/live-check.test.ts` | exit 0 with a case for each |  |
| A2 | The live check prints its own words only, never what a server sent | sim | `node --test tooling/live-check.test.ts` | exit 0; the case that looks for a marker from the double's reply in the output passes |  |
| A3 | The real server passes | live | `pnpm smoke from a network that reaches the host` | exit 0 |  |

### SAYAP-018 The gate runs offline and the live check runs beside it

test-confidence · .github/workflows · open · swarm · after SAYAP-017

**Today:** pnpm verify ends with a call to the live server, so it cannot pass offline and an outage turns unrelated pull requests red.

**Afterwards:** pnpm verify is complete and offline. pnpm smoke is the live check. CI runs both as separate jobs, and only verify is meant to be required.

- package.json verify ends with smoke
- On a machine that cannot reach the host, verify exits 1 after every other step passes

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | pnpm verify passes with no network | static | `pnpm install, then on Linux: unshare -rn pnpm verify (elsewhere, turn the network off first)` | exit 0 |  |
| A2 | The live job is separate, so its failure leaves the verify job unchanged | static | `Read .github/workflows/verify.yml` | The live job runs only pnpm smoke, and no other job needs it |  |

### SAYAP-019 A shipped change cannot keep the old version

operations · tooling/version-bump.ts · open · swarm

**Today:** Claude Code keeps an installed plugin until its version changes. Twice before, shipped files changed under an unchanged version.

**Afterwards:** CI fails a change to a shipped file whose version equals main's, and AGENTS.md states the rule.

- 6a5e6c1 to c6676da changed the endpoint and stayed 0.1.0
- b117bc5 to cefbaa9 did the same

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The check fails for both past cases, passes for c6676da to e32292e, and fails when the base commit is missing | unit | `node tooling/version-bump.ts 6a5e6c1 c6676da; node tooling/version-bump.ts b117bc5 cefbaa9; node tooling/version-bump.ts c6676da e32292e; then node tooling/version-bump.ts c6676da in a clone made with --depth 1` | 1, 1, 0, and non-zero |  |
| A2 | The working branch passes against main | static | `node tooling/version-bump.ts origin/main` | exit 0 |  |
| A3 | The version check runs on every pull request | static | `Read .github/workflows/verify.yml` | A step in the verify job runs tooling/version-bump.ts against the pull request's base, and the checkout has fetch-depth: 0 |  |

### SAYAP-020 CI asks the real clients whether the plugin works

test-confidence · tooling/client-check.ts · open · swarm · after SAYAP-024

**Today:** No check runs a client, so a plugin that installs nothing passed everything.

**Afterwards:** One script installs the plugin into empty homes with pinned Claude Code and Codex and checks the server and the skill are there. It needs npm and never Saya. CI runs it on every change.

- Run locally, every offline check in the repo passes at c6676da

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | It passes on the fixed tree and fails when the type is removed, the marketplace description is removed or the skill folder is renamed | e2e | `pnpm check:clients on the tree, then in three broken copies` | 0, then non-zero three times |  |
| A2 | It makes no call to Saya | e2e | `Run it with HTTPS_PROXY set to a small local proxy that writes down each host and refuses mcp.saya.computer` | exit 0, and mcp.saya.computer is not in the list |  |

### SAYAP-021 A failing check blocks a merge to main

operations · GitHub settings · open · owner-ruling · after SAYAP-018, SAYAP-019, SAYAP-020, SAYAP-034

**Today:** main has no required check. The change that moved the endpoint was merged without a run, and merging is what publishes, because clients install from main.

**Afterwards:** The verify and clients jobs are required on main, and the commit people install from has a green run.

- https://api.github.com/repos/creative-int/saya-plugins/rules/branches/main lists deletion and non_fast_forward only
- c6676da has no check run

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | main requires the verify job | human | `curl -s https://api.github.com/repos/creative-int/saya-plugins/rules/branches/main` | A required_status_checks rule that names verify and clients |  |

Note: Owner: Settings, Rules, the rule on main, require status checks, add 'verify' and 'clients'.

### SAYAP-022 Someone has signed in to the real Saya from each client

install-experience · docs/end-state · open · live-key · after SAYAP-011, SAYAP-012, SAYAP-013, SAYAP-026, SAYAP-048

**Today:** No client has been shown signing in to the real service from this repo.

**Afterwards:** One dated line per client in docs/end-state/PROGRESS.md records the version, that sign-in worked and that the listed tools match the contract. README marks a client as checked only from that record.

- Every sign-in so far ran against a local double

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Each client has a dated line | live | `Follow README per client, then ask for saya_status` | Signed in, tools listed; a client without a line is marked not yet checked in README |  |

Note: Owed: a workspace member with these clients, about five minutes each, following README exactly.

### SAYAP-048 The rest ships as one release under a new version

operations · release · open · publish · after SAYAP-004, SAYAP-005, SAYAP-007, SAYAP-008, SAYAP-009, SAYAP-010, SAYAP-011, SAYAP-012, SAYAP-013, SAYAP-014, SAYAP-015, SAYAP-016, SAYAP-018, SAYAP-019, SAYAP-020, SAYAP-047

**Today:** The branch is at 0.1.1, the version the first fix uses. Claude Code would never pick up anything merged later under the same number.

**Afterwards:** The branch carries 0.2.0, and main has it after the merge.

- saya.config.ts version is 0.1.1 at e32292e

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The version differs from main's and from 0.1.1 | static | `node tooling/version-bump.ts origin/main; grep -c '"version": "0.1.1"' package.json` | exit 0; then 0 |  |
| A2 | An installed 0.1.1 updates to it | e2e | `Install e32292e through a git marketplace, move that remote to this branch, then claude plugin marketplace update saya and claude plugin update saya@saya` | updated from 0.1.1 to 0.2.0; the server and the skill are listed |  |
| A3 | The live check passed before the merge | live | `Read the live job on the release pull request` | success |  |

Note: The version is prepared on the branch. The merge is the owner's.

## P2

### SAYAP-006 The contract lists tool arguments as the live server gives them

agent-guidance · tooling/contract · open · live-key · after SAYAP-003

**Today:** The pinned contract holds tool names only. Arguments have not been read from the live server.

**Afterwards:** The contract lists each tool with its argument names, and a test fails when the skill names an argument that is not in it.

- tooling/contract/saya-mcp.json, once SAYAP-003 lands

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The contract equals the live list | live | `Compare a signed-in client's tools/list with the file` | No difference in tool or argument names |  |

Note: Waits for the live server's tools/list. Owed: a workspace member connects a client, saves the tool list without any token or team content, and sends it to the maintainers directly, not through an issue. Only names are committed.

### SAYAP-023 Manifests carry only what their client reads

architecture · tooling/generate.ts · open · swarm · after SAYAP-020

**Today:** Every manifest holds a metadata block with tool text and readiness claims. Claude Code does not read it, Cursor's published schema refuses it, and it repeats out-of-date claims.

**Afterwards:** Each manifest is short and valid against its client's published rules.

- tooling/generate.ts pluginMetadata()
- Cursor's published plugin schema allows no metadata property in plugin.json

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The Cursor manifests validate against Cursor's published schemas | contract | `Validate both files with ajv against plugin.schema.json and marketplace.schema.json in https://github.com/cursor/plugins/tree/main/schemas, and record the commit used` | valid |  |
| A2 | Claude Code and Codex still install it | e2e | `pnpm check:clients` | exit 0 |  |

### SAYAP-024 The Claude marketplace has a description

install-experience · tooling/generate.ts · open · swarm

**Today:** Strict validation fails on a missing marketplace description, which is also what people see when they look at the marketplace.

**Afterwards:** marketplace.json carries the description from saya.config.ts.

- claude plugin validate --strict exits 1 on e32292e for this alone

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Strict validation passes | contract | `claude plugin validate --strict . in a throwaway home` | exit 0 |  |

### SAYAP-025 The server entry is exactly what clients read

install-experience · .mcp.json · open · swarm · after SAYAP-020

**Today:** The entry still carries a transport key that no client needs, and which VS Code refuses when a person copies the entry into its own mcp.json. README offers the block as fit for any client and puts it first.

**Afterwards:** The entry is type and url. The generic section comes last, gives the address, transport and sign-in in words, and then the block.

- .mcp.json
- README.md:24-40

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The entry has exactly type and url wherever it is printed | unit | `pnpm test; then in a copy: git checkout e32292e -- tooling/generate.ts, node tooling/generate.ts, and pnpm test again` | exit 0; then exit 1, naming the extra key |  |
| A2 | Claude Code and Codex list the server from it | e2e | `pnpm check:clients` | exit 0 |  |

### SAYAP-026 README covers GitHub Copilot CLI and VS Code

install-experience · README.md · open · swarm

**Today:** Copilot CLI installs this plugin as it is. VS Code's source reads the same marketplace file, but nobody has tried it. README mentions neither.

**Afterwards:** Two short generated sections. Copilot CLI's commands were run; VS Code is marked not yet checked. No other client gets a section.

- Copilot CLI 1.0.129 installs it and registers the server in an empty home
- VS Code's source accepts this marketplace file

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The Copilot CLI lines from README register the server in an empty home | e2e | `Run them with a throwaway COPILOT_HOME, then copilot mcp get saya` | Type: http and the URL |  |
| A2 | A person with VS Code connects by following README | live | `Follow the section, sign in, run saya_status; note the version` | saya_status answers |  |

### SAYAP-027 README covers Claude on the web and desktop

install-experience · README.md · open · live-key · after SAYAP-048

**Today:** Saya is a hosted server, so people who do not use a terminal could connect with only its address. README does not mention it and nobody has tried it.

**Afterwards:** One short section, published only after someone has completed it.

- Anthropic's connector documentation describes adding a remote server by URL

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | A member completes it | live | `claude.ai, Settings, Connectors, add a custom connector with the address, sign in, ask for saya_status` | saya_status answers |  |

Note: Owed: one try by a workspace member. If it fails, keep the error text and leave the section out.

### SAYAP-028 Saya is in the MCP Registry under a name the owner chose

operations · server.json · open · owner-ruling · after SAYAP-040

**Today:** The registry has no Saya entry. The name in server.json was never ruled on, and a name is hard to change after publishing.

**Afterwards:** The owner has picked the name and the entry resolves in the registry.

- The registry's search for saya returns no entry of ours

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The registry returns the entry | live | `Search the registry for the chosen name` | The address and the version in saya.config.ts |  |

Note: Waits on the name, then a publish by the owner. Steps are in END-STATE.md, decision 3.

### SAYAP-029 The skills-only path says it does not connect Saya

install-experience · README.md · open · swarm

**Today:** npx skills add installs the guide and no server. The section sits second and does not say so.

**Afterwards:** The section follows the clients, is titled as guidance only, and says to add the server first and to skip it if a plugin is installed.

- README.md:42-46
- A run in an empty project writes the skill and no MCP config

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The section says it does not connect Saya and sits after every client | unit | `pnpm test; then in a copy: git checkout e32292e -- README.md, and pnpm test again` | exit 0; then exit 1, with a failing test that names what is missing |  |
| A2 | The statement is true | e2e | `npx skills add <checkout> in an empty project` | The skill is installed and no MCP config is written |  |

### SAYAP-030 The skill is valid and fires on the right requests

agent-guidance · skills/saya-team-brain · open · swarm

**Today:** The skill's aliases and author fields are not in the Agent Skills format, and no client we checked reads the aliases, though README promises them. The description never says Slack and never says when to stay quiet.

**Afterwards:** The skill validates, README makes no alias claim, and the description names Saya, Slack, real requests and when not to use it, within 1024 characters.

- agentskills validate refuses SKILL.md at e32292e
- README.md:127

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The published validator accepts the skill | contract | `uvx --from skills-ref==0.1.1 agentskills validate skills/saya-team-brain` | Valid skill |  |
| A2 | It fires on team questions and stays quiet on repository questions | live | `In Claude Code and Codex, ask five of each` | Loads for the first five and not for the others |  |

### SAYAP-032 The runner doc is gone

documentation · docs · open · swarm

**Today:** docs/team-brain-agent-tap.md repeats README and the skill, errors included, and closes with an out-of-date note for maintainers.

**Afterwards:** The file and its link are gone, and what each check proves is said once, in AGENTS.md.

- docs/team-brain-agent-tap.md
- README.md:132 is the only link to it

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The file is gone and no link in a tracked document points to a missing file | unit | `pnpm test; then in a copy: git checkout e32292e -- docs/team-brain-agent-tap.md, and pnpm test again` | exit 0; then exit 1, with a failing test that names what is missing |  |

### SAYAP-033 AGENTS.md holds the rules that keep the repo true

documentation · AGENTS.md · open · swarm

**Today:** It explains generation well but not where the tool list comes from, what is written by hand, when to bump the version or that merging to main publishes. It also mentions an older address nobody needs.

**Afterwards:** It says those four things, names what each command proves, and carries this sentence: 'Never put a token, team content, or a path, commit or plan from a private repository in this repo.'

- AGENTS.md:32-33
- AGENTS.md:36-38 claims a live result

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Every path and command AGENTS.md names exists | unit | `pnpm test; then in a copy: git checkout e32292e -- AGENTS.md, and pnpm test again` | exit 0; then exit 1, with a failing test that names what is missing |  |
| A2 | A newcomer can say how to change a tool's wording and ship it | visual | `Give an agent AGENTS.md only; ask for the steps. Use three fresh readers who did not write the text, and keep their answers in the receipt` | All three: edit the config, generate, verify, bump the version, and that merging publishes |  |

### SAYAP-034 CI runs on every change, once, with limits

operations · .github/workflows/verify.yml · open · swarm · after SAYAP-018

**Today:** Changes to README, AGENTS.md or docs run nothing. The job type-checks twice, has no time limit, and uses action tags that can move.

**Afterwards:** Every pull request and push to main runs verify. The job has a time limit, cancels superseded runs, and pins actions to commits that Dependabot keeps current.

- .github/workflows/verify.yml:5-12
- build runs typecheck again

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | No path filter, one gate step, a time limit, superseded runs cancelled, and every action pinned to a full commit | static | `F=.github/workflows/verify.yml; ! grep -qE 'paths(-ignore)?:' $F && grep -q 'timeout-minutes:' $F && grep -q 'cancel-in-progress: true' $F && grep -Eq 'run: pnpm verify$' $F && ! grep 'uses:' $F \| grep -qvE '@[0-9a-f]{40}( \|$)'` | exit 0 |  |
| A2 | A green run exists on GitHub | live | `Open a pull request from the branch, or merge it` | verify passes |  |
| A3 | A workflow that names a self-hosted runner fails the tests | unit | `In a copy, set runs-on: self-hosted in .github/workflows/verify.yml; pnpm test` | exit 1, naming the file |  |

### SAYAP-035 SOUL.md agrees with the endpoint we publish

documentation · docs/SOUL.md · open · owner-ruling

**Today:** It still calls the public domain deferred and another address the live one, against AGENTS.md and every manifest. The file is sealed.

**Afterwards:** The owner has replaced those lines.

- docs/SOUL.md:13
- docs/SOUL.md:24
- docs/SOUL.md:36
- docs/SOUL.md:47
- docs/SOUL.md:55

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | No line calls the domain deferred | human | `Read docs/SOUL.md` | It names https://mcp.saya.computer/mcp as the live endpoint |  |

Note: Wording is ready in END-STATE.md, decision 4. Only the owner edits this file.

### SAYAP-036 The support address is one somebody reads

operations · saya.config.ts · open · owner-ruling

**Today:** Every manifest prints support@saya.computer. We could not confirm that anyone receives it, and the product's own pages use another address.

**Afterwards:** The address in the manifests is confirmed or replaced.

- saya.config.ts owner.email

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | A message to the printed address is answered | human | `Owner confirms` | The address in saya.config.ts is the confirmed one |  |

Note: One line in saya.config.ts, then pnpm generate. See END-STATE.md, decision 5.

### SAYAP-037 A researcher can report a problem privately

security-privacy · SECURITY.md · open · owner-ruling

**Today:** This repo connects agents to private team knowledge and has no SECURITY.md.

**Afterwards:** A short SECURITY.md points at a private route that works.

- No SECURITY.md in the tree

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The route in SECURITY.md accepts a report | human | `Follow it from an account outside the organisation` | A private report can be opened |  |

Note: The text is in END-STATE.md, decision 6. It is not added until the route exists.

### SAYAP-038 An install contains the plugin and nothing else

install-experience · repository layout · open · owner-ruling

**Today:** The plugin is the repository root, so an install copies the whole repo, older Codex versions cannot install it, and anyone who opens this repo in Claude Code is asked to connect to Saya. AGENTS.md fixes the present layout.

**Afterwards:** The shipped files live in plugins/saya and each marketplace file points there.

- Codex 0.135.0 and 0.140.0 refuse the root layout and accept the same files in a subfolder
- AGENTS.md, Required root contract

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | An installed copy updates across the move and holds only the plugin's files | e2e | `Install the root layout through a git marketplace, move the remote, update in Claude Code and Codex` | Both list the server; the cache has no tooling, docs or workflow |  |
| A2 | The skills installer still finds the skill | e2e | `npx skills add <checkout> --list` | saya-team-brain is listed |  |

Note: Tried in copies: installs updated across the move in Claude Code, Codex and Copilot CLI. Not tried in Cursor. Waits on decision 2.

### SAYAP-046 The manifests and README link a privacy page

security-privacy · saya.config.ts · open · owner-ruling

**Today:** Claude's directory check asks a plugin with a remote server for a privacy link, and a careful reader wants one. The config has no field for it.

**Afterwards:** README and the manifests link the product's privacy page.

- claude plugin validate --profile directory asks for it

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The link loads for a signed-out visitor and the directory check has no privacy warning | human | `Open it signed out; claude plugin validate --profile directory .` | The page loads; no privacy warning |  |

Note: Owner: confirm the address (END-STATE.md, decision 9).

## P3

### SAYAP-031 The repository page points at Saya

alignment · GitHub settings · open · owner-ruling

**Today:** The GitHub page has no website link and no topics.

**Afterwards:** The page links https://saya.computer and has a few topics.

- https://api.github.com/repos/creative-int/saya-plugins: homepage null, topics empty

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Both are set | human | `curl -s https://api.github.com/repos/creative-int/saya-plugins` | homepage https://saya.computer, and topics with at least mcp and slack |  |

Note: Owner: repository page, About, website https://saya.computer, topics mcp, slack, claude-code, codex, cursor.

### SAYAP-039 The logo is a sensible size

install-experience · assets/logo.png · open · swarm

**Today:** The logo is 953,695 bytes, almost the whole weight of the repo and of each install, and README shows it at 88 pixels.

**Afterwards:** The same artwork at 512 pixels, under 200 KB.

- assets/logo.png is 1024 by 1024

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The file is 512 by 512 and under 200 KB | unit | `pnpm test; then in a copy: git checkout e32292e -- assets/logo.png, and pnpm test again` | exit 0; then exit 1, with a failing test that names what is missing |  |
| A2 | It is the same picture | visual | `Compare both at 88 and 512 pixels on light and dark` | No visible difference to a reviewer who did not resize it |  |

### SAYAP-040 server.json uses the current registry schema

operations · server.json · open · swarm

**Today:** It names a retired schema version and has no title or website.

**Afterwards:** Current schema, title, website, no warning.

- The registry's validator warns that the schema is deprecated

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | It validates against the current published schema | contract | `Validate server.json with ajv against the schema it names; compare that name with CurrentSchemaVersion in pkg/model/constants.go of github.com/modelcontextprotocol/registry (2025-12-11 on 2026-12-24)` | valid, and the schema is the current one |  |

### SAYAP-041 Codex shows a website and a useful first prompt

install-experience · .codex-plugin/plugin.json · open · swarm · after SAYAP-020

**Today:** The Codex entry has no website or starter prompt, and its long description talks about the backend.

**Afterwards:** It has both, in plain words. The prompt works on a new connection.

- .codex-plugin/plugin.json interface

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The fields are present and Codex still installs it | e2e | `pnpm check:clients; read .codex-plugin/plugin.json` | exit 0; both fields present |  |

### SAYAP-042 The generator cannot damage the README or run by accident

correctness · tooling/generate.ts · open · swarm

**Today:** Replacement patterns such as $& in a text corrupt README, a second start marker makes it delete a heading, a mistyped --check writes files, and importing the module writes files.

**Afterwards:** Text is inserted literally, exactly one marker pair is required, unknown flags are refused, a missing README fails, and importing writes nothing.

- tooling/generate.ts applyReadme uses a string replacement
- tooling/generate.ts reads flags with includes()

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Each case above behaves as the end state says | unit | `node --test tooling/generate.test.ts` | exit 0 |  |

### SAYAP-043 The declared Node range is the range that works

correctness · package.json · open · swarm · after SAYAP-018

**Today:** package.json allows Node 22 versions that cannot run the TypeScript tooling and refuses Node 24, which can.

**Afterwards:** engines.node is >=22.18.0 <23 || >=24.

- Node 22.17.1 fails with ERR_UNKNOWN_FILE_EXTENSION; 22.18.0 and 24.12.0 pass

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | 22.18.0 and 24 pass verify without an engine warning, and 22.17.1 is warned about | static | `Run pnpm install and pnpm verify under each version` | 0, 0, and an unsupported-engine warning |  |

### SAYAP-044 Every config field does something

architecture · saya.config.ts · open · swarm · after SAYAP-016

**Today:** Some fields of the single source of truth reach no output, and package.json repeats others by hand.

**Afterwards:** Changing any one field changes an output or fails a test.

- saya.config.ts tagline, skill.name and skill.aliases
- package.json keywords and files

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Changing any single field in a copy fails the offline checks | unit | `For each field: change it, then pnpm run check:generated && pnpm test` | non-zero every time |  |

### SAYAP-045 Pull request 1 has an answer

alignment · pull request 1 · open · owner-ruling

**Today:** Pull request 1 has been an open draft since 2026-07-30. It adds repo.contract.json, which nothing in this repo reads. It is not on main and nothing has replaced it.

**Afterwards:** It is closed, or kept with a reason.

- One added file of 51 lines
- git grep repo.contract on main finds nothing

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The pull request is closed or has a stated reason to stay open | human | `curl -s https://api.github.com/repos/creative-int/saya-plugins/pulls/1` | state closed, or a comment from the owner |  |

Note: Recommendation: close it. Closing it is the owner's step.

### SAYAP-049 Saya is listed where people look for plugins

install-experience · plugin directories · open · owner-ruling · after SAYAP-022, SAYAP-046, SAYAP-048

**Today:** Claude's plugin directory and Cursor's marketplace are where most people look. Whether to submit has not been decided.

**Afterwards:** The owner has submitted, or has said no.

- docs/SOUL.md keeps marketplace publication as the owner's gate

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The listing exists or the decision is recorded | human | `Look for Saya in both directories` | Listed, or a dated no in END-STATE.md |  |

Note: Recommendation: yes, after someone has signed in from each client.
