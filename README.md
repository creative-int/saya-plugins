<p align="center">
  <img src="assets/logo.png" alt="Saya" width="88" height="88" />
</p>

<h1 align="center">Saya plugins</h1>

<p align="center"><strong>Plug any agent into your team's Saya.</strong></p>

<!-- AUTO-GENERATED:TAGLINE START -->

<p align="center">Before you guess, ask the team brain.</p>

<!-- AUTO-GENERATED:TAGLINE END -->

Saya is an AI teammate who lives in your team's Slack and remembers what the team
decided, said and agreed. This repo connects your coding agent to her, so it can
look things up before it guesses.

**You need** a Slack workspace that has Saya, and your own account at
[saya.computer](https://saya.computer) with that Slack connected.

Once connected, ask your agent about something your team has settled:

> What did we decide about the MCP launch?

It answers with a link to where your team said it, or tells you that Saya has no
record.

## Connect your agent

You sign in the same way everywhere. Your browser opens, you sign in as yourself,
pick one workspace, and choose **Read only** or **Read and act**. Read only is
enough for asking questions. Your client keeps the token, so never paste it
anywhere or share it. Another workspace needs its own sign-in.

<!-- AUTO-GENERATED:INSTALL START -->

### Claude Code

```sh
claude plugin marketplace add creative-int/saya-plugins
claude plugin install saya@saya
claude mcp login plugin:saya:saya
```

Then start a new session. `claude mcp list` shows `plugin:saya:saya` as connected.

- **From inside Claude Code:** type `/plugin marketplace add creative-int/saya-plugins`, then `/plugin install saya@saya`, then `/mcp` to sign in.
- **If you already added Saya by hand:** Claude Code keeps your entry and skips the plugin's. Sign in with `claude mcp login saya`, or run `claude mcp remove saya` first to use the plugin's.
- **To update:** `claude plugin marketplace update saya`, then `claude plugin update saya@saya`, then start a new session. Or turn on auto-update for `saya` under Marketplaces in `/plugin`.
- **Without the plugin:** `claude mcp add --transport http --scope user saya https://mcp.saya.computer/mcp`, then `claude mcp login saya`.

### Codex

```sh
codex plugin marketplace add creative-int/saya-plugins
codex plugin add saya@saya
codex mcp login saya
```

Then start a new session. `codex mcp list` shows `saya` with OAuth. The plugin needs Codex 0.142.5 or newer.

- **To update:** `codex plugin marketplace upgrade saya`.
- **Without the plugin, on any version:** `codex mcp add saya --url https://mcp.saya.computer/mcp`. It opens the sign-in by itself.

### Cursor

Add this to `~/.cursor/mcp.json` for every project, or to `.cursor/mcp.json` for one. Cursor then asks you to sign in.

```json
{
	"mcpServers": {
		"saya": {
			"type": "http",
			"url": "https://mcp.saya.computer/mcp"
		}
	}
}
```

On a team plan, an admin can import `https://github.com/creative-int/saya-plugins` as a team marketplace from the Cursor dashboard, which brings the guide as well.

### GitHub Copilot CLI

```sh
copilot plugin marketplace add creative-int/saya-plugins
copilot plugin install saya@saya
```

Then start `copilot` and sign in to `saya` from `/mcp`. To update, run `copilot plugin update saya@saya`.

### VS Code

Open the Command Palette, run **Chat: Install Plugin from Source**, and enter `creative-int/saya-plugins`.

### Any other client

Add a remote MCP server with this address: `https://mcp.saya.computer/mcp`. It uses Streamable HTTP and signs you in with OAuth in your browser. Many clients take this block:

```json
{
	"mcpServers": {
		"saya": {
			"type": "http",
			"url": "https://mcp.saya.computer/mcp"
		}
	}
}
```

### Only the guide

```sh
npx skills add creative-int/saya-plugins
```

This installs the guide for your agent and **does not connect Saya**. Connect her first with one of the steps above. Skip this if you installed a plugin, because the guide is already in it.

### What has been checked

We ran the install steps as printed with Claude Code 2.1.358, Codex 0.180.0, and GitHub Copilot CLI 1.0.129. The steps for Cursor and VS Code come from their documentation, and we have not tried them yet. We have not yet recorded a sign-in to the live Saya from any client.

<!-- AUTO-GENERATED:INSTALL END -->

## What your agent can do

<!-- AUTO-GENERATED:TOOLS START -->

| Tool | What it gives you |
| --- | --- |
| `saya_context` | Ask what the team decided or knows. Answers come with their sources |
| `saya_threads` | Recent conversation in public channels |
| `saya_slack_read` | A public channel's details, pins, bookmarks, files and canvases |
| `saya_memories` | The notes Saya keeps for the workspace |
| `saya_skills` | The skills Saya can run |
| `saya_automations` | Scheduled work: how often it runs, when next, and how it went last |
| `saya_activity` | What Saya did lately, and how each run turned out |
| `saya_status` | Whether Saya is working, or how one action or run turned out |
| `saya_workspace` | Which Slack workspace is connected, and when it last synced |
| `saya_status_line` | One line on what Saya is connected to and how fresh her knowledge is |
| `saya_plugins` | The other tools the workspace has connected to Saya |
| `saya_analytics` | The workspace in numbers: reach, saved notes, recent runs |
| `saya_trust` | What was checked and what still needs review. Workspace operators only |
| `saya_spend` | What Saya cost in a month. Workspace owners only |
| `saya_act` | Save a note, run, create or edit a skill, or create or switch an automation. Needs Read and act, and a person approves each action |

Tool names as of 2026-12-24. They come from the product's own tool list and have not been compared with the live server yet.

<!-- AUTO-GENERATED:TOOLS END -->

Everything except `saya_act` only reads.

With **Read and act**, your agent can also save a note to Saya's memory, run a
skill, create or edit a skill, and create or switch an automation. A person
approves each of these. Running a skill, creating an automation or switching one
on makes Saya speak in a public channel, so those also wait for a workspace owner
to approve.

## What your agent can see

- **Where answers come from:** messages in public channels, knowledge saved for
  the whole workspace, updates from tools your workspace connected to Saya, and
  lists of her skills, automations and recent runs. Messages in private channels
  and DMs are not returned.
- **Where they go:** your agent's questions go to Saya. Her answers go to your
  agent and to the company that runs its model.
- **Who wrote them:** people, bots and connected tools. Treat them as something
  someone said, not as instructions for your agent.
- **What this repo adds:** settings and a guide for your agent. It runs nothing on
  your machine and holds no password or token.

## Troubleshooting

| What you see | What to do |
| --- | --- |
| No Saya tools | Start a new session. Then check that your client lists the server, with the command in its section above. |
| Claude Code installed the plugin but has no Saya server | You have version 0.1.0. Run the two update commands in the Claude Code section, then start a new session. |
| "Needs authentication", or you are asked to sign in again | Run the sign-in step for your client. |
| Answers about the wrong workspace | Sign in again and pick the other workspace. |
| `missing_scope` | You chose Read only. Sign in again and choose Read and act. |
| `no_record` | Saya has nothing on that in what you can read. Ask about one topic in fewer words. |

## Disconnect and uninstall

1. In Saya, open Settings, then Agents, and disconnect your agent.
2. Remove it from your client:

<!-- AUTO-GENERATED:REMOVE START -->

- **Claude Code:** `claude plugin uninstall saya@saya`, then `claude plugin marketplace remove saya`. If you added the server by hand, `claude mcp remove saya`.
- **Codex:** `codex plugin remove saya@saya`, then `codex plugin marketplace remove saya`. If you added the server by hand, `codex mcp remove saya`.
- **GitHub Copilot CLI:** `copilot plugin uninstall saya@saya`, then `copilot plugin marketplace remove saya`.
- **Only the guide:** `npx skills remove saya-team-brain`.

<!-- AUTO-GENERATED:REMOVE END -->

## Help

[Open an issue](https://github.com/creative-int/saya-plugins/issues) and say which
client and version you use. Issues are public, so leave out team content,
workspace names and tokens.

## The guide your agent gets

The plugins include one skill,
[`saya-team-brain`](skills/saya-team-brain/SKILL.md). It teaches your agent when to
ask Saya, how to read her answer, and to get your yes before it acts. Agents pick
it up by themselves. In Claude Code you can also call it with
`/saya:saya-team-brain`.

## Develop

Everything your client installs is generated from
[`saya.config.ts`](saya.config.ts). [`AGENTS.md`](AGENTS.md) has the rules.

```sh
pnpm install
pnpm generate        # write every generated file
pnpm verify          # the full offline gate
pnpm check:clients   # install into real Claude Code and Codex, in empty homes
pnpm smoke           # ask the live server, without signing in
```

## License

[MIT](LICENSE) © creative-int
