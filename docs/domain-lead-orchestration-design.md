# Domain-Lead Orchestration Planning

## Summary

This profile is intended to simulate a company-like working hierarchy: the main orchestrator interprets the user's request as an intent and routes domain work to the appropriate charter lead. Each of six domain leads owns work within its department, decides whether to work directly or use read-only OMP reconnaissance (`scout`) or a generic OMP `task` worker, and synthesizes its department's result. The main orchestrator retains intake, clarification, cross-domain coordination, and integration. The decisions below define the intended operating model; they are not an implementation approval. No profile files were changed during this interview.

## Terms

- **Main orchestrator** — The top-level session. It preserves the user's request, records the interpreted intent, routes domain work to lead agents, coordinates across domains, and integrates their reports. Avoid: *CEO* (the user retains authority and approval).
- **Domain lead** — A named specialist agent backed by one domain charter skill; responsible for the domain's plan, its workers, and its report to main. Avoid: *meta-agent*.
- **OMP scout** — OMP's bundled read-only codebase reconnaissance agent. It can inspect repository evidence; its prompt is codebase-focused, so it is not the profile's general market-research specialist. Avoid: *general research agent*.
- **Generic task worker** — A temporary generic OMP subagent given a bounded assignment. Its brief can give it a task-specific perspective and relevant knowledge; that framing does not create persistent expertise or change the worker's agent type. Avoid: *specialist agent* when referring to the generic worker.
- **Charter skill** — Reusable domain instructions loaded for a lead. A task worker does not automatically receive the lead's conversation or charter; the lead supplies the relevant context in the brief.

## Why

The user's stated goal: “the main orchestrator [turns] my conversation into an intent and [delegates] to the right charter”; each charter and its lead are responsible in their domain; the lead starts scouts or subagents such as generic task agents; the profile simulates a company with departments, hierarchy, and appropriate people.

This handoff makes those responsibilities explicit before changing the profile. The organization is a workflow and decision-rights model, not a claim that agents have persistent human-like accountability or expertise.

## Locked decisions

None were marked durable in the grill. All settled selections are listed under Routine choices.

## Routine choices

1. **Place main-only routing in `agent/AGENTS.md`; keep `agent/RULES.md` for genuinely shared rules.** OMP passes `RULES.md` to task subagents but excludes `AGENTS.md`, so this keeps main-session intake/routing instructions out of every worker's sticky context.
2. **Allow all six leads to start OMP `scout` for read-only repository reconnaissance.** Permission does not mean every task should use it. Use a generic task worker for broader domain work or research; do not treat the codebase-focused scout as a market or audience specialist.
3. **Use one shared delegation protocol, with domain-specific examples and exceptions in each charter.** This avoids six drifting versions of the same handoff policy without forcing the departments into identical work.
4. **Require a useful worker brief, but permit exploratory assignments.** The lead supplies a bounded purpose, relevant context, expected output, and how the output will be evaluated. For exploratory work, the lead states what decision or question the exploration should inform.
5. **Use this common direct/scout/task triage:**
   - Lead works directly on small or tightly coupled work, synthesis, and unresolved user decisions.
   - Scout performs read-only repository reconnaissance.
   - Task worker performs bounded analysis or creation when parallelism, separate context, or a requested perspective is useful.
   - Do not delegate merely because a lead has permission to spawn workers; the lead remains responsible for evaluating the result.
6. **Keep workers generic; tailor each assignment.** The lead gives the worker a task-specific perspective, only relevant domain knowledge or sources, and the shared output/check contract in a self-contained brief. A persona is not evidence of expertise.
7. **Route all domain work through the appropriate lead, including small tasks.** Main handles intake, clarification, cross-domain coordination, and integration rather than bypassing a lead for convenience.
8. **Main owns cross-domain work.** It assigns scoped work to each relevant lead, parallelizes only independent work, resolves dependencies, and integrates the reports. A domain lead does not manage other domain leads.
9. **Use a concise shared lead-to-main report:** outcome/status, decisions and evidence, unmet criteria or uncertainty, cross-domain dependencies, plus the domain-specific deliverable.
10. **Make routing provenance visible for each domain request.** Briefly state the inferred intent, the lead/charter actually invoked, and whether a scout, task worker, or external research was used. Do not claim a charter or worker was active unless it was actually invoked.
11. **Maintain a small routing test set.** Cover each domain, cross-domain work, and non-domain requests; check actual agent/charter traces and handoffs after relevant profile or OMP changes.
12. **Do not add an OMP hook now.** Semantic routing remains instruction-driven; a spawn hook could restrict the topology but cannot determine whether the selected charter is semantically correct. The accepted mitigation is visible routing provenance plus targeted routing tests, not a runtime hook.

