# Changelog

All notable changes to the `digital-product-studio` profile package are documented
here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this profile package
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
