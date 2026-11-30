# Scope governance plan — digital-product-studio

**Status:** Implemented (2026-11-24)
**Date:** 2026-11-24
**Scope of this document:** records the implemented scope-governance policy for
this topology. The implementation is documentation/policy only — no installer,
CLI, `topology.yml`, runtime configuration, or `WATCHDOG.yml` change, and no
new agents, approval rounds, or loops. Touched paths are listed under
"Implementation record" below.

## Objective

Keep this topology's lightweight, direct character while closing two scope-safeguard gaps: (1) final review detects **overdelivery** (unapproved extras shipped), not only unmet acceptance criteria, and (2) a **user-approved scope change is written back** into the brief/scope note so the acceptance-criterion inventory stays authoritative. The implementation also makes the existing stop criterion for bounded work explicit without adding approval ceremony.

Framing: locally reasonable steps that quietly enlarge a task are scope/feature creep and specification drift. The implemented rules guard both directions of drift — work not asked for (overdelivery) and criteria silently redefined (unrecorded scope change).

## Present mechanisms and how the implementation extends them

This topology already carried strong, topology-specific scope machinery; the
implementation extends it rather than replacing it.

| Present mechanism (source) | What it already did | Extension implemented |
|---|---|---|
| `## Scope guard` in `agent/RULES.md` | Fixed the user's outcome as the reference for planning, delegation, and final review; required stating outcome and explicit non-goals before work; a direct bounded request needs only a brief scope note; smallest complete scope; delegated briefs carry the same outcome and non-goals; no silent additions; stop when the outcome is met and verified, extras as suggestions. | The scope note for bounded work now names a checkable done/stop line (`agent/RULES.md:65`); delegation propagation is made explicit for leaf workers, which do not inherit charters (`agent/RULES.md:66`); an unclear-goal clarification rule was added (`agent/RULES.md:64`); the stop rule now includes "no unapproved additions present" (`agent/RULES.md:68`). |
| Final review rule, `agent/RULES.md:36-47` | Checked evidence against every applicable acceptance criterion; recorded unverified criteria, risks, gaps. | A new bullet (`agent/RULES.md:41-47`) adds the overdelivery check: before declaring completion, compare the delivery against the approved briefing/scope note and confirm no feature, deliverable, hardening, abstraction, or domain was added beyond the requested outcome; unapproved additions are reported as overdelivery — reverted or explicitly approved, never silently accepted. |
| Authoritative criterion inventory, `agent/RULES.md:48-57` | Approved briefing is the full criterion inventory; deliverable not complete while any applicable criterion is unverified, unless the user explicitly approved a scope change or deferral. | The same bullet now requires the write-back: when the user explicitly approves a scope change or deferral, it is recorded in the briefing/scope note — adding, removing, or deferring exactly the affected acceptance criteria — before work or verification continues (`agent/RULES.md:53-57`). |
| Charter scope clauses — consistent intent, domain-specific wording (`agent/skills/*-charter/SKILL.md`) | Each domain lead follows the same core boundary in role-specific wording: work within the requested outcome and approved scope, surface extras for approval, stop when in-scope work is complete. | Kept verbatim. The final review's new overdelivery check now catches a lead that overdelivered. |
| QA criterion-inventory rule, `agent/skills/qa-charter/SKILL.md:18` | Approved briefing is the authoritative full criterion inventory; every criterion reported, mismatches escalated. | The same bullet now states that the main session keeps the inventory authoritative by recording user-approved scope changes into the briefing before verification continues, and QA reconciles against the updated inventory. |
| Delegated-brief propagation, `agent/RULES.md:66` | Every delegated brief carries the same outcome and non-goals and states which part of the outcome its slice serves. | Extended to leaf workers explicitly, and mirrored in every domain charter's delegation clause and every agent definition's worker-brief instruction; every delegated brief now also references the applicable acceptance criteria by existing IDs/section references where they exist, quoting criterion wording where none (never inventing IDs). |

## Implementation record

All four planned changes were implemented, reconciled into the existing rules
rather than appended as a parallel layer:

1. **Overdelivery check in the final review** — new bullet in
   `agent/RULES.md:41-47` ("The final review checks in both directions…").
