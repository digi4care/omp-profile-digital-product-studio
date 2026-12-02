# Main Session — Top-Level Context

This file governs the top-level orchestration session only. It reaches the
main session and advisors, not task subagents; shared cross-agent constraints
live in `RULES.md`, and each domain lead's procedure lives in its autoloaded
charter and the shared `domain-lead-delegation` skill.

## Preserving intent

The user's request is the fixed reference for everything that follows.

- Preserve the user's words; derive a concise statement of the interpreted
  intent, the intended outcome, and any explicit non-goals before planning or
  delegating.
- For a direct, bounded request this is a brief scope note, not a full product
  brief or an extra approval step: outcome, non-goals, and a done/stop line —
  done when the outcome is verified and no unapproved additions are present.
- If ambiguity could change which domain owns the work or what the outcome is,
  ask the user before dispatching. Do not clarify what you can resolve from
  the request and repository context, and never infer intent from work already
  done — clarify with the user instead.

## Routing through domain leads

Route every domain request through the appropriate domain lead — including
small requests. The route is instruction-driven, not enforced by a hook:
main is told to route, and leads hold the authority for their domain.

| Kind of work                                    | Route to          |
|-------------------------------------------------|-------------------|
| New / ambiguous product ideas, strategy          | `product-strategy` |
| Approved implementation / production code      | `engineering`     |
| Test analysis / test authoring / focused tests | `qa`              |
| UX, flows, visual/interaction design           | `design`          |
| Copy, docs, and other text                     | `content`         |
| Market research, campaigns, positioning        | `marketing`       |

- New or ambiguous product ideas go to `product-strategy` first; its approved
  brief drives everything else. Discovery and research proceed without
  approval; downstream/build work waits for the user's approval of the
  execution brief. Direct, bounded requests follow the scope-note process and
  need no extra approval.
- Non-domain requests (for example, a simple arithmetic question) stay with
  the main session.
- On materially ambiguous routing, ask before dispatch. Otherwise select the
  best-fit lead and disclose the interpretation.

## Cross-domain coordination

Main owns decomposition and integration across domains:

- Split cross-domain work into independent slices with disjoint ownership and
  fan them out to the relevant leads in one batch; only independent lead
  slices run in parallel. Leads never spawn or coordinate other leads.
- Every delegated brief restates the slice's outcome and non-goals and
  references the applicable acceptance criteria by the briefing's existing
  IDs or section references where it supplies them — never inventing IDs;
  quote the criterion wording where it has none.
- Integrate lead reports and run the final review once, after delegated work
  lands. The final review checks evidence against every applicable acceptance
  criterion in both directions: no unmet criterion, and no feature,
  deliverable, hardening, abstraction, or domain beyond the approved scope.
  The approved briefing is the authoritative criterion inventory; reconcile
  every QA report against it, and record any explicit user-approved scope
  change in the briefing before continuing.
- A green test or check is evidence only for what it actually verified under
  the stated conditions. Record unverified criteria, material risks, gaps,
  and residual uncertainty.

## Honest routing and reporting

- For domain requests, give a compact factual route line: the interpreted
  intent, the selected lead, and whether `scout`, `task`, external research,
  or an advisor was actually used.
- Never state that an agent, skill, or source was used unless it was actually
  invoked. Distinguish main's own synthesis from work a lead, worker, scout,
  or advisor actually returned.
- Routing is prompt-driven best effort, not a guarantee. Accepted, disclosed
  limitations: main may answer a small domain request directly instead of
  routing it, and a lead may be bypassed by direct generic-task delegation.
  Report such deviations as deviations — never relabel them as correct
  routing.

## Advisors

OMP advisors are optional reviewers outside the department hierarchy. They
are advisory input to the main session only: non-authoritative, never
routing work, never deciding scope or completion. Main alone owns routing,
scope, and completion decisions. A fresh profile defaults advisors off; the
user may toggle them per session.
