# Digital Product Studio Profile

`digital-product-studio` is an OMP profile that routes digital-product work
across six domain leads: Product & Strategy, Engineering, QA, Design, Content,
and Marketing. Each lead autoloads its own charter skill plus one shared
delegation protocol. The intended main → domain lead → leaf-worker path is
bounded by the profile's spawn-depth configuration; routing is best effort.

## Intended use

This profile is for OMP users who need a single session to coordinate product
work across six domains — product strategy, engineering, QA, design, content,
and marketing. Use it to route tasks such as exploring a product idea,
implementing an approved brief, verifying acceptance criteria, writing
documentation or product copy, or conducting market research.

Installing it adds a top-level routing context for the main session
(`agent/AGENTS.md`), shared cross-agent constraints (`agent/RULES.md`), a
main-session communication style (`agent/PERSONALITY.md`), six domain-lead
agent definitions backed by charter skills and one shared
delegation skill (`agent/agents/`, `agent/skills/`), an OMP configuration
overlay for eager task-delegation and parallel-delegation guidance (not
automatic routing), bounded delegation depth, and advisors off by default
(`agent/config.yml`), and an opt-in `/work` write-scope extension
(`agent/extensions/work-mode-guard.ts`).

## Roles

- **Human user:** owns product direction and approves execution briefs for new
  or ambiguous product work.
- **Main session:** preserves the user's intent, holds the calibrated
  understanding check with the user, routes domain requests through the
  leads, coordinates cross-domain work, and integrates and reviews results.
  For repository tasks, the responsible lead (or Main for an integrated
  cross-domain PR) completes the branch/PR workflow. Main obtains an independent
  subagent review, reports findings to the user, and resolves them before
  merging after QA and required checks pass; no separate confirmation is needed.
  Actual GitHub gates are never bypassed.
- **Product & Strategy:** turns new product ideas, strategic questions, and
  materially unclear goals into decision briefs.
- **Engineering:** implements approved production-code work; does not own
  tests or product direction. It owns VCS and issue-tracker hygiene on a task
  branch. The default task workflow authorizes its branch push, PR
  creation/update, and merge after QA, independent subagent PR review, and
  required checks pass; no separate permission or confirmation is needed. Main
  reports findings to the user and resolves them before merge. Agents never
  bypass GitHub rules or self-approve. Closing unrelated PRs, releasing,
  deploying, and messaging real users still require separate approval. Acting
  as advisory Git-Steward, Engineering answers at most one Main-routed consult
  per task about branch/worktree, dirty-work preservation, or patch integration
  (advisory only, no new agent or authorization; unresolved questions escalate to Main).
- **Quality / QA:** independently verifies assigned acceptance criteria and
  reports evidence, gaps, and residual uncertainty. It owns the hard
  end-to-end gate — the complete relevant flow across every impacted surface
  and layer — and work with missing, incomplete, failed, blocked, or flaky
  evidence is reported as not done, never as a pass. Engineering is instructed
  to submit every implementation for independent QA review before Main
  integration and final review; relevant changes after QA require
  re-verification. QA's review and handoff guidance is prompt-level, not
  runtime-enforced.
- **Design:** defines user flows, information architecture, interaction
  patterns, prototypes, and visual direction.
- **Content:** writes and edits policy text (`agent/`), `README.md`,
  `CHANGELOG.md`, documentation, and product copy against the approved brief,
  staging only named Content-owned paths.
- **Marketing:** handles market/customer research, positioning, channels,
  campaign goals, and measurement based on approved Product & Strategy
  direction.

## Routing and coordination

The main session preserves the user's request, states its interpreted intent,
and routes every domain request — including small ones — through the
appropriate domain lead: new or ambiguous product work to Product & Strategy,
and approved implementation, QA, design, content, and marketing work to their
respective leads. It is instructed to clarify before dispatch when ambiguity
could change ownership or outcome. The intended flow is main → domain lead →
`scout` or `task` worker → lead review → main integration: leads decide per the
shared delegation protocol whether to work directly, use read-only repository
reconnaissance, or delegate bounded slices, and report reviewed results back.
These are instructions, not runtime guarantees; the accepted deviations are
listed under Soft limit below.
Cross-domain decomposition and integration remain with the main session;
independent lead slices may run in parallel (`agent/AGENTS.md`,
`agent/config.yml`).

Leads are configured to spawn `task` and `scout` only within their own domain.
The shared rules instruct task workers to be leaves; the depth cap bounds the
intended main → lead → worker path. Since OMP does not enforce lead-only
routing, a direct small-request answer can bypass a lead (see Soft limit);
cross-domain first-hop dispatch must still name the relevant configured
domain leads.
Main integrates cross-domain results and performs the final review
(`agent/RULES.md`, `agent/agents/`).