2. **Scope-change write-back** — `agent/RULES.md:48-57` extended; mirrored in
   the QA charter inventory rule (`agent/skills/qa-charter/SKILL.md:18`) so QA
   reconciles against the updated inventory.
3. **Explicit bounded-work stop criterion** — `agent/RULES.md:65` (done/stop
   line in the scope note) and `agent/RULES.md:68` (stop only when the outcome
   is met, verified, and no unapproved additions are present). No new artifact
   or approval step: the scope note remains the only artifact for simple
   tasks.
4. **Outcome and non-goals restated in delivery summaries** — each domain
   charter's "Standard delivery" now opens with the slice's outcome and
   non-goals:
   - `agent/skills/engineering-charter/SKILL.md:35`
   - `agent/skills/design-charter/SKILL.md:39`
   - `agent/skills/content-charter/SKILL.md:37`
   - `agent/skills/marketing-charter/SKILL.md:37`
   - `agent/skills/product-strategy-charter/SKILL.md:33`
   - `agent/skills/qa-charter/SKILL.md:43`
5. **Worker/leaf propagation** (supporting change 4 and the delegated-brief
   rule) — every delegation clause now requires the worker brief to restate
   the slice's outcome and non-goals in full, since workers do not inherit
   charters:
   - `agent/RULES.md:66` (scope guard, all delegation levels)
   - `agent/skills/engineering-charter/SKILL.md:25`,
     `agent/skills/design-charter/SKILL.md:27`,
     `agent/skills/content-charter/SKILL.md:25`,
     `agent/skills/marketing-charter/SKILL.md:26`,
     `agent/skills/product-strategy-charter/SKILL.md:25`,
     `agent/skills/qa-charter/SKILL.md:32`,
   - `agent/agents/engineering.md:17`, `agent/agents/product-strategy.md:21`,
     `agent/agents/marketing.md:19-24`, `agent/agents/content.md:33-42`,
     `agent/agents/design.md:38-45`, `agent/agents/qa.md:31-39`
6. **Unclear-goal clarification** — `agent/RULES.md:64`: if a request's goal
   or scope is unclear, ambiguous, or appears to conflict with work already
   done, the main session clarifies it with the user before planning,
   delegating, or continuing; domain leads and workers never infer intent
   from work already done. Explicitly a clarification, not an approval step —
   clear, bounded requests keep their direct route with nothing added.
7. **Criterion references in delegated briefs** — every delegated brief
   references the acceptance criteria applicable to its slice, by the
   briefing's existing criterion IDs or section references where it supplies
   them (never inventing an ID scheme), and by quoting the existing criterion
   wording where it has none, as in a direct bounded scope note:
   - `agent/RULES.md:66` (top-level, all delegation levels)
   - `agent/skills/engineering-charter/SKILL.md:25`,
     `agent/skills/design-charter/SKILL.md:27`,
     `agent/skills/content-charter/SKILL.md:25`,
     `agent/skills/marketing-charter/SKILL.md:26`,
     `agent/skills/product-strategy-charter/SKILL.md:25`,
     `agent/skills/qa-charter/SKILL.md:32`
   - `agent/agents/engineering.md:17`, `agent/agents/product-strategy.md:21`,
     `agent/agents/marketing.md:19-24`, `agent/agents/content.md:33-42`,
     `agent/agents/design.md:38-45`, `agent/agents/qa.md:31-39`
   (Consistent with the pre-existing QA rule: criterion IDs are used only
   when the briefing supplies them — `agent/skills/qa-charter/SKILL.md:18`,
   `agent/agents/qa.md`.)

Existing role-specific wording, direct routing (`agent/RULES.md:7-16`), and
all escalation paths are preserved unchanged.

## Explicitly preserved (this topology's philosophy)

- **Direct routing stays.** A clear, bounded request still goes straight to the
  right domain per the routing table; product-strategy briefs remain reserved
  for new, ambiguous, or strategic work. No brief or approval step was added
  to simple tasks.
- **Charter wording stays role-specific.** Change 4 added one delivery-format
  clause per charter; the existing scope-boundary clauses keep their
  domain-specific wording — no patchwork copy-paste.
- **Existing escalation paths stay.** Domain leads still lay material
  decisions and out-of-brief scope before the main session; nothing moved
  that authority.

