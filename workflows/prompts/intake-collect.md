# Intake: collect

Input: SINCE (ISO time).
Read ~/crew/AGENTS.md, ~/crew-company/AGENTS.md, config.json, projects/registry.yaml.

## Find new work for the owner since SINCE
- Tracker: tickets newly assigned to the owner.
- Slack: direct requests to the owner (DMs, mentions, threads in the registry's channels) that ask the owner to do, check, review or answer something.
- GitHub (config.json code.org): review requests to the owner; issues with the label "agent".
Skip: items that only inform; action items from meeting notes (the morning check-in lists them); messages from bots.

## For each item
1. Classify: work, review (a pull request to review) or question (someone needs an answer).
2. Write a brief with the brief-writing skill to briefs/new/<id>.md. <id> is the id below, with characters other than A-Z a-z 0-9 . _ - changed to _.
3. Propose: project (a hint only; the project-match step decides later), size, route (agents or owner) with the task-sizing rules, and repo (one of config.json code.repos, or "").
4. urgent = true if the requester is in config.json chat.urgent_from.

## Rules
- Read-only outside ~/crew-company. Post nothing.
- id must be stable: "jira:<KEY>", "slack:<channel>/<ts>", "gh:<owner>/<repo>#<n>".

## Return
items (array of: id, kind, title, source, requester, urgent, project, size, route, repo, reason, briefFile), problems (array).
