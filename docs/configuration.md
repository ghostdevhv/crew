# Configuration

Company settings live in `~/crew-company/config.json`. The setup agent fills it with you. Workflows and the guard read it. Run `crew doctor` after a change.

| Key | Meaning |
|---|---|
| `company` | Short company name. |
| `owner.slack_user` | Your Slack user id. Agents use it to find your replies. |
| `tracker` | `kind` (jira, linear, github-issues) and `site`. |
| `chat.report_channel` | The private channel where agents post (`name`, `id`). |
| `chat.urgent_from` | People whose requests are urgent by default. |
| `code` | Git host, org, and the repos that agents can change. |
| `notes` | Where meeting notes come from. `gemini_notes_from` is the sender of meeting-notes emails. |
| `accounts.builder` | T3 provider ids of the Claude seats, in order. A step moves to the next seat if one fails. |
| `accounts.reviewer` | T3 provider id for independent reviews (Codex). |
| `models` | Model names per tier: `deepest`, `strong`, `mid`, `fast` for Claude; `strong` for Codex. |
| `schedule` | Time zone, check-in time, summary times, tracker update time, nightly review, weekly cleanup, intake interval, and when check-in questions stop waiting. |
| `environments` | Your dev and pre-production environments, and `no_agent_access` (environments that only people deploy to). |
| `limits` | Tasks at the same time, tasks per repo, time box per task, review rounds, approvals before promotion. |
| `agent_env` | Extra environment variables for agent sessions (for example a path to a settings file). `crew agents` adds them. |
| `guard` | The guard rules (below). |

## Guard

| Key | Meaning |
|---|---|
| `allowed_aws_profiles` | The only AWS profiles that agents can use. `crew creds` puts only these in the agent AWS config. |
| `allowed_kube_contexts` | The only kube contexts (globs allowed). |
| `blocked_patterns` | Regexes. A cloud or cluster command that matches one is blocked. |
| `guarded_tools` | Tools that the guard checks (aws, kubectl, helm, terraform, and others). |
| `devbox` | Your dev VM id. Agents can start or stop only this one. |
| `protected_branches` | Agents never push to these. |
| `protected_dirs` | Agents never delete, move or reset these folders. |
| `slack_allowed_channels` | The only channels where agents can post. |
| `jira_comment_marker` | Text that each agent tracker comment must start with. |
| `gitops_repo` | A repo where approval can deploy. Extra rules apply in its comments. |
| `secret_paths` | Files and folders that agents can never read. |
| `audit_log`, `state_file` | Where the guard writes its log and state. |

## Other files

| File | Purpose |
|---|---|
| `~/crew-company/AGENTS.md` | Company rules: repos, environments, chat, tracker, special repos. |
| `~/crew-company/projects/registry.yaml` | Projects, their status (focus, watch, archived) and sources. |
| `~/crew-company/autonomy.md` | The mode of each workflow and its approval count. |
| `~/crew-me/owner.md` | Your name and time zone. Agents use your name, and no pronouns. |
