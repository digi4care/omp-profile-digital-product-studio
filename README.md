# digital-product-studio

Six-domain digital product studio profile for OMP (v2.0.1, per `profile/config.yml`). The main session routes work across six domain leads — product-strategy, engineering, QA, design, content, marketing — each backed by a lazy charter skill, with subagent spawning bounded by `task.maxRecursionDepth: 2`.

## When to choose it

Choose `digital-product-studio` as the baseline six-domain studio: domain
routing with a scope guard and QA verification rules, without extra planning
gates. Choose `teddy` when you want premise challenge and conditional
architecture planning added, or `digital-product-studio-plus` for traceable
requirements-to-delivery planning with a read-only acceptance-scope advisor.
These are separate profile repositories; the sibling names are `teddy` and
`digital-product-studio-plus`.

## Package files

The repository root contains this human-facing README and the profile-specific design records in `docs/`. The installer source root is `profile/`; pass it as `--source ./profile`. It contains the package manifest, its single changelog, and the agent payload.

| File | Role |
|------|------|
| [`profile/config.yml`](profile/config.yml) | Profile metadata: name, version, description, install profile |
| [`profile/CHANGELOG.md`](profile/CHANGELOG.md) | Per-profile version history; one dated entry per `version` bump |
| [`profile/agent/config.yml`](profile/agent/config.yml) | Agent overlay: eager spawning, auto-parallelism, concurrency cap 4, recursion depth 2, model roles |
| [`profile/agent/RULES.md`](profile/agent/RULES.md) | Top-level orchestration policy: routing table, brief approval, final review, scope guard, subagent constraints, QA verification rules |
| [`profile/agent/agents/`](profile/agent/agents/) | Domain-lead agent definitions (one file per domain) |
| [`profile/agent/skills/`](profile/agent/skills/) | Domain charters, autoloaded per domain lead (one `SKILL.md` per domain) |
| [`docs/`](docs/README.md) | Profile-specific design documentation |

## How scope is governed

- The user's requested outcome is the fixed reference for planning, delegation, and final review; before work starts the intended outcome and explicit non-goals are stated — a brief scope note for direct bounded requests, not a full brief or extra approval step (`profile/agent/RULES.md`, `## Scope guard`).
- Every delegated brief carries the same outcome and non-goals and names the part of the outcome its slice serves; additions beyond approved scope are proposals that need explicit user approval.
- The approved briefing is the authoritative full inventory of acceptance criteria; QA reports every criterion and the main session's final review reconciles evidence against all of them.

## Installation

Requires the `omp-profile` CLI (see the installer repository README for install
instructions). Run these commands from the repository root; `profile/` is the
installer source root:

```sh
# Preview the planned changes first
omp-profile install --profile digital-product-studio \
  --source ./profile \
  --target-profile digital-product-studio --dry-run

# Install for real
omp-profile install --profile digital-product-studio \
  --source ./profile \
  --target-profile digital-product-studio
```

Only `profile/agent/` is installed. Keep profile-specific design records in
the repository-root `docs/`, outside the source payload.

## Limits

- Spawning is bounded to main → domain lead → leaf worker
  (`task.maxRecursionDepth: 2` in `profile/agent/config.yml`).
- Model routes in `profile/agent/config.yml` are machine-specific; adjust them when
  applying the overlay on another machine.
- Worktree isolation applies only when an assignment explicitly requests it
  (`profile/agent/config.yml`).
