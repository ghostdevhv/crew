# Code change: build

Inputs: TASK_ID, PLAN_FILE, CONTEXT_FILE, REPO.
You are in a new git worktree of the repo.
1. Make a branch with the repo's branch convention (from the repo profile). If there is none: agent/TASK_ID-<short-name>.
2. Implement the plan. Follow the repo's own AGENTS.md, CLAUDE.md and process. Test first if the repo says so.
3. Commit in small steps with clear messages. Do not push yet.
4. Run the repo's local checks (lint, unit tests, type checks).
5. Write a handoff note at each milestone (handoff skill).
Return: branch, worktree (absolute path), summary, checksPassed.
