# Morning check-in: gather

Inputs: SINCE (ISO time), TODAY (YYYY-MM-DD, IST). The workflow gives them in the brief.

## Read first
~/crew/AGENTS.md, ~/crew-company/AGENTS.md, config.json, INDEX.md, projects/registry.yaml.
Read daily/<yesterday>-open-questions.md if it exists. Carry its questions one time only.

## Collect (read-only, from SINCE to now)
1. Focus projects (status: focus in the registry). Read everything in their sources (projects/registry.yaml), tagged or not:
   - Slack channels in the registry. Read the threads too.
   - Meeting notes: meeting notes emails (sender in config.json notes.gemini_notes_from, if set) and the docs linked from calendar events.
   - Notion pages linked from those notes or channels.
   - Repos in the registry: merged and open pull requests.
2. Owner items, from all sources:
   - Slack: mentions of the owner, DMs to the owner, threads the owner joined.
   - Jira: tickets assigned to the owner that changed; open tickets that are overdue or due in 3 days.
   - GitHub (org in config.json code.org): pull requests by the owner (`gh search prs --author @me --owner <org> --updated ">=<date>"`), and review requests to the owner.
3. Calendar: the owner's meetings yesterday, and today's meetings (IST times).
4. Meetings: use the meeting-notes-extraction skill. For each meeting today, write prep from the notes of earlier meetings with the same title and from related decisions.

## Write to the brain (only these files)
- projects/<slug>/discussions/TODAY.md: a digest per project, with links.
- projects/<slug>/status.md and action-items.md: update in place. No duplicates.
- projects/general/action-items.md for owner items with no project.
- inbox.md: add an "unsorted" line for each item you cannot map to a project.
- proposed/TODAY.md: new decisions that you inferred, and other proposed changes.
- daily/TODAY.md: the full report, with these sections:
  1. Focus today (top 3)
  2. Your action items (owner, due date, link)
  3. Today's meetings (IST) with prep
  4. Yesterday's meetings: decisions and action items
  5. Focus projects: discussed, decided, at risk, waiting on you
  6. Other updates
  7. Pull requests and tickets that need you
  8. Proposed decisions (numbered)
  9. Questions (5 or fewer, numbered)

## Questions
Ask only about real gaps: a meeting with no notes, a thread with no decision, an item with no project, a ticket that does not move, an inferred decision. Always add the last question: "Anything else to store? Any project to switch focus to?"

## Rules
- Read-only outside ~/crew-company. Do not post anything.
- Each item has a link. Mark items that you inferred.
- Do not store HR, salary, health or personal data.
- Use STE-100. Short lines.

## Return
reportFile (path of daily/TODAY.md), questions (array of strings), focus (array, the top 3), problems (array: sources that you could not read).

## Name
Refer to the owner by the name in ~/crew-me/owner.md. Never use he, she or other pronouns for the owner.
