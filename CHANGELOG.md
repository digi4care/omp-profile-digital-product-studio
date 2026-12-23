# Changelog

All notable changes to the `digital-product-studio` profile package are documented
here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this profile package
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.8.0] - 2026-12-23

### Changed

- Require a branch scoped to each task/story/epic work item and record a
  task-start baseline so generated outputs are not mistaken for pre-existing
  work. Before PR review and merge, require a clean, committed, pushed task
  worktree and an independent subagent review; verify the PR head, recheck after
  fixes, and do not remove a temporary worktree until its output is in the PR.
  Preserve unrelated user work rather than stashing or cleaning it.

## [3.7.0] - 2026-12-23

### Changed

- Make a task branch, commits, push, PR, and merge the default workflow for
  repository tasks. The task request authorizes the responsible lead or Main to
  complete that PR lifecycle without another permission request. Before merge,
  Main obtains an independent subagent review, reports findings, and resolves
  material findings. Merge after QA and required GitHub checks pass with no
  unresolved findings; never self-approve or bypass actual GitHub rules. Clarify
  the README template so merge approval
  reflects each profile's task-authorization policy.

## [3.6.0] - 2026-12-22

### Added

- Added an opt-in work-mode extension (`agent/extensions/work-mode-guard.ts`),
  registered through `extensions:` in `agent/config.yml`. Prompts without an
  exact leading `/work` token keep normal OMP behavior.
  `/work paths=<comma-separated workspace-relative file paths> <task>` scopes
  local `edit`/`write` calls for that admitted turn — and delegated `task`
  children — to exactly the listed files; bare `/work <task>` enables work
  mode with no file-write scope.
- Malformed `/work` directives (an empty or malformed `paths=` list, an
  out-of-workspace path, or a missing task) are rejected at submission instead
  of running unscoped. Scopes bind at prompt admission via one-use grant or
  child nonces, validate canonical paths (resolving final and parent
  symlinks) against the workspace and declared scope, and fail closed on
  out-of-scope, out-of-workspace, or unresolvable targets.
- Added focused Bun tests (`tests/work-mode-guard.test.ts`), a CI job in
  `.github/workflows/profile-package.yml`, a maintainer release checklist
  (`docs/RELEASE-CHECKLIST.md`), and opt-in `/work` documentation in
  `README.md` and `agent/RULES.md`.

Existing installations whose user-edited `agent/config.yml` is preserved on
update must merge the new `extensions:` entry to activate the extension. The
guard does not path-confine `bash`, GitHub/MCP, or other external tools and
does not replace OMP approvals or remote-action authorization rules.

## [3.5.0] - 2026-12-22

### Changed

- Every AI repository write now requires a task branch; default and protected
  branches are read-only for AI writes, with no path-disjoint write exception.
  Read-only inspection remains allowed on any branch. Protected branches are
  the default branch (e.g. `main`/`master`), branches under user or remote
  protection rules, and branches the user designates; when protection status
  is unknown or unobservable, agents treat the branch as protected and confirm
  the task branch first — no agent-side check proves a branch writable, and no
  Git-side enforcement is implied.
- Added a short, task-specific preflight before each repository write
  (branch/worktree, status/diff, named task-owned paths, and authorization),
  preserving dirty and untracked user work and keeping selective staging,
  QA verification, and commit separate.
- Task-worker briefs repeat the write gate; workers do not assume context-file
  inheritance and must pause and escalate when required rules, branch/worktree,
  or authorization context is missing or uncertain.
- Parallel writers on the same task branch write only distinct task-owned
  paths and leave default/protected refs and pre-existing user files
  untouched; because a shared checkout has a single staging index, writers
  sharing one checkout either use separate worktrees or serialize all staging
  and committing through a single integrator. Patch integration targets only
  the task-branch parent, and agents never execute merges.
- Engineering lead fills an advisory-only Git-Steward role: at most one consult
  routed through Main, creating no new agent or authorization; unresolved
  issues escalate to Main without blocking unrelated non-overlapping work.
- Engineering selects, reuses, or creates the task branch for an
  implementation slice under the repository's branching and naming
  conventions, reusing an assigned or existing task branch when one is
  designated.
- Clarified package-version ownership and handoff: Engineering owns the
  repository-root `config.yml` version metadata and hands the exact bumped
  version to Content, which authors the matching `CHANGELOG.md` entry.
- Clarified policy-text ownership: Content authors all policy, `README.md`,
  and `CHANGELOG.md` text; Engineering supplies technical facts and performs
  only the package-version metadata change, and QA owns independent
  verification.
- Clarified that AI review is not human GitHub review/approval; the package
  version (`config.yml`) and matching `CHANGELOG.md` entry are included in the
  staged revision QA verifies, and relevant changes after QA require
  re-verification. Status and recovery rules distinguish worktree, staging,
  commit, push, PR, and merge with stop/preserve instructions.
