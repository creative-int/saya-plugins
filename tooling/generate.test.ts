/**
 * Holds the generator and what it writes: the tool list matches the contract,
 * each manifest has what its client reads, and a mistake writes nothing.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	cpSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { pathToFileURL } from "node:url";
import { saya, type SayaConfig } from "../saya.config.ts";
import contract from "./contract/saya-mcp.json" with { type: "json" };
import { render } from "./render.ts";

const ROOT = join(import.meta.dirname, "..");
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

const readme = read("README.md");
const outputs = render(saya, contract, readme);
const output = (path: string) => JSON.parse(outputs[path] ?? "");

/** A throwaway copy of everything the generator reads and writes. */
function copyRepo(t: TestContext): string {
	const copy = mkdtempSync(join(tmpdir(), "saya-plugins-"));
	t.after(() => rmSync(copy, { recursive: true }));
	for (const path of [
		"package.json",
		"saya.config.ts",
		"tooling",
		...Object.keys(outputs),
	]) {
		cpSync(join(ROOT, path), join(copy, path), { recursive: true });
	}
	return copy;
}

function node(...args: string[]) {
	const { status, stdout, stderr } = spawnSync(process.execPath, args, {
		encoding: "utf8",
	});
	return { status, text: stdout + stderr };
}

const generate = (copy: string, ...flags: string[]) =>
	node(join(copy, "tooling/generate.ts"), ...flags);

// The tool list

test("a tool without wording, or wording without a tool, stops the generator", () => {
	const { saya_act: _, ...tools } = saya.tools;
	assert.throws(
		() => render({ ...saya, tools }, contract, readme),
		/no wording for saya_act/,
	);

	const extra = { ...saya.tools, saya_made_up: "Nothing" };
	assert.throws(
		() => render({ ...saya, tools: extra }, contract, readme),
		/saya_made_up, which is not in/,
	);
});

test("the README table lists every tool, with the contract's date and source", () => {
	const table = outputs["README.md"] ?? "";
	for (const name of contract.tools) {
		assert.ok(
			table.includes(`| \`${name}\` | ${saya.tools[name]} |`),
			`no row for ${name}`,
		);
	}
	assert.ok(table.includes(contract.readAt), "no date");
	assert.ok(table.includes(contract.source), "no source");
});

test("README and the skill name only tools the server has", () => {
	for (const path of ["README.md", `skills/${saya.skill.name}/SKILL.md`]) {
		const named = new Set(read(path).match(/\bsaya_\w+/g));
		const unknown = [...named].filter((name) => !contract.tools.includes(name));
		assert.ok(
			unknown.length === 0,
			`${path} names ${unknown.join(", ")}, not in the contract`,
		);
	}
});

// The manifests

test("the server entry is type and url wherever it is printed", () => {
	const printed = [
		read(".mcp.json"),
		...[...readme.matchAll(/```json\n([\s\S]*?)```/g)].map(
			(match) => match[1] ?? "",
		),
	];
	assert.ok(printed.length > 1, "README prints no server entry");
	for (const text of printed) {
		assert.deepEqual(JSON.parse(text), {
			mcpServers: {
				saya: { type: "http", url: "https://mcp.saya.computer/mcp" },
			},
		});
	}
});

test("no plugin manifest has a metadata block, which Cursor refuses", () => {
	for (const client of ["claude", "codex", "cursor"]) {
		assert.equal(
			output(`.${client}-plugin/plugin.json`).metadata,
			undefined,
			client,
		);
	}
});

test("both marketplaces have a description where their client looks for it", () => {
	assert.equal(
		output(".claude-plugin/marketplace.json").description,
		saya.shortDescription,
	);
	assert.deepEqual(output(".cursor-plugin/marketplace.json").metadata, {
		description: saya.shortDescription,
	});
});

test("Codex gets a website and a first prompt it accepts", () => {
	const { websiteURL, defaultPrompt } = output(
		".codex-plugin/plugin.json",
	).interface;
	assert.equal(websiteURL, saya.homepage);
	assert.deepEqual(defaultPrompt, [saya.defaultPrompt]);
	assert.ok(
		saya.defaultPrompt.length <= 512,
		"Codex drops a prompt over 512 characters",
	);
});

test("server.json names the current schema and keeps the registry's limits", () => {
	const server = output("server.json");
	assert.match(server.$schema, /\/2025-12-11\/server\.schema\.json$/);
	assert.match(server.name, /^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/);
	assert.ok(server.name.length <= 200, "name is over 200 characters");
	assert.ok(server.title.length <= 100, "title is over 100 characters");
	assert.ok(
		server.description.length <= 100,
		"description is over 100 characters",
	);
	assert.equal(new URL(server.websiteUrl).protocol, "https:");
	assert.deepEqual(server.remotes, [
		{ type: "streamable-http", url: saya.mcp.url },
	]);
});

// The config

/** The path of every single value in the config, such as ["mcp", "url"]. */
function fieldPaths(value: unknown, path: string[] = []): string[][] {
	if (typeof value !== "object" || value === null) return [path];
	return Object.entries(value).flatMap(([key, child]) =>
		fieldPaths(child, [...path, key]),
	);
}

