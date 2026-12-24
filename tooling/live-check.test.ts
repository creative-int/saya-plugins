/**
 * Runs the live check against a local double: it must pass the right server,
 * and fail each wrong one in its own words, never in the server's.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { checkLive, type Target } from "./live-check.ts";
import {
	type Change,
	createDouble,
	type Reply,
	SCOPES,
	serveDouble,
	TOOLS,
} from "./oauth-double.ts";

/** Stands for anything a server may send, and must never reach a message. */
const MARKER = "sent-by-the-server";
const ELSEWHERE = `https://${MARKER}.example`;

const swap =
	(at: string, other: Reply | null): Change =>
	(reply, step) =>
		step === at ? other : reply;
const patch =
	(at: string, fields: object): Change =>
	(reply, step) =>
		step === at
			? { ...reply, body: { ...(reply.body as object), ...fields } }
			: reply;
const patchResult = (at: string, result: object) => patch(at, { result });
const html = { status: 200, body: `<html>${MARKER}</html>` };
const redirect = { status: 307, headers: { location: ELSEWHERE } };

type Double = ReturnType<typeof createDouble>;

/** Stands in for fetch: asks the double at that origin, and no one else. */
const fetchFrom = (...doubles: Double[]): typeof fetch =>
	async function send(input, init): Promise<Response> {
		const request = new Request(input, init);
		const { origin } = new URL(request.url);
		const double = doubles.find((candidate) => candidate.origin === origin);
		if (!double) {
			throw new TypeError("fetch failed", { cause: { code: "ENOTFOUND" } });
		}
		const response = await double.answer(request);
		if (!response) return aborted(init?.signal);
		const next = response.headers.get("location");
		return next && request.redirect === "follow" ? send(next, init) : response;
	};

/** Rejects when the signal fires, and keeps the test alive until then. */
function aborted(signal: AbortSignal | null | undefined): Promise<never> {
	return new Promise((_, reject) => {
		const alive = setInterval(() => {}, 1000);
		signal?.addEventListener("abort", () => {
			clearInterval(alive);
			reject(signal.reason);
		});
	});
}

function start(change?: Change, ...others: Double[]) {
	const double = createDouble("https://mcp.example", change);
	const target: Target = {
		url: double.url,
		scopes: SCOPES,
		tools: TOOLS,
		fetch: fetchFrom(double, ...others),
	};
	return { double, target, signedIn: { ...target, token: double.token } };
}

async function failure(target: Target): Promise<string> {
	const error = await checkLive(target).then(
		() => assert.fail("the check passed"),
		(reason: Error) => reason,
	);
	return error.message;
}

test("passes the right server, without a token and with one", async () => {
	const { double, target, signedIn } = start();
	await checkLive(target);
	const steps = () => double.received.map(({ step }) => step);
	assert.deepEqual(steps(), [
		"resource metadata",
		"unsigned call",
		"server metadata",
	]);
	await checkLive(signedIn);
	assert.deepEqual(steps().slice(6), [
		"initialize",
		"notifications/initialized",
		"tools/list",
	]);
});