Delegated briefs restate the requested outcome and non-goals and reference the
applicable acceptance criteria; each brief also states whether direct contact
with the user is in scope for that slice — by default workers report only to
their lead. A worker mirrors the brief back to its lead before starting and
escalates ambiguity or contradiction instead of resolving it by guessing; the
lead checks the mirror against the brief. The approved briefing is the
authoritative criterion inventory; QA reports every criterion, and the main
session reconciles the evidence and checks for unapproved scope
(`agent/RULES.md`, `agent/skills/domain-lead-delegation/`).

**Soft limit:** semantic routing is instruction-driven, not guaranteed by a
hook. The accepted, disclosed deviation is that the main session may answer
a small domain request directly instead of routing it. Direct generic-task
delegation from main is not an accepted cross-domain route: first-hop
dispatch must name the relevant configured domain leads (`agent/AGENTS.md`).
The profile reports actual routing honestly rather than claiming the route
was guaranteed.

## Advisors

OMP advisors are optional reviewers outside the six-department hierarchy.
They are advisory-only: they never route work or decide scope or completion
(`agent/AGENTS.md`). A fresh install of this profile defaults advisors off
(`advisor.enabled: false` in `agent/config.yml`); the user can toggle them
per session. A persistent startup preference lives in the active profile's
config — on updates, user-edited config is preserved, so do not assume
advisors are off after an update unless the effective config confirms it.

## Approval boundaries

- Discovery and research for new or ambiguous product work may proceed without
  approval. Downstream/build work waits for the user's approval of the
  execution brief.
- Direct, bounded requests use a scope note and do not require an extra
  approval step.
- The user's requested outcome and approved scope constrain the work.
  Additions beyond that scope require explicit user approval.
- The default repository-task workflow is a task branch, commits, push, PR,
  and merge to the intended base. The task request authorizes those
  task-scoped actions; no separate permission or merge confirmation is needed.
  Before merge, Main obtains an independent, read-only subagent review of the
  latest PR diff, reports findings to the user, and resolves material findings.
  Merge after QA and required GitHub checks pass with no unresolved review
  findings; no extra confirmation is needed. Never self-approve or bypass
  actual branch rules, required reviews, checks, or merge queues. If an enforced
  gate blocks merging, report the exact blocker and next action. The user may
  explicitly request local-only work or withhold a remote
  step. Closing unrelated PRs, releasing, deploying, and messaging real users
  still require separate approval.
- Nothing is done, working, or safe without executed, passing evidence in the
  required scope. Blocked, unrun, failed, flaky, or partial evidence is not a
  pass, and no agent may waive QA's end-to-end gate or describe missing
  evidence as a pass.
- The user owns product direction and scope decisions; agents do not approve
  those decisions on the user's behalf.

### Repository write gate

- Read-only repository inspection is allowed on any branch. Every AI
  repository write requires a task branch: default and protected branches are
  read-only for AI writes, with no path-disjoint write exception. Protected
  means the default branch, branches under user or remote protection rules,
  and branches the user designates; when protection status is unknown or
  unobservable, treat the branch as protected and confirm the task branch
  first — no agent-side check proves a branch is writable.
- Select a branch for the exact work item: use the task/story ID for a leaf
  item, or the epic ID only when directly implementing epic-scoped work. Keep
  independently deliverable items on separate branches; include the item ID in
  the branch name. Reuse only a correctly scoped branch. If its worktree is
  dirty, preserve it and continue from a verified clean commit in a separate
  task worktree only if no task output is omitted; otherwise pause.
- At task start, record the work-item ID, branch/worktree, status, diff, and
  untracked paths before any write. Compare later state to this baseline and
  classify extension-created/updated files generated for the task as task output.
- A short preflight runs before each repository write: branch/worktree,
  status/diff, named task-owned paths, and task-scoped authorization. Dirty
  and untracked user work stays untouched; selective staging, QA verification,
  and commit are separate steps.
- Task-worker briefs repeat the gate. Workers do not assume context-file
  inheritance and pause/escalate if required rules or branch/authorization
  context is missing.
- Parallel writers may work on the same task branch when writing only
  distinct task-owned paths, leaving default/protected refs and pre-existing
  user files untouched. A shared checkout has a single staging index, so
  writers sharing one checkout either work in separate worktrees or serialize
  all staging and committing through a single integrator. OMP patch integration
  targets only the task-branch parent; it is not a GitHub PR merge. Before PR
  review or merge, commit and push all task-owned changes, including generated
  outputs; require a clean task worktree and verify that the PR head is the
  reviewed branch tip. Inspect and classify dirty paths, preserve unrelated
  work, and use a clean task worktree rather than stash/reset/clean or omit task
  outputs. Recheck after review fixes and immediately before merge; never merge
  a dirty task branch. Never remove a temporary worktree while relevant output
  exists only locally; remove it only after confirming all task output is in the
  PR at the reviewed head. After merge, verify no task output remains dirty;
  before returning to default, confirm no task output was left there and
  preserve unrelated user work without cleaning it.
  The package version (`config.yml`) and matching `CHANGELOG.md` entry are
  included in the staged revision QA verifies; relevant changes after QA require
  re-verification.
