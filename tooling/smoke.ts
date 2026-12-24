/**
 * The live check: is Saya's MCP server up, and is it the one this repo
 * describes? It needs the network, so it is not part of `pnpm verify`.
 */
import { parseArgs } from "node:util";
import { saya } from "../saya.config.ts";
import contract from "./contract/saya-mcp.json" with { type: "json" };
import { checkLive } from "./live-check.ts";

const HELP = `Usage: pnpm smoke

Checks ${saya.mcp.url} from outside: its metadata, that it
turns away an unsigned call, and that it offers sign-in.

It exits with 0 when all of that is right, and with 1 otherwise:
  No answer     the server or the network is down; try again later
  Wrong answer  the server and this repo disagree, so one of them has to change

Options:
  --help    show this help text

Environment:
  SAYA_MCP_BEARER  a member's access token; with it the tool names are compared too
  SAYA_MCP_TOKEN   another name for SAYA_MCP_BEARER`;

async function main() {
	const { values } = parseArgs({
		options: { help: { type: "boolean", short: "h" } },
	});
	if (values.help) {
		console.log(HELP);
		return;
	}
	const { SAYA_MCP_BEARER, SAYA_MCP_TOKEN } = process.env;
	const token = (SAYA_MCP_BEARER || SAYA_MCP_TOKEN || "").trim();

	console.log(`Checking ${saya.mcp.url}`);
	await checkLive({
		url: saya.mcp.url,
		scopes: saya.mcp.scopes,
		tools: contract.tools,
		token,
	});
	console.log(
		"Right: its metadata, its answer to an unsigned call, its way to sign in.",
	);
	console.log(
		token
			? "Right: its tools are the ones this repo lists."
			: "Not checked: its tools, which only a signed-in member can list.",
	);
}

try {
	await main();
} catch (error) {
	console.error((error as Error).message);
	process.exitCode = 1;
}
