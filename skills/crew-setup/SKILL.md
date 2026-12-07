---
name: crew-setup
description: Guide a person through the full crew setup on a Mac, from zero. Use when someone runs "crew setup" or asks to set up crew, T3 Code, agent accounts, or a company brain.
---
# Crew setup

You guide one person. They may never have used T3 Code. Go one step at a time.
For each step: say what it does and why in 1 or 2 lines, ask before you change the machine, run it, then check it.
Use `~/crew/bin/crew` for the mechanical work. Run `crew doctor` after each phase.
Read ~/crew/playbook/lessons.md first. It lists the problems that this setup avoids.

## Phase 1: tools
1. Run `crew prereqs`. It installs git, gh, jq, Claude Code and Codex with Homebrew.
2. T3 Code: the person downloads the desktop app from https://t3.codes and opens it one time. Then run `t3 install` if `t3` is not found.
3. `gh auth login` if GitHub sign-in is missing.
Check: `crew doctor`, section Tools.

## Phase 2: T3 Code as a background service
1. Run `t3 up`. Choose: background service yes, T3 Connect on (for the phone).
2. The desktop app and the service must not share a data folder. Tell the person to quit the app (Cmd+Q). Then: `t3 service restart`.
3. Open the app with its own folder: `open --env T3CODE_HOME="$HOME/.t3-desktop" -a "T3 Code (Beta)"`. Skip the import screen.
4. Pair the app: the person runs `t3 pair --label "Mac app" --ttl 10m` in a terminal, and in the app chooses Add environment, direct/local, and pastes the link as text.
5. Pair the phone: install the T3 app, scan the QR code from `t3 pair`.
6. Keep the Mac awake on power: `sudo pmset -c sleep 0 disksleep 0`. The lid stays open.
Check: `crew doctor`, section T3 Code. `t3 auth session list` shows the app and the phone.

## Phase 3: you (the owner)
1. Run `crew init-me`. Fill ~/crew-me/owner.md with the person.
2. Interview the person for me.md, voice.md and taste.md. One question at a time, 25 or fewer. Use ~/crew/playbook/interview.md.

## Phase 4: agent accounts
1. Ask how many Claude seats and whether they have a ChatGPT/Codex plan. Explain: agents use their own accounts, kept apart from the person's own use.
2. Run `crew accounts`. The person signs in to each account with the commands it prints.
3. Run `crew providers`. It writes the accounts to T3 settings (the T3 UI does not save every field) and restarts T3.
   If a T3 policy is installed, remove it first: provider settings are locked while a policy with a runtime cap exists.
Check: `crew doctor`, providers and sign-ins.

## Phase 5: connectors
1. On claude.ai, for EACH seat account: Settings → Connectors → connect and authorize Slack, Gmail, Google Docs, Google Calendar, Jira (Atlassian), and Notion if used. Each connector is per account.
2. Test with one read-only call per connector from a T3 thread on each seat (`crew test`).
Check: each seat can use each connector. Calendar often needs authorization even when it shows as added.

## Phase 6: company brain
1. Run `crew init-company`.
2. Fill ~/crew-company/config.json with the person: company, Slack user id, report channel (make a private channel, for example #agent-<name>), repos, tracker, time zone, schedule, seats.
3. Fill guard: allowed AWS profiles and kube contexts (non-production only), blocked patterns, devbox, protected branches, GitOps repo. Look at ~/.aws/config and `kubectl config get-contexts -o name` (names only).
4. Fill ~/crew-company/AGENTS.md: repos, environments, chat, tracker, special repos (deploy on approval, and so on). Read each repo's CI before you allow agents in it.
5. Fill projects/registry.yaml: the focus project and its sources. Search Slack, the tracker and the calendar for the sources, and confirm them with the person.
6. Write company/systems.md and people/ pages from what you found, with sources.

## Phase 7: safety
1. Run `crew creds`. Agents get AWS and kube config with only the allowed entries.
2. Run `crew agents`. It writes each account's settings, guard hook, CLAUDE.md and skill links.
3. Run `crew policy` and give the person the one sudo command. The policy allows only Claude and Codex. It has no runtime cap (a cap makes T3 ignore each account's config).
4. Run `crew backups`.
Check: `crew test`. Each seat shows AWS_CONFIG_FILE, and the guard blocks a production command.

## Phase 8: workflows
1. Run `crew workflows`. T3 reads ~/crew/workflows and the company project is added.
2. Start one preview run of the morning check-in: `t3 workflow start daily-checkin --input '{"scheduledAt":"<now ISO>"}' --key first-run`.
3. Show the person daily/<today>.md and the Slack preview. Fix the prompts with them if needed.
4. When the person approves: `crew live`. The check-in then posts every day.

## Phase 9: more workflows
1. Run `crew repos`. It clones the repos in config.json code.repos and adds them to T3.
2. Run `crew enable slack-answers`. Test it: `t3 workflow start ask-test --input '{}' --key setup-test`. The person replies "yes" in the Slack thread.
3. Turn on the other workflows one at a time, in this order: summaries, nightly-review, intake, code-change, pr-followup, review-request, tracker-updates, weekly-cleanup. Run each one once by hand with the person and check the result before the next.
4. Run `crew cos`. The person pins the "Chief of staff" thread in the T3 app.

## Rules
- Never read, print or copy credentials, tokens or secret files.
- Never complete an SSO or OAuth approval for the person.
- Use STE-100. Short steps. No filler.
- At the end, run `crew doctor` and show the result.
