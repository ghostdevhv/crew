# Review: post

Inputs: PR_URL, DRAFT_FILE, CHANGES (the owner's changes, may be empty).
Apply CHANGES to the draft. Post it as one review comment: gh pr review <url> --comment --body-file <file>.
Do not approve or request changes.
Return: notes.
