# Code change: plan

Inputs: TASK_ID, BRIEF_FILE, CONTEXT_FILE, LARGE, CHANGES (optional: the owner's changes to an earlier plan).
Use the task-planning skill. Write the plan to briefs/active/TASK_ID.plan.md.
needsApproval = true if any is true: LARGE; more than one repo; production paths in a deploy or GitOps repo; IAM, network or auth changes; schema or interface changes.
Return: planFile, summary (3 lines or less), needsApproval, why (one line; "" if no approval needed).
