# digital-product-studio

Six-domain digital product studio profile for OMP (v3.0.0, per `config.yml`). The main session routes work across six domain leads — product-strategy, engineering, QA, design, content, marketing — each backed by a lazy charter skill, with subagent spawning bounded by `task.maxRecursionDepth: 2`.

## When to choose it

Choose `digital-product-studio` as the baseline six-domain studio: domain
routing with a scope guard and QA verification rules, without extra planning
gates. Choose `teddy` when you want premise challenge and conditional
architecture planning added, or `digital-product-studio-plus` for traceable
requirements-to-delivery planning with a read-only acceptance-scope advisor.
These are separate profile repositories; the sibling names are `teddy` and
`digital-product-studio-plus`.

## Package files

The repository root is the installer source root; pass it as `--source .` from a local checkout. It contains this human-facing README, the package manifest, its single changelog, the agent payload, and the profile-specific design records in `docs/`.

| File | Role |
|------|------|
| [`config.yml`](config.yml) | Profile metadata: name, version, description, install profile |
| [`CHANGELOG.md`](CHANGELOG.md) | Per-profile version history; one dated entry per `version` bump |
| [`agent/config.yml`](agent/config.yml) | Agent overlay: eager spawning, auto-parallelism, concurrency cap 4, recursion depth 2, model roles |
| [`agent/RULES.md`](agent/RULES.md) | Top-level orchestration policy: routing table, brief approval, final review, scope guard, subagent constraints, QA verification rules |
| [`agent/agents/`](agent/agents/) | Domain-lead agent definitions (one file per domain) |
| [`agent/skills/`](agent/skills/) | Domain charters, autoloaded per domain lead (one `SKILL.md` per domain) |
| [`docs/`](docs/README.md) | Profile-specific design documentation |

## How scope is governed

- The user's requested outcome is the fixed reference for planning, delegation, and final review; before work starts the intended outcome and explicit non-goals are stated — a brief scope note for direct bounded requests, not a full brief or extra approval step (`agent/RULES.md`, `## Scope guard`).
- Every delegated brief carries the same outcome and non-goals and names the part of the outcome its slice serves; additions beyond approved scope are proposals that need explicit user approval.
- The approved briefing is the authoritative full inventory of acceptance criteria; QA reports every criterion and the main session's final review reconciles evidence against all of them.

## Installation

Requires the `omp-profile` CLI (see the installer repository README for install
instructions). The repository root is the installer source root. Run these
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
the repository-root `docs/`, outside the source payload.

## Limits

- Spawning is bounded to main → domain lead → leaf worker
  (`task.maxRecursionDepth: 2` in `agent/config.yml`).
- Model routes in `agent/config.yml` are machine-specific; adjust them when
  applying the overlay on another machine.
- Worktree isolation applies only when an assignment explicitly requests it
  (`agent/config.yml`).
