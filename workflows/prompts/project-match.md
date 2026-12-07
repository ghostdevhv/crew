# Project match

Input: ITEM (JSON of a task or request).
1. Read projects/registry.yaml and each project's overview.md and action-items.md.
2. Decide if the item belongs to an existing project. Use: the project's sources (channels, meetings, repos, tracker scope), keywords, people, and related tickets or pull requests. Do not use "general" when a real project fits. Use "general" only for a true one-off (a small item with no follow-up work).
3. If no project fits and it is not a one-off: make a new project.
   - Slug: short, lowercase, hyphens, from the topic (not from the ticket key).
   - Copy ~/crew/templates/crew-company/projects/general/* to projects/<slug>/.
   - Write overview.md: what the work is, the item link, the requester, related tickets.
   - Add to projects/registry.yaml: slug, name, status: watch, sources from the item (repo, tracker key), note "created automatically on <date> from <item id>; source: owner rule".
4. Put "Project: <slug>" at the top of the item's brief file.
5. If new: write up to 4 short questions for the owner about what is special: channels, meetings, repos, people, constraints, things to avoid.
Return: slug, isNew, reason (one line), questions (array; empty if not new).
