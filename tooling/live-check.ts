/**
 * Asks an MCP server from outside whether it is the one this repo describes.
 *
 * It throws "No answer: ..." when the server could not be asked, "Wrong answer:
 * ..." when the reply is not the right one, and "Refused: ..." when asking would
 * be unsafe. A message never repeats what a server sent: CI logs are public.
 */

export interface Target {
	url: string;
	scopes: string[];
	tools: string[];
	/** Sent to `url` and nowhere else. Without it, tools are not compared. */
	token?: string;
	timeoutMs?: number;
	/** Tests answer in process, so that they need no network at all. */
	fetch?: typeof fetch;
}

type Json = Record<string, unknown>;

const JSON_RPC = {
	"content-type": "application/json",
	accept: "application/json, text/event-stream",
};

const INITIALIZE = rpc({
	id: 1,
	method: "initialize",
	params: {
		protocolVersion: "2025-06-18",
		capabilities: {},
		clientInfo: { name: "saya-plugins-live-check", version: "1" },
	},
});

export async function checkLive(target: Target): Promise<void> {
	if (!isSafe(target.url, target.url)) {
		throw new Error("Refused: the address to check must start with https://");
	}
	if (target.token && !/^[\w.~+/=-]+$/.test(target.token)) {
		throw new Error(
			"Refused: the token holds a character no token has, such as a space or a line break. Copy it again.",
		);
	}
	await checkFromOutside(target);
	if (target.token) await checkSignedIn(target, target.token);
}

/** What anyone can see: the metadata, a 401 and the way to sign in. */
async function checkFromOutside(target: Target) {
	const metadataUrl = wellKnown("oauth-protected-resource", target.url);
	const resource = await askJson(
		"the request for the resource metadata",
		metadataUrl,
		target,
	);
	must(
		resource.resource === target.url,
		"the resource metadata names another resource",
	);
	mustMatch("scopes", target.scopes, resource.scopes_supported);
	must(
		has(resource.bearer_methods_supported, "header"),
		"the resource metadata does not accept a bearer token in a header",
	);

	const unsigned = await ask("an unsigned call", target.url, target, 401, {
		method: "POST",
		headers: JSON_RPC,
		body: INITIALIZE,
	});
	const challenge = unsigned.headers.get("www-authenticate") ?? "";
	must(
		/\bBearer\b.*?\bresource_metadata="([^"]*)"/i.exec(challenge)?.[1] ===
			metadataUrl,
		"the 401 does not point at this server's resource metadata",
	);

	// Clients take the first one.
	const issuer = (resource.authorization_servers as unknown[] | undefined)?.[0];
	must(
		isSafe(issuer, target.url),
		"the resource metadata names no authorization server with an https address",
	);
	const signIn = await askJson(
		"the request for the authorization server's metadata",
		wellKnown("oauth-authorization-server", issuer),
		target,
	);
	must(
		signIn.issuer === issuer,
		"the authorization server's metadata names another issuer",
	);
	for (const endpoint of [
		"authorization_endpoint",
		"token_endpoint",
		"registration_endpoint",
	]) {
		must(
			isSafe(signIn[endpoint], target.url),
			`sign-in offers no ${endpoint} with an https address`,
		);
	}
	must(
		has(signIn.code_challenge_methods_supported, "S256"),
		"sign-in does not offer PKCE with S256",
	);
	must(
		has(signIn.grant_types_supported, "authorization_code"),
		"sign-in does not offer the authorization_code grant",
	);
}

/** What a signed-in member sees. */
async function checkSignedIn(target: Target, token: string) {
	const headers: Record<string, string> = {
		...JSON_RPC,
		authorization: `Bearer ${token}`,
	};
	const post = (what: string, status: number, body: string) =>
		ask(what, target.url, target, status, { method: "POST", headers, body });

	const opened = await post("initialize with the token", 200, INITIALIZE);
	const { protocolVersion } = resultOf("initialize", 1, opened);
	must(
		typeof protocolVersion === "string" &&
			/^\d{4}-\d{2}-\d{2}$/.test(protocolVersion),
		"initialize got no protocol version",
	);
	headers["mcp-protocol-version"] = protocolVersion;
	const session = opened.headers.get("mcp-session-id");
	if (session) headers["mcp-session-id"] = session;

	const initialized = "notifications/initialized";
	await post(initialized, 202, rpc({ method: initialized }));

	const list = rpc({ id: 2, method: "tools/list" });
	const listed = await post("tools/list", 200, list);
	const { tools } = resultOf("tools/list", 2, listed);
	const names = Array.isArray(tools) ? tools.map((tool) => tool?.name) : [];
	mustMatch("tools", target.tools, names);
}

