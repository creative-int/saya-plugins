/**
 * Anyone can open a pull request here, and its code runs in these jobs. They
 * must stay on GitHub's own throwaway machines, never on a self-hosted one.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const FOLDER = join(import.meta.dirname, "../.github/workflows");

test("every workflow job runs on ubuntu-latest", () => {
	const files = readdirSync(FOLDER);
	assert.ok(files.length > 0);
	for (const file of files) {
		const [, jobs = ""] = readFileSync(join(FOLDER, file), "utf8").split(
			/^jobs:$/m,
		);
		const all = jobs.match(/^ {2}[\w-]+:/gm) ?? [];
		const hosted = jobs.match(/^ {4}runs-on: ubuntu-latest$/gm) ?? [];
		assert.ok(
			all.length > 0 && all.length === hosted.length,
			`${file}: every job needs the line "runs-on: ubuntu-latest"`,
		);
	}
});
