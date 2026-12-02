# Domain-Lead Orchestration Risk Mitigation

## Summary

This handoff records the risk treatments selected for the proposed six-department OMP profile. It supplements [`domain-lead-orchestration-design.md`](domain-lead-orchestration-design.md); it does not implement the profile. The profile files, agents, rules, and runtime configuration were not changed during this interview.

## Terms

- **Semantic routing** — The main orchestrator's judgment about which domain lead best owns a user's intent. Avoid: *hard-enforced routing*.
- **Scout** — OMP's bundled read-only, codebase-focused reconnaissance agent. Avoid: *general research agent*.
- **Delegation protocol** — Shared lead instructions for choosing a worker, briefing it, and evaluating its result. Avoid: *global hard threshold*.

## Why

The user asked to revisit the risks in the domain-lead orchestration plan and decide how to reduce them before implementation, while keeping the profile unchanged.

## Locked decisions

None were marked durable. The selected mitigations are routine choices below.

## Routine choices

1. **Handle uncertain routes visibly.** If ambiguity could change ownership or outcome, ask the user before dispatch. Otherwise choose the best-fit lead, state the inferred intent and route, and include the case in routing tests. Do not silently route consequential work.
2. **Limit scout by purpose rather than lead permission.** All six leads may start scout, but charters and the shared protocol should reserve it for read-only repository reconnaissance. Use a generic task worker with an explicit brief for broad market, audience, or other domain research.
3. **Use one shared delegation skill.** Autoload a single protocol skill for all six leads; keep domain-specific rules, examples, and exceptions in each charter. Do not duplicate the shared contract in six charters or put lead-only procedures in sticky `RULES.md`.
4. **Keep runtime settings in configuration.** The profile owns OMP values required for its workflow in `agent/config.yml`; they are not charter or `RULES.md` context. After verifying supported releases, state a minimum tested OMP version and test against it. Do not pin an exact runtime version without a separate reason.
5. **Measure hierarchy value, not just routing correctness.** Before broad adoption, run a small paired pilot on representative domain requests with and without the lead chain. Compare acceptance/quality, latency, token cost, and rework. Keep the pilot small; the decision should distinguish correct routing from whether the extra handoff earns its cost.
6. **No OMP hook for now.** Semantic lead selection remains instruction-driven. The chosen mitigation is visible routing, clarification when ambiguity is consequential, and a small routing test set—not a hook that cannot determine the semantically correct department.

## Verified facts

- The preceding design handoff records the user's selected organization: main routes domain work through a lead; leads own within-domain work and delegate; main coordinates across domains.
- The profile currently permits leads to spawn `task` only. If the design is implemented as selected, each lead's spawn policy must also permit `scout`.
- OMP's bundled scout prompt is read-only and codebase-oriented; it has `web_search` but is not defined as a general marketing or domain-research agent. See the [scout prompt](https://github.com/can1357/oh-my-pi/blob/main/packages/coding-agent/src/prompts/agents/scout.md).
- OMP documents that a task worker does not receive the lead's conversation or charter automatically; the lead must include relevant context in the brief. See [task-agent discovery](https://github.com/can1357/oh-my-pi/blob/main/docs/task-agent-discovery.md) and [task tool behavior](https://github.com/can1357/oh-my-pi/blob/main/docs/tools/task.md).
- OMP's current `main` documentation describes the relevant APIs, but the profile does not pin an OMP version. The installed version was not identified in this interview.

## Risks

- **Semantic routing remains fallible.** Clarification, visible route provenance, and test cases make errors easier to prevent or detect, but do not guarantee that the lead chosen for an unambiguous-looking request is correct.
- **Scout scope can still be misunderstood.** Permission for all leads is intentionally broad; the shared skill and charters must define scout narrowly as repo reconnaissance. A prompt-level boundary is not a security boundary.
- **Worker briefs remain a quality dependency.** A self-contained brief reduces missing context, but a task-specific persona does not supply reliable expertise. Leads must assess evidence and outputs, not persona labels.
- **The lead chain adds cost.** Routing every domain request through a lead adds a handoff, even when the lead completes a small task directly. The paired pilot will measure whether quality or reduced rework justifies the extra latency and tokens.
- **Shared protocol can still drift in practice.** One shared skill reduces duplicate policy, but all six agent definitions must actually autoload it, and each charter must not contradict it.
- **Runtime compatibility is unverified.** A minimum tested OMP version must be chosen only after checking releases; current-main documentation alone is not a compatibility guarantee.

## Deferred

No grill questions were deferred.

## Open threads

- Determine the minimum OMP version after checking release history and verifying the required config, context inheritance, spawn allowlists, and skill autoload behavior against that version.
- Define the paired pilot's sample tasks, controlled conditions, scoring rubric, and decision thresholds. No numeric threshold was chosen without baseline evidence.
- Define the small routing test set's exact prompts, expected lead/charter traces, and trigger for rerunning it.
- During implementation planning, place the shared delegation skill and ensure every lead autoloads it; the selected organization is settled, but the files have not been changed.
