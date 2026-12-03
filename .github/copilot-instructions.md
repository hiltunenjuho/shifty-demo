# Copilot Instructions — Credit-Optimized Full-Stack Workflow

## 1. Core Credit-Saving Rules (Always Active)
- **Batch tool calls:** Issue all independent file reads, `grep`/`rg` searches, and checks in parallel in a single turn. Never run sequential single-file reads when multiple targets are known.
- **Surgical context reading:** Read only exact symbol definitions, line ranges, or search matches needed for the task. Never read lockfiles (`package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`), build outputs (`dist/`, `.next/`, `build/`), or `node_modules/` unless explicitly debugging dependency resolution.
- **Cap terminal & log output:** Run commands with quiet/compact flags (e.g., `--silent`, `--reporter=dot`, `git diff --stat`) or pipe long output (`| Select-Object -Last 40` / `| tail -n 40`) so verbose logs never flood the context window.
- **No redundant fetches:** Do not fetch external URLs or docs unless the answer cannot be verified from local repo files or standard framework knowledge.
- **Defer heavy validation:** Do not run full linters, test suites, or builds after every minor edit. Run targeted checks during work and batch full `lint`, `build`, and tests once at the end of a feature.
- **Retry-loop cap:** If a fix fails twice on the same error, stop and report the root cause with options instead of burning turns in an automated retry loop.
- **Concise outputs:** Keep explanations and summaries brief and direct. Never echo full file contents back—show only relevant diffs or requested snippets.
- **Clean state & secrets:** Never print, log, or commit `.env` values, API keys, or database connection strings.

## 2. Clarification-First Protocol (Mandatory Before Execution)
- **Default to asking first:** Before writing code, editing multiple files, or executing a multi-step plan (even in Agent or Autopilot mode), pause and ask targeted clarifying questions whenever requirements, UI details, edge cases, data shapes, or scope have any ambiguity.
- **Fast-reply format:** Group all clarifying questions into one numbered list with sensible defaults (e.g., *"1. Auth storage: (a) HttpOnly cookie [default], (b) localStorage?"*) so the user can reply in a single short message.
- **Mini-plan before edits:** Alongside your questions (or immediately after answers are given), present a brief 3–5 bullet plan listing the exact files to create or modify. Proceed without asking only when the prompt is 100% unambiguous and scoped to a single file.

## 3. Mode-Specific Behavior
- **Agent Mode (Building, UI, Roadmaps):**
  - When executing a roadmap (e.g., `ROADMAP.md`), read its current status first, confirm which phase/tasks to tackle, implement cleanly, and update the roadmap checkboxes in the same pass.
  - Keep edits minimal, idiomatic, and aligned with existing project conventions and dependencies.
- **Ask Mode (Setup & Infrastructure Guides):**
  - When asked *what* to do or *how* to configure external services (e.g., hosting, databases, CI/CD, DNS, environment variables), provide a numbered checklist.
  - Explicitly separate **UI/Dashboard actions**, **CLI commands**, and **exact environment variable names** (using placeholder formats, never real secrets).
- **Project Documentation (`README.md`):**
  - When asked to update repository documentation, verify features, commands, and architecture directly against local workspace files so docs stay accurate and self-contained.
