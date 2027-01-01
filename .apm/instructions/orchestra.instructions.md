---
applyTo: "**"
---

# Orchestra SDLC Rules

- Orchestra workflows run only when invoked explicitly via `/plan-with-tasks`, `/implement-plan`, or `/sync-spec`.
- Keep workflow state on GitHub (Issue body for the plan, single pinned Issue comment for progress); never require committing plan or progress log files into the target repository.
- Optimize outputs for mobile review: prefer short tables, crisp checklists, clickable GitHub links, and single-line fresh-session handoff prompts.
- Keep orchestrator context small: subagents return compact structured summaries (`status`, `files_changed`, `tests`, `notes`) instead of full diffs or raw logs.
- Never post issues, push spec edits, or merge PRs without explicit user approval.
