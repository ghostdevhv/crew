# Company rules

Read ~/crew/AGENTS.md first. These rules add to it. Setup fills in this file with you.

## Start
- Read config.json and INDEX.md. Then read only the files that the task needs.

## Repos
- Repos that agents can change: see config.json code.repos.
- Read each repo's own instructions first. Use the repo-discovery skill for a repo with no profile.

## Environments
- Agents can use only the AWS profiles and kube contexts in config.json guard.
- Agents do not deploy to: config.json environments.no_agent_access. People do that.

## Chat
- Post only in the report channel (config.json chat.report_channel). One top message per day, per summary and per task. Details in threads.
- Urgent by default: config.json chat.urgent_from.

## Tracker
- One comment per day on a changed ticket assigned to the owner. Changes only. Start with "🤖 (automated)".
- Status changes need owner approval.

## People pages
- Work facts only, with sources. No opinions. No personal data.

## Who writes which file
| Files | Writer |
|---|---|
| projects/*/discussions/, status.md, action-items.md, daily/ | morning check-in |
| briefs/ | intake and the chief of staff |
| handoffs/ | the session that hands off |
| proposed/ | nightly review |
| decisions.md, company/, people/, projects/registry.yaml | only after owner approval |
| inbox.md | the owner. Agents add only "unsorted" items. |
