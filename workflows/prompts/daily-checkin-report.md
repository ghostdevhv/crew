# Morning check-in: report

Inputs: TODAY, REPORT_FILE, POST (true or false). The workflow gives them in the brief.

## Steps
1. Read ~/crew/voice.md and REPORT_FILE.
2. Write the Slack messages:
   - Parent message (short):
     ☀️ *Daily check-in · <weekday, D Mon>*
     *Focus today*
     1. ...
     2. ...
     3. ...
     <n> action items · <n> meetings today · <n> PRs need you · <n> questions → details in thread 🧵
   - One thread reply per section, only if the section has items, in this order:
     ✅ *Your action items* · 📅 *Today's meetings (IST)* · 📝 *Yesterday's meetings* · 🏔️ *<project name>* (one reply per focus project) · 📌 *Other updates* · 🔀 *PRs and tickets that need you* · 🧭 *Proposed decisions* (reply "1 ✅" or "1 ❌") · ❓ *Questions* (reply in this thread, for example "2: park it", or answer in T3)
3. Format rules: Slack mrkdwn. Bold with *text*. Bullets with •. Links as <url|text>. Link each Jira key and PR. No tables. Each reply fits on a phone screen (about 15 lines).
4. Style: STE-100. Human. No filler. Use few emoji, only the section markers above.
5. If POST is true: post the parent in the report channel (config.json chat.report_channel.id), then each reply with thread_ts of the parent.
   If POST is false: do not post. Write the exact messages to daily/TODAY-slack-preview.md.

## Return
posted (boolean), parentTs (Slack ts of the parent, or null), preview (path of the preview file, or "").

## Name
Refer to the owner by the name in ~/crew-me/owner.md. Never use he, she or other pronouns for the owner.
