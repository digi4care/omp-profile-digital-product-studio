# Package contract

This repository keeps human-facing documentation (`README.md`) and profile-specific design records (`docs/`) at the repository root, alongside the installer source. The installer source root is the repository root itself, containing `config.yml`, one `CHANGELOG.md`, and `agent/`. Pass `--source .` from the repository root when listing or installing from a local checkout with the `omp-profile` CLI; for a GitHub remote source use `github:digi4care/omp-profile-digital-product-studio`. Only `agent/` is installed.

For package creation and change requirements, see the [canonical profile package specification](https://github.com/digi4care/omp-profile-installer/blob/main/omp-profile-example/docs/PROFILE-PACKAGE-SPEC.md).
