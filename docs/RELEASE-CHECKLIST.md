# Release checklist

Run this checklist before publishing a new package version. The package
contract and validation commands are defined in
[PROFILE-PACKAGE-SPEC.md](PROFILE-PACKAGE-SPEC.md).

## Package

- [ ] `version` in the repository-root `config.yml` is bumped per Semantic
      Versioning for the change being released.
- [ ] `CHANGELOG.md` has a dated entry for the new version describing the
      actual changes.
- [ ] `config.yml` still parses and declares `name`, `version`,
      `description`, and `installable: true`.
- [ ] `omp-profile list --source .` shows the expected name, version, and
      description, and the install `--dry-run` plan matches the intended
      file set (including `agent/extensions/` when an extension is shipped).

## Focused checks

- [ ] For changes to the `/work` extension, `bun test tests/work-mode-guard.test.ts`
      passes (also run by the `work-mode-guard-test` CI job in
      `.github/workflows/profile-package.yml`).

## GitHub repository metadata

The repository description and topics are GitHub repository metadata, not
fields in `config.yml`; verify them separately on GitHub.

- [ ] The GitHub repository description matches the `description` in the
      repository-root `config.yml`.
- [ ] The GitHub topic `omp-profile` is present on the repository so the
      profile website can discover it; the additional topic `omp-profiles`
      may also be used. Topics live in repository settings — do not add them
      as tags in `config.yml`.
