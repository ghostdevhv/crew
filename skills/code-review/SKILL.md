---
name: code-review
description: Review a pull request or a diff for correctness, tests and fit with the task. Use for the independent review before a pull request opens, and for review requests.
---
# Code review

## Steps
1. Read the task and the context brief first. Then read the diff. Judge the change against the task, not against the pull request text.
2. Check: edge cases (empty, large, concurrent, retry, partial failure), errors that are hidden, wrong defaults, units and time zones.
3. Check the tests: new behavior has tests; the tests fail without the change; no test was removed or weakened without a reason.
4. Check operations: logs and metrics where needed, safe rollout and rollback, compatible config.
5. Check the repo's own rules (its AGENTS.md, CLAUDE.md, CONTRIBUTING).
6. Give a verdict: ship, fix, or start over.

## Output
For each finding: severity, file:line, the problem, a real failure case, a fix. Put blocking findings first.

## Checks
- Do not edit the code.
- If you cannot verify something, say so. Do not approve it.

## Mistakes to avoid
