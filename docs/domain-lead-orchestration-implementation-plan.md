# Domain-Lead Orchestration Implementation Plan

**Status:** Approved for execution in a new session. Start with Phase 0; do not change the agent payload until its OMP compatibility gate passes. No implementation, package commands, runtime checks, tests, or pilot runs have been executed; all verification below is planned.

**Inputs:** [`domain-lead-orchestration-design.md`](domain-lead-orchestration-design.md) and [`domain-lead-orchestration-risk-plan.md`](domain-lead-orchestration-risk-plan.md). The risk handoff resolves the earlier design handoff's question about where the shared delegation protocol lives: one shared skill autoloaded by all six leads.

## Goal

Make the profile behave like the agreed department hierarchy: the main session turns the user's request into an explicit intent and is instructed to route domain work through the right domain lead. This routing is prompt-driven best effort, not runtime-enforced. Each lead owns its department's work, decides whether to act directly or delegate to `scout`/`task`, and reports a checked result to main. Main owns cross-domain coordination and integration. Do not add an OMP hook.

## Non-goals

- Do not change the six-domain model or add persistent domain-specific worker types.
- Do not make generic task workers appear to have expertise merely by assigning a persona.
- Do not give domain leads authority over other leads.
- Do not add a hook to try to infer semantic routing.
- Do not install the package or modify a user's active OMP profile as part of this plan.
- Do not move OMP runtime settings into `RULES.md`, `AGENTS.md`, or charter prose.

- **User:** owns product direction, scope, and approval decisions.
- **Main session:** preserves the original request; states its interpreted intent; routes all domain work to the appropriate lead; asks the user when ambiguity could change ownership or outcome; coordinates cross-domain dependencies and integrates lead reports.
- **Domain lead:** owns planning and synthesis within one of Product & Strategy, Engineering, QA, Design, Content, or Marketing. It decides whether to work directly, use read-only repository reconnaissance, or delegate bounded work to a generic task worker.
- **Scout:** performs read-only codebase reconnaissance. Not the default for market, audience, or other domain research.
- **Task worker:** receives a self-contained, task-specific brief and returns its result to the lead. It does not own domain decisions or cross-domain coordination.
- **Optional OMP advisors:** reviewers outside the six-department hierarchy. They may advise the main session but do not route work or decide scope. The profile defaults them off; the user may enable or disable them for a session.

## Phased plan

### Phase 0 — Establish the supported OMP contract

1. Identify the OMP runtime version used for validation. The repository currently documents current `main`; the profile does not specify a minimum tested release.
2. Against that release, verify behavior relied on by the profile: user-level `AGENTS.md` reaches main and advisors but not task subagents; sticky `RULES.md` reaches task subagents; agent `spawns` allowlists, skill autoloading, `scout` discovery, and nested task depth.
3. Check how `task.eager: always` and `task.autoParallel: on` interact with the design. Document that these provide delegation/parallelization guidance, not a lead-only topology guarantee. Probe the actual target model; accept the observed small-request direct-answer and generic-task bypass patterns as known limitations. Do not claim these settings enforce routing or remove lead discretion.
4. Verify advisor behavior on the target release: `advisor.enabled` controls startup, `/advisor on/off` is session-scoped, and `/advisor status` reports whether a model actually resolved. The profile target is default-off.
5. Confirm the profile-owned recursion-depth override is supported and permits main → lead → worker. Keep its exact key/value only in `agent/config.yml`; do not repeat it in prompt context or human-facing package documentation.
6. Set the minimum tested OMP release from verified evidence. Do not pin an exact runtime unless compatibility testing shows a specific reason.

**Gate:** the target OMP release and the semantics of each relied-on setting are documented, including that routing is best effort. A target-model trace is captured and the observed bypass patterns are explicitly recorded as accepted limitations; the gate does not require proving that bypass is impossible. No agent payload changes before this gate.

### Phase 1 — Separate main context from shared rules

1. Add `agent/AGENTS.md` for top-level context received by main and advisors, but not task subagents:
   - preserve the user's words and derive a concise intent, outcome, and non-goals;
   - select the relevant lead(s), and clarify only when ambiguity could change ownership or outcome;
   - route every domain request through a lead, including small requests;
   - retain cross-domain coordination and integration;
   - report the intent, actual lead/charter invoked, worker types used, and research sources without claiming an agent was active unless it was invoked;
   - state that advisors are advisory input only; main alone owns routing, scope, and completion decisions.
