# Digital Product Studio Profile

`digital-product-studio` is a six-domain OMP profile for teams coordinating
product discovery, experience design, implementation, verification, content,
and marketing. It installs the orchestration rules, agent configuration,
domain-lead definitions, and charter skills described below.

## When to choose it

Choose `digital-product-studio` as the baseline six-domain studio: domain
routing with a scope guard and QA verification rules, without extra planning
gates. Choose `teddy` when you want premise challenge and conditional
architecture planning added, or `digital-product-studio-plus` for traceable
requirements-to-delivery planning with a read-only acceptance-scope advisor.
These are separate profile repositories; the sibling names are `teddy` and
`digital-product-studio-plus`.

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
for installation instructions. The repository root is the installer source root. Run these
commands from the repository root, passing `--source .` for a local checkout:

```sh
# Preview the planned changes first
omp-profile install --profile digital-product-studio \
  --source . \
  --target-profile digital-product-studio --dry-run

# Install for real
omp-profile install --profile digital-product-studio \
  --source . \
  --target-profile digital-product-studio
```

To install directly from the GitHub remote, pass
`github:digi4care/omp-profile-digital-product-studio` as the source:

```sh
omp-profile install --profile digital-product-studio \
  --source github:digi4care/omp-profile-digital-product-studio \
  --target-profile digital-product-studio
```

Only `agent/` is installed. Keep profile-specific design records in
the repository-root `docs/`, outside the source payload. Model routes in
`agent/config.yml` may need adjustment for the local machine.

## Versioning

This package follows [Semantic Versioning](https://semver.org). Every change
to its payload or metadata bumps `version` in [`config.yml`](config.yml) and
is recorded in the single [`CHANGELOG.md`](CHANGELOG.md) beside the manifest.
Package versions are independent of `omp-profile` CLI releases.

## Limits

- This is the baseline six-domain profile; it does not include the additional
  planning gates or acceptance-scope advisor offered by the sibling profiles.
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
| [`config.yml`](config.yml) | Package manifest: name, version, description, and installability |
| [`CHANGELOG.md`](CHANGELOG.md) | Package version history |
| [`agent/RULES.md`](agent/RULES.md) | Routing, scope, approval, delegation, and QA verification rules |
| [`agent/config.yml`](agent/config.yml) | Installed OMP overlay: task settings and model roles |
| [`agent/agents/`](agent/agents/) | Six domain-lead definitions and their boundaries |
| [`agent/skills/`](agent/skills/) | Domain charter skills loaded by the agent definitions |
| [`docs/`](docs/README.md) | Profile-specific design records; not part of the installed payload |

## Docs

Profile-specific design records belong in the repository-root [`docs/`](docs/README.md)
directory. They are tracked source documentation and are not installed.
