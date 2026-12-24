/**
 * Writes every generated file, or with --check says which ones are out of date.
 * What goes into them is decided in render.ts.
 */
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	realpathSync,
	writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { saya } from "../saya.config.ts";
import contract from "./contract/saya-mcp.json" with { type: "json" };
import { render } from "./render.ts";

const ROOT = join(import.meta.dirname, "..");
const MANIFEST_FOLDERS = [".claude-plugin", ".codex-plugin", ".cursor-plugin"];

const USAGE = `Usage: pnpm generate [--check]

Writes the plugin manifests, .mcp.json, server.json and the generated blocks of
README.md from saya.config.ts and tooling/contract/saya-mcp.json.

Options:
  --check     write nothing; fail and name every file that is out of date
  --help, -h  show this help text`;

function run(flags: string[]) {
	const unknown = flags.filter(
		(flag) => !["--check", "--help", "-h"].includes(flag),
	);
	if (unknown.length > 0) {
		throw new Error(`Unknown argument: ${unknown.join(" ")}\n\n${USAGE}`);
	}
	if (flags.includes("--help") || flags.includes("-h")) {
		console.log(USAGE);
		return;
	}

	const readme = read("README.md");
	if (readme === null) {
		throw new Error(
			"README.md is missing. Restore it from git: only parts of it are generated.",
		);
	}
	const files = render(saya, contract, readme);
	const stale = Object.keys(files).filter((path) => read(path) !== files[path]);

	if (flags.includes("--check")) {
		const leftover = MANIFEST_FOLDERS.flatMap(list).filter(
			(path) => !(path in files),
		);
		const problems = [
			...stale.map(
				(path) => `stale: ${path} (run pnpm generate and commit it)`,
			),
			...leftover.map(
				(path) => `leftover: ${path} (nothing generates it; delete it)`,
			),
		];
		if (problems.length > 0) throw new Error(problems.join("\n"));
		console.log("generated files are up to date.");
		return;
	}

	for (const path of stale) {
		mkdirSync(dirname(join(ROOT, path)), { recursive: true });
		writeFileSync(join(ROOT, path), files[path] ?? "");
		console.log(`wrote: ${path}`);
	}
	console.log("generated all adapters.");
}

function read(path: string): string | null {
	return existsSync(join(ROOT, path))
		? readFileSync(join(ROOT, path), "utf8")
		: null;
}

function list(folder: string): string[] {
	if (!existsSync(join(ROOT, folder))) return [];
	return readdirSync(join(ROOT, folder)).map((name) => `${folder}/${name}`);
}

/** False when this file was imported. A symlinked path to it still counts as started. */
function isCommand(): boolean {
	const started = process.argv[1];
	return (
		started !== undefined &&
		existsSync(started) &&
		realpathSync(started) === import.meta.filename
	);
}

if (isCommand()) {
	try {
		run(process.argv.slice(2));
	} catch (error) {
		console.error((error as Error).message);
		process.exitCode = 1;
	}
}
