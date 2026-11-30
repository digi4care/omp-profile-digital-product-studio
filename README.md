# Digital Product Studio Profile

`digital-product-studio` is an OMP profile that routes digital-product work
across six domain leads: Product & Strategy, Engineering, QA, Design, Content,
and Marketing. Each lead uses a charter skill, and subagent spawning is bounded
at recursion depth two.

## Intended use

This profile is for OMP users who need a single session to coordinate product
work across six domains — product strategy, engineering, QA, design, content,
and marketing. Use it to route tasks such as exploring a product idea,
implementing an approved brief, verifying acceptance criteria, writing
documentation or product copy, or conducting market research.

Installing it adds a top-level routing policy with a scope guard and QA
verification rules (`agent/RULES.md`), six domain-lead agent definitions
backed by charter skills (`agent/agents/`, `agent/skills/`), and an OMP
configuration overlay for eager, automatic parallel task spawning bounded at
recursion depth two (`agent/config.yml`).

## Roles

- **Human user:** owns product direction and approves execution briefs for new
  or ambiguous product work.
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

The main session routes work by domain. New or ambiguous product work goes to
Product & Strategy; approved implementation, QA, design, content, and marketing
work goes to their respective domain leads. Cross-domain decomposition and
integration remain with the main session. Independent work may be parallelized;
the overlay sets eager subagent spawning, automatic parallelism, a concurrency
limit of four, and recursion depth two (`agent/config.yml`).

Domain leads may spawn bounded workers only within their own domain and when
their agent definition permits it. Workers are leaves; the main session
integrates cross-domain results and performs the final review
(`agent/RULES.md`, `agent/agents/`).

Delegated briefs restate the requested outcome and non-goals and reference the
applicable acceptance criteria. The approved briefing is the authoritative
criterion inventory; QA reports every criterion, and the main session
reconciles the evidence and checks for unapproved scope (`agent/RULES.md`).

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

These boundaries are defined in `agent/RULES.md` and the domain agent
definitions in `agent/agents/`.

## Installation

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

## Versioning

This package follows [Semantic Versioning](https://semver.org). Every change
to its payload or metadata bumps `version` in [`config.yml`](config.yml) and
is recorded in the single [`CHANGELOG.md`](CHANGELOG.md) beside the manifest.
Package versions are independent of `omp-profile` CLI releases. Use
`omp-profile update --install-id <install-id> --version X.Y.Z` to assert
the exact version an update installs.

## Limits

- The profile leaves product direction and scope decisions to the user; agents
  do not approve those decisions on the user's behalf (`agent/RULES.md`).
- Subagent spawning is bounded to main → domain lead → leaf worker
  (`task.maxRecursionDepth: 2` in `agent/config.yml`).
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
| [`agent/RULES.md`](agent/RULES.md) | Routing, scope, approval, delegation, and QA verification rules |
| [`agent/config.yml`](agent/config.yml) | Installed OMP overlay: task settings and model roles |
| [`agent/agents/`](agent/agents/) | Six domain-lead definitions and their boundaries |
| [`agent/skills/`](agent/skills/) | Domain charter skills loaded by the agent definitions |
| [`docs/PROFILE-PACKAGE-SPEC.md`](docs/PROFILE-PACKAGE-SPEC.md) and [`docs/PROFILE-README-TEMPLATE.md`](docs/PROFILE-README-TEMPLATE.md) | Local copies of the installer contract and README template; the installer repository remains canonical. |

## Docs

`docs/` contains local copies of the [package specification](docs/PROFILE-PACKAGE-SPEC.md)
and [README template](docs/PROFILE-README-TEMPLATE.md) for maintainers. The
canonical versions live in the
[installer repository](https://github.com/digi4care/omp-profile-installer/tree/main/omp-profile-example/docs).
These files are source-side references; only `agent/` is installed.

