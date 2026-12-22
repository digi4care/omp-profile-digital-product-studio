/**
 * work-mode-guard — opt-in per-turn work authorization gate for the
 * digital-product-studio profile.
 *
 * Policy (see agent/RULES.md "Work mode"):
 *
 * - Default: ordinary prompts run with normal OMP behavior. This extension
 *   does not gate them; `edit`/`write`/`bash` stay governed by the usual OMP
 *   permissions and approvals. Only an explicit `/work` directive opts a
 *   prompt into this guard.
 * - `/work paths=<comma-separated workspace-relative file paths> <task>`
 *   scopes `edit`/`write` for that prompt (and its delegated children) to
 *   exactly those files. Bare `/work <task>` authorizes the turn (e.g.
 *   `bash`, subject to normal approvals) but grants no write paths.
 *   Malformed directives (empty `paths=`, absolute/outside-workspace paths,
 *   `/work` with no task) are consumed at submission and never run.
 * - Race-free binding: scope is bound at the prompt's actual admission
 *   (`before_agent_start`), never at submission or command-dispatch time.
 *   The `/work` handler queues the grant and delivers the task as a
 *   follow-up prompt stamped with a one-use grant nonce, so it cannot
 *   steer into — or re-scope — a run that is still streaming; the running
 *   turn keeps its policy until its tool work is done, and the queued
 *   prompt binds its own policy when it starts. Only the prompt carrying
 *   the grant nonce consumes the grant — an ordinary prompt with identical
 *   task text never does. Every admitted genuine-turn-boundary prompt
 *   without a valid grant or child nonce starts an ordinary (ungated) turn,
 *   clearing any previous scope; mid-run steering batches preserve the
 *   active scope. A bound grant or child nonce stays rebindable only until
 *   its prompt's first `turn_start` (OMP retries `before_agent_start` for
 *   the same prompt before the provider starts); afterwards the nonce is
 *   spent, so a marker line copied into a later prompt binds nothing.
 * - Symlink-safe exact scope: scope entries and tool targets are
 *   canonicalized through their final and parent symlinks (missing targets
 *   resolve at their deepest existing ancestor). Targets that resolve
 *   outside the workspace or the granted set, and dangling/unresolvable
 *   targets, are blocked; accepted calls are rewritten to the validated
 *   canonical destination so the tool writes the path that was checked.
 * - Forgery-proof child inheritance: an authorized turn stamps a random
 *   one-process nonce into delegated `task` prompts; child sessions bind
 *   scope only from a nonce this process issued. Marker lines from any
 *   other source (model text, user text, unknown nonces) grant nothing and
 *   are stripped from delegated prompts.
 *
 * This hook is an additional gate, not a sandbox. `bash`, `ast_edit`, and
 * GitHub/MCP tools are not path-confined by it; in an authorized turn they
 * remain subject to existing OMP approvals and the profile's external-action
 * rules. The hook never weakens approvals and never sets yolo.
 *
 * Events used: `input` (reject malformed `/work`, forward valid directives),
 * `registerCommand("work")` (queue the grant + task as a follow-up),
 * `before_agent_start` (bind scope at prompt admission), `turn_start`
 * (spend the admitted prompt's nonce so it cannot be replayed), `tool_call`
 * (enforcement + task propagation), `session_shutdown` (cleanup).
 */

import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

/** First-line marker the parent hook stamps into delegated task prompts. */
const MARKER_PREFIX = "WORK-MODE-SCOPE:";

/**
 * Marker the `/work` handler stamps into the follow-up prompt it queues.
 * The nonce binds the queued grant to exactly that prompt at admission.
 */
const GRANT_PREFIX = "WORK-MODE-GRANT:";

/** Tools that mutate workspace files; gated by the exact-path scope. */
const WRITE_TOOLS: Record<string, true> = { edit: true, write: true };

/**
 * `agent://` targets are inter-agent messages, not filesystem mutations.
 * They are not file paths, but the guard must still reject unsafe/internal-URI
 * traversal forms (e.g. agent://../../etc/passwd). Only explicit, proven-safe
 * documented messaging/control forms are allowed through; everything else fails
 * closed.
 */
const MESSAGING_SCHEME = "agent://";

/**
 * Validate an agent:// messaging/control target. Conservative allowlist of
 * documented OMP write forms (19.8.6/19.8.9 agent-protocol contract):
 * - `agent://<id>` and `agent://all` (message targets; host enforces auth)
 * - `agent://<id>?progress` (exact progress acknowledgement)
 * - `agent://<id>/model` and `agent://<id>/effort` (exact control subresources)
 *
 * Nested agent IDs are dotted (`parent.child`), not slash-separated. Unknown
 * queries/fragments, traversal, percent-encoding, backslashes, empty segments,
 * and any other path/query shape are rejected (fail closed).
 */
function validateAgentMessageTarget(raw: string): string | undefined {
	if (!raw.startsWith(MESSAGING_SCHEME)) return "not an agent:// target";
	const rest = raw.slice(MESSAGING_SCHEME.length);
	if (rest.length === 0) return "agent:// write target is missing a recipient id";
	if (rest.includes("\\")) return "agent:// target contains a backslash; blocked (fail closed)";
	if (rest.includes("#")) return "agent:// target contains a fragment; blocked (fail closed)";
	if (rest.includes("%")) return "agent:// target contains percent-encoding; blocked (fail closed)";

	let base = rest;
	let query = "";
	const q = rest.indexOf("?");
	if (q !== -1) {
		if (rest.indexOf("?", q + 1) !== -1) {
			return "agent:// target contains multiple query separators; blocked (fail closed)";
		}
		query = rest.slice(q);
		base = rest.slice(0, q);
		if (query !== "?progress") {
			return "agent:// target contains an unknown query; only exact ?progress is allowed (fail closed)";
		}
	}

	let id = base;
	let subresource = "";
	const slash = base.indexOf("/");
	if (slash !== -1) {
		if (base.indexOf("/", slash + 1) !== -1) {
			return "agent:// target contains extra path segments; blocked (fail closed)";
		}
		subresource = base.slice(slash);
		id = base.slice(0, slash);
		if (subresource !== "/model" && subresource !== "/effort") {
			return "agent:// target contains an unknown subresource; only /model or /effort is allowed (fail closed)";
		}
	}

	if (!id) return "agent:// write target is missing a recipient id";
	if (query && subresource) {
		return "agent:// control subresource cannot include a query; blocked (fail closed)";
	}
	if (id === "all" && query) {
		return "agent://all?progress is not allowed; blocked (fail closed)";
	}
	if (id === "all" && subresource) {
		return "agent://all does not support control subresources; blocked (fail closed)";
	}
	// Dotted nested IDs are allowed (parent.child). Reject empty/dot traversal segments.
	if (!/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(id)) {
		return `agent:// target ${JSON.stringify(id)} is not a safe agent id; blocked (fail closed)`;
	}
	return undefined;
}

/** A queued `/work` grant binds only to a prompt admitted within this window. */
const PENDING_TTL_MS = 10 * 60 * 1000;
/** Bound on queued-but-undelivered grants per session. */
const PENDING_MAX = 8;
/** Bound on live delegation nonces (FIFO eviction). */
const ISSUED_MAX = 256;

interface WorkModeState {
	/** Canonical absolute file paths `edit`/`write` may touch. Empty = no writes. */
	scope: string[];
	/** When set, the admitted /work prompt was rejected and must not run as an unrestricted fallback. */
	blockedReason?: "multi-grant";
}

