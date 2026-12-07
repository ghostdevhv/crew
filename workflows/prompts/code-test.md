# Code change: test

Inputs: TASK_ID, REPO, WORKTREE.
Use the testing-evidence skill. Use the test levels of the repo profile in order: local, then the owner's dev environment, then shared pre-production (only if the company AGENTS.md permits). Never production.
For cloud sign-in, use the sso-device-login skill.
Write the evidence to briefs/active/TASK_ID.tests.md.
Return: passed, evidenceFile, summary (2 lines).
