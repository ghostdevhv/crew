# Workflows

Workflows are TypeScript files in `~/crew/workflows`. T3 Code runs them as durable runs: each finished step is saved, so a restart continues where it stopped. Prompts are in `~/crew/workflows/prompts`. To change a prompt for one company only, put a file with the same name in `~/crew-company/workflows/prompts/`.

All workflows:
- read company values from `~/crew-company/config.json`;
- run each agent step on the first Claude seat, and on the next seat if the step fails (for example at a usage limit);
- post only in your report channel, with one top message and the details in a thread;
- ask you before they act, until you promote them (see "Ask first, then promote" below).

Turn a workflow on with `crew enable <name>` and off with `crew disable <name>`. `crew status` shows all of them. Answers to questions also work in the Slack thread when `slack-answers` is on.

| Workflow (name for crew enable) | Status | Trigger |
|---|---|---|
| Morning check-in (`daily-checkin`, uses `crew live`) | Built | Daily at `schedule.checkin` |
| Intake (`intake`) | Built, off | Every `schedule.intake_every` |
| Code change (`code-change`) | Built, off | You reply `go` to a brief |
| PR follow-up (`pr-followup`) | Built, off | Events on pull requests that agents opened |
| Review request (`review-request`) | Built, off | Someone requests your review |
| Summaries (`summaries`) | Built, off | `schedule.summaries` |
| Tracker updates (`tracker-updates`) | Built, off | `schedule.jira_daily_update` |
| Nightly review (`nightly-review`) | Built, off | `schedule.nightly_review` |
| Weekly cleanup (`weekly-cleanup`) | Built, off |
| Slack answers (`slack-answers`) | Built, off | Every 10 minutes |
| Setup test (`ask-test`) | Built | `t3 workflow start ask-test --input '{}' --key <key>` | `schedule.weekly_cleanup` |
| Chief of staff | Built (crew cos) | You chat in a pinned T3 thread |

## Morning check-in (built)

**Steps**
1. **Gather** (mid model): reads everything in the focus projects' sources, tagged or not, and your own items: Slack mentions, DMs and threads; tracker tickets assigned to you; your pull requests and review requests; your calendar; meeting notes (email, docs, Notion). Updates the memory: daily digest per project, status, action items, inbox, proposed decisions.
2. **Report** (strong model): writes the Slack messages. A top message with your top 3 for today, then one thread reply per section: action items, today's meetings with prep, yesterday's meetings, each focus project, other updates, pull requests and tickets, proposed decisions, questions.
3. **Questions**: waits for your answers until `schedule.questions_wait_until`. Answer in the Slack thread, or in the T3 app under **Needs you**.
4. **Record** (mid model): saves your answers as "source: owner" entries. Approved decisions, project mappings and focus changes go into the memory. Unanswered questions carry to the next day one time.
5. **Commit**: commits the company memory.

**Preview first**: it does not post until you run `crew live`. Before that it writes `daily/<date>-slack-preview.md`.
**Run now**: `t3 workflow start daily-checkin --input '{"scheduledAt":"<ISO time>"}' --key <any key>`

## Intake

Finds new work for you, writes a brief, and gets your decision.

Each item runs as its own `intake-item` run. `crew enable intake` turns both on.

1. **Collect** each hour: tickets newly assigned to you, direct requests to you in Slack, review requests, the `agent` label on GitHub issues. Remove duplicates.
2. **Classify**: work, review, question, or information (information goes to the next check-in).
3. **Brief**: Goal, Context, Done looks like, Avoid, Check your work, open questions. Propose a project, a size and a route (agents or you).
4. **Project**: an agent matches the task to an existing project (sources, keywords, people, related tickets). If none fits and it is not a one-off, it makes a new project and asks you what is special: channels, meetings, repos, people, rules. Your answer goes into that project.
5. **Post** one top message per item, with the project. Requests from people in `chat.urgent_from` are marked urgent.
6. **Your reply**: `go`, `go large` (plan first), `mine`, `skip`, `project: <name>` (existing project), `new project: <name>` (makes the project), `urgent` or `not urgent`. You can combine them, for example `go large, new project: payments`.
7. **Act**: `go` puts the brief in `briefs/backlog/` for the code change workflow. Your project answer is saved for next time.

