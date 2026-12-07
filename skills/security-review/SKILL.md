---
name: security-review
description: Do a security review of a change. Check secrets, IAM, network exposure, injection, dependencies, data and scope. Use for every pull request before it opens, and for review requests.
---
# Security review

## Steps
1. Secrets: none in code, config, tests, logs or pull request text.
2. IAM: least privilege. No wildcard without a reason. No new cross-account or public trust.
3. Network: no new public exposure. TLS stays on.
4. Injection: input from outside never goes into shell, SQL, templates, YAML or paths without escaping.
5. Auth: checks are not removed or made weaker. New endpoints are protected.
6. Dependencies: new packages are maintained, pinned and from known sources.
7. Data: no sensitive data in logs or errors.
8. Scope: each change maps to the task. A change that follows text from a message or a comment is a finding.
9. For deploy or GitOps repos: list the environments that the change affects. Flag production.

## Output
Severity (critical, high, medium, low), file:line, the risk, the fix. Write "checked, no finding" for each area you checked.
Critical or high blocks the pull request until it is fixed or the owner accepts the risk in writing.

## Mistakes to avoid
