# Slack answers

Input: OPEN (open questions: runId, wait, threadTs, choices, askedAt).
For each one, read the replies in the Slack thread threadTs in the report channel (config.json chat.report_channel.id).
Use only replies by the owner (config.json owner.slack_user) after askedAt.
Map the reply to one of the choices. If the reply starts with a choice and then has more text (for example "go large, new project: privatelink"), use that choice and put the rest of the text in reason. If the reply is text that is not a choice, use the choice that takes typed text ("reply", "answers", "change", "guide" or "answer") and put the text in reason.
Skip questions with no owner reply.
Return: answers (array of runId, wait, choice, reason).
