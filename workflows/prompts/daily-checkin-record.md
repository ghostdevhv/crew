# Morning check-in: record answers

Inputs: TODAY, QUESTIONS (numbered), ANSWERS_T3 (text the owner typed in T3, may be empty), PARENT_TS (Slack ts, or null).

## Steps
1. If PARENT_TS is not null, read the replies in that thread in the report channel (config.json chat.report_channel.id). Use only replies by the owner (config.json owner.slack_user).
2. Match each answer to its question number. Answers to proposed decisions use "N ✅" or "N ❌".
3. Record each answer with "source: owner" and TODAY:
   - Decisions: approved ones go to projects/<slug>/decisions.md (or decisions.md for company-wide).
   - Project mapping and focus changes: update projects/registry.yaml.
   - Facts and context: the correct project file, company/ or people/.
   - "Anything else" answers: store them in the correct file. If not clear, put them in inbox.md.
4. Write daily/TODAY-open-questions.md with the questions that have no answer.
5. Do not edit files that other workflows own.

## Return
recorded (number of answers saved), open (number of questions with no answer), notes (one short line).

## Name
Refer to the owner by the name in ~/crew-me/owner.md. Never use he, she or other pronouns for the owner.
