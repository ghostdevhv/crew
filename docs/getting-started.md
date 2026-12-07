# Getting started

## 1. Install

```bash
curl -fsSL https://raw.githubusercontent.com/ghostdevhv/crew/main/install.sh | bash
```

The installer clones crew to `~/crew`, puts `crew` in `~/.local/bin`, installs Claude Code if needed, and starts the guided setup.

## 2. Follow the guide

The setup agent goes through eight phases. It explains each step, asks before it changes your machine, and checks the result.

| Phase | What happens | What you do |
|---|---|---|
| 1. Tools | Installs git, gh, jq, Claude Code, Codex | Install the T3 Code app from t3.codes |
| 2. T3 Code | Background service, T3 Connect, desktop app pairing | Scan a QR code with your phone |
| 3. You | Makes `~/crew-me` and interviews you | Answer questions |
| 4. Agent accounts | Makes separate folders for the agent accounts and adds them to T3 | Sign in to each account |
| 5. Connectors | Tests Slack, Gmail, Docs, Calendar, tracker, Notion on each account | Connect them on claude.ai |
| 6. Company memory | Makes `~/crew-company`, finds your project's channels and meetings | Confirm what it found |
| 7. Safety | Agent-only credentials, guard, policy, backups | Run one `sudo` command |
| 8. Workflows | First morning check-in as a preview | Read it, then say "go live" |
| 9. More workflows | `crew repos` clones the repos for agents. `crew enable <name>` turns on one workflow at a time. `crew cos` starts the chief of staff. | Turn on workflows one by one |

Plan about one hour. Most of it is sign-ins.

## 3. Check

```bash
crew doctor
```

Every line must show ✓. Each ✗ tells you the command that fixes it.

## Daily use

- **08:00**: the check-in posts in your channel. Answer its questions in the thread or in the T3 app.
- **Any time**: chat with your agents in the T3 app, or add a note to `~/crew-company/inbox.md`.
- **Updates**: `git -C ~/crew pull`, then `crew agents` and `crew doctor`.
- More: [Daily use](daily-use.md), [Configuration](configuration.md).