/** Per-session bound state, keyed by session id. Absent = ordinary turn. */
const sessions = new Map<string, WorkModeState>();

interface PendingGrant {
	/** One-use nonce stamped into the queued follow-up prompt's grant marker. */
	nonce: string;
	scope: string[];
	expires: number;
}

/** Grants waiting for their follow-up prompt to be admitted, per session. */
const pending = new Map<string, PendingGrant[]>();

/**
 * Grants already bound once, kept per session until their original expiry
 * so a retried admission of the same prompt (OMP re-invokes
 * `before_agent_start` when another hook changes the system prompt)
 * re-binds idempotently instead of silently losing its scope. The first
 * `turn_start` of the admitted prompt spends the nonce (see `rebindable`),
 * so a grant is rebindable only while its prompt has not yet begun.
 */
const consumed = new Map<string, Map<string, { scope: string[]; expires: number }>>();

/**
 * What the most recent admission of a session bound, held only until that
 * prompt's first `turn_start`. Prompt-preparation retries re-invoke
 * `before_agent_start` for the same prompt before the provider starts, so
 * a grant or marker nonce must stay rebindable until then; the first
 * `turn_start` marks the prompt as begun and spends the nonce, so a copied
 * marker line can never re-authorize a later prompt. Expiring rebindability
 * never touches the bound session scope itself.
 */
const rebindable = new Map<string, { grant?: string; marker?: string }>();

/**
 * Delegation nonces issued by this process: nonce → scope. A child prompt
 * binds scope only through a nonce found here, so a marker line typed by a
 * user or written by a model can never create a grant. A nonce is spent at
 * the first `turn_start` of the prompt it was stamped into (see
 * `rebindable`), so a copied marker cannot authorize a later prompt.
 */
const issuedScopes = new Map<string, WorkModeState>();

/**
 * OMP 19.8.6 admission discriminator state (session-scoped). A real host
 * admission can emit `before_agent_start` while the session is already
 * streaming (`ctx.isIdle()` false, because prompt preparation starts after
 * in-flight begins), so idle state cannot distinguish a genuine admission
 * from mid-run steering. Instead: `turn_start`/`turn_end` bracket an active
 * turn, and `agent_start`/`agent_end` bracket an active agent run. A prompt
 * with no grant/marker admitted while either is active is a mid-run steering
 * or follow-up batch and must preserve scope; otherwise it is a genuine turn
 * boundary and clears scope. A prompt that carries a valid grant/marker is a
 * genuine admission and binds regardless of run/turn state.
 */
const turnActive = new Set<string>();
const agentRunActive = new Set<string>();

/** Canonical workspace roots, keyed by the session cwd they were resolved from. */
const workspaceRoots = new Map<string, string>();

function blockResult(reason: string): { block: true; reason: string } {
	return { block: true, reason: `work-mode: ${reason}` };
}

/**
 * Canonicalize an absolute path through every existing symlink, including
 * the final component. Missing trailing components are resolved at the
 * deepest existing ancestor and re-appended. Returns null when the path
 * exists but cannot be resolved (dangling symlink, loop) or an intermediate
 * component is not a directory — those targets fail closed.
 */
function canonicalizeTarget(absPath: string): string | null {
	const rest: string[] = [];
	let current = absPath;
	for (;;) {
		try {
			const real = fs.realpathSync(current);
			return rest.length === 0 ? real : path.join(real, ...rest.reverse());
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code !== "ENOENT") return null;
			// ENOENT is ambiguous: the component is missing, or it exists but
			// cannot be resolved (a dangling symlink). Only a truly missing
			// component may be deferred to an ancestor's resolution — writing
			// through a dangling symlink would follow it outside the scope.
			try {
				fs.lstatSync(current);
				return null;
			} catch {
				// Truly missing: resolve the deepest existing ancestor instead.
			}
			const parent = path.dirname(current);
			if (parent === current) return null;
			rest.push(path.basename(current));
			current = parent;
		}
	}
}

/** Canonical workspace root for a session cwd, or null when unresolvable. */
function canonicalRoot(cwd: string): string | null {
	const cached = workspaceRoots.get(cwd);
	if (cached) return cached;
	const real = canonicalizeTarget(cwd);
	if (real === null) return null;
	workspaceRoots.set(cwd, real);
	return real;
}

/** True when a canonical absolute path is strictly inside the canonical root. */
function isInsideRoot(root: string, canonicalAbs: string): boolean {
	const rel = path.relative(root, canonicalAbs);
	return rel !== "" && rel !== ".." && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
}

/**
 * Normalize one `/work paths=` entry to its canonical absolute form. Scope
 * entries must be relative file paths inside the workspace; whitespace,
 * commas, trailing slashes, absolute paths, URI schemes, `~`, symlink
 * escapes, and unresolvable targets are malformed.
 */
function normalizeScopeEntry(raw: string, root: string): string | null {
	const entry = raw.trim();
	if (
		!entry ||
		entry.endsWith("/") ||
		/[\s,]/.test(entry) ||
		path.isAbsolute(entry) ||
		entry.includes("://") ||
		entry.startsWith("~")
	) {
		return null;
	}
	const canonical = canonicalizeTarget(path.resolve(root, entry));
	if (canonical === null || !isInsideRoot(root, canonical)) return null;
	return canonical;
}

type Directive =
	| { kind: "none" }
	| { kind: "invalid"; reason: string }
	| { kind: "grant"; scope: string[]; rest: string };

/** Parse a user submission for the exact leading `/work` token. */
function parseDirective(text: string, root: string | null): Directive {
	if (!/^\/work(?=\s|$)/.test(text)) return { kind: "none" };
	let rest = text.slice("/work".length).trim();
	let scope: string[] = [];
	if (rest.startsWith("paths=")) {
		const match = /^paths=([^\s]*)/.exec(rest);
		const value = match?.[1] ?? "";
		rest = rest.slice(match?.[0].length ?? 0).trim();
		if (!value) return { kind: "invalid", reason: "empty paths= scope" };
		if (root === null) return { kind: "invalid", reason: "workspace root is unresolvable" };
		const normalized: string[] = [];
		for (const entry of value.split(",")) {
			const norm = normalizeScopeEntry(entry, root);
			if (norm === null) {
				return { kind: "invalid", reason: `malformed, unresolvable, or outside-workspace path "${entry}"` };
			}
			normalized.push(norm);
		}
		scope = [...new Set(normalized)].sort();
	}
	return { kind: "grant", scope, rest };
}

/** True for the guard's reserved marker lines (scope nonces, grant nonces). */
function isMarkerLine(line: string): boolean {
	return line.startsWith(MARKER_PREFIX) || line.startsWith(GRANT_PREFIX);
}

/** Remove every marker line so a delegated prompt cannot smuggle scope. */
function stripMarkers(text: string): string {
	return text.split("\n").filter(line => !isMarkerLine(line)).join("\n");
}

function containsMarker(input: Record<string, unknown>): boolean {
	const candidates: string[] = [];
	if (typeof input.context === "string") candidates.push(input.context);
	if (typeof input.task === "string") candidates.push(input.task);
	if (Array.isArray(input.steps)) {
		for (const step of input.steps) {
			if (typeof step === "string") candidates.push(step);
		}
	}
	if (Array.isArray(input.tasks)) {
		for (const item of input.tasks) {
			if (!item || typeof item !== "object") continue;
			const record = item as Record<string, unknown>;
			if (typeof record.task === "string") candidates.push(record.task);
			if (Array.isArray(record.steps)) {
				for (const step of record.steps) {
					if (typeof step === "string") candidates.push(step);
				}
			}
		}
	}
	return candidates.some(text => text.split("\n").some(isMarkerLine));
}