## Non-goals (unchanged, all honored)

- No loop, runtime, or watchdog changes (loop-engineering findings were informational only).
- No new approval gates, review boards, or brief templates for bounded work; the brief scope note remains the only artifact for simple tasks.
- No changes to routing, spawning policy, or `task.maxRecursionDepth` bounds.
- No changes to installer, CLI, `topology.yml`, `agent/config.yml`, or `WATCHDOG.yml`.
- No repository-wide scope inventory or schema enforcement.

## Acceptance checks

Static checks performed against the implemented policy files (this was a
documentation/policy refactor; no runtime behavior to execute):

1. **Overdelivery rule present and checkable** — `agent/RULES.md:41-47`
   requires comparing the delivery against the approved briefing/scope note
   before declaring completion and reporting unapproved additions as
   overdelivery; confirmed by inspection.
2. **Write-back rule present** — `agent/RULES.md:53-57` requires recording an
   explicitly approved scope change/deferral into the briefing/scope note
   before work or verification continues; QA charter
   (`agent/skills/qa-charter/SKILL.md:18`) reconciles against the updated
   inventory; confirmed by inspection.
3. **Stop criterion explicit** — `agent/RULES.md:65` names outcome, non-goals,
   and done/stop line for the bounded-request scope note; `agent/RULES.md:68`
   stops only when the outcome is met, verified, and no unapproved additions
   are present; confirmed by inspection.
4. **Delegation propagation** — every delegated-brief and worker-brief clause
   across `agent/RULES.md:66`, the six charters' delegation clauses, and the
   six agent definitions requires the slice's outcome and non-goals to be
   carried (and restated in full for leaf workers); verified by grep for
   "outcome and non-goals" across `agent/RULES.md`, `agent/agents/`, and
   `agent/skills/` — every location listed in the implementation record
   matches (the `agent/agents/qa.md` instance is line-wrapped, so it matches
   on "non-goals restated in full").
5. **Unclear-goal clarification rule present** — `agent/RULES.md:64`
   requires main to clarify unclear/ambiguous/conflicting scope with the user
   and forbids inferring intent from work already done, while explicitly
   leaving clear bounded requests on their direct route; confirmed by
   inspection.
6. **Criterion references in briefs** — `agent/RULES.md:66` and all six
   charter delegation clauses and six agent definitions require referencing
   applicable acceptance criteria by existing IDs/section references where
   they exist (never inventing IDs) and by quoting criterion wording where
   the briefing has none; verified by grep for "criterion wording" across
   `agent/RULES.md`, `agent/agents/`, and `agent/skills/` — 13 matches.
7. **Lightness regression check** — routing table (`agent/RULES.md:7-16`),
   brief-approval rule, and the "not a full product brief or an extra
   approval step" wording are unchanged; no new agent, gate, or ceremony was
   added anywhere.

Runtime validation (optional, for a later live exercise): run a bounded task
with a plausible extra and confirm the lead reports it as a suggestion, the
delivery contains only approved scope, and the final review's overdelivery
check passes; then approve a mock scope change mid-task and confirm the
brief/scope note is updated before verification resumes.

## Touched paths

- `topologies/digital-product-studio/agent/RULES.md`
- `topologies/digital-product-studio/agent/agents/engineering.md`
- `topologies/digital-product-studio/agent/agents/product-strategy.md`
- `topologies/digital-product-studio/agent/agents/marketing.md`
- `topologies/digital-product-studio/agent/agents/content.md`
- `topologies/digital-product-studio/agent/agents/design.md`
- `topologies/digital-product-studio/agent/agents/qa.md`
- `topologies/digital-product-studio/agent/skills/engineering-charter/SKILL.md`
- `topologies/digital-product-studio/agent/skills/design-charter/SKILL.md`
- `topologies/digital-product-studio/agent/skills/content-charter/SKILL.md`
- `topologies/digital-product-studio/agent/skills/marketing-charter/SKILL.md`
- `topologies/digital-product-studio/agent/skills/product-strategy-charter/SKILL.md`
- `topologies/digital-product-studio/agent/skills/qa-charter/SKILL.md`
- `topologies/digital-product-studio/docs/scope-governance-plan.md` (this document)
