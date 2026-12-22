<!-- br-agent-instructions-v1 -->

---

## Beads Workflow Integration

This project uses [beads_rust](https://github.com/Dicklesworthstone/beads_rust) (`br`) for issue tracking. Issues are stored in `.beads/` and tracked in git.

### Essential Commands

```bash
# View ready issues (open, unblocked, not deferred)
br ready

# List and search
br list --status=open # All open issues
br show <id>          # Full issue details with dependencies
br search "keyword"   # Full-text search

# Create and update
br create --title="..." --description="..." --type=task --priority=2
br update <id> --claim --actor "$ACTOR" --json  # Atomic claim for $ACTOR
br close <id> --reason="Completed" --actor "$ACTOR" --json  # Close an issue (requires --reason)
br close <id1> <id2> --reason="Completed" --actor "$ACTOR" --json  # Close multiple issues at once

# Sync with git
br sync --flush-only  # Export DB to JSONL
br sync --status      # Check sync status
```

`ACTOR` is the acting agent's name, passed explicitly on every mutation (shell convention: `ACTOR="${BR_ACTOR:-assistant}"`; `br` does not read `BR_ACTOR` itself). Use `br` 0.6.0 or newer when executing saved claim commands: a claim rechecks deferred status and future `defer_until` values at execution time, so a recommendation captured before a deferral cannot bypass it.

### Workflow Pattern

1. **Start**: Run `br ready` to find actionable work
2. **Claim**: Use `br update <id> --claim --actor "$ACTOR" --json` for an authorized atomic claim; it assigns the issue to `$ACTOR`
3. **Work**: Implement the task
4. **Complete**: Use `br close <id> --reason="..." --actor "$ACTOR" --json` for authorized closure. Do not close via `br update --status=closed` — that only changes the status field and does not perform a close (reason recording and close-time handling); `br close` is the only valid close.
5. **Sync**: Run `br sync --flush-only` to export the DB to JSONL

### Key Concepts

- **Dependencies**: Issues can block other issues. `br ready` shows only open, unblocked work.
- **Priority**: P0=critical, P1=high, P2=medium, P3=low, P4=backlog (use numbers 0-4, not words)
- **Types**: task, bug, feature, epic, chore, docs, question
- **Blocking**: `br dep add <issue> <depends-on>` to add dependencies

### Best Practices

- Check `br ready` at session start to find available work
- Create new issues with `br create` when you discover tasks
- Use descriptive titles and set appropriate priority/type
- Sync before ending a session

<!-- end-br-agent-instructions -->

---

## Repository Authorization Gates

Where the generated `br` managed instructions above conflict with this repository-specific policy, this policy controls.

- **Claim and close semantics** — these repository-specific semantics take precedence over conflicting generated advice: claim atomically with `br update <id> --claim --actor "$ACTOR" --json`, preserving actor attribution; close only with `br close <id> --reason="..." --actor "$ACTOR" --json`. `br update --status=closed` is not a valid close.
- **Tracker mutations** — `br create`, `br update` (including `--claim`), `br close`, and `br sync --flush-only` — require explicit task-scoped authorization. Claim and close only when authorized for the task; run `br sync --flush-only` only when an authorized Beads JSONL export is intended.
- **Git operations** — staging (`git add`), committing, pushing, and opening a PR — require explicit task-scoped authorization.
- Tracker commands do not grant permission to commit or push application code. Follow this repository's own git and tracker instructions before staging, committing, syncing, or pushing; if the repository says "commit only when asked," that rule overrides any generic workflow advice.
- Before ending a session, check `git status`.
