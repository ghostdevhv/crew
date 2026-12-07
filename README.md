<p align="center">
  <img src="assets/logo.svg" alt="crew" width="140">
</p>

<h1 align="center">crew</h1>

<p align="center"><b>A crew of AI agents that does your engineering work, on your Mac, with your own subscriptions.</b></p>

<p align="center">
  <a href="docs/getting-started.md">Get started</a> ·
  <a href="docs/how-it-works.md">How it works</a> ·
  <a href="docs/safety.md">Safety</a> ·
  <a href="docs/workflows.md">Workflows</a> ·
  <a href="docs/configuration.md">Configuration</a> ·
  <a href="docs/daily-use.md">Daily use</a> ·
  <a href="docs/troubleshooting.md">Troubleshooting</a>
</p>

---

crew turns [T3 Code](https://t3.codes), Claude Code and Codex into a small team that works for one engineer:

- **Every morning** it reads Slack, your tracker, GitHub, your calendar and meeting notes. It tells you what changed, what needs you, and what to prepare for each meeting.
- **It keeps a memory** of your projects: decisions, owners, open questions. Your agents read it before they write code.
- **It does the work.** Agents plan, build, test, and get an independent review from a different model before a pull request opens.
- **You stay in charge.** Agents ask before they merge, change tickets or speak for you. You answer from your phone.
- **It is safe by default.** Agents see only the non-production cloud accounts that you allow. A guard blocks production commands, even in nested shells.

You need no harness of your own. crew is a set of files, templates and one setup command.

## Start

```bash
curl -fsSL https://raw.githubusercontent.com/ghostdevhv/crew/main/install.sh | bash
```

This clones crew to `~/crew` and starts the **guided setup**. An agent walks you through each step. It installs the tools, sets up T3 Code, connects your accounts and tools, builds your company memory, turns on the safety rules, and runs your first morning check-in. It asks before each change. You do not need to know T3 Code first.

Check your setup at any time:

```bash
crew doctor
```

## What you need

- A Mac with [Homebrew](https://brew.sh).
- A Claude subscription (Pro, Max, Team or Enterprise). Two seats are better.
- Optional: a ChatGPT plan for Codex, which does the independent reviews.
- Slack, a tracker (Jira, Linear or GitHub Issues) and GitHub, connected to your Claude account.

crew uses only the official CLIs with your own sign-in. It never copies or reuses login tokens.

## Three folders

| Folder | What it holds | Where it lives |
|---|---|---|
| `~/crew` | This repo: rules, skills, workflows, templates, tools, the setup guide | Public. Share it. |
| `~/crew-me` | You: your name, how you work, your writing voice, your standards | Your private repo |
| `~/crew-company` | One company: config, projects, decisions, people, daily reports | Your laptop only. Backed up every hour. |

When you change jobs, keep `~/crew` and `~/crew-me`. Make a new `~/crew-company`. The old company's data stays with the old company.

## How it fits together

```
          You (T3 app on your phone · your Slack channel)
                              │  approvals, answers, chat
                              ▼
   ┌──────────────────────── T3 Code (always on) ─────────────────────────┐
   │  Workflows: morning check-in · intake · code change · PR follow-up   │
   │  Agents:    Claude seats (build) · Codex (review)                    │
   └───────────────┬──────────────────────────────────────┬───────────────┘
                   │ read and write                        │ every command
                   ▼                                       ▼
   ~/crew-company (memory)  ·  ~/crew-me (you)       Guard: allow-list, audit log,
   ~/crew (rules, skills, workflows)                 agent-only cloud credentials
```

Read [How it works](docs/how-it-works.md) for the details.

## Status

| Part | State |
|---|---|
| Guided setup, `crew doctor`, templates | Ready |
| Safety: guard, agent-only credentials, policy, backups | Ready |
| Skills (17) and the skill index | Ready |
| Morning check-in workflow | Ready |
| Intake, code change, PR follow-up, review request, summaries, tracker updates, nightly review, weekly cleanup | Built. Off until you run `crew enable <name>`. Tested on first use. |

## License

[MIT](LICENSE)
