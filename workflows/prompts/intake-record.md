# Intake: record the owner's decision

Inputs: ITEM (JSON), CHOICE, NOTE (text the owner typed, may be empty).

1. "go" or "go large": if NOTE names a project, use it. Record the project mapping in projects/registry.yaml only if the owner named it. Add the item to the project's action-items.md with status "agents".
2. "mine": add the item to the project's action-items.md (or projects/general/action-items.md) with owner = the owner, status "open".
3. "skip" or "timeout": move briefs/new/<id>.md to briefs/done/ and add "skipped" at the top.
4. "reply": follow NOTE (project, urgency or an answer). Record it with "source: owner".
5. For kind "question" and "go": write a draft answer at the end of the brief. The owner sends it. Agents do not post outside the report channel.

Return: notes (one line).
