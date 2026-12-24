/**
 * Turns the config and the current README into the content of every generated
 * file. Pure: it reads and writes nothing itself.
 */
import type { SayaConfig } from "../saya.config.ts";

/** Content by repo-relative path. Throws when there is something it cannot write correctly. */
export function render(
	saya: SayaConfig,
	readme: string,
): Record<string, string> {
	return {
		".mcp.json": clientEntry(saya),

		".claude-plugin/plugin.json": json({
			name: saya.name,
			version: saya.version,
			description: saya.shortDescription,
			author: saya.owner,
			homepage: saya.homepage,
			repository: `${saya.repository}.git`,
			license: saya.license,
			keywords: saya.keywords,
			displayName: saya.displayName,
			skills: "./skills",
			mcpServers: "./.mcp.json",
			metadata: pluginMetadata(saya),
		}),
		".claude-plugin/marketplace.json": json({
			name: saya.name,
			owner: saya.owner,
			plugins: [
				{
					name: saya.name,
					displayName: saya.displayName,
					source: "./",
					description: saya.shortDescription,
					metadata: pluginMetadata(saya),
				},
			],
		}),

		".codex-plugin/plugin.json": json({
			name: saya.name,
			version: saya.version,
			description: saya.shortDescription,
			author: saya.owner,
			homepage: saya.homepage,
			repository: `${saya.repository}.git`,
			license: saya.license,
			keywords: saya.keywords,
			skills: "./skills",
			mcpServers: "./.mcp.json",
			interface: {
				displayName: saya.displayName,
				shortDescription: saya.shortDescription,
				longDescription: saya.longDescription,
				developerName: saya.owner.name,
				category: saya.category,
				logo: saya.logo,
				metadata: pluginMetadata(saya),
			},
		}),

		".cursor-plugin/plugin.json": json({
			name: saya.name,
			version: saya.version,
			description: saya.shortDescription,
			author: saya.owner,
			homepage: saya.homepage,
			repository: `${saya.repository}.git`,
			license: saya.license,
			keywords: saya.keywords,
			displayName: saya.displayName,
			logo: saya.logo.replace("./", ""),
			skills: "./skills",
			mcpServers: "./.mcp.json",
			metadata: pluginMetadata(saya),
		}),
		".cursor-plugin/marketplace.json": json({
			name: saya.name,
			owner: saya.owner,
			metadata: {
				description: saya.shortDescription,
				...pluginMetadata(saya),
			},
			plugins: [
				{ name: saya.name, source: ".", description: saya.shortDescription },
			],
		}),

		// Official MCP Registry server metadata (central remote Streamable HTTP).
		"server.json": json({
			$schema:
				"https://static.modelcontextprotocol.io/schemas/2025-09-29/server.schema.json",
			name: saya.registryName,
			description: saya.shortDescription,
			version: saya.version,
			repository: { url: saya.repository, source: "github" },
			remotes: [{ type: saya.mcp.transport, url: saya.mcp.url }],
		}),

		"README.md": fillBlocks(readme, { INSTALL: installSections(saya) }),
	};
}

const json = (value: unknown) => `${JSON.stringify(value, null, "\t")}\n`;

/** The client config, for `.mcp.json` and the README alike. */
function clientEntry(saya: SayaConfig): string {
	const { id, type, url, transport } = saya.mcp;
	return json({ mcpServers: { [id]: { type, url, transport } } });
}

function pluginMetadata(saya: SayaConfig) {
	return {
		tools: saya.tools,
		scopes: saya.tools.map((tool) => tool.scope),
		readiness: saya.readiness.status,
		mcp: {
			id: saya.mcp.id,
			url: saya.mcp.url,
			transport: saya.mcp.transport,
		},
	};
}

function installSections(saya: SayaConfig): string {
	const slug = saya.repository.replace("https://github.com/", "");
	const installClients = [
		{
			label: "Any MCP client (.mcp.json)",
			blurb:
				"Add Saya as a Streamable HTTP MCP server at the live origin. When your client prompts, complete browser OAuth for your team; the per-team bearer belongs in the client credential store, never in this repo.",
			language: "json",
			steps: [clientEntry(saya).trim()],
		},
		{
			label: "Any agent (npx skills)",
			blurb:
				"Installs the secondary usage-guide skill for skill-aware agents. This teaches when to query Saya; the live MCP endpoint remains the product surface.",
			language: "sh",
			steps: [`npx skills add ${slug}`],
		},
		{
			label: "Claude Code",
			blurb:
				"Add the marketplace, install the Saya plugin, then complete browser OAuth before the first team-brain query.",
			language: "sh",
			steps: [
				`/plugin marketplace add ${slug}`,
				`/plugin install ${saya.name}@${saya.name}`,
			],
		},
		{
			label: "Codex",
			blurb:
				"Add this repo as a Codex plugin marketplace, install from /plugins, then authenticate the MCP connection for your workspace.",
			language: "sh",
			steps: [`codex plugin marketplace add ${slug}`],
		},
		{
			label: "Cursor",
			blurb:
				"Install Saya from the Cursor plugin marketplace, then authenticate the MCP connection for your workspace.",
			language: "sh",
			steps: [`Cursor -> Settings -> Plugins -> Add marketplace -> ${slug}`],
		},
	];
	return installClients
		.map(({ label, blurb, language, steps }) =>
			[
				`### ${label}`,
				"",
				blurb,
				"",
				`\`\`\`${language}`,
				...steps,
				"```",
			].join("\n"),
		)
		.join("\n\n");
}

/** Replaces what stands between each block's two markers and leaves the rest as it is. */
function fillBlocks(readme: string, blocks: Record<string, string>): string {
	let text = readme;
	for (const [id, body] of Object.entries(blocks)) {
		const start = `<!-- AUTO-GENERATED:${id} START -->`;
		const end = `<!-- AUTO-GENERATED:${id} END -->`;
		const once = [start, end].every(
			(marker) => text.split(marker).length === 2,
		);
		if (!once || text.indexOf(end) < text.indexOf(start)) {
			throw new Error(
				`README.md must have ${start} and ${end} once each, in that order. Put the markers right, then run pnpm generate to fill in the text between them.`,
			);
		}
		text = `${text.slice(0, text.indexOf(start))}${start}\n\n${body}\n\n${text.slice(text.indexOf(end))}`;
	}
	return text;
}
