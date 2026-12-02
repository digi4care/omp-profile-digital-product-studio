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
