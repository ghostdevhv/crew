---
name: task-sizing
description: Decide the size of a task (small, medium, large) and if agents or the owner should do it. Use in intake and when the owner asks "can agents take this?".
---
# Task sizing

## Size
| Size | Typical shape |
|---|---|
| small | One component. Clear acceptance criteria. About 200 changed lines or less. No infrastructure or interface change. |
| medium | Some files or components. Some design choices. Or a change to config, CI or deploy. |
| large | More than one repo. New interfaces. Data or schema changes. IAM, network or auth. Requirements that are not clear. |

## Route to the owner, not agents, when one of these is true
- The requirements are not clear, and the context brief cannot make them clear.
- It needs a decision about priorities, people, customers or promises.
- It is on today's "avoid" list, or it conflicts with a recent decision.
- It needs access that agents do not have (production, other teams' systems, approvals).
- It is mostly communication, not engineering.

## Output
size: small|medium|large · route: agents|owner · reason: one sentence.
A large task routed to agents always needs the owner to approve the plan first.

## Mistakes to avoid
