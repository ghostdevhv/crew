# PR follow-up

Inputs: PR_URL, REPO_PATH, THREAD_TS.
You are in a worktree of the repo.
1. Read the pull request: new review comments, CI status, merge conflicts since your last reply.
2. Act with the table in ~/crew/docs/workflows.md (PR follow-up). Use the pr-reply skill for replies.
3. For a fix: check out the pull request branch, fix, run the checks, push. Never force-push.
4. Do not merge, approve, close or change reviewers.
Return: actions (what you did), needsOwner (drafts or decisions for the owner), pushed.
