/**
 * Canonical source of truth for every Saya install adapter.
 *
 * One config in — every client manifest out. Run `pnpm generate` to (re)emit
 * `.mcp.json`, the Cursor / Codex / Claude Code plugin manifests, the MCP
 * Registry `server.json`, and the README's generated blocks. Never hand-edit the
 * generated files; edit this config and regenerate.
 */

export interface SayaConfig {
	/** Machine-facing id of the plugin and of each client's marketplace. */
	name: string;
	/** Human-facing name. */
	displayName: string;
	version: string;
	/** Short marketing line, printed under the README title. */
	tagline: string;
	/** One sentence for manifests and marketplace cards. The MCP Registry allows 100 characters. */
	shortDescription: string;
	/** Paragraph for the plugin's page in Codex. */
	longDescription: string;
	/** First prompt that Codex offers. It must work on a new connection. */
	defaultPrompt: string;
	homepage: string;
	repository: string;
	license: string;
	owner: { name: string; email: string };
	/** Marketplace category. */
	category: string;
	keywords: string[];
	/** Logo path, repo-relative. */
	logo: string;
	mcp: {
		/** Server key used in `.mcp.json`. */
		id: string;
		/** Remote Streamable HTTP MCP endpoint. */
		url: string;
		/** Client config `type`. Claude Code drops a URL entry that has none. */
		type: "http";
		/** What a connection may ask for at sign-in. The live check compares them with the server. */
		scopes: string[];
	};
	/** Reverse-DNS name for the official MCP Registry server.json. */
	registryName: string;
	/**
	 * What each tool gives a person, in the order the README lists them. The names
	 * must be the ones in `tooling/contract/saya-mcp.json`.
	 */
	tools: Record<string, string>;
	skill: {
		/** Secondary usage-guide skill directory under skills/. */
		name: string;
	};
}

export const saya: SayaConfig = {
	name: "saya",
	displayName: "Saya",
	version: "0.1.1",
	tagline: "Before you guess, ask the team brain.",
	shortDescription:
		"Let your agent ask Saya what your team decided, said and knows in Slack.",
	longDescription:
		"Saya is your team's AI teammate in Slack. Connect her here and your agent can look up what your team decided, said and agreed before it guesses. It can also ask her to save a note, run a skill or schedule one, and a person approves each of those. You need a Slack workspace that has Saya and your own Saya account. You sign in as yourself and choose Read only or Read and act.",
	defaultPrompt:
		"Check that Saya is connected, then ask her what my team decided about a topic I give you.",
	homepage: "https://saya.computer",
	repository: "https://github.com/creative-int/saya-plugins",
	license: "MIT",
	owner: { name: "creative-int", email: "support@saya.computer" },
	category: "Productivity",
	keywords: [
		"saya",
		"mcp",
		"team-memory",
		"slack",
		"agent-context",
		"workspace-context",
		"team-brain",
	],
	logo: "./assets/logo.png",
	mcp: {
		id: "saya",
		url: "https://mcp.saya.computer/mcp",
		type: "http",
		scopes: ["saya.context", "saya.act", "saya.status"],
	},
	registryName: "io.github.creative-int/saya",
	tools: {
		saya_context:
			"Ask what the team decided or knows. Answers come with their sources",
		saya_threads: "Recent conversation in public channels",
		saya_slack_read:
			"A public channel's details, pins, bookmarks, files and canvases",
		saya_memories: "The notes Saya keeps for the workspace",
		saya_skills: "The skills Saya can run",
		saya_automations:
			"Scheduled work: how often it runs, when next, and how it went last",
		saya_activity: "What Saya did lately, and how each run turned out",
		saya_status: "Whether Saya is working, or how one action or run turned out",
		saya_workspace:
			"Which Slack workspace is connected, and when it last synced",
		saya_status_line:
			"One line on what Saya is connected to and how fresh her knowledge is",
		saya_plugins: "The other tools the workspace has connected to Saya",
		saya_analytics: "The workspace in numbers: reach, saved notes, recent runs",
		saya_trust:
			"What was checked and what still needs review. Workspace operators only",
		saya_spend: "What Saya cost in a month. Workspace owners only",
		saya_act:
			"Save a note, run, create or edit a skill, or create or switch an automation. Needs Read and act, and a person approves each action",
	},
	skill: {
		name: "saya-team-brain",
	},
};

export default saya;