- Required main's first-hop dispatch for a cross-domain request to name the
  configured relevant domain leads rather than generic leaf agents; generic
  `task` workers may be dispatched only by a domain lead within its domain,
  and an unavailable required lead is escalated instead of substituted. The
  2026-12-21 verification run observed this named-lead handoff only under an
  explicitly instructed continuation; unprompted first-hop routing remains
  NOT VERIFIED (see
  `docs/domain-lead-orchestration-verification-results.md`).

All changes are prompt-level instructions; no hooks, runtime enforcement,
automatic worktrees, or automatic commits, pushes, or PRs were added.

## [3.4.0] - 2026-12-17

### Added

- Added event-driven, conditional repository/tracker preflight before
  consequential work: inspect branch/worktree state, preserve unrelated dirty
  and untracked files, and surface conflicts or missing authorization with a
  recommendation naming the next action, responsible owner, and exact user
  decision needed.
- Added optional repository/tracker context to worker briefs and lead
  handoffs — branch/worktree and preservation boundaries, issue and
  dependency context, exact task-scoped authorizations, and the next
  handoff/decision — omitted when no repository or tracker applies.
- Added a bounded Engineering VCS/tracker lifecycle with separate permissions
  for local commits, push, PRs, merge, and remote tracker writes: `br`
  performs tracker mutations while `bv` stays triage/planning-only, and
  approved local work ends with selective staging of named task-owned paths
  plus a report of exact staged paths, untouched unrelated user work, and
  the next decision (normally review/commit). Main preserves user work and
  never asks users to perform mechanical staging.
- Added QA checks for lifecycle criteria that inspect supplied read-only
  evidence only (scope preservation, staged vs. unrelated unstaged/untracked
  paths, claimed branch/change state, and authorization boundaries); QA never
  stages, commits, creates branches/PRs, or mutates trackers.
- Enabled advisors may flag missing preflight, handoffs, or unauthorized
  remote-visible actions as advisory input only; absence of a finding is not
  evidence of completeness.

All changes are prompt-level instructions; no hooks, runtime enforcement,
automatic worktrees, or automatic commits, pushes, or PRs were added.

## [3.3.2] - 2026-12-10

### Changed

- Engineering now hands every implementation to QA for independent review
  before Main integration and final approval.
- QA role guidance now emphasizes contract-derived test oracles, challenging
  assertions against plausible faults, faithful test doubles, test layers fit
  for each claim, concise findings, and one bounded review/correction cycle.

These are prompt-level instructions; prompts do not enforce routing, and no
runtime guarantee is claimed.

## [3.3.1] - 2026-12-09

### Changed

- `agent/agents/engineering.md` now requires assembling the complete source
  before replacing an existing file, prohibits empty or partial replacements,
  and requires stopping to ask Main when a complete replacement cannot be
  assembled confidently.

This is a prompt-level instruction change; no runtime behavior guarantee is
claimed.

## [3.3.0] - 2026-12-08

### Changed

- `agent/RULES.md` now asks agents to adapt their approach to the context at
  hand and avoid fixed paths or hardcoded procedures where the context differs.
- `agent/RULES.md` now limits its tooling restriction to Docker/Testcontainers:
  use them only if already present and working on the current OS, and never
  install or configure them for a task. Missing required tooling means blocked
  — NOT DONE.
- `agent/RULES.md` now states explicitly that its rules are intended to be
  shared across agents but their actual propagation into task-subagent prompts
  remains runtime-unverified.
- `agent/AGENTS.md` adds main-session gates to clarify material ambiguity before
  delegation, keep production-code edits with Engineering, require task-scoped
  authorization for remote-visible VCS/issue writes, and obtain separate
  explicit approval for consequential state changes after review.
- `agent/AGENTS.md` now requires clarification before any tool use or dispatch
  for materially ambiguous goals without success criteria; clear, bounded
  requests still proceed without extra confirmation.

All changes are prompt-level instructions; no hook, runtime config, schema, or
agent definition changed, so routing remains best effort as before.

## [3.2.0] - 2026-12-07

### Added

- Added `agent/PERSONALITY.md`, a main-session communication style: concise,
  respectful, accessible voice with practical explanations and calibrated
  two-way understanding checks. It is style only; binding norms stay in
  `agent/RULES.md` and the charters, and task subagents do not receive it.

### Changed

- `agent/RULES.md` now defines approval tiers: exactly named low-risk actions
  may be preauthorized with scope exactly named; high-stakes, hard-to-reverse,
  or externally affecting work is approved by the user beforehand; uncertainty
  pauses the work. Remote-visible VCS/issue actions require task-scoped
  explicit preauthorization naming each action ("normal VCS flow" is not
  preauthorization), and merging, closing, releasing, deploying, and messaging
  real users always need separate approval. Added the done-means-evidenced
  rule: blocked, unrun, failed, flaky, or partial evidence is not a pass and
  no agent may waive QA's gate.
- `agent/AGENTS.md` now holds the main session's calibrated understanding
  checks with the user and states that main never approves consequential state
  on the user's behalf.
