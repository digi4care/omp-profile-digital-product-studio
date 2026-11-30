# Changelog

All notable changes to the `digital-product-studio` profile package are documented
here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this profile package
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).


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
