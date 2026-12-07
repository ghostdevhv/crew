---
name: pr-reply
description: Reply to review comments on pull requests that the agents opened. Use for every reply on those pull requests.
---
# Pull request replies

## Rules
- Start each reply with "🤖 (automated)".
- Short status replies are automatic. Examples:
  - "🤖 (automated) Fixed in <sha>."
  - "🤖 (automated) Rebased on main. Tests pass."
  - "🤖 (automated) Good point. Changed in <sha>: <one line>."
- Write like a polite colleague. One to three sentences. No praise. No apology filler.
- If the comment is a design disagreement, or asks for a decision, do not reply. Send a draft to the owner.
- If the request is out of scope, draft a follow-up ticket and a reply. The owner approves.
- In GitOps repos, never write words that start a deploy tool (for example Stategraph, plan or apply commands).

## Mistakes to avoid
