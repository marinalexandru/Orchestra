# AGENTS.md

Contributor rules for developing **Orchestra**.

> Note: This root `AGENTS.md` is for contributors working on this repository. End-user plugin rules loaded when Orchestra is installed live in `rules/AGENTS.md`.

## Branching

- Never commit directly to `main` after the initial bootstrap commit.
- Create one branch per issue from `main`:
  - Pattern: `<type>/issue-<N>-<slug>`
  - Types: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`
  - Example: `feat/issue-4-plan-with-tasks`

## Commits

- Use Conventional Commits referencing the issue number:
  - Format: `<type>(<scope>): <summary> (#<N>)` (scope optional)
  - Examples:
    - `chore: scaffold plugin.json and validation CI (#1)`
    - `feat(skills): add /plan-with-tasks skill (#4)`
- Keep commits small and focused (one logical unit or task per commit).

## Pull Requests

- Open a **draft PR** early against `main` when starting implementation.
- Include `Closes #<N>` in the PR body.
- Keep PR descriptions concise and scannable on mobile (short summary, checklist, verification status).
- Mark the PR ready for review once checks and verification pass.
- Do not auto-merge; the repository owner reviews and merges manually.

## Repository Conventions

- **Skills location:** Author skills under `skills/<skill-name>/SKILL.md` with skill-specific references under `skills/<skill-name>/references/`.
- **Subagent definitions:** Keep native Desktop/CLI subagents under `agents/<name>.md` in sync with skill-bundled fallbacks under `skills/implement-plan/references/agents/<name>.md` (used via `define_subagent` on Mobile Remote Agents). CI verifies they do not drift.
- **Naming:** Use lowercase `kebab-case` for plugin name, skill directories, agent names, and filenames (except standard uppercase docs like `README.md`, `AGENTS.md`, `LICENSE`).
- **Explicit slash commands:** Skills use `disable-model-invocation: true` so casual chat does not accidentally trigger SDLC workflows.
- **Low-context contracts:** Subagents must return compact, structured outputs (`status`, `files_changed`, `tests`, `notes`) instead of dumping full logs or diffs into the caller's context.
- **Mobile-first UX:** Prefer short tables, crisp checklists, and single-line fresh-session handoff prompts over long walls of text.
- **GitHub-only workflow state:** Never require Orchestra users to commit plan or progress log files into their target repository; state lives in the GitHub Issue body and a single pinned Issue comment.
- **Specs:** Keep living documentation concise under `docs/specs/` (one Markdown file per domain/feature).

## Validation & Publishing

- Version `plugin.json` using SemVer (`MAJOR.MINOR.PATCH`).
- Before opening or marking a PR ready:
  - Ensure GitHub Actions `Validate` passes (manifest check + `agents/` sync check).
  - Run `agy plugin validate .` locally on Desktop/CLI when cutting a release.
  - Keep `README.md` concise and accurate.
- Tag releases as `v<MAJOR.MINOR.PATCH>` from `main` after merging.
