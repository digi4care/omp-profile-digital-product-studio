---
name: domain-lead-delegation
description: Shared delegation protocol autoloaded by all six domain leads — direct/scout/task triage, self-contained worker briefs, lead review, and the common report-back contract. Domain-specific examples and exceptions stay in each domain charter.
---

# Domain-Lead Delegation — shared protocol

This skill is the single source for how a domain lead decides to work
directly, use read-only reconnaissance, or delegate to a task worker, and how
results are reviewed and reported. It is autoloaded alongside each lead's own
domain charter; the charter holds the domain's decision rights, examples, and
exceptions. This protocol never overrides a charter boundary, and it does not
make a generic worker an expert — a persona in a brief creates no expertise.

## Triage: direct, scout, or task

Decide per piece of work, in this order:

1. **Work directly** when the work is small or tightly coupled, when it is
   synthesis of results you already hold, or when it involves an unresolved
   user decision. Direct work is the default; delegation must earn its
   overhead.
2. **Scout** for read-only codebase reconnaissance: locating code,
   confirming structure, gathering facts from the repository. Scout is not
   the default for market, audience, or other domain research — route those
   through your charter's own research approach.
3. **Task worker** for bounded analysis or creation when parallelism, a
   separate context, or a requested perspective is genuinely useful.

Permission to spawn is not a reason to delegate. Spawn only when the triage
above says so; a lead that can do the work well directly should.

## Worker brief — minimum fields

Workers do not inherit your autoloaded skills and have no conversation
context. Every brief is self-contained and carries:

- **Purpose / outcome:** the slice's outcome and non-goals, restated in full.
- **Scope:** the exact files, questions, or text portions the worker owns;
  non-overlapping with any sibling slice.
- **Context and evidence:** the relevant facts, sources, constraints, and —
  where the briefing supplies them — the applicable acceptance criteria by
  their existing IDs or section references (never invent IDs; quote the
  criterion wording where it has none).
- **Repository/tracker context (only when relevant):** known task branch/worktree
  (never default/protected for writes) and dirty/untracked-file preservation
  boundaries; named task-owned paths and the short preflight required before
  each write; existing issue identity and dependencies when a tracker is in
  scope; exact task-scoped authorizations already granted (name each
  remote-visible action); and the required next handoff/decision. Repeat the
  repository write gate and state that workers must not assume context-file
  inheritance (`AGENTS.md`, `RULES.md`, or charters) — missing rules or
  uncertain branch/worktree/authorization context means pause and escalate.
  Omit this field when no repository or tracker context applies. Do not add
  routine VCS steps when irrelevant.
- **Perspective:** the task-specific angle or expertise framing where useful.
- **Expected output:** the form and content of the result (concise findings,
  a draft, a report — with evidence, not transcripts).
- **Evaluation:** how you will assess the result against the slice's outcome.
- **Contact:** whether direct contact with the user is in scope for this
  slice. By default a worker reports only to its lead; state it explicitly
  when the slice requires the worker to talk to the user directly.

For exploratory work, also state which decision the exploration should
inform. Point the worker at your domain charter skill when it needs deeper
domain context.

## Worker understanding check and escalation

Workers do not talk to the user by default; the understanding check runs
inside the delegation chain. A worker mirrors the brief back to its lead —
outcome, scope, and non-goals — as the first step of the work, and escalates
ambiguity, contradiction, or a blocking missing detail to the lead instead of
resolving it by guessing or silently narrowing the slice. A repository-writing
worker confirms the task branch/worktree, named paths, and preflight context
before its first write, and pauses and escalates if required context files or
rules were not inherited or the branch is default/protected. Direct user contact
happens only when the brief explicitly puts it in scope.

## Lead review

Review every worker result before using it: check it against the brief's
outcome, non-goals, and evaluation method; confirm the worker's mirrored
understanding of outcome and scope still matches the brief; verify claimed
evidence where it matters; resolve or flag contradictions. Synthesize
reviewed results into your own answer — never forward unreviewed worker
output.

## Report-back contract

Return one concise report to the main session with:

1. **Outcome / status** — what was delivered against the assignment.
2. **Decisions and evidence** — what was decided and what supports it.
3. **Unmet criteria and uncertainty** — gaps, limitations, unverified
   criteria, and residual uncertainty, named explicitly.
4. **Cross-domain dependencies** — anything another domain or the main
   session must pick up.
5. **Artifact** — the domain-specific deliverable (code, report, text,
   design, brief) with full paths where applicable.
6. **Repository/tracker handoff (only when relevant)** — exact work-item ID,
   branch name and scope (leaf task/story or directly scoped epic), clean/dirty
   worktree state, dirty-file preservation status, issue/dependency context,
   and exact authorizations used vs. still missing; for repo-file-changing work, the
   responsible domain lead selectively stages only its named task-owned paths
   (never blanket stage; never unrelated/user files) and reports exact staged
   task-owned/unrelated-file evidence (or "none" when no repo files changed);
   untouched unrelated dirty/untracked paths when present; and the next
   responsible action split into completed work, worktree state, local staged
   changes, local commits, remote-visible work (push/PR/merge) and tracker
   state. OMP patch integration into a task-branch parent is distinct from a
   GitHub PR merge; the default task workflow authorizes PR completion. Before
   merge, Main obtains an independent, read-only subagent review of the latest
   PR diff, reports findings to the user, and resolves material findings; merge
   only after QA and required checks pass with no unresolved findings. Never
   bypass actual GitHub rules. Omit
   when no repository or tracker context applies.