/**
 * Issue a fresh delegation nonce for the session's scope. The nonce is the
 * only thing stamped into child prompts; the scope itself never leaves the
 * process, so a prompt line can never mint a grant.
 */
function issueScope(state: WorkModeState): string {
	const nonce = crypto.randomBytes(16).toString("hex");
	issuedScopes.set(nonce, state);
	if (issuedScopes.size > ISSUED_MAX) {
		const oldest = issuedScopes.keys().next().value;
		if (oldest !== undefined) issuedScopes.delete(oldest);
	}
	return nonce;
}

/**
 * The scope carried by the first marker line of a prompt. `found` is true
 * whenever a marker line is present; `state` is null for unknown, forged,
 * or already-spent nonces, which bind nothing. `nonce` is returned so the
 * admission can spend it at the prompt's first `turn_start`.
 */
function markerState(prompt: string): { found: boolean; nonce: string | null; state: WorkModeState | null } {
	for (const line of prompt.split("\n")) {
		if (!line.startsWith(MARKER_PREFIX)) continue;
		const nonce = line.slice(MARKER_PREFIX.length).trim();
		return { found: true, nonce, state: issuedScopes.get(nonce) ?? null };
	}
	return { found: false, nonce: null, state: null };
}

/**
 * Grant nonces carried by a prompt's grant markers. Only the `/work`
 * command handler mints these nonces, and only into follow-up prompts it
 * queues, so a marker is the trusted association between a pending grant
 * and the prompt that may consume it — never raw text equality with the
 * task. More than one nonce in a single prompt is a batch that cannot be
 * bound to distinct scopes and must be rejected.
 */
function grantNonces(prompt: string): string[] {
	const nonces: string[] = [];
	for (const line of prompt.split("\n")) {
		if (line.startsWith(GRANT_PREFIX)) nonces.push(line.slice(GRANT_PREFIX.length).trim());
	}
	return nonces;
}

/**
 * Consume the queued grant for a nonce. The grant leaves the pending queue
 * on first use (one-time) and is recorded as consumed so a retried
 * admission of the same prompt — OMP re-invokes `before_agent_start` when
 * another hook changes the system prompt — re-binds the same scope instead
 * of silently dropping it. The record is spent at the admitted prompt's
 * first `turn_start` (see `rebindable`), and in any case at its original
 * expiry, so a nonce copied into a later prompt never re-authorizes.
 * Lookups are keyed by session id, so a nonce is never usable across
 * sessions.
 */
function takeGrant(id: string, nonce: string): { scope: string[] } | undefined {
	const now = Date.now();
	const queue = pending.get(id);
	if (queue) {
		const live = queue.filter(grant => grant.expires > now);
		const index = live.findIndex(grant => grant.nonce === nonce);
		if (index >= 0) {
			const grant = live[index]!;
			live.splice(index, 1);
			if (live.length === 0) pending.delete(id);
			else pending.set(id, live);
			const grants = consumed.get(id) ?? new Map<string, { scope: string[]; expires: number }>();
			grants.set(nonce, { scope: grant.scope, expires: grant.expires });
			consumed.set(id, grants);
			return grant;
		}
		if (live.length !== queue.length) {
			if (live.length === 0) pending.delete(id);
			else pending.set(id, live);
		}
	}
	const grants = consumed.get(id);
	if (grants) {
		for (const [key, record] of grants) {
			if (record.expires <= now) grants.delete(key);
		}
		const record = grants.get(nonce);
		if (record) return record;
		if (grants.size === 0) consumed.delete(id);
	}
	return undefined;
}

/**
 * Stamp a fresh scope nonce into every delegated prompt, preserving the
 * complete argument shape and unknown fields. An unauthorized parent stamps
 * nothing and only strips smuggled markers, so its children stay ordinary.
 */
function rewriteTaskInput(input: Record<string, unknown>, state: WorkModeState | undefined): Record<string, unknown> {
	const revised: Record<string, unknown> = { ...input };
	const stamp = (prompt: string): string => {
		if (!state) return stripMarkers(prompt);
		return `${MARKER_PREFIX} ${issueScope(state)}\n${stripMarkers(prompt)}`;
	};
	const stampSteps = (value: unknown): unknown => {
		if (!Array.isArray(value)) return value;
		return value.map(step => (typeof step === "string" ? stamp(step) : step));
	};
	if (typeof revised.context === "string") revised.context = stripMarkers(revised.context);
	if (Array.isArray(revised.tasks)) {
		revised.tasks = revised.tasks.map(item => {
			if (!item || typeof item !== "object") return item;
			const record = item as Record<string, unknown>;
			const next: Record<string, unknown> = { ...record };
			if (typeof next.task === "string") next.task = stamp(next.task);
			if (Array.isArray(next.steps)) next.steps = stampSteps(next.steps);
			return next;
		});
	}
	if (typeof revised.task === "string") revised.task = stamp(revised.task);
	if (Array.isArray(revised.steps)) revised.steps = stampSteps(revised.steps);
	return revised;
}

/**
 * `[PATH#XXXX]` (4-hex tag) or untagged `[PATH]` — both forms the OMP 19.8.6
 * write tool recognizes and unwraps (`hashline-header-path.ts` /
 * `unwrapHashlineHeaderPath`, called by write.ts on every path).
 */
