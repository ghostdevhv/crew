---
name: pr-writing
description: Write a pull request title and description. Use when you open a pull request.
---
# Pull request writing

## Format
- Title: the ticket key (if any) and what changes, in plain words.
- First line: "🤖 Prepared by <owner>'s agents (built, tested and reviewed by agents). <owner> reviews and owns it. Take <owner> from ~/crew-me/owner.md."
- Environments: for deploy or GitOps repos, the environments that the change affects. Put production first and mark it.
- What and why: 2 to 5 lines. Link the brief, the ticket and the source thread.
- How it was tested: commands and short real output, or a link to the full output.
- Risks and rollback.
- Not verified: what you could not check.

## Rules
- Use STE-100. No filler. No marketing words.
- Open the pull request ready for review only after tests, the independent review and the security review pass.
- Do not add or remove reviewers. CODEOWNERS selects them.
- Do not add provider names or tool signatures (for example "Generated with ...").

## Mistakes to avoid
