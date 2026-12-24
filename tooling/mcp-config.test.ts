/**
 * Holds every MCP client config this repo hands out to exactly `type` and `url`.
 * Claude Code reads a URL entry without a `type` as a stdio server and drops it
 * at load, while still reporting the plugin as installed. VS Code refuses an
 * entry with an extra `transport`.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { saya } from "../saya.config.ts";

const CONFIG = {
	mcpServers: {
		saya: { type: "http", url: "https://mcp.saya.computer/mcp" },
	},
};

const read = (rel: string) =>
	readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test(".mcp.json has the server's type and url and nothing else", () => {
	assert.deepEqual(JSON.parse(read(".mcp.json")), CONFIG);
});

test("every MCP config a person copies from the README is the same", () => {
	const blocks = [...read("README.md").matchAll(/```json\n([\s\S]*?)```/g)];
	assert.ok(blocks.length > 0, "README has no MCP config to check");
	for (const [, block] of blocks) {
		assert.deepEqual(JSON.parse(block ?? ""), CONFIG);
	}
});

test("package.json and saya.config.ts carry one version", () => {
	const { version } = JSON.parse(read("package.json")) as { version: string };
	assert.equal(version, saya.version);
});
