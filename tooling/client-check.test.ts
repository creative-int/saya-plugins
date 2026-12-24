/**
 * Runs the client check against stand-ins for `claude` and `codex` that answer
 * from a table, so its verdicts are tested offline. A command that is not in the
 * table fails: that keeps out the ones that would connect to Saya's server.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	mkdirSync,
	mkdtempSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { type TestContext, test } from "node:test";
import { saya } from "../saya.config.ts";

const PLUGIN = `${saya.name}@${saya.name}`;
const LIST = "claude plugin list --json";
const DETAILS = `claude plugin details ${PLUGIN}`;
const VALIDATE = "claude plugin validate --strict <copy>";
const GET = `codex mcp get ${saya.mcp.id} --json`;

const listed = (server?: object) =>
	JSON.stringify([
		{ id: PLUGIN, ...(server && { mcpServers: { [saya.mcp.id]: server } }) },
	]);
const got = (url: string) =>
	JSON.stringify({ transport: { type: "streamable_http", url } });

/** What the clients print when all is well. `<copy>` is the plugin's folder. */
const RIGHT: Record<string, string> = {
	"claude --version": "0.0.0",
	[VALIDATE]: "",
	"claude plugin marketplace add <copy>": "",
	[`claude plugin install ${PLUGIN}`]: "",
	[LIST]: listed({ type: "http", url: saya.mcp.url }),
	[DETAILS]: `Component inventory\n  Skills (1)  ${saya.skill.name}\n`,
	"codex --version": "0.0.0",
	"codex plugin marketplace add <copy>": "",
	[`codex plugin add ${PLUGIN} --json`]: '{ "installedPath": "<copy>" }',
	[GET]: got(saya.mcp.url),
};

const STAND_IN = `#!/usr/bin/env node
const { existsSync } = require("node:fs");
const { basename, join } = require("node:path");
const { FAKE_REPLIES, HOME, CODEX_HOME, CLAUDE_CONFIG_DIR } = process.env;
const copy = join(HOME, "../plugin");
const [, self, ...args] = process.argv;
const command = [basename(self), ...args].join(" ").replace(copy, "<copy>");
const reply = JSON.parse(FAKE_REPLIES)[command];
if (reply === undefined || CODEX_HOME || CLAUDE_CONFIG_DIR) {
	console.error("stand-in refuses: " + command);
	process.exit(1);
}
if (existsSync(join(copy, "node_modules")) || !existsSync(join(copy, "package.json"))) {
	console.error("the copy is not the tracked files");
	process.exit(1);
}
console.log(reply.replace("<copy>", copy));
`;

function check(t: TestContext, changes: Record<string, string | undefined>) {
	const folder = mkdtempSync(join(tmpdir(), "client-check-"));
	t.after(() => rmSync(folder, { recursive: true }));
	const [bin, temporary] = [join(folder, "bin"), join(folder, "tmp")];
	mkdirSync(bin);
	mkdirSync(temporary);
	for (const name of ["claude", "codex"]) {
		writeFileSync(join(bin, name), STAND_IN, { mode: 0o755 });
	}
	const path = [bin, dirname(process.execPath), process.env.PATH];
	const { status, stdout, stderr } = spawnSync(
		process.execPath,
		[join(import.meta.dirname, "client-check.ts")],
		{
			encoding: "utf8",
			env: {
				...process.env,
				PATH: path.join(delimiter),
				TMPDIR: temporary,
				CODEX_HOME: "/must/not/be/used",
				CLAUDE_CONFIG_DIR: "/must/not/be/used",
				FAKE_REPLIES: JSON.stringify({ ...RIGHT, ...changes }),
			},
		},
	);
	assert.deepEqual(readdirSync(temporary), [], "it leaves nothing behind");
	return { status, output: stdout + stderr };
}

test("passes when both clients have the server and the skill", (t) => {
	const { status, output } = check(t, {});
	assert.equal(status, 0, output);
});

const wrong: Array<[string, Record<string, string | undefined>, RegExp]> = [
	["validation fails", { [VALIDATE]: undefined }, /step failed: .*validate/],
	[
		"Claude Code drops the server",
		{ [LIST]: listed() },
		/type in Claude Code is missing/,
	],
	[
		"Claude Code has another kind of server",
		{ [LIST]: listed({ type: "sse", url: saya.mcp.url }) },
		/type in Claude Code is sse/,
	],
	[
		"Claude Code has another address",
		{ [LIST]: listed({ type: "http", url: "https://example.com/mcp" }) },
		/address in Claude Code is https:\/\/example\.com/,
	],
	[
		"Claude Code has another skill",
		{ [DETAILS]: "  Skills (1)  team-brain\n" },
		/skill in Claude Code is team-brain/,
	],
	[
		"Claude Code has no skill",
		{ [DETAILS]: "  Skills (0)\n" },
		/skill in Claude Code is missing/,
	],
	["Codex has no server", { [GET]: undefined }, /step failed: codex mcp get/],
	[
		"Codex has another address",
		{ [GET]: got("https://example.com/mcp") },
		/address in Codex is https:\/\/example\.com/,
	],
];

for (const [name, changes, expected] of wrong) {
	test(`fails when ${name}`, (t) => {
		const { status, output } = check(t, changes);
		assert.equal(status, 1, output);
		assert.match(output, expected);
	});
}
