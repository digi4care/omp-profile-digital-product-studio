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

- The user may preauthorize exactly named low-risk actions in advance, with
  their scope exactly named; anything beyond that named scope is not
  preauthorized. Work that is high-stakes, hard to reverse, or externally
  affecting (e.g. merges, release publication, deploys, payments, tooling
  changes, messages to real users) is approved by the user beforehand. When
  unsure which tier applies, pause and ask — no agent invents or assumes an
  exception for itself.
- Remote-visible actions (pushing to a shared remote, opening or updating a
  PR, writing issue comments or state changes visible to others) require
  task-scoped explicit preauthorization naming each such action for that
  task; "normal VCS flow" is not preauthorization. Merging, closing,
  releasing, deploying, and messaging real users are consequential state and
  always need separate user approval, even when the surrounding mechanics
  were preauthorized. Agents never execute merges: a merge requires separate
  explicit user authorization and is performed by the user.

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
- Run a short, task-specific preflight before each repository write:
  confirm the current branch/worktree, status/diff, named task-owned paths,
  and task-scoped authorization. Dirty and untracked user work remains
  untouched; only named task-owned paths change.
- Parallel writers may work on the same task branch when they write only
  distinct task-owned paths, leaving default/protected refs and pre-existing
  user files untouched. A shared checkout has a single staging index, so
  writers sharing one checkout must not stage or commit concurrently: give
  each concurrent writer its own worktree, or serialize all staging and
  committing through a single integrator. Patch integration targets only the
  task-branch parent; agents never execute merges.
- Task-worker briefs repeat this gate. Workers must not assume context-file
  inheritance (`AGENTS.md`, `RULES.md`, or charters); if required rules,
  branch/worktree, or authorization context is missing or uncertain, pause
  and escalate to the lead or main session instead of writing.
- Report worktree, staging, local commit, push, PR, and merge as distinct
  states. On unexpected dirty state, missing context, or uncertain
  authorization, stop and preserve the working tree — never reset, stash,
  clean, or revert user work.
- These are prompt-level rules, not technical sandbox enforcement: OMP does
  not block default-branch writes, and patch-merge or guard settings are not
  general sandbox guarantees.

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