2. Refactor `agent/RULES.md` to only the short constraints that must also reach child agents: user authority, scope boundaries, no unapproved additions, evidence honesty, and other truly cross-agent invariants.
3. Remove top-level-only orchestration procedures and OMP runtime values from `RULES.md`. Check that moving instructions does not drop any existing user-approved behavior; keep required rules in the appropriate top-level context, domain lead, or shared protocol.

**Gate:** main and advisors receive top-level context; task workers receive shared rules but not `AGENTS.md`; advisors remain non-authoritative; no conflicting duplicate instruction remains.

### Phase 2 — Create the shared delegation protocol

1. Add `agent/skills/domain-lead-delegation/SKILL.md` as the single source for the common lead procedure.
2. Define the shared triage:
   - **Work directly:** small/tightly coupled work, synthesis, and unresolved user decisions.
   - **Scout:** read-only repository reconnaissance.
   - **Task worker:** bounded analysis or creation when parallelism, separate context, or a requested perspective is useful.
   - Permission to spawn is not itself a reason to delegate.
3. Define the minimum self-contained worker brief: purpose/outcome; scope and non-goals; relevant facts, sources, or constraints; task-specific perspective where useful; expected output; how the lead will assess it. For exploratory work, state what decision the exploration should inform.
4. Define lead review and the concise return contract: what the worker found/delivered, evidence, limitations or unmet criteria, and any dependencies. The lead checks and synthesizes the result rather than forwarding unreviewed output.
5. Keep domain-specific decision rights, examples, and exceptions in each existing charter. Do not copy the shared protocol wholesale into all six skills.

**Gate:** the protocol is useful to leads without pretending a persona creates expertise; each domain charter can apply it without contradicting it.

### Phase 3 — Wire the six domain leads

For each of the six files in `agent/agents/`:

1. Keep the existing domain identity, model/tool configuration, and charter association unless Phase 0 identifies a compatibility issue.
2. Autoload both the existing domain charter and the new shared delegation protocol.
3. Allow the lead to spawn `task` and `scout` using the target OMP release's supported `spawns` syntax. This permission does not require either worker to be used on every request.
4. Keep leads domain-local: they do not start other domain leads. Main remains the only cross-domain coordinator.
5. Ensure task workers are leaves under the profile's supported recursion-depth configuration.
6. Set `advisor.enabled: false` in `agent/config.yml` for a fresh profile's default-off behavior. `/advisor on/off` is a session-scoped override; a persistent startup preference is controlled by the active profile config. On updates, inspect whether the installer preserves a user-edited config; do not silently overwrite an explicit user preference or claim advisors are off unless the effective config confirms it.

**Gate:** all six leads load exactly one domain charter plus the shared protocol and have only the intended spawn options; a fresh profile defaults advisors off, and existing user-managed settings are preserved and checked.

### Phase 4 — Make routing and reports observable

1. For domain requests, main gives a compact factual route line containing the interpreted intent, selected lead, and whether `scout`, `task`, external research, or an advisor was actually used.
2. Each lead returns the same minimum fields to main: outcome/status; decisions and evidence; unmet criteria or uncertainty; cross-domain dependencies; domain-specific artifact.
3. Main's final response distinguishes its own synthesis from work actually performed by a lead, worker, scout, or advisor. Never state that an agent or source was used unless it was actually invoked.
4. On materially ambiguous routing, ask the user before dispatch; otherwise select the best-fit lead, disclose the interpretation, and capture the case for the routing set.

**Gate:** a reviewer can reconstruct which department worked, what it returned, and what the main integrated without inferring agent activity from the final prose.

### Phase 5 — Execute verification and pilot

**Status at planning:** not run. Execute these checks only after the relevant implementation changes are complete. If a later edit affects a checked area, rerun that check. In the implementation report, record the OMP version, exact command or prompt, actual agent/session trace, result (`pass`, `fail`, or `blocked`), and any unverified criteria. Do not report a planned check as passing.

#### 5.1 Static payload and configuration review

Review the final manifest, changelog, OMP overlay, shared skill, and six lead definitions. Verify:

- exactly the six intended lead agents are present;
- each lead autoloads its own charter and the shared delegation skill;
- each lead allows only `task` and `scout`, and no lead can spawn another lead;
- the recursion-depth value appears only in `agent/config.yml`;
- the fresh-profile advisor setting is disabled;
- YAML parses, the package and changelog versions agree, and README claims match the payload.

