# How it works

## Pieces

- **T3 Code** runs as a background service. It starts agent threads, runs workflows, and shows you approvals on your phone.
- **Agent accounts** are separate config folders in `~/.agents/` (two Claude seats and Codex). Your own Claude and Codex setups do not change.
- **Rules**: `~/crew/AGENTS.md` (general) and `~/crew-company/AGENTS.md` (company). Each agent reads both before a task.
- **Skills**: short instructions for one job each, in `~/crew/skills` and `~/crew-company/skills`. Agents find them through `skills/README.md`.
- **Memory**: `~/crew-company` holds projects, decisions, people and daily reports as plain files in git.
- **Workflows**: TypeScript files in `~/crew/workflows`. They read company values from `~/crew-company/config.json`.

## Who decides what

| Decision | Made by |
|---|---|
| Is new work for agents or for you? | The intake agent proposes. You decide. |
| Which steps run, and in which order? | The workflow (fixed code, not an agent). |
| Which account runs a step? | The workflow: the first seat, then the next seat if a limit is hit. |
| Merge, approve, change ticket status, speak for you | You. |

## Memory rules

- Plain files, one page each, dated, with a source link.
- Your own answers ("source: owner") win over notes and chat.
- Agents propose changes to decisions, people and the registry. You approve them.
- The morning check-in writes the daily digests and asks you about gaps.

## Models

| Work | Model |
|---|---|
| Planning large tasks, sensitive security reviews | The deepest Claude model |
| Building, reviewing, security | A strong Claude model |
| Gathering, triage, memory | A mid Claude model |
| Independent review | Codex (a different lab) |

Set the models in `~/crew-company/config.json`.