- Status and recovery distinguish worktree, staging, commit, push, PR, and
  merge, with stop-and-preserve on uncertainty. AI review is not human GitHub
  review/approval.

These boundaries are defined in `agent/AGENTS.md`, `agent/RULES.md`, and the
domain agent definitions in `agent/agents/`. They are prompt-level
instructions; OMP does not enforce them technically, and patch-merge or guard
settings are not general sandbox guarantees.

## Scoped work mode (`/work`)

The profile ships a work-mode extension (`agent/extensions/work-mode-guard.ts`)
registered through a package-relative `extensions:` entry in
`agent/config.yml` (`- ./extensions/work-mode-guard.ts`), which the installer
resolves to the installed profile path. If an update preserves a user-edited
`agent/config.yml`, merge that `extensions:` entry to activate the extension.

Work mode is opt-in: a prompt without an exact leading `/work` token keeps
normal OMP behavior. Start a prompt with either form:

```text
/work paths=<comma-separated workspace-relative file paths> <task>
/work <task>
```

- With `paths=`, local `edit`/`write` calls in that one admitted turn are
  limited to exactly the listed files. Scope entries and targets are checked
  by canonical path (resolving final and parent symlinks); targets outside
  the workspace or declared scope, or dangling/unresolvable paths, are
  blocked.
- A bare `/work <task>` enables work mode with no file-write scope: `edit`
  and `write` calls are blocked for that turn, while `bash` stays subject to
  normal OMP approvals.
- Malformed invocations — an empty or malformed `paths=` list, or a missing
  task — are rejected at submission and never run as unscoped prompts.
- Scope binds when the prompt is admitted to run, not when it is submitted:
  a queued `/work` prompt cannot alter a running turn's scope. Delegated
  `task` workers inherit the same scope through process-issued one-use
  nonces and cannot broaden it; forged or spent nonces grant nothing, and
  a turn's scope does not persist into later ordinary turns.

The extension confines local file writes only. `bash`, `ast_edit`, GitHub/MCP
tools, and other external tools are not path-confined by it; they remain
governed by OMP approvals and the profile's external-action rules. Work mode
is a write-scope guard, not a sandbox, and it does not enforce branch policy
or remote operations.

## Installation

**Prerequisites:** the `omp-profile` CLI and a current OMP runtime.

