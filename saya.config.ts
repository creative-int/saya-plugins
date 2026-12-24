/**
 * Canonical source of truth for every Saya install adapter.
 *
 * One config in — every client manifest out. Run `pnpm generate` to (re)emit
 * `.mcp.json`, the Cursor / Codex / Claude Code plugin manifests, the MCP
 * Registry `server.json`, and the README install block. Never hand-edit the
 * generated files; edit this config and regenerate.
 */

export interface SayaConfig {
	/** Machine-facing id of the plugin and of each client's marketplace. */
	name: string;
	/** Human-facing name. */
	displayName: string;
	version: string;
	/** Short marketing line. */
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
	};
	/** Reverse-DNS name for the official MCP Registry server.json. */
	registryName: string;
	tools: Array<{
		name: "saya_context" | "saya_act" | "saya_status";
		scope: "saya.context" | "saya.act" | "saya.status";
		description: string;
	}>;
	skill: {
		/** Secondary usage-guide skill directory under skills/. */
		name: string;
		/** Discovery aliases (e.g. "ask-team"). */
		aliases: string[];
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
	},
	registryName: "io.github.creative-int/saya",
	tools: [
		{
			name: "saya_context",
			scope: "saya.context",
			description:
				"Read bounded, workspace-scoped Saya context: provenance-graded team knowledge, lifecycle status, trust grade, decisions, skills, and captured workspace memory.",
		},
		{
			name: "saya_act",
			scope: "saya.act",
			description:
				"Save approved team memory through Saya's curated, idempotent, approval-first action path.",
		},
		{
			name: "saya_status",
			scope: "saya.status",
			description:
				"Check live Saya MCP readiness, tool availability, auth posture, and Convex bridge health.",
		},
	],
	skill: {
		name: "saya-team-brain",
		aliases: ["ask-team", "team-context"],
	},
};

export default saya;
