# Code change: context

Inputs: TASK_ID, BRIEF_FILE, REPO, REPO_PATH.
1. Read the brief. Use the context-brief skill.
2. Read the repo profile skill (~/crew-company/skills/repo-<REPO>) if it exists. If not, run the repo-discovery skill and write the profile as a proposal (the owner approves it later).
3. Fetch and use the latest default branch. Read only pull requests that are linked to the task or mention its key. Follow the company AGENTS.md if it asks for more for this repo.
   A conflict is only a conflict with a recorded decision or with the task itself. Other people's open pull requests are not conflicts.
4. Write the context brief to briefs/active/TASK_ID.context.md.
Return: contextFile, conflicts (array; empty if none).