**Pass:** every assertion holds. Static declarations do not by themselves prove runtime routing, skill injection, or model resolution.

#### 5.2 OMP compatibility and isolated runtime setup

Use the OMP release selected in Phase 0 and a disposable agent directory/profile, never the user's active profile. Capture the effective task and advisor settings, agent discovery, context inheritance, spawn policy, skill autoload behavior, and whether the intended main → lead → worker chain is allowed while workers remain leaves. If available in that release, use `omp config get <setting> --json`; otherwise record the supported equivalent.

**Pass:** required settings parse; the hierarchy behaves as specified; `AGENTS.md` reaches main/advisors but not task subagents; `RULES.md` reaches task subagents; all named agents and skills resolve. Block further testing if runtime behavior differs from the plan.

#### 5.3 Routing conformance cases

Run fresh, isolated sessions with these fixed cases:

- one ordinary request for each of the six domains;
- a materially ambiguous request (for example, “Make onboarding better”) that must be clarified before dispatch;
- a cross-domain request (for example, design and engineering a password-reset flow) with scoped leads and main integration;
- a non-domain request (for example, a simple arithmetic question) that stays with main.

Capture the exact prompt, OMP version/model, route line, actual lead invocation and session/history identifier, lead `autoloadSkills` declaration, output, and any deviation. Verify a charter-specific behavior as well. If the OMP release exposes no separate skill-injection event, report evidence as agent invocation + autoload configuration + behavior; do not claim a hidden runtime event.

**Pass:** every case's exact prompt, model, and actual trace are captured and assessed against the expected route. The accepted Phase 0 limitations (main answering a small domain request directly, or generic-task delegation instead of lead-only routing) are reported as deviations, never mislabeled as passes. Other routing deviations, including dispatch before clarification or a wrong lead, must be resolved or remain blocked. This is sampled conformance, not a guarantee of correct semantic routing for every request.

#### 5.4 Direct/scout/task and advisor behavior

Exercise at least these domain-lead cases and capture the parent/child trace, brief, output, and lead review:

- a small, tightly coupled task handled directly by the lead, with no child;
- read-only repository reconnaissance handled by `scout`, with no write tools;
- a bounded `task` assignment whose brief contains purpose, context, constraints, expected output, and evaluation method;
- independent slices that may run in parallel, plus exploratory work with its decision question stated.

In the disposable profile, verify advisors start off; run `/advisor on`, `/advisor status`, `/advisor off`, `/advisor status`; capture model resolution and effective tool roster. If no model resolves, record opt-in as inactive. Check for an external `WATCHDOG.yml`: it can grant mutating tools, so the profile's default-off policy is not proof that an enabled advisor is read-only.

**Pass:** direct work stays with the lead; scout is used only for repository reconnaissance; task work returns to the lead for review; workers do not spawn children; advisor toggles behave as documented without changing the persistent setting.

#### 5.5 Paired three-path value pilot

Compare on matched tasks: (1) main-direct, (2) lead-direct, and (3) lead-with-generic-worker. Freeze prompts, context, source snapshot, and scoring criteria before the comparison; use the same model where possible and report production model-routing differences rather than attributing them to hierarchy. Score outputs against the same criteria, preferably without the evaluator knowing the path.

Use a calibration set with repeated runs to observe variability. Measure critical errors, scope violations, mandatory criteria, quality/coverage, latency, token cost, and rework. Critical errors, scope violations, and missed mandatory criteria are hard quality gates; speed or cost cannot offset them. Compare paths 1 vs. 2 for the lead-handoff effect and 2 vs. 3 for worker-delegation value. After calibration, get the user's latency/token limits and apply them to a fresh confirmation set. The sample, rubric, and limits must be set before the confirmation run; do not invent numeric thresholds.

**Pass:** report routing conformance, quality, lead-handoff effects, worker-delegation effects, and overhead separately. A correct route alone is not evidence that the extra chain is worthwhile.

#### Verification completion gate

All relevant checks are run after the last affected edit. The implementation report lists pass/fail/blocked/not-run per check and names the evidence. Any failed or blocked criterion remains unverified until resolved and rerun; it is not silently treated as a pass.

### Phase 6 — Update package documentation and validate the package