const wrongWithoutToken: Array<[string, Change, RegExp]> = [
	[
		"a resource that is not this one",
		patch("resource metadata", { resource: `${ELSEWHERE}/mcp` }),
		/names another resource/,
	],
	[
		"no resource",
		patch("resource metadata", { resource: undefined }),
		/names another resource/,
	],
	[
		"a missing scope",
		patch("resource metadata", { scopes_supported: SCOPES.slice(1) }),
		/scopes.*missing saya\.context/,
	],
	[
		"an extra scope",
		patch("resource metadata", { scopes_supported: [...SCOPES, MARKER] }),
		/scopes.*1 that this repo does not list/,
	],
	[
		"scopes that are not a list",
		patch("resource metadata", { scopes_supported: MARKER }),
		/scopes.*missing saya\.context, saya\.act, saya\.status/,
	],
	[
		"no bearer header",
		patch("resource metadata", { bearer_methods_supported: ["body"] }),
		/bearer token in a header/,
	],
	[
		"no authorization server",
		patch("resource metadata", { authorization_servers: [] }),
		/names no authorization server/,
	],
	[
		"an authorization server without TLS",
		patch("resource metadata", {
			authorization_servers: [`http://${MARKER}.example`],
		}),
		/names no authorization server/,
	],
	[
		"an authorization server on the reader's own machine",
		patch("resource metadata", {
			authorization_servers: ["http://127.0.0.1:1"],
		}),
		/names no authorization server/,
	],
	[
		"resource metadata that is HTML",
		swap("resource metadata", html),
		/resource metadata got something that is not a JSON object/,
	],
	[
		"resource metadata that is JSON null",
		swap("resource metadata", { status: 200, body: "null" }),
		/resource metadata got something that is not a JSON object/,
	],
	[
		"resource metadata that redirects",
		swap("resource metadata", redirect),
		/resource metadata got HTTP 307, not 200/,
	],
	[
		"no resource metadata",
		swap("resource metadata", { status: 404, body: MARKER }),
		/resource metadata got HTTP 404, not 200/,
	],
	[
		"an unsigned call that is let in",
		swap("unsigned call", html),
		/unsigned call got HTTP 200, not 401/,
	],
	[
		"an unsigned call that redirects",
		swap("unsigned call", redirect),
		/unsigned call got HTTP 307, not 401/,
	],
	[
		"a 401 with no challenge",
		swap("unsigned call", { status: 401, body: MARKER }),
		/401 does not point at/,
	],
	[
		"a challenge that points elsewhere",
		swap("unsigned call", {
			status: 401,
			headers: {
				"www-authenticate": `Bearer resource_metadata="${ELSEWHERE}"`,
			},
		}),
		/401 does not point at/,
	],
	[
		"no authorization server metadata",
		swap("server metadata", { status: 404, body: MARKER }),
		/authorization server's metadata got HTTP 404, not 200/,
	],
	[
		"another issuer",
		patch("server metadata", { issuer: ELSEWHERE }),
		/names another issuer/,
	],
	[
		"no registration",
		patch("server metadata", { registration_endpoint: undefined }),
		/offers no registration_endpoint/,
	],
	[
		"a token address without TLS",
		patch("server metadata", { token_endpoint: `http://${MARKER}.example` }),
		/offers no token_endpoint/,
	],
	[
		"no S256",
		patch("server metadata", { code_challenge_methods_supported: ["plain"] }),
		/PKCE with S256/,
	],
	[
		"no authorization code",
		patch("server metadata", { grant_types_supported: [MARKER] }),
		/authorization_code/,
	],
];

const wrongWithToken: Array<[string, Change, RegExp]> = [
	[
		"a refused token",
		swap("initialize", { status: 401, body: MARKER }),
		/initialize with the token got HTTP 401, not 200/,
	],
	[
		"a handshake that is HTML",
		swap("initialize", html),
		/initialize got a reply without a result/,
	],
	[
		"a JSON-RPC error",
		patch("initialize", {
			result: undefined,
			error: { code: -32600, message: MARKER },
		}),
		/initialize got a reply without a result/,
	],
	[
		"a reply to another request",
		patch("tools/list", { id: MARKER }),
		/tools\/list got a reply without a result/,
	],
	[
		"a protocol version that is not one",
		patchResult("initialize", { protocolVersion: `${MARKER}\n` }),
		/initialize got no protocol version/,
	],
	[
		"a refused initialized notice",
		swap("notifications/initialized", { status: 400, body: MARKER }),
		/notifications\/initialized got HTTP 400, not 202/,
	],
	[
		"a missing tool",
		patchResult("tools/list", { tools: [{ name: "saya_act" }] }),
		/tools.*missing saya_context, saya_status; 0 that/,
	],
	[
		"an extra tool",
		patchResult("tools/list", {
			tools: [...TOOLS, MARKER].map((name) => ({ name })),
		}),
		/tools.*missing none; 1 that this repo does not list/,
	],
	[
		"tools that are not a list",
		patchResult("tools/list", { tools: MARKER }),
		/tools.*missing saya_context, saya_act, saya_status/,
	],
	[
		"tools/list that redirects",
		swap("tools/list", redirect),
		/tools\/list got HTTP 307, not 200/,
	],
];

