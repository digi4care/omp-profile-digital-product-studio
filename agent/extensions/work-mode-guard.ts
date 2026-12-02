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
 *   task text never does. Every admitted prompt without a valid grant or
 *   child nonce starts an ordinary (ungated) turn, clearing any previous
 *   scope regardless of idle state. A bound grant or child nonce stays
 *   rebindable only until its prompt's first `turn_start` (OMP retries
 *   `before_agent_start` for the same prompt before the provider starts);
 *   afterwards the nonce is spent, so a marker line copied into a later
 *   prompt binds nothing.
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
 * `agent://` targets are inter-agent messages, not filesystem mutations;
 * they stay governed by the existing coop protocol, not this gate.
 */
const MESSAGING_SCHEME = "agent://";

/** A queued `/work` grant binds only to a prompt admitted within this window. */
const PENDING_TTL_MS = 10 * 60 * 1000;
/** Bound on queued-but-undelivered grants per session. */
const PENDING_MAX = 8;
/** Bound on live delegation nonces (FIFO eviction). */
const ISSUED_MAX = 256;

interface WorkModeState {
	/** Canonical absolute file paths `edit`/`write` may touch. Empty = no writes. */
	scope: string[];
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
	if (Array.isArray(input.tasks)) {
		for (const item of input.tasks) {
			if (item && typeof item === "object" && typeof (item as Record<string, unknown>).task === "string") {
				candidates.push((item as Record<string, unknown>).task as string);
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
 * The grant nonce carried by a prompt's grant marker, or null. Only the
 * `/work` command handler mints these nonces, and only into the follow-up
 * prompt it queues, so the marker is the trusted association between a
 * pending grant and the one prompt that may consume it — never raw text
 * equality with the task.
 */
function grantNonce(prompt: string): string | null {
	for (const line of prompt.split("\n")) {
		if (line.startsWith(GRANT_PREFIX)) return line.slice(GRANT_PREFIX.length).trim();
	}
	return null;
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
	if (typeof revised.context === "string") revised.context = stripMarkers(revised.context);
	if (Array.isArray(revised.tasks)) {
		revised.tasks = revised.tasks.map(item => {
			if (!item || typeof item !== "object") return item;
			const record = item as Record<string, unknown>;
			return typeof record.task === "string" ? { ...record, task: stamp(record.task) } : item;
		});
	}
	if (typeof revised.task === "string") revised.task = stamp(revised.task);
	return revised;
}

/** `[PATH]` or `[PATH#XXXX]` (4-hex tag); a valid tag lets PATH itself hold `#`. */
const HASHLINE_HEADER_RE = /^\[(?:([^]+)#[0-9A-Fa-f]{4}|([^#]+))\]$/;

/** Strip a hashline `[path#TAG]` wrapper (the write tool accepts one). */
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
	if (raw.startsWith(MESSAGING_SCHEME)) return undefined; // inter-agent message, not a file mutation
	const check = resolveScopedTarget(raw, state, root, true);
	if (!check.ok) return check.result;
	return { input: { ...input, path: check.canonical } };
}

/**
 * Validate and rewrite a hashline `edit` payload: every `[PATH#TAG]` header
 * and `MV dest` move target must be in scope, and each is rewritten to the
 * canonical path that passed the check. Payloads in any other text form
 * (apply_patch/sloppy/magic) or without a single parseable header are
 * refused rather than waved through.
 */
function validateHashlineEdit(
	input: Record<string, unknown>,
	field: string,
	state: WorkModeState,
	root: string,
): { input: Record<string, unknown> } | { block: true; reason: string } {
	const blob = input[field] as string;
	if (/^\*\*\* /m.test(blob)) {
		return blockResult(
			"this edit payload uses the apply_patch/sloppy/magic text form, whose targets the guard cannot rewrite safely; " +
				"blocked (fail closed). Use a hashline edit or the write tool for scoped files.",
		);
	}
	const hasBom = blob.startsWith("\uFEFF");
	const lines = (hasBom ? blob.slice(1) : blob).split("\n");
	const outLines: string[] = [];
	let sawHeader = false;
	for (const rawLine of lines) {
		const line = rawLine.replace(/\r$/, "");
		const header = parseHashlineHeader(line);
		if (header) {
			sawHeader = true;
			const check = resolveScopedTarget(header.path, state, root, false);
			if (!check.ok) return check.result;
			if (check.canonical.includes("#")) return unrepresentable(header.path);
			outLines.push(header.legacy ? `¶${check.canonical}${header.tag ? `#${header.tag}` : ""}` : `[${check.canonical}${header.tag ? `#${header.tag}` : ""}]`);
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

/** Validate and rewrite an `edit` call (parameter or hashline form). */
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
			const nonce = crypto.randomBytes(16).toString("hex");
			const queue = pending.get(id) ?? [];
			queue.push({ nonce, scope: directive.scope, expires: Date.now() + PENDING_TTL_MS });
			while (queue.length > PENDING_MAX) queue.shift();
			pending.set(id, queue);
			// The grant nonce travels inside the queued prompt itself: only
			// the admission of this exact follow-up can consume the grant,
			// never an ordinary prompt that happens to share the task text.
			await pi.sendUserMessage(`${GRANT_PREFIX} ${nonce}\n${directive.rest}`, { deliverAs: "followUp" });
		},
	});

	// Bind scope at the only trustworthy boundary: the actual admission of a
	// prompt. A delegated child binds through its issued scope nonce; a
	// queued `/work` grant binds through the grant nonce stamped into its
	// follow-up prompt. Every other admitted prompt is an ordinary turn and
	// clears any previous scope — admission is the boundary, so this happens
	// regardless of idle state. A steer into a running turn never reaches
	// this hook, so the running turn keeps its policy.
	pi.on("before_agent_start", async (event, ctx) => {
		if (event.reason === "revive") return;
		const id = ctx.sessionManager.getSessionId();
		const prompt = typeof event.prompt === "string" ? event.prompt : "";

		const marker = markerState(prompt);
		if (marker.found) {
			if (marker.state) {
				sessions.set(id, marker.state);
				// A retried admission of this same prompt (before its first
				// turn_start) re-binds idempotently; turn_start spends it.
				rebindable.set(id, { marker: marker.nonce ?? undefined });
			} else {
				sessions.delete(id); // unknown, forged, or spent marker: no grant
				rebindable.delete(id);
			}
			return;
		}

		if (ctx.agent?.kind !== "sub") {
			const nonce = grantNonce(prompt);
			if (nonce !== null) {
				const grant = takeGrant(id, nonce);
				if (grant) {
					sessions.set(id, { scope: grant.scope });
					rebindable.set(id, { grant: nonce });
				} else {
					// Unknown, forged, expired, or spent grant nonce: fail closed.
					sessions.delete(id);
					rebindable.delete(id);
					ctx.ui?.notify?.(
						"work-mode: unknown or expired /work grant — this turn runs without work scope",
						"warning",
					);
				}
				return;
			}
		}

		// No grant and no marker: this admission starts an ordinary turn.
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

	// Enforce the gate in authorized turns and keep delegated prompts clean.
	pi.on("tool_call", async (event, ctx) => {
		const id = ctx.sessionManager.getSessionId();
		const state = sessions.get(id);
		const input = (event.input ?? {}) as Record<string, unknown>;

		if (event.toolName === "task") {
			// Marker hygiene runs in every turn: a forged marker must never
			// reach a child prompt, and an authorized turn stamps a nonce.
			if (state || containsMarker(input)) {
				return { input: rewriteTaskInput(input, state) };
			}
			return;
		}

		if (!state) return; // ordinary turn: normal OMP permissions, no gate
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
	});
}
