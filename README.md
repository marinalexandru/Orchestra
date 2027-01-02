# Orchestra

Mobile-first SDLC orchestration for Google Antigravity, backed by GitHub Issues and PRs.

Each workflow step runs in a fresh session to keep context small. The plan lives in the GitHub Issue body, and implementation progress lives in a single pinned Issue comment.

## Workflow

1. **`/plan-with-tasks`** — Bootstraps `.orchestra/settings.md` if missing, scans the default branch and `docs/specs/`, runs a short Q&A, and creates a GitHub Issue with the approved plan and task list.
2. **`/implement-plan <#issue>`** — Creates a feature branch and draft PR, runs tasks sequentially via subagents (`generalist-implementer` → `code-reviewer` → conditional built-in `browser` verifier), commits per task, updates the pinned Issue comment, and marks the PR ready.
3. **`/sync-spec <#issue>`** — Compares the plan, implementation log, and PR diff against `docs/specs/`, proposes minimal updates (or notes none are needed), commits approved spec changes to the PR branch, and returns the PR link for manual merge.

## Install

### Mobile Remote Agents (Personal Skills)

Upload each folder under `skills/` (`plan-with-tasks`, `implement-plan`, `sync-spec`) once in the Antigravity Web/Desktop UI via **Plugins → Skills → `+` (Add Skill)**. Uploaded personal skills apply across all your remote repositories in Antigravity Mobile.

*(Alternatively, copy `skills/*` into `<target-repo>/.agents/skills/`.)*

### Desktop / CLI (Native Antigravity Plugin)

```bash
agy plugin validate .
agy plugin install .
```

## Configuration

Per-repository settings live in `.orchestra/settings.md` (created on first `/plan-with-tasks` run):

- Default branch
- Specs directory (default: `docs/specs`)
- Branch and commit conventions
- Model tiers (defaults: `flash` for implementer and browser verifier, `inherit` for reviewer)
- Optional browser verification target URL
- Max auto-fix retries (default: `2`)

## Repository Layout

- `skills/` — Skills (`plan-with-tasks`, `implement-plan`, `sync-spec`) and bundled `references/`
- `agents/` — Native custom subagent definitions for Desktop/CLI (`generalist-implementer`, `code-reviewer`)
- `rules/` — End-user plugin rules (`rules/AGENTS.md`)
- `plugin.json` — Antigravity plugin manifest
- `AGENTS.md` — Contributor rules for this repository

## License

[MIT](LICENSE)
