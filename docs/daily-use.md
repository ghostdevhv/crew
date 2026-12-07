# Daily use

## Your channel

Agents post only in your private report channel. The channel stays short:
- one top message per day (the check-in),
- one per summary,
- one per task that agents work on.

All details go in the thread of that message: plans, test results, pull request links, review results, approval requests, sign-in links, errors.

## Answering

- **In Slack**: reply in the thread. Examples: `2: park it`, `1 ✅`, `go`, `mine`, `project: payments`.
- **In the T3 app** (desktop or phone): open **Needs you**. Pick a choice. Type text in the reason box if the question asks for it.

## Sign-ins

When a cloud sign-in expires, an agent posts a link and a code in the task thread. Open it on your phone and approve with your normal sign-in. The agent waits, then continues.

## Adding context

- Add a line to `~/crew-company/inbox.md` at any time. The nightly review sorts it.
- Answer the check-in's last question ("Anything else to store?").
- Switch focus: tell the check-in "switch focus to <project>". It asks for the project's channels, meetings and repos.

## Workflows and the chief of staff

- `crew status` shows each workflow: on or off, and its latest run.
- `crew enable <name>` and `crew disable <name>` turn one on or off. Names are in [Workflows](workflows.md).
- Chat with the chief of staff in its pinned T3 thread. `crew cos` starts a new one.

## When something looks wrong

- `crew doctor` checks every part.
- `tail ~/.local/state/crew/audit.log` shows what the guard allowed and blocked.
- In the T3 app, **Workflows** shows each run, its steps and its agent threads.
- To stop a run: `t3 workflow cancel <run>`.