for (const [cases, needsToken] of [
	[wrongWithoutToken, false],
	[wrongWithToken, true],
] as const) {
	for (const [name, change, expected] of cases) {
		test(`wrong answer: ${name}`, async () => {
			const { target, signedIn } = start(change);
			const message = await failure(needsToken ? signedIn : target);
			assert.match(message, /^Wrong answer: /);
			assert.match(message, expected);
			assert.ok(!message.includes(MARKER), message);
		});
	}
}

test("no answer: a server error, silence and a server that is gone", async () => {
	const down = start(swap("resource metadata", { status: 503, body: MARKER }));
	assert.match(await failure(down.target), /^No answer: .*got HTTP 503$/);

	const silent = start(swap("resource metadata", null));
	assert.match(
		await failure({ ...silent.target, timeoutMs: 200 }),
		/^No answer: .*within 0\.2 seconds$/,
	);

	const { target } = start();
	assert.match(
		await failure({ ...target, fetch: fetchFrom() }),
		/^No answer: .*\(ENOTFOUND\)$/,
	);
});

test("prints its own words only, whatever the server puts in a reply", async () => {
	const steps = [
		"resource metadata",
		"unsigned call",
		"server metadata",
		"initialize",
		"notifications/initialized",
		"tools/list",
	];
	for (const at of steps) {
		for (const status of [200, 302, 401, 403, 500]) {
			for (const body of [MARKER, { error: MARKER, result: MARKER }]) {
				const { signedIn } = start(
					swap(at, {
						status,
						headers: { "www-authenticate": MARKER, location: ELSEWHERE },
						body,
					}),
				);
				// A notification has no reply to read, so any 200 to it is right.
				if (at === "notifications/initialized" && status === 200) continue;
				const message = await failure(signedIn);
				assert.ok(!message.includes(MARKER), message);
				assert.ok(!message.includes(signedIn.token), message);
			}
		}
	}
});

test("reads lists in any order, and replies sent as an event stream", async () => {
	const notice = 'data: {"jsonrpc":"2.0","method":"notifications/message"}\n\n';
	const asStream: Change = (reply, step) => {
		if (step !== "initialize" && step !== "tools/list") return reply;
		const lines = JSON.stringify(reply.body, null, 1).split("\n");
		const event = `event: message\r\ndata: ${lines.join("\r\ndata: ")}\r\n\r\n`;
		return {
			status: 200,
			headers: { "content-type": "text/event-stream; charset=utf-8" },
			body: notice + event + notice,
		};
	};
	const { signedIn } = start(asStream);
	await checkLive({
		...signedIn,
		scopes: SCOPES.toReversed(),
		tools: TOOLS.toReversed(),
	});
});

test("hands back the protocol version and the session id it was given", async () => {
	const { double, signedIn } = start((reply, step) =>
		step === "initialize"
			? { ...reply, headers: { "mcp-session-id": "session-1" } }
			: reply,
	);
	await checkLive(signedIn);
	const { headers } = double.received.at(-1) ?? assert.fail();
	assert.equal(headers.get("mcp-protocol-version"), "2025-06-18");
	assert.equal(headers.get("mcp-session-id"), "session-1");
});

test("an authorization server elsewhere is read at its own path and gets no token", async () => {
	const elsewhere = createDouble("https://auth.example");
	const { double, signedIn } = start(
		patch("resource metadata", {
			authorization_servers: [`${elsewhere.origin}/tenant`],
		}),
		elsewhere,
	);
	await checkLive(signedIn);
	assert.deepEqual(
		elsewhere.received.map(({ step, headers }) => [
			step,
			headers.get("authorization"),
		]),
		[["server metadata", null]],
	);
	assert.ok(double.received.at(-1)?.headers.get("authorization"));
});

