/**
 * Installs the plugin from this checkout into an empty home with the real
 * Claude Code and Codex, then asks each of them what it got. `pnpm
 * check:clients` fetches both with npx; package.json pins their versions.
 *
 * It must not reach Saya's server. `claude mcp list`, `claude mcp get` and
 * `codex mcp list` connect to it, so this uses commands that only read.
 */
import { execFileSync, spawnSync } from "node:child_process";
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { saya } from "../saya.config.ts";

const ROOT = join(import.meta.dirname, "..");
const PLUGIN = `${saya.name}@${saya.name}`;

const work = mkdtempSync(join(tmpdir(), "saya-clients-"));
const home = join(work, "home");
const copy = join(work, "plugin");

/** Settings of the person running this must not decide where a client writes. */
const env = {
	...Object.fromEntries(
		Object.entries(process.env).filter(
			([name]) => !/^(CLAUDE|CODEX|XDG)/.test(name),
		),
	),
	HOME: home,
	TMPDIR: work,
	CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
};

function run(command: string, args: string[]): string {
	const { error, status, stdout, stderr } = spawnSync(command, args, {
		cwd: home,
		env,
		encoding: "utf8",
		timeout: 60_000,
	});
	if (error && "code" in error && error.code === "ENOENT") {
		throw new Error(
			`There is no ${command} here. Run pnpm check:clients, which fetches it.`,
		);
	}
	if (error || status !== 0) {
		throw new Error(
			`This step failed: ${[command, ...args].join(" ")}
${error?.message ?? `exit code ${status}`}\n${stdout}${stderr}`,
		);
	}
	return stdout;
}

const claude = (...args: string[]) => run("claude", args);
const codex = (...args: string[]) => run("codex", args);

/** The files git tracks, as they are in the working tree now. */
function copyCheckout() {
	const tracked = execFileSync("git", ["ls-files", "-z"], {
		cwd: ROOT,
		encoding: "utf8",
	});
	for (const file of tracked.split("\0")) {
		const source = join(ROOT, file);
		if (file && existsSync(source)) {
			cpSync(source, join(copy, file), { verbatimSymlinks: true });
		}
	}
}

function mustBe(what: string, got: string | undefined, expected: string) {
	if (got !== expected) {
		throw new Error(`${what} is ${got ?? "missing"}; expected ${expected}`);
	}
}

function checkClaudeCode() {
	claude("plugin", "validate", "--strict", copy);
	claude("plugin", "marketplace", "add", copy);
	claude("plugin", "install", PLUGIN);

	const plugins: Array<{
		id: string;
		mcpServers?: Record<string, { type?: string; url?: string }>;
	}> = JSON.parse(claude("plugin", "list", "--json"));
	const server = plugins.find(({ id }) => id === PLUGIN)?.mcpServers?.[
		saya.mcp.id
	];
	mustBe("The server's type in Claude Code", server?.type, "http");
	mustBe("The server's address in Claude Code", server?.url, saya.mcp.url);

	const details = claude("plugin", "details", PLUGIN);
	const skills = /^ *Skills \(\d+\) +(.*)$/m.exec(details)?.[1];
	mustBe("The skill in Claude Code", skills, saya.skill.name);
}

function checkCodex() {
	codex("plugin", "marketplace", "add", copy);
	const { installedPath } = JSON.parse(
		codex("plugin", "add", PLUGIN, "--json"),
	) as { installedPath: string };

	const { transport } = JSON.parse(
		codex("mcp", "get", saya.mcp.id, "--json"),
	) as { transport: { type: string; url?: string } };
	mustBe("The server's type in Codex", transport.type, "streamable_http");
	mustBe("The server's address in Codex", transport.url, saya.mcp.url);

	// Codex lists skills only inside a session, so follow its manifest to them.
	const manifest = JSON.parse(
		readFileSync(join(installedPath, ".codex-plugin/plugin.json"), "utf8"),
	) as { skills: string };
	const skill = join(manifest.skills, saya.skill.name, "SKILL.md");
	if (!existsSync(join(installedPath, skill))) {
		throw new Error(`The skill in Codex is missing; expected ${skill}`);
	}
}

try {
	mkdirSync(home);
	copyCheckout();
	console.log(claude("--version").trim());
	checkClaudeCode();
	console.log("Claude Code installs the plugin with its server and its skill.");
	console.log(codex("--version").trim());
	checkCodex();
	console.log("Codex installs the plugin with its server and its skill.");
} catch (error) {
	console.error((error as Error).message);
	process.exitCode = 1;
} finally {
	rmSync(work, { recursive: true, force: true, maxRetries: 5 });
}
