# Changelog

All notable changes to the `digital-product-studio` profile package are documented
here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this profile package
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).


## [4.0.0] - 2026-12-01

### Changed

- **Breaking:** work mode is now opt-in. Prompts without `/work` are no
  longer blocked by the work-mode hook: their `edit`/`write`/`bash` calls
  follow the normal OMP permission and approval flow. Previously, any user
  turn without `/work` was read-only and its writes and bash calls were
  blocked. `/work paths=<comma-separated cwd-relative exact file paths>
  <task>` now enables a scoped exact-file write policy for local
  `edit`/`write` calls in that one turn.
- Malformed `/work` invocations — an empty or malformed `paths=` list, or
  a missing task — are rejected instead of silently running as an unscoped
  prompt. A bare `/work <task>` (no `paths=` list) is not malformed: it
  remains a valid invocation that enables work mode without a file-write
  scope.
- A turn's scope is now bound when its prompt is admitted to run, not when
  it is submitted: a prompt queued behind a running turn can no longer
  replace or revoke that turn's scope, and each prompt receives its own
  policy when it begins.
- Scoped `edit`/`write` targets are validated by canonical path, including
  final and parent symlinks, against the canonical scope entries. Targets
  that resolve outside the workspace or the declared scope, or that cannot
  be resolved, are blocked; an accepted write lands at the same canonical
  path that passed the check.
- `/work` grant nonces are now one-use: a grant binds only the admitted
  prompt it was issued for. Admission retries of that same prompt before its
  first turn starts re-bind the same scope idempotently; after the turn has
  started, the nonce is spent — replaying it in a later prompt cannot
  re-authorize the old scope, and unknown, forged, or expired nonces fail
  closed.

### Unchanged

- Bash commands and GitHub/MCP actions remain not path-confined by the hook
  and stay governed by OMP approvals and the profile's external-action
  rules; the guard is not a sandbox.
- Delegated workers still inherit their authorized parent's scope and cannot
  broaden it.

## [3.1.1] - 2026-12-01

### Fixed

- Registered the `/work` command in the work-mode hook
  (`agent/extensions/work-mode-guard.ts`), so it is now discoverable in
  slash-command listing/autocomplete and dispatches a scoped one-turn task:
  the handler parses the declared scope, authorizes the current session, and
  sends only the task text on. The existing fail-closed behavior is
  unchanged — writes remain limited to the exact listed workspace-relative
  files, and malformed or empty invocations still block.

## [3.1.0] - 2026-12-01

### Added

- Added a profile-local work-mode hook (`agent/extensions/work-mode-guard.ts`),
  activated through `agent/config.yml` via the package-relative extension
  entry `./extensions/work-mode-guard.ts`, which the installer resolves for
  the selected named profile. The `/work paths=<comma-separated cwd-relative
  file paths> <task>` command declares a one-turn write scope: file writes
  outside the listed files are blocked, and delegated workers receive the
  same scope. Bash commands and GitHub/MCP actions are not path-confined by
  this hook; they remain governed by OMP approvals and the profile's existing
  external-action rules.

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
