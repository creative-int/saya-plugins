/** Runs the version check in small repositories made for each case. */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { type TestContext, test } from "node:test";

const SCRIPT = join(import.meta.dirname, "version-bump.ts");

/** Its own settings only, so a developer's git config cannot change a result. */
const env = {
	...process.env,
	GIT_CONFIG_GLOBAL: "/dev/null",
	GIT_CONFIG_NOSYSTEM: "1",
	GIT_AUTHOR_NAME: "test",
	GIT_AUTHOR_EMAIL: "test@example.com",
	GIT_COMMITTER_NAME: "test",
	GIT_COMMITTER_EMAIL: "test@example.com",
};

const git = (cwd: string, ...args: string[]) =>
	execFileSync("git", args, { cwd, env, encoding: "utf8" }).trim();

function write(repo: string, file: string, text: string) {
	mkdirSync(dirname(join(repo, file)), { recursive: true });
	writeFileSync(join(repo, file), text);
}

function commit(repo: string, version: string, files: Record<string, string>) {
	write(repo, "package.json", JSON.stringify({ version }));
	for (const [file, text] of Object.entries(files)) write(repo, file, text);
	git(repo, "add", "--all");
	git(repo, "commit", "--quiet", "--allow-empty", "--message", version);
	return git(repo, "rev-parse", "HEAD");
}

/** A repository whose first commit, tagged `base`, ships 0.1.0. */
function start(t: TestContext) {
	const folder = mkdtempSync(join(tmpdir(), "version-bump-"));
	t.after(() => rmSync(folder, { recursive: true }));
	const repo = join(folder, "repo");
	mkdirSync(repo);
	git(repo, "init", "--quiet", "--initial-branch", "main");
	commit(repo, "0.1.0", { ".mcp.json": "one", "README.md": "one" });
	git(repo, "tag", "base");
	return { folder, repo };
}

function check(cwd: string, ...args: string[]) {
	const { status, stdout, stderr } = spawnSync(
		process.execPath,
		[SCRIPT, ...args],
		{ cwd, env, encoding: "utf8" },
	);
	return { status, output: stdout + stderr };
}

for (const file of [
	".mcp.json",
	".claude-plugin/plugin.json",
	".codex-plugin/plugin.json",
	".cursor-plugin/plugin.json",
	"skills/saya-team-brain/SKILL.md",
	"assets/logo.png",
]) {
	test(`fails when ${file} changes and the version does not`, (t) => {
		const { repo } = start(t);
		commit(repo, "0.1.0", { [file]: "two" });
		const { status, output } = check(repo, "base");
		assert.equal(status, 1, output);
		assert.ok(output.includes(file), output);
		assert.match(output, /0\.1\.0/);
		assert.match(output, /pnpm generate/);
	});
}

test("passes when the version moves with the shipped file", (t) => {
	const { repo } = start(t);
	commit(repo, "0.1.1", { ".mcp.json": "two" });
	assert.equal(check(repo, "base").status, 0);
});

test("passes when nothing that ships changed", (t) => {
	const { repo } = start(t);
	commit(repo, "0.1.0", { "README.md": "two", "tooling/x.ts": "two" });
	assert.equal(check(repo, "base").status, 0);
});

test("fails when a shipped file is removed", (t) => {
	const { repo } = start(t);
	rmSync(join(repo, ".mcp.json"));
	commit(repo, "0.1.0", {});
	assert.equal(check(repo, "base").status, 1);
});

test("looks at the whole repository from any folder in it", (t) => {
	const { repo } = start(t);
	commit(repo, "0.1.0", { ".mcp.json": "two", "tooling/x.ts": "" });
	assert.equal(check(join(repo, "tooling"), "base").status, 1);
});

test("a branch behind main answers for its own changes only", (t) => {
	const { repo } = start(t);
	git(repo, "checkout", "--quiet", "-b", "docs-only");
	commit(repo, "0.1.0", { "README.md": "two" });
	git(repo, "checkout", "--quiet", "main");
	commit(repo, "0.1.1", { ".mcp.json": "two" });
	assert.equal(check(repo, "main", "docs-only").status, 0);

	git(repo, "checkout", "--quiet", "docs-only");
	commit(repo, "0.1.0", { ".mcp.json": "three" });
	assert.equal(check(repo, "main", "docs-only").status, 1);
});

test("fails when main already took the new version", (t) => {
	const { repo } = start(t);
	git(repo, "checkout", "--quiet", "-b", "second");
	commit(repo, "0.1.1", { ".mcp.json": "two" });
	git(repo, "checkout", "--quiet", "main");
	commit(repo, "0.1.1", { ".mcp.json": "three" });
	const { status, output } = check(repo, "main", "second");
	assert.equal(status, 1, output);
	assert.match(output, /0\.1\.1/);
});

test("judges the commit, and says that uncommitted work is not in it", (t) => {
	const { repo } = start(t);
	assert.doesNotMatch(check(repo, "base").output, /not committed/);
	write(repo, ".mcp.json", "two");
	const clean = check(repo, "base");
	assert.equal(clean.status, 0);
	assert.match(clean.output, /not committed/);

	commit(repo, "0.1.0", {});
	write(repo, "package.json", JSON.stringify({ version: "0.1.1" }));
	const { status, output } = check(repo, "base");
	assert.equal(status, 1);
	assert.match(output, /not committed/);
});

test("fails when the base is not in a shallow clone, or is not a commit", (t) => {
	const { folder, repo } = start(t);
	const base = git(repo, "rev-parse", "base");
	commit(repo, "0.1.1", { ".mcp.json": "two" });
	const shallow = join(folder, "shallow");
	git(folder, "clone", "--quiet", "--depth", "1", `file://${repo}`, shallow);
	for (const args of [
		[base],
		["HEAD", base],
		["no-such-branch"],
		["--", "--all"],
	]) {
		const { status, output } = check(shallow, ...args);
		assert.equal(status, 1, output);
		assert.match(output, /git fetch --unshallow/);
	}
});

test("fails with its usage when the base is left out or empty", (t) => {
	const { repo } = start(t);
	for (const args of [[], [""], ["base", "HEAD", "extra"]]) {
		const { status, output } = check(repo, ...args);
		assert.equal(status, 1, output);
		assert.match(output, /Usage: pnpm check:version/);
	}
	assert.equal(check(repo, "--unknown", "base").status, 1);
	assert.equal(check(repo, "--help").status, 0);
});