- The shared `domain-lead-delegation` skill now requires each worker brief to
  declare whether direct user contact is in scope; workers mirror the brief
  back to their lead and escalate ambiguity, and the lead checks the mirror
  against the brief.
- The Engineering charter now requires inspecting architecture, conventions,
  and test paradigms before coding and proposing an impact map with reasoned
  exclusions for QA to confirm, and assigns Engineering the mechanics (not the
  consequential state) of VCS and issue-tracker hygiene.
- The QA charter now defines the hard full end-to-end gate — executed across
  every impacted surface and layer, including lifecycle, error, and regression
  paths — with recorded revision, environment, flows, and results; missing,
  incomplete, failed, blocked, or flaky evidence means NOT DONE, and docs/config
  applicability requires an Engineering proposal and QA confirmation rather
  than a silent "N/A".
- README: documented the new approval boundaries, Engineering's ownership of
  VCS/issue mechanics, QA's hard end-to-end gate, worker mirroring and
  escalation, and the new `agent/PERSONALITY.md`.

All changes are prompt-level instructions; no hook, runtime config, schema, or
agent definition changed, so routing remains best effort as before.

## [3.1.3] - 2026-12-03

### Added

- Added `agent/profile-config.schema.json` and wired `agent/config.yml` with
  the `yaml-language-server` schema modeline and an explicit `extensions: []`
  declaration per the package convention.

### Changed

- Corrected README claims to match the installed payload: removed the
  unsupported judge-assisted parallelization statement, recast empirical
  route-probe outcomes as the instruction-based accepted deviations disclosed
  in `agent/AGENTS.md`, and recast advisor claims to what `agent/AGENTS.md`
  and `agent/config.yml` support (advisory-only, off by default, toggleable
  per session), dropping unverifiable runtime command claims.

## [3.1.2] - 2026-12-02

### Added

- Added `docs/domain-lead-orchestration-verification-results.md`, a standalone
  evidence record for the routing probes, advisor checks, three-path pilot,
  limitations, and final package validation, linked from the README.

## [3.1.1] - 2026-12-02

### Changed

- Corrected the README's sampled routing and pilot evidence, documented the
  unresolved ambiguity and lead-invocation gaps, and stated OMP 19.4.1 as the
  minimum tested runtime with maintenance rerun triggers.

## [3.1.0] - 2026-12-02

### Added

- Added `agent/AGENTS.md` as the top-level main-session context: intent
  preservation, routing of every domain request through a domain lead,
  cross-domain coordination, honest routing reports, and advisory-only
  advisors.
- Added the shared `domain-lead-delegation` skill: one delegation protocol
  autoloaded by all six leads covering direct/scout/task triage,
  self-contained worker briefs, lead review, and the report-back contract.

### Changed

- Refactored `agent/RULES.md` to shared cross-agent constraints only;
  top-level orchestration procedures moved to `agent/AGENTS.md`.
- Each domain lead now autoloads its own charter plus the shared delegation
  skill and may spawn `task` and `scout` workers; leads remain domain-local.
  Task workers are instructed to be leaves within the intended depth-bounded
  chain; routing remains best effort.
- Documented that semantic routing is prompt-driven best effort, including
  the accepted bypass patterns observed on the target OMP release, and that
  advisors default off, are session-toggleable, and are advisory-only.
- Removed the numeric recursion-depth value from documentation and the
  manifest description; the value lives only in `agent/config.yml`.

## [3.0.2] - 2026-11-30

### Added

- Added a Docs section linking the local authoring references to the canonical
  installer documentation.

## [3.0.1] - 2026-11-30

### Added

- Added local copies of the installer package specification and README template
  under `docs/` for repository maintainers.

## [3.0.0] - 2026-11-30

### Changed

- **Breaking:** migrated the package to the v0.4 standalone source contract.
  The installer source root is now the repository root, with the manifest at
  `config.yml`, the changelog at `CHANGELOG.md`, and the agent payload in
  `agent/`; the previous `profile/` source directory is removed. The package
  overlay payload contents are unchanged.
- Installation from a local checkout now uses `--source .`; GitHub remote
  installs use the source `github:digi4care/omp-profile-digital-product-studio`.

## [2.0.1] - 2026-11-25

### Fixed

- Restored the discovery-approval boundary in the orchestration policy:
  discovery and research proceed without approval, while downstream/build
  work waits for approval of the execution brief.
- Limited brief approval to new or ambiguous product work; direct, bounded
  requests follow the scope-note process without an extra approval step.
- Required explicit user approval of the finalized execution brief before
  work is distributed (product-strategy charter).
- Moved ownership of all documentation, including technical documentation,
  from Engineering to Content.
- Narrowed Engineering's verification boundary: Engineering never writes or
  runs tests; builds and linters run only when the assignment explicitly
  assigns them.
- Defined the QA production-fault handoff: QA isolates the smallest failing
  reproduction and classifies a probable production fault, while Engineering
  owns root-cause diagnosis.
