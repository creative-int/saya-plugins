/**
 * A stand-in for Saya's MCP server and its sign-in: for the tests, and for
 * trying a real client's sign-in without an account. It approves every sign-in
 * at once and knows nothing about any team. Tests call it in process; as a
 * command it listens on loopback only.
 *
 *   node tooling/oauth-double.ts   # prints its MCP address; Ctrl-C stops it
 */
import { createHash, randomUUID } from "node:crypto";
import { realpathSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { text } from "node:stream/consumers";

export const SCOPES = ["saya.context", "saya.act", "saya.status"];
export const TOOLS = ["saya_context", "saya_act", "saya_status"];

const RESOURCE_METADATA = "/.well-known/oauth-protected-resource/mcp";
const SERVER_METADATA = "/.well-known/oauth-authorization-server";

export interface Reply {
	status: number;
	headers?: Record<string, string>;
	/** A string is sent as it is; anything else is sent as JSON. */
	body?: unknown;
}

/** What the double is answering: "resource metadata", "tools/list" and so on. */
type Step = string;

/** Lets a test spoil the right reply to one step; null leaves it unanswered. */
export type Change = (reply: Reply, step: Step) => Reply | null;

export function createDouble(
	origin: string,
	change: Change = (reply) => reply,
) {
	const token: string = randomUUID();
	const accessTokens = new Set([token]);
	const refreshTokens = new Set<string>();
	const redirectsByClient = new Map<string, string[]>();
	const grants = new Map<
		string,
		{ client: string; redirect: string; challenge: string }
	>();
	const received: Array<{ step: Step; headers: Headers }> = [];

	async function answer(request: Request): Promise<Response | null> {
		const sent = await request.text();
		let step = "malformed request";
		let right: Reply = { status: 400 };
		try {
			[step, right] = route(request, new URL(request.url), sent);
		} catch {
			// The 400 above stands.
		}
		received.push({ step, headers: request.headers });
		const reply = change(right, step);
		if (!reply) return null;
		const { status, headers, body } = reply;
		const [type, content] =
			typeof body === "string"
				? ["text/html", body]
				: ["application/json", JSON.stringify(body)];
		return new Response(content, {
			status,
			headers: { "content-type": type, ...headers },
		});
	}

	function route(
		{ method, headers }: Request,
		{ pathname, searchParams }: URL,
		sent: string,
	): [Step, Reply] {
		if (pathname.startsWith(SERVER_METADATA)) {
			return [
				"server metadata",
				{
					status: 200,
					body: {
						issuer: origin + pathname.slice(SERVER_METADATA.length),
						authorization_endpoint: `${origin}/authorize`,
						token_endpoint: `${origin}/token`,
						registration_endpoint: `${origin}/register`,
						scopes_supported: SCOPES,
						response_types_supported: ["code"],
						grant_types_supported: ["authorization_code", "refresh_token"],
						token_endpoint_auth_methods_supported: ["none"],
						code_challenge_methods_supported: ["S256"],
					},
				},
			];
		}
		switch (`${method} ${pathname}`) {
			case `GET ${RESOURCE_METADATA}`:
				return [
					"resource metadata",
					{
						status: 200,
						body: {
							resource: `${origin}/mcp`,
							authorization_servers: [origin],
							bearer_methods_supported: ["header"],
							scopes_supported: SCOPES,
						},
					},
				];
			case "POST /register":
				return ["register", register(JSON.parse(sent))];
			case "GET /authorize":
				return ["authorize", authorize(searchParams)];
			case "POST /token":
				return ["token", exchange(new URLSearchParams(sent))];
			case "POST /mcp":
				if (!accessTokens.has(headers.get("authorization")?.slice(7) ?? "")) {
					const metadata = `resource_metadata="${origin}${RESOURCE_METADATA}"`;
					return [
						"unsigned call",
						{
							status: 401,
							headers: {
								"www-authenticate": `Bearer realm="saya", ${metadata}`,
							},
							body: { error: "invalid_token" },
						},
					];
				}
				return mcp(JSON.parse(sent), headers);
			case "GET /mcp":
				return ["stream", { status: 405, headers: { allow: "POST" } }];
			default:
				return ["unknown path", { status: 404 }];
		}
	}

	function register(client: { redirect_uris: string[] }): Reply {
		const id = randomUUID();
		redirectsByClient.set(id, client.redirect_uris);
		return { status: 201, body: { ...client, client_id: id } };
	}

	function authorize(query: URLSearchParams): Reply {
		const client = query.get("client_id") ?? "";
		const redirect = query.get("redirect_uri") ?? "";
		const challenge = query.get("code_challenge");
		if (
			!redirectsByClient.get(client)?.includes(redirect) ||
			query.get("response_type") !== "code" ||
			query.get("code_challenge_method") !== "S256" ||
			!challenge
		) {
			return { status: 400, body: { error: "invalid_request" } };
		}
		const code = randomUUID();
		grants.set(code, { client, redirect, challenge });
		const back = new URL(redirect);
		back.searchParams.set("code", code);
		back.searchParams.set("state", query.get("state") ?? "");
		return { status: 302, headers: { location: back.href } };
	}

	/** Codes and refresh tokens work once. */
	function exchange(form: URLSearchParams): Reply {
		const field = (name: string) => form.get(name) ?? "";
		let granted = false;
		if (field("grant_type") === "refresh_token") {
			granted = refreshTokens.delete(field("refresh_token"));
		} else if (field("grant_type") === "authorization_code") {
			const grant = grants.get(field("code"));
			grants.delete(field("code"));
			const verifier = createHash("sha256").update(field("code_verifier"));
			granted =
				grant?.client === field("client_id") &&
				grant.redirect === field("redirect_uri") &&
				grant.challenge === verifier.digest("base64url");
		}
		if (!granted) return { status: 400, body: { error: "invalid_grant" } };
		const access = randomUUID();
		const refresh = randomUUID();
		accessTokens.add(access);
		refreshTokens.add(refresh);
		return {
			status: 200,
			body: {
				access_token: access,
				refresh_token: refresh,
				token_type: "Bearer",
				expires_in: 3600,
				scope: SCOPES.join(" "),
			},
		};
	}

	function mcp(
		call: { id?: number; method: string; params?: Record<string, unknown> },
		headers: Headers,
	): [Step, Reply] {
		const accept = headers.get("accept") ?? "";
		if (!/application\/json/.test(accept) || !/event-stream/.test(accept)) {
			return [call.method, { status: 406 }];
		}
		const opens = ["initialize", "notifications/initialized"];
		if (!opens.includes(call.method) && !headers.has("mcp-protocol-version")) {
			return [call.method, { status: 400 }];
		}
		if (call.id === undefined) return [call.method, { status: 202 }];
		const results: Record<string, unknown> = {
			initialize: {
				protocolVersion: call.params?.protocolVersion,
				capabilities: { tools: {} },
				serverInfo: { name: "saya-double", version: "0" },
			},
			"tools/list": {
				tools: TOOLS.map((name) => ({ name, inputSchema: { type: "object" } })),
			},
			ping: {},
		};
		const result = results[call.method];
		const outcome = result
			? { result }
			: { error: { code: -32601, message: "Method not found" } };
		return [
			call.method,
			{ status: 200, body: { jsonrpc: "2.0", id: call.id, ...outcome } },
		];
	}

	return {
		origin,
		url: `${origin}/mcp`,
		/** An access token that is already valid, for tests that skip sign-in. */
		token,
		received,
		answer,
	};
}

export async function serveDouble() {
	const server = createServer();
	await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
	const { port } = server.address() as AddressInfo;
	const double = createDouble(`http://127.0.0.1:${port}`);
	server.on("request", async (incoming, outgoing) => {
		const response = await double.answer(
			new Request(new URL(incoming.url ?? "", double.origin), {
				method: incoming.method,
				headers: incoming.headers as Record<string, string>,
				body: (await text(incoming)) || undefined,
			}),
		);
		if (!response) return;
		outgoing.writeHead(response.status, Object.fromEntries(response.headers));
		outgoing.end(await response.text());
	});
	return {
		...double,
		close() {
			server.close();
			server.closeAllConnections();
		},
	};
}

if (process.argv[1] && realpathSync(process.argv[1]) === import.meta.filename) {
	console.log((await serveDouble()).url);
}
