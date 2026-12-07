# Review request

Inputs: PR_URL, ROLE (code-review or security-review).
Use the skill named by ROLE on the pull request. Do not post anything.
Write draft review comments (file:line, problem, suggestion) to briefs/active/review-<number>.ROLE.md.
Return: draftFile, summary (one line), blocking (number of blocking findings).
