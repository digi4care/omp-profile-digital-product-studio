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
(`agent/AGENTS.md`), shared cross-agent constraints (`agent/RULES.md`), six
domain-lead agent definitions backed by charter skills and one shared
delegation skill (`agent/agents/`, `agent/skills/`), and an OMP configuration
overlay for eager task-delegation and judge-assisted parallelization guidance
(not automatic routing), bounded delegation depth, and advisors off by default
(`agent/config.yml`).

## Roles

- **Human user:** owns product direction and approves execution briefs for new
  or ambiguous product work.
- **Main session:** preserves the user's intent, routes domain requests
  through the leads, coordinates cross-domain work, and integrates and
  reviews results.
- **Product & Strategy:** turns new product ideas, strategic questions, and
  materially unclear goals into decision briefs.
- **Engineering:** implements approved production-code work; does not own
  tests or product direction.
- **Quality / QA:** verifies assigned acceptance criteria and reports evidence,
  gaps, and residual uncertainty.
- **Design:** defines user flows, information architecture, interaction
  patterns, prototypes, and visual direction.
- **Content:** writes and edits documentation and product copy against the
  approved brief.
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
These are instructions, not observed guarantees; actual probes have bypassed
the lead and dispatched before clarification (see Soft limit and Limits).
Cross-domain decomposition and integration remain with the main session;
independent lead slices may run in parallel (`agent/AGENTS.md`,
`agent/config.yml`).

Leads are configured to spawn `task` and `scout` only within their own domain.
The shared rules instruct task workers to be leaves; the depth cap bounds the
intended main → lead → worker path. Since OMP does not enforce lead-only
routing, a direct generic-task bypass can alter that topology (see Soft limit).
Main integrates cross-domain results and performs the final review
(`agent/RULES.md`, `agent/agents/`).

Delegated briefs restate the requested outcome and non-goals and reference the
applicable acceptance criteria. The approved briefing is the authoritative
criterion inventory; QA reports every criterion, and the main session
reconciles the evidence and checks for unapproved scope (`agent/RULES.md`).

**Soft limit:** semantic routing is instruction-driven, not guaranteed by a
hook. Probes on OMP 19.4.1 showed model-dependent deviations: a local-model
probe answered a small domain request directly; an early Kimi probe routed a
small Engineering request through its lead but also used a generic `task`
worker for a cross-domain request. Later Global Kimi-low probes used direct
main or main → generic-worker routes without an evidenced Engineering-lead
invocation; worker activity and review were observed. These are sampled
deviations, not enforced behavior or a guarantee of the intended topology.
The profile reports actual routing honestly rather than claiming the route
was guaranteed.

## Advisors

OMP advisors are optional reviewers outside the six-department hierarchy.
They are advisory-only: they never route work or decide scope or completion.
A fresh install of this profile defaults advisors off
(`advisor.enabled: false` in `agent/config.yml`); the user can toggle them
per session with `/advisor on|off`, and `/advisor status` shows whether a
model actually resolved. A persistent startup preference lives in the active
profile's config — on updates, user-edited config is preserved, so do not
assume advisors are off after an update unless the effective config confirms
it.

## Approval boundaries

- Discovery and research for new or ambiguous product work may proceed without
  approval. Downstream/build work waits for the user's approval of the
  execution brief.
- Direct, bounded requests use a scope note and do not require an extra
  approval step.
- The user's requested outcome and approved scope constrain the work.
  Additions beyond that scope require explicit user approval.
- The user owns product direction and scope decisions; agents do not approve
  those decisions on the user's behalf.

These boundaries are defined in `agent/AGENTS.md`, `agent/RULES.md`, and the
domain agent definitions in `agent/agents/`.

## Installation

**Prerequisites:** the `omp-profile` CLI and OMP **19.4.1**, the minimum
tested runtime for this package. Other OMP versions have not been validated
by this work.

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

- Sampled conformance does not guarantee semantic routing. The material-
  ambiguity probe “Make onboarding better.” dispatched before clarification,
  and a separate six-run read-only pilot did not evidence an Engineering-lead
  invocation in its lead-intended paths; that case and full lead-chain
  conformance remain unresolved. The pilot used Global Kimi-low across paths,
  unlike the package's production model roles.
- The profile leaves product direction and scope decisions to the user; agents
  do not approve those decisions on the user's behalf (`agent/RULES.md`).
- Subagent spawning is bounded to main → domain lead → leaf worker by
  `task.maxRecursionDepth` in `agent/config.yml`.
- Model routes in `agent/config.yml` are machine-specific; adjust them when
  applying the overlay on another machine.
- Worktree isolation applies only when an assignment explicitly requests it
  (`agent/config.yml`).
- The profile does not replace the user's full OMP configuration; its
  `agent/config.yml` is an overlay.

## Source of truth

| File | Contents |
|---|---|
| [`config.yml`](config.yml) | Package manifest: name, version, description, `installable: true` |
| [`CHANGELOG.md`](CHANGELOG.md) | Package version history |
| [`agent/AGENTS.md`](agent/AGENTS.md) | Top-level main-session context: intent preservation, routing through leads, coordination, honest reporting |
| [`agent/RULES.md`](agent/RULES.md) | Shared cross-agent constraints: user authority, scope, delegation hierarchy, evidence honesty |
| [`agent/config.yml`](agent/config.yml) | Installed OMP overlay: task settings, fresh-install advisor default-off, and model roles; updates preserve user-managed config |
| [`agent/agents/`](agent/agents/) | Six domain-lead definitions and their boundaries |
| [`agent/skills/`](agent/skills/) | Domain charter skills plus the shared `domain-lead-delegation` protocol loaded by the agent definitions |
| [`docs/PROFILE-PACKAGE-SPEC.md`](docs/PROFILE-PACKAGE-SPEC.md) and [`docs/PROFILE-README-TEMPLATE.md`](docs/PROFILE-README-TEMPLATE.md) | Local copies of the installer contract and README template; the installer repository remains canonical. |

## Docs

`docs/` contains local copies of the [package specification](docs/PROFILE-PACKAGE-SPEC.md)
and [README template](docs/PROFILE-README-TEMPLATE.md) for maintainers. The
canonical versions live in the
[installer repository](https://github.com/digi4care/omp-profile-installer/tree/main/omp-profile-example/docs).
The executed orchestration verification results are recorded in
[domain-lead-orchestration-verification-results.md](docs/domain-lead-orchestration-verification-results.md).
These files are source-side references; only `agent/` is installed.

