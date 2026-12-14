---
name: Commits from a runner carry an agent trailer unless it is unset
description: The Studio runner's prepare-commit-msg hook appends a Co-authored-by trailer naming the agent; this repository forbids AI attribution, so commit with NOCOBASE_RUNNER_COMMIT_TRAILERS unset.
type: feedback
modified: 2026-12-14
---

Inside a Studio runner, git runs a `prepare-commit-msg` hook from `core.hooksPath` that appends every line of `NOCOBASE_RUNNER_COMMIT_TRAILERS` to the message, which names the agent as `Co-authored-by`. `AGENTS.md` forbids any trailer naming a model or an agent, and the owner asked for new commits without it.

**Why:** a commit made the ordinary way was pushed with the agent trailer before anyone noticed, and pushed history cannot be rewritten.

**How to apply:** commit as `NOCOBASE_RUNNER_COMMIT_TRAILERS= git commit ...` (merges too), then check `git log -1 --format=%B` before pushing.
