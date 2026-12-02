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
- **Perspective:** the task-specific angle or expertise framing where useful.
- **Expected output:** the form and content of the result (concise findings,
  a draft, a report — with evidence, not transcripts).
- **Evaluation:** how you will assess the result against the slice's outcome.

For exploratory work, also state which decision the exploration should
inform. Point the worker at your domain charter skill when it needs deeper
domain context.

## Lead review

Review every worker result before using it: check it against the brief's
outcome, non-goals, and evaluation method; verify claimed evidence where it
matters; resolve or flag contradictions. Synthesize reviewed results into
your own answer — never forward unreviewed worker output.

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
