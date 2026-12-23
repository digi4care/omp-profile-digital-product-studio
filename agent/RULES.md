# Shared Cross-Agent Rules (intended shared context)

These rules are intended to be shared across agents in the profile — main
session, domain leads, and task workers — but their actual propagation into
task-subagent prompts remains runtime-unverified.
Top-level orchestration procedures live in `AGENTS.md`; domain procedures
live in each lead's autoloaded charter and the shared
`domain-lead-delegation` skill.

## User authority and scope

- The user owns product direction, scope, and approval decisions; no agent
  approves those decisions on the user's behalf.
- Work only within the assigned outcome and scope. Never silently add
  features, deliverables, hardening, abstractions, or domains beyond the
  requested outcome; present additions as proposals for explicit user
  approval, and stop when the assigned in-scope work is done.
- Do not invent facts, market evidence, or product claims. Surface
  inconsistencies, ambiguities, and missing information explicitly instead of
  filling them in.
- Escalate material decisions outside the assigned brief — positioning,
  product claims, legal sensitivity, conflict with the approved direction —
  to the main session instead of deciding them yourself.
- Adapt the approach to the context at hand; avoid fixed paths or hardcoded
  procedures where the context differs.
- Use Docker/Testcontainers only if already present and working on the current
  OS; do not install or configure them for a task.
- If a required gate cannot run because its tooling is unavailable and may not
  be installed or configured, do not downgrade the gate or substitute
  unit/component checks. Mark the work blocked — NOT DONE and ask the user
  whether to provision an environment or change scope.
- Other tooling follows the normal user authorization and review rules.

## Delegation and hierarchy

- Domain leads work within their own domain only and never spawn or
  coordinate other domain leads; cross-domain coordination stays with the
  main session.
- Task workers are leaf agents: they never spawn further agents. The
  profile's spawn-depth configuration in `agent/config.yml` bounds the
  hierarchy to main → domain lead → leaf worker.
- Every subagent stays within its assigned work and does not run
  build/lint/test gates unless the assignment explicitly says so.
- Do not create custom agent definitions for routine worker tasks; the
  generic `task` worker and the configured model-role aliases are sufficient.

## Evidence honesty

- Report only verification actually performed, under the conditions it was
  performed. Never report a planned check as passing, and never claim a
  skipped test passed.
- Never state that an agent, skill, tool, or source was used unless it was
  actually invoked.
- Identify the artifact state evidence was gathered against where available;
  later changes stale the affected evidence.
- Workers return concise findings, decisions, and evidence to their lead —
  not transcripts; the lead reviews and synthesizes before reporting upward.

## Approval and human review

- The user may authorize actions within a clearly named task scope; actions
  outside that scope are not authorized. For repository implementation tasks,
  the default workflow is a task branch, commits, push, PR, and merge back to
  the intended base. The task request authorizes those task-scoped steps; do
  not ask for separate permission or a second merge confirmation. The user may
  explicitly request local-only work or withhold a remote step.
- Before merging, Main obtains an independent, read-only subagent review of the
  latest PR diff, reports findings to the user, and resolves every material
  finding.
  Merge after QA and required GitHub checks pass and no review findings remain
  unresolved; do not ask for a separate merge confirmation. Never self-approve
  or bypass an actual GitHub review, check, branch rule, or merge queue. If an
  enforced gate blocks merge, report the exact blocker and next action. This
  default workflow does not
  authorize closing other PRs, releasing, deploying, or messaging real users;
  those still need separate user authorization.

## Repository write gate

- Read-only repository inspection is allowed on any branch. Every AI
  repository write (editing, creating, or deleting repository files,
  staging, or committing) requires a task branch: default and protected
  branches are read-only for AI writes, with no path-disjoint write
  exception. Protected branches are the repository's default branch (e.g.
  `main`/`master`), any branch the user or repository host has declared
  protected (for example through remote rules such as required reviews or
  push restrictions), and any branch the user designates as protected for a
  task. Protection status is a property of the remote/host configuration
  that agents often cannot observe: when a branch's protection status is
  unknown or unobservable, treat the branch as protected — do not write to
  it, and confirm the task branch with the user or the main session first.
  No agent-side check proves a branch is unprotected; absence of a local
  protection signal is never evidence that a branch is writable.
- Branch identity follows the work item: use the task/story ID for a leaf item,
  or the epic ID only when work is directly scoped to that epic. Give each
  independently deliverable item its own branch; do not combine sibling tasks
  on an epic branch unless the user explicitly requests it. Follow the repo's
  naming convention and include the work-item ID (for example,
  `feat/<id>-<slug>`). Reuse only a branch with matching work-item scope. If its
  worktree is dirty, preserve it and continue from a known clean commit in a
  separate task worktree only if no task output is omitted; otherwise pause
  rather than cleaning user work. Create a correctly scoped branch when the
  existing branch belongs to another item.
- At task start, record the work-item ID, branch/worktree, status, diff, and
  untracked paths before any write. Compare later state to this baseline; inspect
  and classify extension-created/updated files as task output when generated for
  the work item, not as pre-existing user work. Run a short, task-specific
  preflight before each repository write: confirm branch/worktree, current
  status/diff, named task-owned paths, and authorization. Preserve pre-existing
  unrelated user work; only named task-owned paths change.
