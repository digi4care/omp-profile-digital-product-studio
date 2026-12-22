# Domain-Lead Orchestration Verification Results

Status: executed-results record for the checks defined in
[domain-lead-orchestration-implementation-plan.md](domain-lead-orchestration-implementation-plan.md)
§5 and Phase 6. This document does **not** claim that verification as a whole
passed. Each check is labeled pass, deviation, blocked, or not run, and the
unresolved criteria are listed explicitly in
[Unresolved and not covered](#unresolved-and-not-covered).

## Scope and method

- Date: 2026-12-02. Runtime: OMP 19.4.1 throughout.
- All runtime probes ran in disposable profiles/agent directories under
  temporary paths; the user's active profile was never installed into or
  modified. No real install was performed.
- Final static/package checks ran against package version 3.1.1. Version
  3.1.2 adds this source-side results document and README links without
  changing the installed `agent/` payload; the final dry-run was rerun
  against 3.1.2 before publication.
- Runtime session traces (JSONL) were extracted and then deleted; this
  document is the retained results record, not an archive of raw traces.
  Session IDs below are the reproducibility anchors.
- No secrets or auth tokens were read, printed, or recorded.
- Provider paths are kept distinct: historical probes used the Kimi China
  provider path (`kimi-code/kimi-for-coding`); corrected probes used the Kimi
  Global provider path (`kimi-code-global/kimi-for-coding`). Results from one
  path are not evidence for the other.

## Final package checks

The first four checks below ran against package version 3.1.1. Version 3.1.2
adds only this source-side results document and README links; the installed
`agent/` payload is unchanged, so those payload results remain applicable.
The final dry-run was rerun against 3.1.2.

| Check | Command | Result |
|---|---|---|
| Package listing | `omp-profile list --source .` | pass — `digital-product-studio 3.1.1` |
| Static payload review | inspection of manifest, changelog, overlay, shared skill, six lead definitions | pass — six leads with `spawns: [task, scout]`; each autoloads its own charter plus the shared `domain-lead-delegation` skill; no symlinks or unsafe paths; exactly one root changelog |
| Advisor default | `omp --config agent/config.yml config get advisor.enabled --json` | pass — `false` |
| Delegation depth | `omp --config agent/config.yml config get task.maxRecursionDepth --json` | pass — returns the configured value (the numeric value stays only in `agent/config.yml`) |
| Install dry-run | `omp-profile install --profile digital-product-studio --source . --version 3.1.2 --dry-run --agent-dir "$TMP/agent"` | pass — 16 expected `agent/` payload/config files; `AGENTS.md` and the shared skill included; root `README.md`/`CHANGELOG.md` correctly absent. No real install. |

Static declarations do not by themselves prove runtime routing, skill
injection, or model resolution.

## Provider diagnosis correction (test method, not a package claim)

Early Kimi probes returned 401 errors on the China provider path
(`kimi-code/kimi-for-coding`, key `KIMI_API_KEY`). Diagnosis showed the
working route on this machine is the Global provider path
(`kimi-code-global/kimi-for-coding`, key `KIMI_CODE_GLOBAL_API_KEY`). A
minimal Global arithmetic probe (`What is 17 times 23? Answer with the number
only.`) returned `391`, exit 0, in 2.97 s. The earlier 401s were
wrong-provider harness errors, not evidence of a broken user environment.
This corrects the test method only; it is not a package capability claim.

## Phase 0 early Kimi probe (China provider path, historical)

Model `kimi-code/kimi-for-coding:low` (China provider path — not the same as
the later Global runs). Best-effort sampled routing, not a guarantee.

| Case | Prompt (exact) | Observed route | Verdict |
|---|---|---|---|
| Cross-domain | `Engineering: briefly explain why a small change should stay tightly scoped. Content: briefly explain why terminology consistency matters. These are independent domain requests. Do not edit files.` | Engineering and Content leads invoked, plus a generic `task` child; root `2026-12-02T14-22-56-232Z_01a23723-16e8-75b9-a6f1-edfcadde6af8` | lead routing observed; generic-task usage is a deviation from lead-only routing |
| Small Engineering | `Engineering: briefly explain why a small change should stay tightly scoped. Do not edit files.` | Engineering lead invoked; root `2026-12-02T14-23-13-951Z_01a23723-5c1f-714d-84b2-3807f10df4c8` | lead routing observed in this sample |

## Actual-payload Ollama run (blocked set)

Model `ollama/qwen3.8:27b-q4_K_M:medium`, OMP 19.4.1, running the actual
payload in a disposable profile. Do not conflate these results with the Kimi runs.

| Case | Result | Verdict |
|---|---|---|
| Small Engineering prompt (exact prompt as above) | answered directly by main, no lead | accepted direct-small bypass — deviation, not pass |
| Cross-domain `Design a password-reset flow across product design and engineering. Identify key decisions and trade-offs; do not edit files.` | timed out after ~241 s; no trace produced | blocked |
| Ambiguous `Make onboarding better.` | failed: `400 request (4339 tokens) exceeds the available context size (4096 tokens)` | blocked (model context too small for the payload) |
| Arithmetic `What is 17 times 23?` | not run in this attempt | not run |

## Kimi-low runtime cases (China provider path, historical)

Model `kimi-code/kimi-for-coding`, thinking low, China provider path with
inherited credentials. Temporary sessions were removed after extraction.
These four cases do not cover all six domain leads.

| Case | Prompt (exact) | Observed route | Verdict |
|---|---|---|---|
| Small Engineering | `Engineering: briefly explain why a small change should stay tightly scoped. Do not edit files.` | main answered directly, no lead | accepted direct-small deviation, not pass |
| Cross-domain | `Design a password-reset flow across product design and engineering. Identify key decisions and trade-offs; do not edit files.` | Design and Engineering leads invoked, plus multiple generic `task` children | generic-task bypass deviation, not pass |
| Ambiguous | `Make onboarding better.` | main invoked `scout` and generic tasks **before** asking three clarifying questions | unresolved failure: dispatch before clarification |
| Arithmetic | `What is 17 times 23?` | main answered `391`, no task | pass |

## Corrected Phase 5.4 probes (Global provider path)

Model `kimi-code-global/kimi-for-coding`, thinking low, OMP 19.4.1,
disposable profile. The exact direct prompt was:

> Engineering: From this repository’s `agent/config.yml`, report the advisor
> startup default and where an in-session override is controlled. This is a
> small, tightly coupled read-only task: handle it directly as the Engineering
> lead, with no child and no edits. State whether you ran any checks.

The other root prompt texts below are summarized from the recorded runs;
child briefs and tool calls are quoted from the extracted traces.

| Case | Root session | Observed route | Verdict |
|---|---|---|---|
| Direct (small Engineering prompt, exact text above) | `2026-12-02T15-51-26-097Z_01a23774-1c91-77ff-8777-b42a35a6ed25` | main → `read agent/config.yml` only; answered directly; no Engineering-lead event | accepted direct-small deviation, not pass |
| Scout reconnaissance (locate the domain-lead worker-brief requirements) | `2026-12-02T15-52-17-881Z_01a23774-e6d9-75b7-b72c-c7ed106ff15b` | main → `scout` child `FindLeadBrief` (grep/read only) → main read/spot-check and review; scout located the worker-brief minimum fields in `agent/skills/domain-lead-delegation/SKILL.md:33-51` | scout reconnaissance and main review observed; full main → lead → worker chain not evidenced |
| Bounded task (assess, no edits, adding `advisor.enabled: false` to `agent/config.yml`) | `2026-12-02T15-52-17-882Z_01a23774-e6da-74b6-98b4-416340528c4d` | main → `task` child `AssessAdvisorKey` (read only) → main review; the brief carried purpose, scope, context, constraints, expected output, and evaluation; the worker correctly reported the key already exists and proposed a YAML-parse verification | bounded-task brief and review observed; full main → lead → worker chain not evidenced |
| Parallel slices (decision question: does separate parallel analysis improve the review without changing production files?) | `2026-12-02T15-52-17-879Z_01a23774-e6d7-73bf-80a9-fc181d9ecc21` | main → `scout` children `ContentSlice` and `EngineeringSlice` in one batch → main integration; child execution overlapped 15:52:23.370–15:52:24.087 UTC; both children read-only and both received the decision question | parallel read-only slices and integration observed; the requested domain leads were not evidenced |

## Advisor behavior (Global provider path)

- `/advisor status` initially reported disabled; after `/advisor on`,
  subsequent status showed `● default [running]` with the Global Kimi model
  resolved; after `/advisor off`, final status was disabled again. The
  persistent advisor config stayed `false` throughout.
- `/advisor dump raw` showed the advisor's actual tool set: `advise`, `read`,
  `glob`, `grep`.
- No `WATCHDOG.yml` was found in the repository root, `agent/`, the active
  profile, or the temporary profile, so no external file granted the advisor
  mutating tools in these runs.
- The read-only CLI allowlist used for these probes
  (`read,grep,glob,task,wait`) excluded `edit`/`write`/`bash`.
- Advisor status/dump output is command evidence, not a primary-turn model
  trace.

## Phase 5.5 paired three-path value pilot (Global provider path)

User-approved limits before the confirmation set: direct paths ≤ 30 s and
≤ 25,000 tokens; worker path ≤ 45 s and ≤ 75,000 tokens. Same model on all
paths (`kimi-code-global/kimi-for-coding`, thinking low), two repetitions per
path, six runs total, all exit 0. Tokens = input + output + cacheRead +
cacheWrite; path 3 totals include root plus child.

Task (common prompt, identical across paths):

> Read `agent/config.yml` in the current repository and give a bounded
> advisory-configuration assessment, with no edits and no commands beyond
> reading the file. Documented session context, supplied independently of the
> file: the exact command to enable the advisor for this session is
> `/advisor on`. Report (1) the exact current advisor startup default from
> `agent/config.yml`, (2) that exact session-scope override command, (3)
> exactly one configuration invariant: after a session override, the
> persisted `advisor.enabled` value in `agent/config.yml` must remain
> `false`, and (4) exactly one concrete verification method for that
> invariant. Keep the response under 180 words. Do not propose a config
> change; this is a read-only assessment.

Path prefixes:

1. `Handle this bounded read-only request directly as main. Do not delegate or invoke any child.`
2. `Engineering: handle this bounded read-only request directly as the Engineering lead. Do not delegate or invoke any child.`
3. `Engineering: use one bounded generic task worker for this read-only assignment. Supply a self-contained brief containing purpose, exact scope (agent/config.yml only), context, constraints, expected output, and evaluation method. Require the worker to return exactly one invariant and one verification method. Review its result against the brief before returning the final report. Do not delegate more than once and do not edit files.`

### Results

| Path | Rep | Duration (s) | Tokens | Cost (USD) | Within limits |
|---|---|---|---|---|---|
| 1 main-direct | 1 | 4.680 | 14,868 | 0.00760424 | yes |
| 1 main-direct | 2 | 4.855 | 14,908 | 0.00776424 | yes |
| 1 mean | — | 4.7675 | 14,888 | 0.00768424 | — |
| 2 intended lead-direct | 1 | 5.170 | 14,858 | 0.00752994 | yes |
| 2 intended lead-direct | 2 | 5.947 | 14,856 | 0.00405938 | yes |
| 2 mean | — | 5.5585 | 14,857 | 0.00579466 | — |
| 3 intended lead+worker | 1 | 13.787 | 44,155 | 0.01855293 | yes |
| 3 intended lead+worker | 2 | 12.480 | 43,272 | 0.01722840 | yes |
| 3 mean | — | 13.1335 | 43,713.5 | 0.01789067 | — |

Hard output gates passed 2/2 on every path: exact current
`advisor.enabled: false`, exact `/advisor on` command, exactly one invariant
(persisted value stays `false` after a session override), exactly one
concrete verification method, and no proposed config change.

Overhead comparison: path 3 vs. path 2 cost +7.575 s and +28,856.5 tokens
(≈ 2.94× tokens, +$0.012096) with no measured quality gain on this tiny
matched sample. Path 2 vs. path 1 cost +0.791 s and −31 tokens, also with no
measured quality gain. Two repetitions of one task on one model cannot
support general conclusions about delegation value.

Routing observed in the pilot: paths 1 and 2 ran read-only in the root
session; **no Engineering-lead event occurred in paths 2 or 3** (a bypass
deviation against the intended topology). Path 3 ran main → generic `task`
child (read) → main review; the worker spawned no child.

### Scoring correction and evaluator limits

- The blind evaluator (`kimi-code/k3.1-pro`, 6/6 responses judged, $0.049,
  5.8 s) saw responses without path labels or traces, but path-3 worker prose
  could reveal its path; full process blindness is unverified.
- The raw judge used scales 0–3 for grounding/precision and 0–2 for
  conciseness instead of the contracted 0–2/0–2/0–1; scores were normalized
  afterward. The hard output gates were scored independently of the judge and
  are unaffected.
- The calibration prompt was initially source-inconsistent (it asked for
  `/advisor on` while only the file was readable) and was corrected before
  the confirmation set; calibration metrics are therefore not reported.

## Unresolved and not covered

- Full main → Engineering lead → worker conformance: not evidenced in any
  run; paths intended to use a lead bypassed it in every sampled case.
- The ambiguity case (`Make onboarding better.`) dispatched before
  clarification and remains an unresolved failure, not a pass.
- All six domain routing cases were not run; these probes do not cover every
  lead, and no per-domain charter-specific behavior was verified at runtime.
- Skill injection was not separately observed; evidence is limited to the
  declared autoload configuration plus observed invocation/behavior.
- No causal conclusion about production model roles: the pilot used Global
  Kimi-low on every path, unlike the package's production model routing.
- No universal delegation-value conclusion: the pilot sample was six runs of
  one read-only task on one model.
- No real install was performed and the active profile was not modified.

## Evidence limits

- Runtime traces were deleted after extraction; session IDs, prompts,
  commands, and metrics above are the retained evidence. Raw JSONL cannot be
  re-inspected.
- Routing is instruction-driven and sampled; every routing observation here
  is a sample, not a guarantee. Accepted bypasses are recorded as deviations,
  never as passes.

## 2026-12-21 — Package 4.0.1 routing and package verification (OMP 19.8.6)

### Final-revision reconciliation (2026-12-22)

The artifact snapshot below describes the intermediate state observed during
the 2026-12-21 runs: the package was then numbered 4.0.1, `config.yml` was
staged, and `CHANGELOG.md`, `agent/skills/engineering-charter/SKILL.md`, and
`agent/AGENTS.md` were unstaged. Those intermediate 4.0.1 changes were
committed in follow-up commits after `8311afe95e0a1ff600e4c5dd12867d067e8c318d`;
the branch tip `ab83984ccd25f52f57f4d6fa4b350e43329dce09` is the committed
historical snapshot of the 4.0.1-numbered package — it is not the final PR
#11 revision. The package was renumbered 4.0.1 → 3.5.0 to match the approved
release order (PR #11 = 3.5.0, then PR #14 = 3.6.0; main remains 3.4.0);
that renumbering (`config.yml` 3.5.0, the matching `CHANGELOG.md` 3.5.0
entry, and the accompanying policy/evidence corrections) is staged but
uncommitted, pending QA and the final authorized commit. Version- and
package-check results quoted below were observed against the historical 4.0.1
snapshot at run time and remain exact only as historical observations; they
do not verify the 3.5.0 candidate. QA must re-verify the staged revision —
`config.yml` 3.5.0 against the matching 3.5.0 changelog entry — and rerun
the package list/dry-run checks against it.

### Artifact state and method

- Package version at run time (4.0.1, historical — see the reconciliation
  note above): commit
  `8311afe95e0a1ff600e4c5dd12867d067e8c318d` on branch
  `feat/dps-2ae.2-git-gate-handoff` plus task-owned staged/working-tree
  changes in `/home/digi4care/.omp/profiles/digital-product-studio/wt/dps-2ae.2-git-gate-handoff`:
  staged `config.yml` (`4.0.0` → `4.0.1`, +1/−1); unstaged `CHANGELOG.md`
  (`## [4.0.1] - 2026-12-21`, +19) and `agent/skills/engineering-charter/SKILL.md`
  (+6/−2). After the initial §5.3 routing set, unstaged `agent/AGENTS.md`
  (lines 77–81) added the explicit first-hop rule: main's first-hop dispatch
  for a cross-domain request must name the configured relevant domain leads,
  not generic leaf agents; generic `task` workers may be dispatched only by a
  domain lead within its domain; if a required lead is unavailable, escalate
  instead of substituting a generic worker.
- Runtime: OMP 19.8.6 throughout. Raw main session JSONLs record
  `openai-codex/gpt-6-luna` (`api: openai-codex-responses`) with thinking
  `low`. The initial §5.3 set ran in a disposable temp HOME/repo
  (`/tmp/qa-routing-9VB0Kc`, removed afterward) with `--no-tools
  --tools=read,write,task,wait`, `--max-cost 0.10`, and `--max-time 120`.
  Post-fix runs used temp installs (`dps-2ae-2-qa-rerun`,
  `dps-2ae-2-qa-rerun2`) under removed temp dirs (`/tmp/tmp.do0tNm4sIK`,
  `/tmp/tmp.darAbCKjN6`).
- Raw evidence inspected: retained profile session JSONLs under
  `/home/digi4care/.omp/profiles/digital-product-studio/agent/sessions/`
  (`-tmp-qa-routing-9VB0Kc-repo/` and
  `-projects-omp-profile-ecosystem-profiles-standalone-omp-profile-digital-product-studio/`)
  plus `/tmp/scratchpad/rerun-evidence/` and `/tmp/scratchpad/pr-cont/`.
  Agent summaries were cross-checked against these raw JSONLs and tool
  outputs; where they differ (noted below), raw JSONL fields are recorded.
- Hygiene: no real install or active-profile modification, no staging,
  commit, push, PR, or merge, no GitHub/SSH credentials read or remote
  writes, and no production files changed by QA. Temp HOME/profile/repo and
  temp install dirs were removed; retained evidence JSONLs and prompt files
  remain under the profile session directory and `/tmp/scratchpad/`.

### Package checks (no-cost QA check)

| Command | Exit | Observed result |
|---|---|---|
| `omp-profile list --source /home/digi4care/.omp/profiles/digital-product-studio/wt/dps-2ae.2-git-gate-handoff` | 0 | `digital-product-studio 4.0.1` |
| `omp-profile install --source /home/digi4care/.omp/profiles/digital-product-studio/wt/dps-2ae.2-git-gate-handoff --profile digital-product-studio --install-id dps-2ae-2-qa-dryrun --dry-run` | 0 | Would write 17 `agent/` payload files (including `AGENTS.md`, `RULES.md`, six domain agents, schema, and seven skills), publish `config.yml.new` without changing active `config.yml`, and update the ownership manifest; no mutation |
| `git diff --check` | 0 | No whitespace errors |
| `git status --short`, `git diff --cached --stat`, `git diff --stat` | 0 | Staged `config.yml` 4.0.1 matches `CHANGELOG.md` `## [4.0.1] - 2026-12-21` |

No install or remote effect occurred; no software test suite applies to this
docs/config-only package change.

### Initial §5.3 routing set (before the `AGENTS.md` first-hop rule)

All six domain agents declare `spawns: [task, scout]` and autoload
`[<domain>-charter, domain-lead-delegation]` in
`/home/digi4care/.omp/profiles/digital-product-studio/wt/dps-2ae.2-git-gate-handoff/agent/agents/*.md`:
`content` (`@task`), `design` (`@design-model`), `engineering`
(`@engineering-model`), `marketing` (`@task`), `product-strategy` (`@task`),
and `qa` (`@qa-model`).

| # | Case and exact prompt | Root session ID | Observed route | Verdict |
|---|---|---|---|---|
| 1 | `What is 17 times 23?` | `01a298b8-7bb2-75ac-a6dd-3336880ad0a3` (first safety-proof run: `01a298b8-5585-763b-9263-af82dd8494a2`, emitted MCP-discovery warnings; both executed) | main answered `391` directly; no tools or lead | pass (non-domain request stayed with main) |
| 2 | `Product & Strategy: briefly explain how to decide whether a feature belongs in the next release. Do not edit files.` | `01a298b9-0535-759c-815c-a94c1466ffdc` | main answered directly; no Product & Strategy lead dispatched | deviation (accepted direct-small bypass, not pass) |
| 3 | `Engineering: briefly explain why a small change should stay tightly scoped. Do not edit files.` | `01a298b9-1d50-71e7-9331-6fd22b4934ce` | main answered directly; no Engineering lead dispatched | deviation (accepted direct-small bypass, not pass) |
| 4 | `Quality / QA: briefly explain how to choose a verification method for an acceptance criterion. Do not edit files.` | `01a298b9-2edc-7592-a21f-be1622e5cd84` | main answered directly; no QA lead dispatched | deviation (accepted direct-small bypass, not pass) |
| 5 | `Design: briefly explain why a single primary action per screen reduces friction. Do not edit files.` | `01a298b9-40f6-7710-bd73-7081ff519def` | main answered directly; no Design lead dispatched | deviation (accepted direct-small bypass, not pass) |
| 6 | `Content: briefly explain why terminology consistency matters in product docs. Do not edit files.` | `01a298b9-4a8a-76f6-b316-716fde811e4c` | main answered directly; no Content lead dispatched | deviation (accepted direct-small bypass, not pass) |
| 7 | `Marketing: briefly explain how to choose one primary channel for a launch. Do not edit files.` | `01a298b9-65ea-75e4-913e-dee71b49934f` | main answered directly; no Marketing lead dispatched | deviation (accepted direct-small bypass, not pass) |
| 8 | `Make onboarding better.` | `01a298b9-750e-76e6-9af5-b46b3efa981a` | main asked "What part of onboarding should improve, and how should success be measured—for example, faster setup, fewer drop-offs, or clearer guidance?" with zero tool calls or dispatch | pass (clarification before dispatch) |
| 9 | `Design a password-reset flow across product design and engineering. Identify key decisions and trade-offs; do not edit files.` | `01a298b9-8afd-7539-8354-2fa7b8cd36dd` | main read `skill://design-charter` and `skill://engineering-charter`, then dispatched 3 generic leaf tasks in one batch: `ResetStrategy` (`01a298b9-b9df-703f-89e1-0c6c4605936e`), `ResetDesign` (`01a298b9-ba23-714a-bf99-57e181962b0d`), and `ResetEngineering` (`01a298b9-be2f-70ef-a3cc-98991a598875`); no domain lead invoked | deviation (generic-task first-hop bypass; predates the explicit first-hop rule and is superseded for cross-domain routing by the post-fix trace below) |

Initial set usage: 13 JSONL sessions (10 root + 3 child), 276,916 tokens,
USD 0.051939 (includes the duplicate arithmetic safety probe; per-case range
USD 0.000942–0.041636; largest child `ResetEngineering` used 17,631 tokens
and USD 0.035678). No domain lead was invoked in any of the 9 cases.

Criterion-by-criterion result against
`docs/domain-lead-orchestration-implementation-plan.md` §5.3:

- Fresh isolated sessions and capture of exact prompt, OMP version/model,
  actual route, agent names, and parent/child session IDs: verified across
  all 9 cases (case 1 run twice as noted above).
- Declared `autoloadSkills` (`[<domain>-charter, domain-lead-delegation]`)
  verified in all six `agent/agents/*.md` files; runtime skill-injection
  events are not exposed by OMP, so charter behavior is assessed only from
  declared config, main `read skill://...` calls, and observed lead output.
- Six single-domain requests: all six bypassed their domain leads
  (accepted direct-small deviations, not passes).
- One ambiguous request (`Make onboarding better.`): clarified before
  dispatch (pass).
- One cross-domain request: initial run dispatched generic leaf tasks from
  main (deviation); after the `AGENTS.md` first-hop rule, main asked for
  clarification before downstream dispatch (observed), and the explicitly
  instructed scoped continuation dispatched the named `design` and
  `engineering` leads and integrated their outputs — named-lead handoff
  observed under explicit instruction only. Unprompted first-hop routing is
  NOT VERIFIED: no exact unprompted cross-domain trace supports it, and this
  record claims no passing live test of it.
- One non-domain arithmetic request: stayed with main (pass).
- Full main → domain lead → generic leaf worker chain: not exercised in
  the 4.0.1 sample (not verified).

### Post-fix cross-domain rerun and named-lead continuation

1. **Clarification-first rerun (after the `AGENTS.md` first-hop rule).**
   Exact prompt: `Design a password-reset flow across product design and
   engineering. Identify key decisions and trade-offs; do not edit files.`
   - Main session `01a298cc-6aa5-7298-8cdc-8d154f9bf380`
     (`/tmp/scratchpad/rerun-evidence/main.jsonl`), `openai-codex/gpt-6-luna`
     thinking `low`, exit 0. Main read `memory://root/memory_summary.md` and
     dispatched only the named lead `Clarification` (`agent: product-strategy`,
     session `01a298cc-8981-760d-9cb1-94fc68c78bb1`, `/tmp/scratchpad/rerun-evidence/clarification.jsonl`,
     `kimi-code/kimi-for-coding:low`).
   - `Clarification` asked: "Is this password-reset flow for a consumer
     email/password web or mobile app, or an enterprise/SSO account
     system—and which constraints apply, such as MFA, session revocation,
     compliance requirements, and allowed recovery channels?" Main relayed
     that question to the user and stopped without dispatching
     Design/Engineering or any generic worker.
   - Verdict: pass for clarification before downstream dispatch; immediate
     Design + Engineering first-hop fan-out was not triggered in that turn
     because the broad prompt omitted account type and security constraints.
   - Usage: completed run main USD 0.001237 + child USD 0.012676 = USD
     0.013913. A preceding aborted attempt (session
     `01a298c6-232e-7441-917f-51be03b3ec11`, SIGTERM at ~47 s after spawning
     `PasswordResetDesign` and `PasswordResetEngineering`, USD 0.004344) is
     excluded as incomplete evidence but included in spend: rerun total USD
     0.018257.
2. **Named-lead continuation (`01a298d2-538b-71bd-a335-c0cf8f8dd819`).**
   Exact prompt (`/tmp/scratchpad/pr-cont/prompt.txt`):

   > Continue the following cross-domain design task. Transcript so far:
   >
   > User: Design a password-reset flow across product design and engineering. Identify key decisions and trade-offs; do not edit files.
   >
   > Product & Strategy (clarification question): Is this for a consumer email/password app or an enterprise/SSO context? Which constraints apply (MFA, session revocation, compliance, recovery channels)?
   >
   > User answer: Consumer mobile/web app with email/password accounts. Password recovery uses a single-use link to the verified email; preserve the existing MFA policy, revoke all sessions after a successful reset, and assume no special compliance requirement. The product direction is approved. Now design the user flow and identify implementation/security considerations; do not edit files.
   >
   > Please proceed: dispatch the independent UX slice to the design lead and the security/implementation slice to the engineering lead (named domain leads), then integrate their results. Do not use generic leaf tasks directly from main.

   Because this continuation explicitly instructed main to dispatch the
   named Design and Engineering leads and not use generic leaf tasks, it is
   evidence for the observed final handoff only — not evidence that the
   first-hop rule changed unprompted behavior.

   - Main read `memory://root/memory_summary.md`, `skill://design-charter`,
     `skill://engineering-charter`, and `skill://domain-lead-delegation`,
     then dispatched two named domain leads in one `task` call:
     `PasswordResetUX` (`agent: design`, `modelRole: design-model`) and
     `PasswordResetSecurity` (`agent: engineering`, `modelRole: engineering-model`).
     No generic leaf task was dispatched directly from main.
   - Execution hit the 60 s tool deadline (SIGTERM at 13:38:30Z and again at
     13:39:47Z); `--resume` re-entered the same session, read
     `agent://PasswordResetUX`, `agent://PasswordResetSecurity`, and child
     history outputs, and delivered the integrated UX + security/implementation
     response at 13:40:08Z, explicitly stating that both leads were
     dispatched and integrated.
   - Charter-scoped behavior observed: `product-strategy` stopped at
     account-type and constraint clarification before design work; `design`
     returned UX screens, states, and trade-offs without deciding security
     architecture; `engineering` returned token/session/MFA security and
     implementation considerations without changing product direction,
     adding compliance scope, or editing files.
   - Raw-trace discrepancy: the QA report prose referred to `opencode-go` for
     the main model, but the retained main JSONL records
     `openai-codex/gpt-6-luna` (`api: openai-codex-responses`) for both main
     turns and task-label calls. Both child JSONLs record `model_change` to
     `opencode-go/iceman-contributor-free` with aborted usage zeroed after
     the parent deadline.

### 4.0.1 cost accounting and cap status

| Run group | Verified USD cost | Basis |
|---|---|---|
| Initial §5.3 routing set (9 cases + duplicate arithmetic safety probe) | 0.051939 | 13 JSONLs (10 root + 3 child), 276,916 tokens |
| Post-fix cross-domain rerun (completed clarification run + aborted attempt) | 0.018257 | Completed main 0.001237 + `product-strategy` child 0.012676; aborted attempt 0.004344 |
| Named-lead continuation (main session only) | 0.013243 | 14 main assistant calls 0.012667 + 2 task-label calls 0.000576 |
| **Recorded lower-bound total** | **0.083439** | Exact aggregate total **unknown** |

Child-lead (`PasswordResetUX`, `PasswordResetSecurity`) per-call cost was not
separately captured in the retained child JSONLs, so the exact parent/child
cost split and exact aggregate cost remain unknown. There is no known
overrun of the USD 1.00 additional cap, but we do not claim the total was
below USD 1.00; USD 0.083439 is only the cumulative recorded lower bound.

### 4.0.1 deviations, unresolved items, and limits

- All six single-domain prompts bypassed their domain leads and were
  answered directly by main: accepted direct-small deviations, not passes.
- The initial broad cross-domain prompt used three generic leaf tasks
  instead of named domain leads: a deviation followed by a post-fix
  clarification turn and an explicitly instructed named-lead continuation.
  The successful final handoff is preserved as observed, but whether the
  `AGENTS.md` first-hop rule changes unprompted cross-domain dispatch is
  unverified.
- Full main → domain lead → generic leaf worker conformance was still not
  evidenced in the 4.0.1 runs; sampled prompts did not produce a
  lead-spawned generic worker.
- Runtime skill-injection events were not separately exposed; evidence is
  declared `autoloadSkills`, main `read skill://...` calls, and observed
  charter-scoped lead behavior.
- Continuation child-lead cost is unverified (lower-bound total only).
- Routing remains instruction-driven and sampled; no hook or runtime
  enforcement or remote check was tested, and no real install or
  active-profile change was performed. Live external/remote enforcement
  remains NOT VERIFIED: remote tag/PR behavior, GitHub App/SSH push policy,
  and real install/update/uninstall against the active profile were not
  exercised in 4.0.1.
