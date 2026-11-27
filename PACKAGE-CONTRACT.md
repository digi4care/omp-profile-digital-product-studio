# Package contract

This repository keeps human-facing documentation (`README.md`) and profile-specific design records (`docs/`) at the repository root. The installer source root is `profile/`, containing `topology.yml`, one `CHANGELOG.md`, and `agent/`. Pass `--source ./profile` from the repository root when listing or installing with the `omp-profile` CLI; only `profile/agent/` is installed.

For package creation and change requirements, see the [canonical profile package specification](https://github.com/digi4care/omp-profile-installer/blob/main/specs/PROFILE-PACKAGE-SPEC.md).