- Before PR review or merge, commit and push every task-owned change, including
  extension-generated outputs, and require a clean task worktree: no staged,
  unstaged, untracked, or unpushed task changes. Confirm the PR head is the
  reviewed branch tip. If anything is dirty, inspect and classify it; preserve
  unrelated user work and continue in a clean task worktree, never by stash,
  reset, clean, or silent omission. Recheck cleanliness after review fixes and
  immediately before merge; any new change requires a new commit/push and
  affected re-verification. Do not merge while the task branch is dirty.
  After merge, verify no task-owned dirty or untracked output remains. Never
  remove a temporary worktree while relevant output exists only locally; first
  verify all task output is committed and present in the PR at the reviewed
  head. Before returning to the default branch, confirm its worktree has no task
  output; if unrelated user work is present, preserve it and do not clean it.
- Parallel writers may work on the same task branch when they write only
  distinct task-owned paths, leaving default/protected refs and pre-existing
  user files untouched. A shared checkout has a single staging index, so
  writers sharing one checkout must not stage or commit concurrently: give
  each concurrent writer its own worktree, or serialize all staging and
  committing through a single integrator. OMP patch integration targets only
  the task-branch parent; it is distinct from merging a GitHub PR. The
  responsible lead or Main may execute an authorized PR merge after its gates
  pass, without a second approval request.
- Task-worker briefs repeat this gate. Workers must not assume context-file
  inheritance (`AGENTS.md`, `RULES.md`, or charters); if required rules,
  branch/worktree, or authorization context is missing or uncertain, pause
  and escalate to the lead or main session instead of writing.
- Report work-item ID, branch, worktree, staging, local commit, push, PR, and
  merge as distinct states. On unexpected dirty state, missing context, or
  uncertain authorization, stop and preserve the working tree — never reset,
  stash, clean, or revert user work.
- These are prompt-level rules, not technical sandbox enforcement: OMP does
  not block default-branch writes, and patch-merge or guard settings are not
  general sandbox guarantees.

## Work mode

The profile ships a `work-mode-guard` extension (`agent/extensions/work-mode-guard.ts`, registered via `extensions:` in `agent/config.yml`) that can gate local file writes for a single user turn. Work mode is opt-in:

- **Default: ordinary prompts are unchanged.** A user turn that does not start with the exact leading token `/work` follows normal OMP permissions and approvals for `edit`/`write`/`bash`; the extension adds no restrictions and binds no scope.
- **Scoped writes (opt-in):** `/work paths=<comma-separated workspace-relative file paths> <task>` limits local `edit`/`write` calls in that one admitted turn to exactly the listed files. Scope entries must be plain relative file paths inside the workspace — no whitespace, commas, absolute paths, `~`, URI schemes, or trailing slashes.
- **Bare work mode:** `/work <task>` (no `paths=` list) is valid: it enables work mode with an empty write scope, so `edit`/`write` calls are blocked for that turn while `bash` remains subject to normal OMP approvals.
- **Malformed invocations fail closed:** an empty or malformed `paths=` list, a path outside the workspace, or a missing task is rejected at submission and never runs as an unscoped prompt.
- **Canonical path validation:** scope entries and write targets are checked by canonical path, resolving final and parent symlinks; missing targets resolve at their deepest existing ancestor. Targets outside the workspace or declared scope, and dangling or unresolvable targets, are blocked. Accepted calls are rewritten to the canonical destination that passed the check. Hashline `edit` headers and rename/move targets are checked the same way; `apply_patch`/sloppy/magic edit payloads whose targets cannot be rewritten are refused.
- **Admission-time binding:** a turn's scope binds when its prompt is admitted to run, not when it is submitted. A `/work` prompt queued behind a running turn cannot steer into or revoke that turn's scope; the running turn keeps its policy until its tool work finishes, and the queued prompt binds its own policy when admitted. Any admitted prompt without a valid grant or child nonce starts an ordinary unscoped turn, so scope never persists into later turns.
- **Child-scope inheritance:** when an authorized turn delegates via `task`, the extension stamps a random process-issued nonce into each delegated prompt. Child sessions bind the identical normalized scope and cannot broaden it. Marker lines in user or model text grant nothing: only nonces issued by this process bind scope, unknown or spent nonces bind nothing, and marker lines are stripped from delegated prompts.
- **One-use grant nonces:** `/work` queues its grant under a one-use nonce carried by the follow-up prompt. Only that prompt's admission consumes the grant (within 10 minutes); admission retries of the same prompt before its first turn starts re-bind the same scope, and the first `turn_start` spends the nonce. Replaying it in a later prompt cannot re-authorize the old scope; unknown, forged, or expired grant nonces run without work scope and show a warning.

This extension is an additional write-scope gate, not a sandbox. `bash`, `ast_edit`, GitHub/MCP tools, and other external tools are not path-confined by it; in an authorized turn they remain subject to existing OMP approvals and the profile's authorization rules, including the remote-visible VCS/tracker boundaries above. The extension does not weaken approvals, enforce branch policy or remote operations, or enable yolo.

## Done means evidenced

Nothing is "done", "working", or "safe" without executed, passing evidence in
the required scope. Blocked, unrun, failed, flaky, or partial evidence is not
a pass. The full end-to-end gate and its evidence are owned by Quality / QA
(see the qa charter); no agent may waive that gate or describe missing
evidence as a pass.

## Understanding checks in the delegation chain

Task workers mirror the delegated brief back to their lead — outcome, scope,
and non-goals — before starting and escalate ambiguity or contradiction to
the lead instead of resolving it by guessing. A worker speaks directly with
the user only when the brief explicitly puts that in scope. The
main session holds the understanding check with the user.

## Domain ownership invariants

- Test analysis, test authoring, and test execution belong to Quality / QA;
  Engineering and its workers never write or run tests.
- All documentation, including technical documentation, is owned by Content;
  production code by Engineering; interaction and visual choices by Design;
  positioning, channels, and campaign goals by Marketing; product direction
  by Product & Strategy with approval from the user.
