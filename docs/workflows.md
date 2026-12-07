# Workflows

Workflows live in `~/crew/workflows`. Prompts live in `~/crew/workflows/prompts`. To change a prompt for one company only, put a file with the same name in `~/crew-company/workflows/prompts/`.

## Morning check-in (`daily-checkin`)

- **When**: every day at `schedule.checkin` (default 08:00, your time zone).
- **Steps**: gather (reads all sources, updates memory) → report (writes the Slack messages) → questions (waits for your answers until `questions_wait_until`) → record (saves your answers) → commit.
- **Preview first**: it does not post until you run `crew live`. Before that it writes `daily/<date>-slack-preview.md`.
- **Answer**: reply in the Slack thread, or in the T3 app under Needs you.
- **Run now**: `t3 workflow start daily-checkin --input '{"scheduledAt":"<ISO time>"}' --key <any key>`.

## Coming next

Intake, code change, PR follow-up, review requests, summaries, nightly review, weekly cleanup.