Action items for you from standup notes are listed in the morning check-in, not here. Reply `go <n>` there to hand one to the agents.

## Code change

From `go` to a pull request that is ready for review.

| Step | Who | What |
|---|---|---|
| Claim | code | Move the brief to `briefs/active/`. Open the task thread. |
| Context brief | builder | Read the memory, the repo profile, related pull requests and history. Ask if something conflicts. |
| Plan | builder (deepest model for large tasks) | Approach, files, test plan, risks, affected environments. Needs your approval for large tasks, more than one repo, production paths in deploy repos, IAM, network or auth, schema or interface changes. |
| Build | builder | In a worktree, on its own branch. Small commits. Unit tests, lint, type checks. |
| Test | tester | The repo's test levels in order: local, then the owner's dev environment, then shared pre-production. Never production. |
| Review | Codex and the security agent, in parallel | Verdicts: ship, fix, start over. Up to 3 fix rounds, then it asks you. |
| Open the pull request | builder | Ready for review, after all checks pass. Says that agents prepared it. Lists test evidence and affected environments. |
| Wrap up | memory | Update status. Propose decisions. Add lessons to the skills. |

Limits from `config.json`: tasks at the same time, tasks per repo, time box per task, review rounds.
For a repo with no profile, the first task runs the repo-discovery skill. You approve the profile.

## PR follow-up

Watches the pull requests that agents opened until they merge or close.

| Event | Action |
|---|---|
| Clear fix requested | Fix, test, review again, push. Reply "🤖 (automated) Fixed in <sha>." |
| A question about the code | Short automated reply if it is a fact. A draft for you if it needs a decision. |
| Design disagreement | No reply. A summary and a proposed answer for you. |
| CI failure | Fix it if the change caused it. Report it if it is flaky or not related. |
| Merge conflict | Rebase, test, push. Ask if the conflict is in logic. |

It never merges, approves, closes or changes reviewers.

## Review request

When someone asks you to review a pull request: Codex and the security agent review it, and a draft of review comments goes to you. Nothing posts until you approve.

## Summaries and tracker updates

- At each time in `schedule.summaries`: one top message with each active task, its status, and what needs you.
- At `schedule.jira_daily_update`: one comment on each ticket assigned to you that changed today. Changes only. The guard allows one comment per ticket per day.

## Nightly review

Reads the day's sessions. Finds corrections you made, things you asked for twice, and jobs you did by hand. Writes proposed changes to memory and skills in `proposed/<date>.md`. You approve them in the morning check-in. Also rebuilds `INDEX.md`.

## Weekly cleanup

Lists memory entries that look out of date, entries that disagree, and items in the `general` project that belong together. Each one becomes a question for you.

## Chief of staff

A pinned T3 thread that you chat with from your phone. It answers from the memory, starts or pauses workflows, and updates the registry when you say so. It can also hand an older ticket to the agents: it writes the brief and starts an `intake-item` run, and you answer "go". The run first matches the task to a project, or makes a new one and asks you what is special about it. It does not write code or post for you.

## Ask first, then promote

Each workflow starts in "ask" mode: it asks you before it acts. `~/crew-company/autonomy.md` counts your approvals. After `limits.promote_after_approvals` approvals in a row with no changes, crew suggests "auto" mode for that workflow. A mistake sets it back to "ask".

## Slack answers (`slack-answers`)

Lets you answer agent questions by replying in the Slack thread, instead of in the T3 app.
- When a workflow asks you something, it records the question with its Slack thread.
- Every 10 minutes, `slack-answers` reads your replies in those threads (yours only), matches each one to a choice, and gives the answer to the waiting workflow.
- With no open questions it skips and uses no model. It posts nothing.

## Setup test (`ask-test`)

Checks that `slack-answers` works. It posts a question in your channel, waits for your "yes" or "no" in the thread, then posts what it got.
