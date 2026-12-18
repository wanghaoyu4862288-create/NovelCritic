# NovelCritic — Project Memory Entrypoint

This file is the project-level DSH startup instruction for sessions working inside this repository. DSH loads the project instruction chain from the repository root to the session's working directory; this file only applies to NovelCritic.

Before starting development, review, release, or other substantive work in this repository, read the project memory under `.dsh/memory/`:

1. `PROJECT.md`, `DECISIONS.md`, and `PROGRESS.md` — minimum context for a new task.
2. `RECALL_ENGINE.md` — read when the task concerns Recall Engine, memory, retrieval, or context management.
3. `ARCHITECTURE.md`, `TESTS.md`, and `ROADMAP.md` — read when the task concerns architecture, validation, or future plans.
4. `MAINTENANCE.md` — read before updating any memory file.

Rules:

- Source code, tests, and Git history are authoritative. Memory is an index and summary; if memory conflicts with current files, inspect the repository and either update or flag the memory. Never silently overwrite a conflict or treat a memory note as stronger evidence than the code.
- Preserve the status labels (`CONFIRMED`, `IMPLEMENTED`, `TESTED`, `PROPOSED`, `IN_PROGRESS`, `DEFERRED`, `REJECTED`, `UNKNOWN`). Do not present proposals, plans, or guesses as implemented facts.
- Keep project memory limited to NovelCritic and its related Recall Engine research thread. Do not import unrelated projects. Never copy novel manuscripts, raw Pre-001/Pre-002 experiment materials, experiment structured-memory files, personal data, chat transcripts, or secrets into `.dsh/memory/`.
- This is a documentation-only memory system and a manual project entrypoint. Do not install memory plugins, change DSH profiles, or claim automatic loading, distillation, or update triggers exist; new-conversation auto-loading and automatic memory maintenance are planned work, not implemented features.
- This `AGENTS.md` applies only when the session's project instruction chain includes this repository root. A workspace-root session that opens this repository must still read this file and `.dsh/memory/` explicitly until the automatic project-memory mechanism is designed and implemented.