function withChangedField(path: string[]): SayaConfig {
	const copy = structuredClone(saya);
	const parent = path.slice(0, -1).reduce((node: any, key) => node[key], copy);
	parent[path.at(-1) as string] += "x";
	return copy;
}

test("every config field reaches a generated file, or has its own test here", () => {
	const unprinted = fieldPaths(saya).filter((path) => {
		const changed = render(withChangedField(path), contract, readme);
		return JSON.stringify(changed) === JSON.stringify(outputs);
	});
	assert.deepEqual(
		new Set(unprinted.map((path) => path.slice(0, 2).join("."))),
		new Set(["mcp.scopes", "skill.name"]),
	);
});

test("the scopes are the three the server offers", () => {
	assert.deepEqual(saya.mcp.scopes, [
		"saya.context",
		"saya.act",
		"saya.status",
	]);
});

test("the skill in the config is the one in skills/", () => {
	assert.match(
		read(`skills/${saya.skill.name}/SKILL.md`),
		new RegExp(`^name: ${saya.skill.name}$`, "m"),
	);
});

// The command

test("text is inserted as written, also when it looks like a replacement pattern", () => {
	const tagline = "$& $1 $` $' $$";
	const next = render({ ...saya, tagline }, contract, readme)["README.md"];
	assert.equal(
		next,
		outputs["README.md"]?.replace(saya.tagline, () => tagline),
	);
});

test("each README block needs its two markers once and in order", () => {
	for (const id of ["TAGLINE", "INSTALL", "TOOLS"]) {
		const start = `<!-- AUTO-GENERATED:${id} START -->`;
		const end = `<!-- AUTO-GENERATED:${id} END -->`;
		const broken = {
			"no start": readme.replace(start, ""),
			"no end": readme.replace(end, ""),
			"two starts": `${start}\n\n${readme}`,
			"two ends": `${readme}\n${end}\n`,
			"end first": readme
				.replace(start, "\0")
				.replace(end, start)
				.replace("\0", end),
		};
		for (const [name, text] of Object.entries(broken)) {
			assert.throws(
				() => render(saya, contract, text),
				new RegExp(`README.*${id}`),
				`${id}: ${name}`,
			);
		}
	}
});

test("a flag it does not know is refused with usage, and nothing is written", (t) => {
	const copy = copyRepo(t);
	writeFileSync(join(copy, ".mcp.json"), "stale");
	for (const flag of ["--chek", "check", "--check=false", "--"]) {
		const { status, text } = generate(copy, flag);
		assert.notEqual(status, 0, flag);
		assert.match(text, /Unknown argument.*[\s\S]*Usage: pnpm generate/);
		assert.equal(readFileSync(join(copy, ".mcp.json"), "utf8"), "stale", flag);
	}
});

test("a README it cannot fill is an error, and nothing is written", (t) => {
	const copy = copyRepo(t);
	writeFileSync(join(copy, ".mcp.json"), "stale");
	const damaged = `${readme}\n<!-- AUTO-GENERATED:INSTALL START -->\n`;

	writeFileSync(join(copy, "README.md"), damaged);
	assert.equal(generate(copy).status, 1);
	assert.equal(readFileSync(join(copy, "README.md"), "utf8"), damaged);

	rmSync(join(copy, "README.md"));
	const { status, text } = generate(copy);
	assert.equal(status, 1);
	assert.match(text, /README\.md is missing/);
	assert.equal(readFileSync(join(copy, ".mcp.json"), "utf8"), "stale");
});

test("importing the generator or its renderer writes nothing", (t) => {
	const copy = copyRepo(t);
	writeFileSync(join(copy, ".mcp.json"), "stale");
	for (const module of ["generate.ts", "render.ts"]) {
		const url = pathToFileURL(join(copy, "tooling", module)).href;
		assert.deepEqual(node("--eval", `import(${JSON.stringify(url)})`), {
			status: 0,
			text: "",
		});
	}
	assert.equal(readFileSync(join(copy, ".mcp.json"), "utf8"), "stale");
});

test("it also runs when started through a symlink", (t) => {
	const copy = copyRepo(t);
	const link = join(copy, "link");
	symlinkSync(copy, link);
	assert.equal(
		generate(link, "--check").text,
		"generated files are up to date.\n",
	);
});

test("--check names every stale and leftover file; generate repairs the stale ones", (t) => {
	const copy = copyRepo(t);
	assert.equal(generate(copy, "--check").status, 0);

	const leftover = ".cursor-plugin/old.json";
	const stale = Object.keys(outputs).filter((path) => path !== "README.md");
	for (const path of stale) writeFileSync(join(copy, path), "stale");
	rmSync(join(copy, ".codex-plugin"), { recursive: true });
	writeFileSync(join(copy, "README.md"), readme.replace(saya.tagline, "stale"));
	writeFileSync(join(copy, leftover), "{}");

	const { status, text } = generate(copy, "--check");
	assert.equal(status, 1);
	for (const path of ["README.md", ...stale])
		assert.ok(text.includes(`stale: ${path}`), path);
	assert.ok(text.includes(`leftover: ${leftover}`));

	assert.equal(generate(copy).status, 0);
	rmSync(join(copy, leftover));
	assert.equal(
		generate(copy, "--check").text,
		"generated files are up to date.\n",
	);
});