const HASHLINE_HEADER_RE = /^\[(?:([^]+)#[0-9A-Fa-f]{4}|([^#]+))\]$/;

/** Strip a hashline write-header wrapper the write tool itself unwraps. */
function unwrapHashlinePath(target: string): string {
	const match = HASHLINE_HEADER_RE.exec(target.trimEnd());
	return match ? (match[1] ?? match[2]!) : target;
}

/**
 * Strip trailing Unicode White_Space like the hashline parser does. Scans
 * backward once: every White_Space code point is in the BMP, so stepping by
 * UTF-16 code unit is exact, and `String.trimEnd` alone would miss U+0085.
 */
function trimEndWhiteSpace(line: string): string {
	let end = line.length;
	while (end > 0 && /^\p{White_Space}$/u.test(line[end - 1])) end--;
	return end === line.length ? line : line.slice(0, end);
}

interface HashlineHeader {
	path: string;
	tag: string | null;
	legacy: boolean;
}

/**
 * Parse one line as a hashline file header (`[PATH#TAG]`, `[PATH]`, or the
 * legacy `¶PATH#TAG` form), mirroring the tool's own extraction. Returns
 * null for non-header lines.
 */
function parseHashlineHeader(rawLine: string): HashlineHeader | null {
	const line = trimEndWhiteSpace(rawLine);
	let body: string;
	let legacy = false;
	if (line.startsWith("[") && line.endsWith("]")) {
		body = line.slice(1, -1);
	} else {
		const trimmed = line.trimStart();
		if (!trimmed.startsWith("¶")) return null;
		let prefixEnd = 0;
		while (prefixEnd < trimmed.length && trimmed[prefixEnd] === "¶") prefixEnd++;
		body = trimmed.slice(prefixEnd);
		legacy = true;
	}
	const trimmedBody = body.trim();
	if (trimmedBody.length === 0) return null;
	const tagMatch = /#[0-9a-fA-F]{4}$/.exec(trimmedBody);
	const tag = tagMatch ? tagMatch[0].slice(1) : null;
	let headerPath = tagMatch ? trimmedBody.slice(0, tagMatch.index) : trimmedBody;
	if (headerPath.length >= 2) {
		const first = headerPath[0];
		const last = headerPath[headerPath.length - 1];
		if ((first === '"' || first === "'") && first === last) headerPath = headerPath.slice(1, -1);
	}
	if (headerPath.length === 0) return null;
	return { path: headerPath, tag, legacy };
}

type TargetCheck = { ok: true; canonical: string } | { ok: false; result: { block: true; reason: string } };

/**
 * Canonicalize one tool target and check it against the granted scope.
 * Anything that is not a plain local file inside the workspace, resolves
 * outside it, dangles, or misses the exact granted set fails closed.
 */
function resolveScopedTarget(raw: string, state: WorkModeState, root: string, unwrap: boolean): TargetCheck {
	const target = unwrap ? unwrapHashlinePath(raw) : raw;
	if (target.includes("://") || target.startsWith("~")) {
		return { ok: false, result: blockResult(`target "${raw}" is not a local workspace file; blocked.`) };
	}
	const canonical = canonicalizeTarget(path.resolve(root, target));
	if (canonical === null) {
		return {
			ok: false,
			result: blockResult(`target "${raw}" is unresolvable (dangling symlink or invalid path); blocked (fail closed).`),
		};
	}
	if (!isInsideRoot(root, canonical)) {
		return { ok: false, result: blockResult(`target "${raw}" resolves outside the workspace; blocked.`) };
	}
	if (!state.scope.includes(canonical)) {
		return {
			ok: false,
			result: blockResult(
				`"${raw}" is outside the authorized scope (${state.scope.join(", ")}). ` +
					"Only the exact files listed in /work paths= may be written.",
			),
		};
	}
	return { ok: true, canonical };
}

/** A canonical path holding `#` cannot be rendered back into a header safely. */
function unrepresentable(raw: string): { block: true; reason: string } {
	return blockResult(`target "${raw}" resolves to a path containing '#', which an edit header cannot express; blocked (fail closed).`);
}

/** Validate and rewrite a `write` call to its canonical destination. */
function validateWrite(
	input: Record<string, unknown>,
	state: WorkModeState,
	root: string,
): { input: Record<string, unknown> } | { block: true; reason: string } | undefined {
	const raw = typeof input.path === "string" ? input.path : null;
	if (raw === null) {
		return blockResult("cannot determine the target of write; blocked (fail closed).");
	}
	if (raw.startsWith(MESSAGING_SCHEME)) {
		const reason = validateAgentMessageTarget(raw);
		return reason ? blockResult(reason) : undefined;
	}
	const check = resolveScopedTarget(raw, state, root, true);
	if (!check.ok) return check.result;
	return { input: { ...input, path: check.canonical } };
}

/**
 * OMP 19.8.6 edit payload guard.
 *
 * Supported (scope-checked, then passed through / safely rewritten):
 * - Hashline edits: `[PATH#TAG]` sections, optionally wrapped by a whole-payload
 *   `*** Begin Patch` / `*** End Patch` pair (wrapper requires tagged headers).
 *   Hashline targets and `MV` destinations are rewritten to canonical paths.
 * - Native sloppy edits: top-level `@@:open` sections with `@@:find` / `@@:rep`
 *   / `@@:repn` / `@@:before` / `@@:after` structure. Every real `@@:open`
 *   target is scope-checked; valid in-scope payloads reach the host unchanged.
 *
 * Rejected fail-closed (targets not safely authorizable): apply_patch /
 * `*** Add|Update|Delete File:` syntax, other arbitrary `***` syntax, malformed
 * hashline wrappers, malformed/incomplete @@:open payloads, unknown `@@:`
 * directives, and any payload whose real target cannot be determined.
 *
 * Security: only an unescaped column-0 `@@:open` line is a real open target.
 * Backslash-escaped header-shaped body lines (`\@@:open`, `\@@:find`, ...) are
 * literal text in the sloppy grammar and are never treated as targets.
 */

const SLOPPY_OPEN_PREFIX = "@@:open";
/** OMP 19.8.6 DUd: sloppy open header starts after optional blank lines and is
 * `@@:open` followed by a space or end-of-line (not tab, not missing delimiter). */
const SLOPPY_OPEN_HEADER_RE = /^@@:open(?= |$)/;
const SLOPPY_ACTION: Record<string, true> = { "@@:rep": true, "@@:repn": true, "@@:before": true, "@@:after": true };
const SLOPPY_RESERVED: Record<string, true> = {
	"@@:open": true,
	"@@:find": true,
	"@@:rep": true,
	"@@:repn": true,
	"@@:before": true,
	"@@:after": true,
};

/** Parse a real top-level `@@:open` header line into its raw path. */
function parseSloppyOpenPath(line: string): string | "invalid" | null {
	if (!SLOPPY_OPEN_HEADER_RE.test(line)) {
		// `@@:open` with a non-space delimiter (tab/colon/other) is a malformed
		// open attempt, not a literal body row and not a valid header.
		if (line === SLOPPY_OPEN_PREFIX) return "invalid";
		if (line.startsWith(SLOPPY_OPEN_PREFIX)) {
			const next = line[SLOPPY_OPEN_PREFIX.length]!;
			if (next !== " ") return next === "\t" || next === ":" ? "invalid" : null;
		}
		return null;
	}
	// Mirrors OMP 19.8.6 i0n/tRs: path is trimmed text after `@@:open `.
	const rest = line.slice(SLOPPY_OPEN_PREFIX.length);
	if (rest.length === 0) return "invalid"; // `@@:open` EOL
	if (rest[0] !== " ") return "invalid";
	const raw = rest.trim();
	if (raw.length === 0) return "invalid";
	// `all` suffix disables path scoping in sloppy mode; never allow it.
	if (/(?:^|\s)all$/i.test(raw)) return "invalid";
	if (raw.startsWith('"')) {
		try {
			const parsed = JSON.parse(raw) as unknown;
			if (typeof parsed !== "string" || parsed.length === 0) return "invalid";
			return parsed;
		} catch {
			return "invalid";
		}
	}
	return raw;
}

/**
 * Detect apply_patch / sloppy-magic file-op syntax that the guard must never
 * treat as a safely-rewritable hashline edit. Mirrors OMP 19.8.6 Rfe/UUd/FUd
 * shapes at payload start (after optional blank lines), so literal `*** ...`
 * text inside a valid native @@:open body is not misclassified.
 */
function isApplyPatchOrMagicSyntax(normalizedLines: string[]): "apply_patch" | "magic" | null {
	let i = 0;
	while (i < normalizedLines.length && normalizedLines[i]!.trim() === "") i++;
	if (i >= normalizedLines.length) return null;

	const first = trimEndWhiteSpace(normalizedLines[i]!).trimStart();
	// OMP UUd: optional heredoc, then `*** Begin Patch`, then `*** Add/Update/Delete File:`.
	if (/^<<(?:EOF|'EOF'|"EOF")\s*$/.test(first)) {
		let j = i + 1;
		while (j < normalizedLines.length && normalizedLines[j]!.trim() === "") j++;
		if (j < normalizedLines.length && trimEndWhiteSpace(normalizedLines[j]!).trimStart() === "*** Begin Patch") {
			let k = j + 1;
			while (k < normalizedLines.length && normalizedLines[k]!.trim() === "") k++;
			if (k < normalizedLines.length && /^\*\*\* (Add|Update|Delete) File:/.test(trimEndWhiteSpace(normalizedLines[k]!).trimStart())) {
				return "apply_patch";
			}
		}
	}

	// OMP FUd: optional `*** Begin Patch`, then `*** Edit/Add/Update/Delete File:`.
	let j = i;
	let sawBeginPatch = false;
	if (first === "*** Begin Patch") {
		sawBeginPatch = true;
		j = i + 1;
		while (j < normalizedLines.length && normalizedLines[j]!.trim() === "") j++;
	}
	if (j < normalizedLines.length) {
		const opLine = trimEndWhiteSpace(normalizedLines[j]!).trimStart();
		const m = /^\*\*\* (Add|Update|Delete|Move to|Edit) File:(.*)$/.exec(opLine);
		if (m) {
			const op = m[1]!;
			// `*** Edit File:` is historical_sloppy/magic (Rfe => historical_sloppy).
			if (op === "Edit") return "magic";
			// Add/Update/Delete(/Move to) file-op syntax is apply_patch.
			// Require Begin Patch context for Add/Update/Delete/Move to at start to
			// avoid misclassifying arbitrary body text, but keep the explicit file-op
			// marker conservative when it is the payload's first structural line.
			if (sawBeginPatch || j === i) return "apply_patch";
		}
	}
	return null;
}

interface SloppyOpenSection {
	path: string;
}

/**
 * Collect every real top-level `@@:open` target. Backslash-escaped header lines
 * are literal body text and ignored. Any malformed/empty/all open attempt is
 * returned as an error so it cannot hide a real target.
 */
function collectSloppyOpenSections(
	normalizedLines: string[],
): { sections: SloppyOpenSection[] } | { block: true; reason: string } {
	const sections: SloppyOpenSection[] = [];
	for (const rawLine of normalizedLines) {
		const line = rawLine;
		// Only unescaped column-0 lines are structural.
		if (!line.startsWith("@@:")) continue;
		if (!line.startsWith(SLOPPY_OPEN_PREFIX)) continue;
		// `@@:openfoo` (no space/tab/EOL delimiter) is not an open header.
		if (line.length > SLOPPY_OPEN_PREFIX.length) {
			const next = line[SLOPPY_OPEN_PREFIX.length]!;
			if (next !== " " && next !== "\t") continue;
		}
		const parsed = parseSloppyOpenPath(line);
		if (parsed === null || parsed === "invalid") {
			return blockResult(
				"this edit payload contains a malformed @@:open header; blocked (fail closed). " +
					"Use a valid native @@:open path or the write tool for scoped files.",
			);
		}
		sections.push({ path: parsed });
	}
	return { sections };
}

/**
 * Validate native sloppy @@:open structure (OMP 19.8.6). This enforces the
 * minimum structure the host accepts so malformed/incomplete payloads fail
 * closed instead of being waved through as "looks like @@:open".
 */
function validateSloppyStructure(normalizedLines: string[]): { block: true; reason: string } | undefined {
	// Find first structural line (skip leading blank lines, mirroring DUd).
	let i = 0;
	while (i < normalizedLines.length && normalizedLines[i]!.trim() === "") i++;
	if (i >= normalizedLines.length || !SLOPPY_OPEN_HEADER_RE.test(normalizedLines[i]!)) {
		// Could be an @@: directive that isn't a valid open start.
		if (i < normalizedLines.length && normalizedLines[i]!.startsWith("@@:")) {
			return blockResult("this @@:open/sloppy edit payload is malformed or incomplete; blocked (fail closed).");
		}
		return blockResult("cannot determine the target of this edit payload; blocked (fail closed).");
	}

	const NEED_FIND = 0;
	const IN_FIND = 1;
	const IN_ACTION = 2;
	let mode = NEED_FIND; // first line is an open
	let sawAnyCompleteOp = false;
	let actionKind: string | null = null;
	let actionBodyLines = 0;
	let findBodyLines = 0;
	const start = i;
	for (let idx = start; idx < normalizedLines.length; idx++) {
		const line = normalizedLines[idx]!;
		const isDirective = line.startsWith("@@:");
		// Backslash-escaped reserved headers are literal body lines in sloppy grammar.
		const isEscapedReserved = line.startsWith("\\") && SLOPPY_RESERVED[line.slice(1)] === true;
		const structural = isDirective && !isEscapedReserved;
		const directive = structural ? line : null;

		const isOpen =
			directive !== null &&
			directive.startsWith(SLOPPY_OPEN_PREFIX) &&
			(directive.length === SLOPPY_OPEN_PREFIX.length ||
				directive[SLOPPY_OPEN_PREFIX.length] === " " ||
				directive[SLOPPY_OPEN_PREFIX.length] === "\t");
		const isFind = directive === "@@:find";
		const isAction = directive !== null && SLOPPY_ACTION[directive] === true;
		const isUnknownAt = structural && !isOpen && !isFind && !isAction;

		if (isUnknownAt) {
			// Unknown/malformed @@: directive (e.g. @@:foo, bare @@:, @@:rep trailing space).
			return blockResult(
				"this edit payload contains an unknown or malformed @@: directive; blocked (fail closed). " +
					"Use a valid native @@:open/@@:find/@@:rep edit or the write tool for scoped files.",
			);
		}

		if (idx === start) {
			// Already consumed the initial open.
			if (!isOpen) return blockResult("this @@:open/sloppy edit payload is malformed or incomplete; blocked (fail closed).");
			mode = NEED_FIND;
			continue;
		}

		if (mode === NEED_FIND) {
			if (isOpen) return blockResult("this @@:open/sloppy edit payload is missing a @@:find section; blocked (fail closed).");
			if (!isFind) {
				return blockResult("this @@:open/sloppy edit payload is malformed or incomplete; blocked (fail closed).");
			}
			mode = IN_FIND;
			findBodyLines = 0;
			continue;
		}

		if (mode === IN_FIND) {
			if (isFind) return blockResult("this @@:open/sloppy edit payload has a duplicate @@:find; blocked (fail closed).");
			if (isOpen) return blockResult("this @@:open/sloppy edit payload is missing an action after @@:find; blocked (fail closed).");
			if (isAction) {
				if (findBodyLines < 1) {
					return blockResult("this @@:open/sloppy edit payload has an empty @@:find anchor; blocked (fail closed).");
				}
				mode = IN_ACTION;
				actionKind = directive;
				actionBodyLines = 0;
				continue;
			}
			// Literal/escaped body content.
			findBodyLines++;
			continue;
		}

		// IN_ACTION
		if (isAction) {
			return blockResult("this @@:open/sloppy edit payload has an action after another action; blocked (fail closed).");
		}
		if (isFind) {
			// Close current action, start next op in same open section.
			if ((actionKind === "@@:before" || actionKind === "@@:after") && actionBodyLines < 1) {
				return blockResult("this @@:open/sloppy edit payload has an empty @@:before/@@:after body; blocked (fail closed).");
			}
			sawAnyCompleteOp = true;
			mode = IN_FIND;
			findBodyLines = 0;
			actionKind = null;
			actionBodyLines = 0;
			continue;
		}
		if (isOpen) {
			// Close current action, start next open section.
			if ((actionKind === "@@:before" || actionKind === "@@:after") && actionBodyLines < 1) {
				return blockResult("this @@:open/sloppy edit payload has an empty @@:before/@@:after body; blocked (fail closed).");
			}
			sawAnyCompleteOp = true;
			mode = NEED_FIND;
			actionKind = null;
			actionBodyLines = 0;
			continue;
		}
		// Literal/escaped body content.
		actionBodyLines++;
	}

	// End-of-payload validation.
	if (mode === NEED_FIND) {
		return blockResult("this @@:open/sloppy edit payload is missing a @@:find section; blocked (fail closed).");
	}
	if (mode === IN_FIND) {
		return blockResult("this @@:open/sloppy edit payload is missing an action after @@:find; blocked (fail closed).");
	}
	if ((actionKind === "@@:before" || actionKind === "@@:after") && actionBodyLines < 1) {
		return blockResult("this @@:open/sloppy edit payload has an empty @@:before/@@:after body; blocked (fail closed).");
	}
	sawAnyCompleteOp = true;
	if (!sawAnyCompleteOp) {
		return blockResult("this @@:open/sloppy edit payload is incomplete; blocked (fail closed).");
	}
	return undefined;
}

function validateSloppyEdit(
	input: Record<string, unknown>,
	field: string,
	state: WorkModeState,
	root: string,
	normalizedLines: string[],
): { input: Record<string, unknown> } | { block: true; reason: string } {
	// Reject apply_patch / historical-sloppy *** file-op syntax when the payload
	// is actually that syntax at top level (start-anchored, like OMP Rfe).
	const magic = isApplyPatchOrMagicSyntax(normalizedLines);
	if (magic === "apply_patch") {
		return blockResult(
			"this edit payload uses apply_patch file-operation syntax (*** Add/Update/Delete File), whose targets the guard cannot rewrite safely; " +
				"blocked (fail closed). Use a native @@:open edit or the write tool for scoped files.",
		);
	}
	if (magic === "magic") {
		return blockResult(
			"this edit payload uses sloppy/magic *** Edit File syntax, whose targets the guard cannot rewrite safely; " +
				"blocked (fail closed). Use a native @@:open edit or the write tool for scoped files.",
		);
	}

	// Collect and scope-check every real top-level @@:open target first. This
	// also catches out-of-scope opens hidden inside malformed structure.
	const collected = collectSloppyOpenSections(normalizedLines);
	if ("block" in collected) return collected;
	if (collected.sections.length === 0) {
		return blockResult("cannot determine the target of this edit payload; blocked (fail closed).");
	}

	for (const section of collected.sections) {
		const check = resolveScopedTarget(section.path, state, root, false);
		if (!check.ok) {
			if (check.result.reason.includes("is outside the authorized scope")) {
				return blockResult(
					`@@:open target "${section.path}" is outside the authorized scope (${state.scope.join(", ")}). ` +
						"Only the exact files listed in /work paths= may be written.",
				);
			}
			return check.result;
		}
	}

	// Structure must be a valid native @@:open edit; malformed/incomplete
	// payloads fail closed even when targets look in-scope.
	const structureError = validateSloppyStructure(normalizedLines);
	if (structureError) return structureError;

	// Valid in-scope native @@:open edit: pass through unchanged (rewriting
	// sloppy body lines is unsafe because content rows may be literal text).
	return { input: { [field]: (input[field] as string) } };
}

function validateHashlineEdit(
	input: Record<string, unknown>,
	field: string,
	state: WorkModeState,
	root: string,
): { input: Record<string, unknown> } | { block: true; reason: string } {
	const blob = input[field] as string;
	const hasBom = blob.startsWith("\uFEFF");
	const body = hasBom ? blob.slice(1) : blob;
	const lines = body.split("\n");
	const normalizedLines = lines.map(line => line.replace(/\r$/, ""));

	// Reject apply_patch / sloppy-magic file-op syntax explicitly, including
	// `*** Begin Patch` + `*** Update File:` forms.
	const magic = isApplyPatchOrMagicSyntax(normalizedLines);
	if (magic === "apply_patch") {
		return blockResult(
			"this edit payload uses apply_patch file-operation syntax (*** Add/Update/Delete File), whose targets the guard cannot rewrite safely; " +
				"blocked (fail closed). Use a native @@:open edit or the write tool for scoped files.",
		);
	}
	if (magic === "magic") {
		return blockResult(
			"this edit payload uses sloppy/magic *** Edit File syntax, whose targets the guard cannot rewrite safely; " +
				"blocked (fail closed). Use a native @@:open edit or the write tool for scoped files.",
		);
	}

	// Any unescaped column-0 @@: directive means this is not a hashline payload.
	// Real @@:open sections are validated as native sloppy edits; every other
	// @@: form is rejected fail closed.
	const hasAtDirective = normalizedLines.some(line => line.startsWith("@@:"));
	if (hasAtDirective) {
		const hasOpen = normalizedLines.some(line => {
			if (!line.startsWith(SLOPPY_OPEN_PREFIX)) return false;
			if (line.length === SLOPPY_OPEN_PREFIX.length) return true;
			const next = line[SLOPPY_OPEN_PREFIX.length]!;
			return next === " " || next === "\t";
		});
		if (hasOpen) return validateSloppyEdit(input, field, state, root, normalizedLines);
		return blockResult(
			"this edit payload uses @@: sloppy/magic text syntax, whose targets the guard cannot authorize safely; " +
				"blocked (fail closed). Use a valid native @@:open edit or the write tool for scoped files.",
		);
	}

	let beginIdx = -1;
	let endIdx = -1;
	for (let i = 0; i < normalizedLines.length; i++) {
		const line = normalizedLines[i]!;
		if (!line.startsWith("*** ")) continue;
		const trimmed = trimEndWhiteSpace(line);
		if (trimmed === "*** Begin Patch") {
			if (beginIdx !== -1) {
				return blockResult("malformed hashline patch wrapper: duplicate Begin Patch; blocked (fail closed).");
			}
			beginIdx = i;
			continue;
		}
		if (trimmed === "*** End Patch") {
			if (endIdx !== -1) {
				return blockResult("malformed hashline patch wrapper: duplicate End Patch; blocked (fail closed).");
			}
			endIdx = i;
			continue;
		}
		return blockResult(
			"this edit payload uses arbitrary *** patch syntax, whose targets the guard cannot rewrite safely; " +
				"blocked (fail closed). Use a hashline edit, a valid native @@:open edit, or the write tool for scoped files.",
		);
	}
	const hasWrapper = beginIdx !== -1 || endIdx !== -1;
	if (hasWrapper) {
		if (beginIdx === -1 || endIdx === -1) {
			return blockResult("malformed hashline patch wrapper: Begin/End Patch must both be present; blocked (fail closed).");
		}
		const firstContent = normalizedLines.findIndex(line => trimEndWhiteSpace(line).trim() !== "");
		let lastContent = -1;
		for (let i = normalizedLines.length - 1; i >= 0; i--) {
			if (trimEndWhiteSpace(normalizedLines[i]!).trim() !== "") {
				lastContent = i;
				break;
			}
		}
		if (beginIdx !== firstContent || endIdx !== lastContent || beginIdx >= endIdx) {
			return blockResult("malformed hashline patch wrapper: Begin/End Patch must wrap the whole payload; blocked (fail closed).");
		}
	}

	const outLines: string[] = [];
	let sawHeader = false;
	for (const rawLine of lines) {
		const line = rawLine.replace(/\r$/, "");
		const trimmedLine = trimEndWhiteSpace(line);
		if (hasWrapper && (trimmedLine === "*** Begin Patch" || trimmedLine === "*** End Patch")) {
			outLines.push(rawLine);
			continue;
		}
		const header = parseHashlineHeader(line);
		if (header) {
			if (hasWrapper && (header.tag === null || header.legacy)) {
				return blockResult("wrapped hashline patch sections must use [PATH#TAG] headers; blocked (fail closed).");
			}
			sawHeader = true;
			const check = resolveScopedTarget(header.path, state, root, false);
			if (!check.ok) return check.result;
			if (check.canonical.includes("#")) return unrepresentable(header.path);
			outLines.push(
				header.legacy
					? `¶${check.canonical}${header.tag ? `#${header.tag}` : ""}`
					: `[${check.canonical}${header.tag ? `#${header.tag}` : ""}]`,
			);
			continue;
		}
		const trimmed = trimEndWhiteSpace(line).trimStart();
		if (sawHeader && trimmed.startsWith("MV ")) {
			const dest = trimmed.slice(3).trim();
			const check = resolveScopedTarget(dest, state, root, false);
			if (!check.ok) return check.result;
			if (check.canonical.includes("#")) return unrepresentable(dest);
			outLines.push(`MV ${check.canonical}`);
			continue;
		}
		outLines.push(rawLine);
	}
	if (!sawHeader) {
		return blockResult("cannot determine the target of this edit payload; blocked (fail closed).");
	}
	return { input: { [field]: (hasBom ? "\uFEFF" : "") + outLines.join("\n") } };
}

/** Validate and rewrite an `edit` call (hashline, native @@:open, or path form). */
function validateEdit(
	input: Record<string, unknown>,
	state: WorkModeState,
	root: string,
): { input: Record<string, unknown> } | { block: true; reason: string } {
	const blobField = typeof input.input === "string" ? "input" : typeof input._input === "string" ? "_input" : null;
	if (blobField !== null) {
		return validateHashlineEdit(input, blobField, state, root);
	}
	if (typeof input.path !== "string" && typeof input._path !== "string") {
		return blockResult("cannot determine the target of edit; blocked (fail closed).");
	}
	const revised: Record<string, unknown> = { ...input };
	const primaryRaw = (typeof input.path === "string" ? input.path : input._path) as string;
	const primary = resolveScopedTarget(primaryRaw, state, root, false);
	if (!primary.ok) return primary.result;
	// Rewrite only fields the call already carries, so the revision adds no
	// derived gate-only fields the tool schema does not know.
	if (typeof revised.path === "string") revised.path = primary.canonical;
	if (typeof revised._path === "string") revised._path = primary.canonical;
	// Patch-mode renames write a second file; it needs the same scope check.
	if (Array.isArray(input.edits)) {
		const edits: unknown[] = [];
		for (const entry of input.edits) {
			if (!entry || typeof entry !== "object" || typeof (entry as Record<string, unknown>).rename !== "string") {
				edits.push(entry);
				continue;
			}
			const record = entry as Record<string, unknown>;
			const renamed = resolveScopedTarget(record.rename as string, state, root, false);
			if (!renamed.ok) return renamed.result;
			edits.push({ ...record, rename: renamed.canonical });
		}
		revised.edits = edits;
	}
	return { input: revised };
}

export default function workModeGuard(pi: ExtensionAPI) {
	pi.setLabel("work-mode-guard");

	// Submission ingress. Ordinary prompts pass through untouched and change
	// no state — binding happens only at prompt admission. A malformed
	// `/work` is consumed here so it can never run as an unscoped prompt.
	pi.on("input", async (event, ctx) => {
		const text = typeof event.text === "string" ? event.text : "";
		if (!/^\/work(?=\s|$)/.test(text)) return;
		const directive = parseDirective(text, canonicalRoot(ctx.cwd));
		if (directive.kind === "invalid") {
			ctx.ui?.notify?.(`work-mode: ${directive.reason} — the request was not run`, "warning");
			return { handled: true };
		}
		if (directive.kind === "grant" && directive.rest === "") {
			ctx.ui?.notify?.("work-mode: /work needs a task, e.g. `/work paths=src/a.ts fix the parser`", "warning");
			return { handled: true };
		}
		// Valid directive: pass through unchanged so OMP's slash-command
		// dispatch reaches the registered handler below.
		return;
	});

	// Registered so `/work` appears in OMP's slash-command list/autocomplete.
	// This handler runs at command dispatch — possibly while an older run is
	// still streaming — so it must not touch the bound session state. It only
	// queues the grant and delivers the task text as a follow-up, which never
	// steers into the running turn; the grant binds when the queued prompt is
	// admitted (`before_agent_start` below).
	pi.registerCommand("work", {
		description:
			"Authorize one work turn: `/work paths=<file,...> <task>` scopes edit/write to exactly those files; `/work <task>` authorizes bash but no file writes.",
		handler: async (args, ctx) => {
			const id = ctx.sessionManager.getSessionId();
			const directive = parseDirective(`/work ${typeof args === "string" ? args : ""}`, canonicalRoot(ctx.cwd));
			if (directive.kind !== "grant" || directive.rest === "") {
				// Unreachable via the input hook; fail closed on anything else.
				ctx.ui?.notify?.("work-mode: invalid /work directive — nothing was run", "warning");
				return;
			}
			const task = stripMarkers(directive.rest);
			if (task.trim() === "") {
				ctx.ui?.notify?.("work-mode: /work task was empty after removing reserved marker lines — nothing was run", "warning");
				return;
			}
			const nonce = crypto.randomBytes(16).toString("hex");
			const queue = pending.get(id) ?? [];
			queue.push({ nonce, scope: directive.scope, expires: Date.now() + PENDING_TTL_MS });
			while (queue.length > PENDING_MAX) queue.shift();
			pending.set(id, queue);
			// The grant nonce travels inside the queued prompt itself: only
			// the admission of this exact follow-up can consume the grant,
			// never an ordinary prompt that happens to share the task text.
			// Strip reserved marker lines from the task text so a quoted/pasted
			// grant/scope marker cannot create a fake multi-grant batch at admission.
			await pi.sendUserMessage(`${GRANT_PREFIX} ${nonce}\n${task}`, { deliverAs: "followUp" });
		},
	});

	// Bind scope at the only trustworthy boundary: the actual admission of a
	// prompt. A delegated child binds through its issued scope nonce; a
	// queued `/work` grant binds through the grant nonce stamped into its
	// follow-up prompt. Every other admitted genuine-turn-boundary prompt is
	// an ordinary turn and clears any previous scope. Mid-run steering
	// batches are not a turn boundary and must preserve the active scope.
	pi.on("before_agent_start", async (event, ctx) => {
		if (event.reason === "revive") return;
		const id = ctx.sessionManager.getSessionId();
		const prompt = typeof event.prompt === "string" ? event.prompt : "";

		// Grant binding (main-session /work follow-up) takes precedence over
		// any marker-like text in the prompt so user-authored marker lines
		// cannot intercept a legitimate queued grant. Grants are session-scoped
		// and only minted by /work for that session, so no agent-kind check is
		// needed (and the host agent identity contract is not relied on).
		const nonces = grantNonces(prompt);
		if (nonces.length > 1) {
			// A batched prompt cannot be bound to multiple distinct scopes.
			// Consume and invalidate every nonce so none can be replayed
			// individually, then fail closed: keep the turn blocked so no
			// task/write runs as an unrestricted fallback.
			for (const nonce of nonces) {
				takeGrant(id, nonce);
				const grants = consumed.get(id);
				if (grants) {
					grants.delete(nonce);
					if (grants.size === 0) consumed.delete(id);
				}
			}
			const wasBlocked = sessions.get(id)?.blockedReason === "multi-grant";
			sessions.set(id, { scope: [], blockedReason: "multi-grant" });
			rebindable.delete(id);
			if (!wasBlocked) {
				ctx.ui?.notify?.(
					"work-mode: multiple /work grants in one prompt — batch rejected (fail closed); task/write blocked for this prompt",
					"warning",
				);
			}
			return;
		}
		if (nonces.length === 1) {
			const grant = takeGrant(id, nonces[0]!);
			if (grant) {
				sessions.set(id, { scope: grant.scope });
				rebindable.set(id, { grant: nonces[0]! });
			} else {
				// Unknown, forged, expired, or spent grant nonce: fail closed at a
				// genuine turn boundary. During an active run, preserve the current
				// scope (do not clear before the true boundary check) while rejecting
				// the stale/forged rebind.
				const activeRun = (turnActive.has(id) || agentRunActive.has(id)) && ctx.isIdle?.() !== true;
				if (!activeRun) {
					sessions.delete(id);
					rebindable.delete(id);
					ctx.ui?.notify?.(
						"work-mode: unknown or expired /work grant — this turn runs without work scope",
						"warning",
					);
				}
			}
			return;
		}

		const marker = markerState(prompt);
		if (marker.found) {
			if (marker.state) {
				sessions.set(id, marker.state);
				// A retried admission of this same prompt (before its first
				// turn_start) re-binds idempotently; turn_start spends it.
				rebindable.set(id, { marker: marker.nonce ?? undefined });
			} else {
				// Unknown, forged, or spent marker: reject the rebind. At a genuine
				// turn boundary fail closed by clearing scope; during an active run
				// preserve the current scope until the true boundary check.
				const activeRun = (turnActive.has(id) || agentRunActive.has(id)) && ctx.isIdle?.() !== true;
				if (!activeRun) {
					sessions.delete(id);
					rebindable.delete(id);
				}
			}
			return;
		}

		// No grant and no marker. OMP 19.8.6 emits before_agent_start during
		// prompt preparation after the session has already entered its
		// in-flight/streaming state, so ctx.isIdle() is false for genuine
		// admissions too. Use run/turn lifecycle instead: a prompt prepared
		// while a turn or agent run is active is a mid-run steering/follow-up
		// batch and must preserve the active scope; otherwise it is a genuine
		// turn boundary and clears scope. `ctx.isIdle() === true` is not used
		// to detect admissions (it is false for real host admissions); it only
		// lets an explicit idle boundary through when tests omit turn_end.
		if ((turnActive.has(id) || agentRunActive.has(id)) && ctx.isIdle?.() !== true) return;

		// No grant and no marker at a genuine turn boundary: ordinary turn.
		sessions.delete(id);
		rebindable.delete(id);
	});

	// The admitted prompt has begun: spend whatever nonce its admission
	// bound. `before_agent_start` retries for the same prompt all happen
	// before the provider starts, so the first `turn_start` is the exact
	// boundary after which the nonce must never authorize again — a marker
	// line copied from a transcript into a later prompt then binds nothing.
	// Only rebindability expires here; the prompt's active scope stays bound
	// in `sessions` until the next admission replaces it.
	pi.on("turn_start", async (_event, ctx) => {
		const id = ctx.sessionManager.getSessionId();
		turnActive.add(id);
		const bound = rebindable.get(id);
		if (!bound) return;
		rebindable.delete(id);
		if (bound.grant !== undefined) {
			const grants = consumed.get(id);
			if (grants) {
				grants.delete(bound.grant);
				if (grants.size === 0) consumed.delete(id);
			}
		}
		if (bound.marker !== undefined) issuedScopes.delete(bound.marker);
	});

	// Turn ended: steering/follow-up batches may be prepared after turn_end
	// but still inside the same agent run. `agentRunActive` keeps those from
	// being mistaken for a genuine turn boundary.
	pi.on("turn_end", async (_event, ctx) => {
		turnActive.delete(ctx.sessionManager.getSessionId());
	});

	// Agent run lifecycle brackets same-run steering/follow-up batches.
	pi.on("agent_start", async (_event, ctx) => {
		agentRunActive.add(ctx.sessionManager.getSessionId());
	});
	pi.on("agent_end", async (_event, ctx) => {
		const id = ctx.sessionManager.getSessionId();
		agentRunActive.delete(id);
		turnActive.delete(id);
	});

	// Enforce the gate in authorized turns and keep delegated prompts clean.
	pi.on("tool_call", async (event, ctx) => {
		const id = ctx.sessionManager.getSessionId();
		const state = sessions.get(id);
		const input = (event.input ?? {}) as Record<string, unknown>;

		if (event.toolName === "task") {
			if (state?.blockedReason === "multi-grant") {
				return blockResult(
					"task is blocked — multiple /work grants were queued in one prompt; the batch was rejected and cannot run as an unrestricted fallback.",
				);
			}
			// Marker hygiene runs in every turn: a forged marker must never
			// reach a child prompt, and an authorized turn stamps a nonce.
			if (state || containsMarker(input)) {
				const revised = rewriteTaskInput(input, state);
				// OMP 19.8.9 reads in-place event.input mutation; 19.8.6 also applies
				// the returned input. Do both so delegated children receive the scoped
				// stripped prompt on either host.
				if (event.input && typeof event.input === "object" && !Array.isArray(event.input)) {
					const target = event.input as Record<string, unknown>;
					for (const key of Object.keys(target)) delete target[key];
					Object.assign(target, revised);
				} else {
					(event as { input?: unknown }).input = revised;
				}
				return { input: revised };
			}
			return;
		}

		if (!state) return; // ordinary turn: normal OMP permissions, no gate
		if (state.blockedReason === "multi-grant") {
			if (WRITE_TOOLS[event.toolName]) {
				return blockResult(
					`${event.toolName} is blocked — multiple /work grants were queued in one prompt; the batch was rejected and cannot run as an unrestricted fallback.`,
				);
			}
			return; // non-write tools remain subject to normal approvals
		}
		if (!WRITE_TOOLS[event.toolName]) return; // bash & co: authorized, approvals apply

		if (state.scope.length === 0) {
			return blockResult(
				`${event.toolName} is blocked — this /work turn has no paths= scope, so file writes are not authorized. ` +
					"Start the request with `/work paths=<file,...> <task>` to allow writes.",
			);
		}
		const root = canonicalRoot(ctx.cwd);
		if (root === null) {
			return blockResult("workspace root is unresolvable; blocked (fail closed).");
		}
		if (event.toolName === "write") return validateWrite(input, state, root);
		return validateEdit(input, state, root);
	});

	pi.on("session_shutdown", async (_event, ctx) => {
		const id = ctx.sessionManager.getSessionId();
		sessions.delete(id);
		pending.delete(id);
		consumed.delete(id);
		rebindable.delete(id);
		turnActive.delete(id);
		agentRunActive.delete(id);
	});
 }
