---
name: jira-delta-update
description: Post the daily status comment on a ticket assigned to the owner. Changes only. Use in the evening summary workflow.
---
# Jira daily changes

## Steps
1. Find what changed on the ticket since the last agent comment: commits, pull requests, review results, tests, decisions in Slack or meetings.
2. If nothing changed, do not post.
3. Post one comment:
   🤖 (automated) Changes since <date>:
   - <change, with link>
   - <change, with link>
   Next: <one line>
4. Do not change the status. Status changes need the owner.

## Checks
- One comment per ticket per day. The guard blocks a second one.
- Only facts with links. No promises about dates.

## Mistakes to avoid