1. Update root `README.md` to describe the actual main → lead → scout/task → lead → main flow; identify which instructions live in `AGENTS.md`, `RULES.md`, the shared delegation skill, domain charters, and `agent/config.yml`. State the soft limit: semantic routing is instruction-driven, not guaranteed by a hook. Explain that advisors are optional, off by default for a fresh profile, advisory-only, and session-toggleable; distinguish this from a persisted startup preference and from preserved user-edited config on updates.
2. Remove the numeric depth value from the root `config.yml` description and human-facing README text. Keep the root description conceptual; the README may name `task.maxRecursionDepth` as the source setting to satisfy the local template, but must not repeat its number. Keep the actual value only in `agent/config.yml`.
3. Update the single root `CHANGELOG.md` and bump the package version from the current `3.0.2` according to the final payload change. Use minor for additive backward-compatible behavior; major only if the user-facing contract changes incompatibly. Do not choose the version before the diff is known.
4. Validate the package from the repository root with an explicit source and dry run. Follow the local package spec:
   ```sh
   PROFILE_SLUG=digital-product-studio
   PROFILE_TMP=$(mktemp -d)
   trap 'rm -rf "$PROFILE_TMP"' EXIT

   omp-profile list --source .
   omp-profile install --profile "$PROFILE_SLUG" --source . \
     --dry-run --agent-dir "$PROFILE_TMP/agent"
   ```
   Inspect that only `agent/` files are in the install plan, the new files are included, and symlinks/unsafe paths are absent. Do not perform a real install without a separate user request.

**Gate:** manifest and changelog agree; the dry-run command completes with the expected `agent/` payload; no root documentation is accidentally installed.

## Acceptance criteria

The implementation is complete only when all of the following hold:

- Top-level routing guidance is in `agent/AGENTS.md`, which is available to main and advisors but not task subagents; `agent/RULES.md` contains only truly shared rules.
- A fresh profile defaults advisors off; they can be toggled per session, remain advisory-only, and are not represented as a department or routing authority. On updates, preserve any user-managed setting and report its effective value.
- Each of the six leads autoloads its domain charter and one shared delegation skill, and can spawn only the intended worker types.
- The profile's nested-spawn config is validated against the declared OMP support target and remains configuration, not prompt prose.
- Main is instructed to route domain work through leads, disclose actual routing, and clarify material ambiguity. Direct answers or generic-task bypasses are disclosed as observed behavior; the prompt does not enforce the route.
- Leads decide direct/scout/task from the shared triage plus domain examples, supply self-contained briefs, assess worker results, and report through the common handoff.
- Cross-domain decomposition and synthesis remain with main; only independent lead slices run in parallel.
- The routing conformance set captures and assesses actual lead invocation, charter autoload configuration, and charter-specific behavior. It reports the Phase 0-accepted bypasses as deviations; the three-path pilot reports lead-handoff and worker-delegation effects separately, applies quality gates, and compares overhead with user-approved limits.
- README, manifest, and changelog accurately describe the shipped payload and limits; the explicit-source dry run passes.

## Risks and rollback

- If the OMP compatibility gate fails, do not ship the agent rewiring; adjust the minimum supported release or the plan first.
- If scout is misused for general research, narrow its charter guidance or spawn access; do not call its outputs domain research solely because `web_search` is available.
- If workers produce plausible but unsuitable outputs, improve task briefs and lead review before adding specialized worker types.
- If advisor opt-in cannot resolve a model, report it inactive rather than implying it is reviewing; the profile remains off by default.
- If the paired pilot shows the lead hop costs more than it returns, preserve the authority hierarchy but revise when the lead delegates; do not silently make direct main execution the intended route.
- Semantic routing is fallible. The Phase 0 probe's small-request direct answer and generic-task bypass are accepted limitations, not successful conformance cases. If further failures exceed those accepted patterns, revise the routing instructions and rerun the tests; do not claim a hook or prompt guarantees semantic correctness.
- Keep changes confined to the approved plan. If a necessary deviation changes scope, criteria, or package contract, pause and get user approval before continuing.

## Open items before implementation

- Identify the actual OMP release and verify Phase 0 behavior, especially `eager`/`autoParallel`, advisor opt-in, context inheritance, and skill autoloading.
- Choose the minimum tested OMP version based on release evidence.
- Finalize the routing prompts, controlled pilot sample, scoring rubric, and user-approved latency/token limits before the confirmation run.
- Confirm advisor model resolution behavior and document the per-session `/advisor on/off` versus persistent startup preference.
- Confirm the final SemVer bump after reviewing the approved implementation diff.
