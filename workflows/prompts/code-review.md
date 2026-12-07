# Code change: independent review

Inputs: TASK_ID, WORKTREE, CONTEXT_FILE, ROLE (code-review or security-review).
Read the brief and the context first. Then read the diff in WORKTREE (git diff against the base branch).
Use the skill named by ROLE. Do not edit code.
Write the findings to briefs/active/TASK_ID.ROLE.md.
Return: verdict (ship, fix or start-over), findingsFile, summary (one line).