interface Answer {
	headers: Headers;
	text: string;
}

async function ask(
	what: string,
	url: string,
	{ timeoutMs = 10_000, fetch = globalThis.fetch }: Target,
	expectedStatus: number,
	init: RequestInit,
): Promise<Answer> {
	let response: Response;
	let text: string;
	try {
		response = await fetch(url, {
			...init,
			// Following one could carry the token to another server.
			redirect: "manual",
			signal: AbortSignal.timeout(timeoutMs),
		});
		text = await response.text();
	} catch (error) {
		const { name, cause } = error as Error & { cause?: { code?: string } };
		throw new Error(
			name === "TimeoutError"
				? `No answer: ${what} got no full reply within ${timeoutMs / 1000} seconds`
				: `No answer: ${what} got no reply (${cause?.code ?? "network error"})`,
		);
	}
	const { status, headers } = response;
	if (status >= 500) throw new Error(`No answer: ${what} got HTTP ${status}`);
	must(
		status === expectedStatus,
		`${what} got HTTP ${status}, not ${expectedStatus}`,
	);
	return { headers, text };
}

async function askJson(what: string, url: string, target: Target) {
	const headers = { accept: "application/json" };
	const { text } = await ask(what, url, target, 200, { headers });
	const value = parse(text);
	must(value !== undefined, `${what} got something that is not a JSON object`);
	return value;
}

function rpc(message: Json) {
	return JSON.stringify({ jsonrpc: "2.0", ...message });
}

/** The result for request `id`, from JSON or from an event stream of messages. */
function resultOf(method: string, id: number, { headers, text }: Answer) {
	const type = headers.get("content-type") ?? "";
	const messages = type.startsWith("text/event-stream")
		? text.split(/\r?\n\r?\n/).map(eventData)
		: [text];
	const reply = messages.map(parse).find((message) => message?.id === id);
	must(isObject(reply?.result), `${method} got a reply without a result`);
	return reply.result;
}

function eventData(event: string) {
	return event
		.split(/\r?\n/)
		.filter((line) => line.startsWith("data:"))
		.map((line) => line.slice("data:".length))
		.join("\n");
}

function parse(text: string): Json | undefined {
	try {
		const value: unknown = JSON.parse(text);
		return isObject(value) ? value : undefined;
	} catch {
		return undefined;
	}
}

function isObject(value: unknown): value is Json {
	return typeof value === "object" && value !== null;
}

function has(list: unknown, item: unknown) {
	return Array.isArray(list) && list.includes(item);
}

/** https, or plain http when a test and its double are both on this machine. */
function isSafe(address: unknown, target: string): address is string {
	if (typeof address !== "string" || !URL.canParse(address)) return false;
	const isLoopback = ({ protocol, hostname }: URL) =>
		protocol === "http:" && hostname === "127.0.0.1";
	const url = new URL(address);
	return (
		url.protocol === "https:" ||
		(isLoopback(url) && isLoopback(new URL(target)))
	);
}

/** RFC 8414 and RFC 9728 put the well-known part between the host and the path. */
function wellKnown(name: string, address: string) {
	const { origin, pathname } = new URL(address);
	return `${origin}/.well-known/${name}${pathname.replace(/\/$/, "")}`;
}

function must(ok: boolean, otherwise: string): asserts ok {
	if (!ok) throw new Error(`Wrong answer: ${otherwise}`);
}

function mustMatch(what: string, expected: string[], got: unknown) {
	const names = new Set<unknown>(Array.isArray(got) ? got : []);
	const missing = expected.filter((name) => !names.has(name));
	const extra = [...names].filter((name) => !has(expected, name));
	must(
		missing.length + extra.length === 0,
		`the ${what} differ: missing ${missing.join(", ") || "none"}; ${extra.length} that this repo does not list`,
	);
}