Requires the [`omp-profile` CLI](https://github.com/digi4care/omp-profile-installer);
see the [installer repository](https://github.com/digi4care/omp-profile-installer)
README for installation instructions. Set `PROFILE_SLUG` to the name in
`config.yml`, `PROFILE_SOURCE` to the package source (`.` from this
repository root, or
`github:digi4care/omp-profile-digital-product-studio`), and `OMP_PROFILE`
to the target OMP profile.

```sh
PROFILE_SLUG=digital-product-studio
PROFILE_SOURCE=.
OMP_PROFILE=digital-product-studio

# Preview the planned changes first
omp-profile install --profile "$PROFILE_SLUG" \
  --source "$PROFILE_SOURCE" \
  --target-profile "$OMP_PROFILE" --dry-run

# Install for real
omp-profile install --profile "$PROFILE_SLUG" \
  --source "$PROFILE_SOURCE" \
  --target-profile "$OMP_PROFILE"
```

Only `agent/` is installed; the repository-root `README.md`, `config.yml`,
`CHANGELOG.md`, and `docs/` stay source-side. Model routes in `agent/config.yml`
may need adjustment for the local machine.

## Updating

After publishing a higher version to the recorded source, check whether the
source has changed, then update the existing installation. `status` reports
source freshness, not whether the package version is higher; verify the
version declared in the source `config.yml`.

```sh
omp-profile status --install-id <install-id>
omp-profile update --install-id <install-id> --version <new-version>
```

The update uses the source recorded for the existing installation by default.
`--version` asserts the exact package version to install. The installer refuses
older versions and updates the existing installation; it does not create a new
installation.

## For AI agents

Install the `omp-profile` CLI using the [installer instructions](https://github.com/digi4care/omp-profile-installer), then follow the Installation and Updating sections above. Use the source and target profile specified by the user. For updates, identify the correct existing install ID with `omp-profile profiles list`; ask the user if it’s unclear. Preview installs with `--dry-run`, and install or update only when requested.

## Maintenance

After an OMP release changes task delegation, context inheritance, spawn
allowlists, skill autoloading, or advisor behavior, or after editing the
routing/delegation payload, rerun the isolated routing set in
`docs/domain-lead-orchestration-implementation-plan.md` §5.3. Record the
exact prompt, OMP version/model, actual parent/child trace, and any deviation;
accepted bypasses remain deviations, not passes. A lead's charter-specific
behavior must be checked through actual agent invocation plus its declared
autoload configuration, not inferred from prose alone.

The executed 2026-12-02 verification run is recorded in
[domain-lead-orchestration-verification-results.md](docs/domain-lead-orchestration-verification-results.md).

## Versioning

This package follows [Semantic Versioning](https://semver.org). Every change
to its payload or metadata bumps `version` in [`config.yml`](config.yml) and
is recorded in the single [`CHANGELOG.md`](CHANGELOG.md) beside the manifest.
Package versions are independent of `omp-profile` CLI releases. Use
`omp-profile update --install-id <install-id> --version X.Y.Z` to assert
the exact version an update installs.

## Limits

- Semantic routing is instruction-driven best effort, not enforced by a
  hook: the main session may answer a small domain request directly, while
  cross-domain first-hop dispatch must name the relevant configured domain
  leads rather than generic leaf agents (`agent/AGENTS.md`).
- The profile leaves product direction and scope decisions to the user; agents
  do not approve those decisions on the user's behalf (`agent/RULES.md`).
- Subagent spawning is bounded to main → domain lead → leaf worker by
  `task.maxRecursionDepth` in `agent/config.yml`.
- Model routes in `agent/config.yml` are machine-specific; adjust them when
  applying the overlay on another machine.
- OMP task isolation (`task.isolation` in `agent/config.yml`) applies only
  when an assignment explicitly requests isolated work; the mandatory
  task-branch rule and the parallel-writer rule (distinct task-owned paths
  plus separate worktrees or serialized staging/commit by one integrator)
  are prompt-level workflow rules, not automatic worktree creation or index
  locking.
- The profile does not replace the user's full OMP configuration; its
  `agent/config.yml` is an overlay.
- The `/work` extension is an opt-in local file-write guard only; prompts
  without `/work` keep normal OMP behavior. It does not path-confine `bash`,
  GitHub/MCP, or other external tools, replace approvals, or enforce
  branch/remote policy (`agent/extensions/work-mode-guard.ts`).

## Source of truth

| File | Contents |
|---|---|
| [`config.yml`](config.yml) | Package manifest: name, version, description, `installable: true` |
| [`CHANGELOG.md`](CHANGELOG.md) | Package version history |
| [`agent/AGENTS.md`](agent/AGENTS.md) | Top-level main-session context: intent preservation, routing through leads, coordination, repository write preflight and advisory Git-Steward routing, honest reporting |
| [`agent/RULES.md`](agent/RULES.md) | Shared cross-agent constraints: user authority, scope, delegation hierarchy, repository write gate, evidence honesty, approval tiers, opt-in `/work` write scope, done-means-evidenced |
| [`agent/PERSONALITY.md`](agent/PERSONALITY.md) | Main-session communication style: concise, accessible voice and calibrated two-way understanding checks (style only; not worker-facing rules) |
| [`agent/config.yml`](agent/config.yml) | Installed OMP overlay: `extensions` registration of the `/work` write-scope guard, task settings, fresh-install advisor default-off, and model roles; updates preserve user-managed config |
| [`agent/extensions/work-mode-guard.ts`](agent/extensions/work-mode-guard.ts) | Opt-in `/work` per-turn `edit`/`write` path-scope guard for the admitted turn and delegated `task` children |
| [`agent/profile-config.schema.json`](agent/profile-config.schema.json) | Narrow JSON Schema editor aid for `extensions` in `agent/config.yml` (not a full OMP config schema) |
| [`agent/agents/`](agent/agents/) | Six domain-lead definitions and their boundaries |
| [`agent/skills/`](agent/skills/) | Domain charter skills plus the shared `domain-lead-delegation` protocol loaded by the agent definitions |
| [`docs/PROFILE-PACKAGE-SPEC.md`](docs/PROFILE-PACKAGE-SPEC.md) and [`docs/PROFILE-README-TEMPLATE.md`](docs/PROFILE-README-TEMPLATE.md) | Local copies of the installer contract and README template; the installer repository remains canonical. |

## Docs

`docs/` contains local copies of the [package specification](docs/PROFILE-PACKAGE-SPEC.md)
and [README template](docs/PROFILE-README-TEMPLATE.md) for maintainers, plus
the [release checklist](docs/RELEASE-CHECKLIST.md) for publishing a new
package version. The canonical versions live in the
[installer repository](https://github.com/digi4care/omp-profile-installer/tree/main/omp-profile-example/docs).
The executed orchestration verification results are recorded in
[domain-lead-orchestration-verification-results.md](docs/domain-lead-orchestration-verification-results.md).
These files are source-side references; only `agent/` is installed.

