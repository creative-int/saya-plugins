/**
 * Fails when a file that clients install changed and the version did not.
 * Claude Code keeps an installed plugin until its version changes, so such a
 * change would never reach anyone who has the plugin already.
 *
 * It reads both versions from package.json in git. The tests hold that version,
 * saya.config.ts and the generated manifests together.
 */
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";

/** What an installed plugin is made of. `:/` counts from the repo's root. */
const SHIPPED = [
	":/.mcp.json",
	":/.claude-plugin",
	":/.codex-plugin",
	":/.cursor-plugin",
	":/skills",
	":/assets",
];

const USAGE = `Usage: pnpm check:version <base> [head]

Fails when a shipped file changed between <base> and [head] and the version
did not. [head] is the last commit when left out.

Example: pnpm check:version origin/main`;

function git(...args: string[]): string {
	const { status, stdout } = spawnSync("git", args, { encoding: "utf8" });
	if (status !== 0) {
		throw new Error(
			`Cannot compare the two commits: git ${args.join(" ")} failed. If this clone has only part of the history, run git fetch --unshallow and try again.`,
		);
	}
	return stdout.trim();
}

const commitOf = (name: string) =>
	git("rev-parse", "--verify", "--end-of-options", `${name}^{commit}`);

const versionAt = (commit: string): string =>
	JSON.parse(git("show", `${commit}:package.json`)).version;

/** The shipped files that changed under a version already in use, if any. */
function staleFiles(base: string, head: string): string[] {
	// What this branch changed, leaving out what main changed since it began.
	const start = git("merge-base", base, head);
	const changed = git("diff", "--name-only", start, head, "--", ...SHIPPED);
	const taken = [versionAt(start), versionAt(base)];
	return taken.includes(versionAt(head)) && changed ? changed.split("\n") : [];
}

function main() {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: { help: { type: "boolean", short: "h" } },
	});
	const [base, head, ...rest] = positionals;
	if (values.help) {
		console.log(USAGE);
		return;
	}
	if (!base || rest.length > 0) throw new Error(USAGE);

	const headCommit = commitOf(head ?? "HEAD");
	const stale = staleFiles(commitOf(base), headCommit);
	if (!head && git("status", "--porcelain")) {
		console.log("Judging the last commit. Some of your work is not committed.");
	}
	const version = versionAt(headCommit);
	if (stale.length > 0) {
		throw new Error(
			`These shipped files changed, but version ${version} was already in use:
  ${stale.join("\n  ")}
People who have the plugin would never get the change. Raise the version in
saya.config.ts and package.json, run pnpm generate, and commit.`,
		);
	}
	console.log(`Version ${version} is right for what changed.`);
}

try {
	main();
} catch (error) {
	console.error((error as Error).message);
	process.exitCode = 1;
}