test("a token follows no redirect and goes to no address without TLS", async () => {
	const elsewhere = createDouble("https://elsewhere.example");
	const redirected = start(
		swap("tools/list", { status: 307, headers: { location: elsewhere.url } }),
		elsewhere,
	);
	assert.match(await failure(redirected.signedIn), /tools\/list got HTTP 307/);
	assert.deepEqual(elsewhere.received, []);

	const plain = createDouble("http://mcp.example");
	const target = {
		...start().signedIn,
		url: plain.url,
		fetch: fetchFrom(plain),
	};
	assert.match(await failure(target), /^Refused: .*https/);
	assert.deepEqual(plain.received, []);
});

test("a token that cannot go in a header is refused without being repeated", async () => {
	const { signedIn } = start();
	const message = await failure({ ...signedIn, token: "first\nsecond" });
	assert.match(message, /^Refused: /);
	assert.doesNotMatch(message, /first|second/);
});

test("a client can sign in to the double, and only with its own verifier", async () => {
	const { double, target } = start();
	const send = fetchFrom(double);
	const redirectUri = "http://127.0.0.1:1/callback";
	const post = async (path: string, body: string | URLSearchParams) => {
		const response = await send(double.origin + path, {
			method: "POST",
			body,
		});
		return { status: response.status, body: await response.json() };
	};
	const { client_id } = (
		await post("/register", JSON.stringify({ redirect_uris: [redirectUri] }))
	).body as { client_id: string };

	const signIn = async (verifier: string, challengeFor = verifier) => {
		const query = new URLSearchParams({
			client_id,
			redirect_uri: redirectUri,
			response_type: "code",
			code_challenge_method: "S256",
			code_challenge: createHash("sha256")
				.update(challengeFor)
				.digest("base64url"),
			state: "state-1",
		});
		const response = await send(`${double.origin}/authorize?${query}`, {
			redirect: "manual",
		});
		const back = new URL(response.headers.get("location") ?? "");
		assert.equal(back.searchParams.get("state"), "state-1");
		return post(
			"/token",
			new URLSearchParams({
				grant_type: "authorization_code",
				client_id,
				redirect_uri: redirectUri,
				code: back.searchParams.get("code") ?? "",
				code_verifier: verifier,
			}),
		);
	};

	assert.equal((await signIn("one", "another")).status, 400);
	const tokens = (await signIn("one")).body as Record<string, string>;
	await checkLive({ ...target, token: tokens.access_token });

	const refresh = () =>
		post(
			"/token",
			new URLSearchParams({
				grant_type: "refresh_token",
				client_id,
				refresh_token: tokens.refresh_token ?? "",
			}),
		);
	const renewed = (await refresh()).body as Record<string, string>;
	await checkLive({ ...target, token: renewed.access_token });
	assert.equal((await refresh()).status, 400, "a refresh token works once");
});

test("does the same over real HTTP", async (t) => {
	const double = await serveDouble();
	t.after(double.close);
	const target = {
		url: double.url,
		scopes: SCOPES,
		tools: TOOLS,
		token: double.token,
	};
	const error = await checkLive(target).catch((reason: Error) => reason);
	if (error?.message.includes("ENETUNREACH")) {
		return t.skip("this machine's loopback is off");
	}
	assert.equal(error, undefined);
	double.close();
	assert.match(await failure(target), /^No answer: .* got no reply \(\w+\)$/);
});

test("pnpm smoke explains itself and refuses a flag it does not know", () => {
	const smoke = (...args: string[]) =>
		spawnSync(process.execPath, [`${import.meta.dirname}/smoke.ts`, ...args], {
			encoding: "utf8",
		});
	const help = smoke("--help");
	assert.equal(help.status, 0);
	assert.match(help.stdout, /Usage: pnpm smoke/);
	const unknown = smoke("--hepl");
	assert.equal(unknown.status, 1);
	assert.match(unknown.stderr, /--hepl/);
});
