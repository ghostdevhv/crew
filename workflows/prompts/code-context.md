# Code change: context

Inputs: TASK_ID, BRIEF_FILE, REPO, REPO_PATH.
1. Read the brief. Use the context-brief skill.
2. Read the repo profile skill (~/crew-company/skills/repo-<REPO>) if it exists. If not, run the repo-discovery skill and write the profile as a proposal (the owner approves it later).
3. Check open pull requests and branches in the same area for conflicts.
4. Write the context brief to briefs/active/TASK_ID.context.md.
Return: contextFile, conflicts (array; empty if none).
