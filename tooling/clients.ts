/**
 * What README tells a person to do in each client, in README's order. Run the
 * steps as printed before you set `ranOn`, and sign in to the live service before
 * you set `signedInOn`: README says what was checked from those two.
 */
import type { SayaConfig } from "../saya.config.ts";

export interface InstallClient {
	id: string;
	label: string;
	/** README section body, in Markdown. */
	body: string;
	/** Not one particular client, so there is nothing to say about checking it. */
	generic?: true;
	/** Shell commands that undo it, for clients that have some. */
	remove?: { plugin: string[]; byHand?: string };
	/** The version the printed steps were run on. Absent: nobody has run them. */
	ranOn?: string;
	/** The date someone signed in to the live service from this client. */
	signedInOn?: string;
}

const fence = (lang: string, ...lines: string[]) =>
	["```" + lang, ...lines, "```"].join("\n");

export function installClients(
	saya: SayaConfig,
	serverConfig: string,
): InstallClient[] {
	const repo = saya.repository.replace("https://github.com/", "");
	const { id, url } = saya.mcp;
	const plugin = `${saya.name}@${saya.name}`;
	const claudeServer = `plugin:${saya.name}:${id}`;

	return [
		{
			id: "claude-code",
			label: "Claude Code",
			ranOn: "2.1.358",
			body: `${fence(
				"sh",
				`claude plugin marketplace add ${repo}`,
				`claude plugin install ${plugin}`,
				`claude mcp login ${claudeServer}`,
			)}

Then start a new session. \`claude mcp list\` shows \`${claudeServer}\` as connected.

- **From inside Claude Code:** type \`/plugin marketplace add ${repo}\`, then \`/plugin install ${plugin}\`, then \`/mcp\` to sign in.
- **If you already added Saya by hand:** Claude Code keeps your entry and skips the plugin's. Sign in with \`claude mcp login ${id}\`, or run \`claude mcp remove ${id}\` first to use the plugin's.
- **To update:** \`claude plugin marketplace update ${saya.name}\`, then \`claude plugin update ${plugin}\`, then start a new session. Or turn on auto-update for \`${saya.name}\` under Marketplaces in \`/plugin\`.
- **Without the plugin:** \`claude mcp add --transport http --scope user ${id} ${url}\`, then \`claude mcp login ${id}\`.`,
			remove: {
				plugin: [
					`claude plugin uninstall ${plugin}`,
					`claude plugin marketplace remove ${saya.name}`,
				],
				byHand: `claude mcp remove ${id}`,
			},
		},
		{
			id: "codex",
			label: "Codex",
			ranOn: "0.180.0",
			body: `${fence(
				"sh",
				`codex plugin marketplace add ${repo}`,
				`codex plugin add ${plugin}`,
				`codex mcp login ${id}`,
			)}

Then start a new session. \`codex mcp list\` shows \`${id}\` with OAuth. The plugin needs Codex 0.142.5 or newer.

- **To update:** \`codex plugin marketplace upgrade ${saya.name}\`.
- **Without the plugin, on any version:** \`codex mcp add ${id} --url ${url}\`. It opens the sign-in by itself.`,
			remove: {
				plugin: [
					`codex plugin remove ${plugin}`,
					`codex plugin marketplace remove ${saya.name}`,
				],
				byHand: `codex mcp remove ${id}`,
			},
		},
		{
			id: "cursor",
			label: "Cursor",
			body: `Add this to \`~/.cursor/mcp.json\` for every project, or to \`.cursor/mcp.json\` for one. Cursor then asks you to sign in.

${fence("json", serverConfig.trim())}

On a team plan, an admin can import \`${saya.repository}\` as a team marketplace from the Cursor dashboard, which brings the guide as well.`,
		},
		{
			id: "copilot-cli",
			label: "GitHub Copilot CLI",
			ranOn: "1.0.129",
			body: `${fence(
				"sh",
				`copilot plugin marketplace add ${repo}`,
				`copilot plugin install ${plugin}`,
			)}

Then start \`copilot\` and sign in to \`${id}\` from \`/mcp\`. To update, run \`copilot plugin update ${plugin}\`.`,
			remove: {
				plugin: [
					`copilot plugin uninstall ${plugin}`,
					`copilot plugin marketplace remove ${saya.name}`,
				],
			},
		},
		{
			id: "vscode",
			label: "VS Code",
			body: `Open the Command Palette, run **Chat: Install Plugin from Source**, and enter \`${repo}\`.`,
		},
		{
			id: "other",
			label: "Any other client",
			generic: true,
			body: `Add a remote MCP server with this address: \`${url}\`. It uses Streamable HTTP and signs you in with OAuth in your browser. Many clients take this block:

${fence("json", serverConfig.trim())}`,
		},
		{
			id: "guide-only",
			label: "Only the guide",
			generic: true,
			body: `${fence("sh", `npx skills add ${repo}`)}

This installs the guide for your agent and **does not connect Saya**. Connect her first with one of the steps above. Skip this if you installed a plugin, because the guide is already in it.`,
			remove: { plugin: [`npx skills remove ${saya.skill.name}`] },
		},
	];
}