## Verified facts

- The current profile has six domain leads and six corresponding charter skills. Each lead currently declares `spawns: [task]` and autoloads its domain charter; the scout is not currently in those spawn allowlists.
- OMP's custom-agent `spawns` allowlist controls which child agent types a lead can start. Its task settings separately control recursion depth and concurrency.
- The profile currently sets `task.maxRecursionDepth: 2` in `agent/config.yml`. OMP's current `main` task documentation gives a default recursion depth of `1`; depth `2` permits a main → lead → worker chain. This value is an OMP runtime setting, not charter context or `RULES.md` prose. The profile does not pin an OMP version, so compatibility should be checked against the installed release.
- OMP context rules distinguish `AGENTS.md` from `RULES.md`: task subagents do not inherit `AGENTS.md`, while sticky `RULES.md` is included in child context. See [context files](https://github.com/can1357/oh-my-pi/blob/main/docs/context-files.md).
- OMP's bundled [scout prompt](https://github.com/can1357/oh-my-pi/blob/main/packages/coding-agent/src/prompts/agents/scout.md) defines a read-only, codebase-focused investigator. The [agent discovery docs](https://github.com/can1357/oh-my-pi/blob/main/docs/task-agent-discovery.md) document per-agent spawn policies and autoloaded skills; the [task tool docs](https://github.com/can1357/oh-my-pi/blob/main/docs/tools/task.md) document recursion limits and child task execution.
- Prior literature offers precedents, not validation of this profile: [MetaGPT](https://arxiv.org/abs/2308.00352) encodes procedures for role agents; [AgentVerse](https://arxiv.org/abs/2308.10848) studies different collaboration structures and task-dependent outcomes; [MAST](https://arxiv.org/abs/2503.13657) catalogs recurring failure modes in multi-agent systems. None establishes that this exact six-department OMP design performs better.

## Risks

- **Semantic routing is not hard-enforced.** Without a hook, the main can still choose the wrong lead or bypass one; instructions and test cases can detect and reduce this, not guarantee correctness.
- **Scout misuse.** All leads receive permission, but scout's codebase-oriented prompt is a poor fit for general market, audience, or domain research. Charters must scope its use.
- **Brief dependence.** Generic workers do not inherit the lead's full context or charter by default. Missing sources, constraints, or evaluation criteria can produce plausible but unsuitable work.
- **Lead bottleneck and overhead.** Requiring every domain request to pass through a lead preserves ownership but adds a handoff, even for simple tasks. Cross-domain integration also concentrates work in main.
- **Prompt drift.** The shared delegation contract can diverge if copied into six skills or repeated in `RULES.md`, agent definitions, and charters. Keep common policy in one shared location and domain examples in the respective charter.
- **Version compatibility.** OMP docs cited here describe current `main`, while the profile does not pin a runtime version.

## Deferred

None of the grill questions were deferred.

## Open threads

- Confirm that the installed OMP release supports the documented context inheritance, spawn allowlists, and depth behavior before implementation.
- Decide whether `task.maxRecursionDepth: 2` remains an intentional profile-level runtime override after checking the target OMP version. It belongs in configuration if retained, not in `RULES.md` or a charter.
- Define the actual routing test prompts, expected lead/worker traces, and how often the small test set runs.
- Decide whether the shared delegation protocol should be a reusable skill or a common section referenced by the six charter skills; this interview chose one shared protocol but not its exact file organization.
