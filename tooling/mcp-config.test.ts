/**
 * Holds every MCP client config this repo hands out to one rule: a server
 * reached by URL names its `type`. Claude Code reads a URL entry without a
 * `type` as a stdio server and drops it at load, while still reporting the
 * plugin as installed.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { saya } from "../saya.config.ts";

const REMOTE_TYPES = new Set(["http", "sse", "ws"]);

interface McpConfig {
	mcpServers: Record<string, { url?: string; type?: string }>;
}

const read = (rel: string) =>
	readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

function untypedRemotes(config: McpConfig): string[] {
	return Object.entries(config.mcpServers)
		.filter(([, server]) => server.url && !REMOTE_TYPES.has(server.type ?? ""))
		.map(([id]) => id);
}

function readmeConfigs(): McpConfig[] {
	return [...read("README.md").matchAll(/```json\n([\s\S]*?)```/g)]
		.map((match) => JSON.parse(match[1] ?? "") as McpConfig)
		.filter((config) => config.mcpServers);
}

test("the rule rejects a URL entry with a missing or unknown type", () => {
	const url = saya.mcp.url;
	assert.deepEqual(untypedRemotes({ mcpServers: { saya: { url } } }), ["saya"]);
	assert.deepEqual(
		untypedRemotes({ mcpServers: { saya: { url, type: "streamable-http" } } }),
		["saya"],
	);
	assert.deepEqual(
		untypedRemotes({ mcpServers: { saya: { url, type: "http" }, local: {} } }),
		[],
	);
});

test(".mcp.json names the type of every remote server", () => {
	const config = JSON.parse(read(".mcp.json")) as McpConfig;
	assert.equal(config.mcpServers[saya.mcp.id]?.url, saya.mcp.url);
	assert.deepEqual(untypedRemotes(config), []);
});

test("every MCP config a person copies from the README names it too", () => {
	const configs = readmeConfigs();
	assert.ok(configs.length > 0, "README has no mcpServers block to check");
	for (const config of configs) assert.deepEqual(untypedRemotes(config), []);
});

test("package.json and saya.config.ts carry one version", () => {
	const { version } = JSON.parse(read("package.json")) as { version: string };
	assert.equal(version, saya.version);
});
