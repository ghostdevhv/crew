# Safety

crew uses several layers. Each one works alone.

1. **Agent-only credentials.** `crew creds` writes an AWS config and a kubeconfig with only the profiles and contexts that you allow. Production is not in them.
2. **The guard.** A hook runs before each shell command and each tool call. It blocks commands that name production, unknown cloud profiles or kube contexts, pushes to main, force pushes, merges, approvals, deploy commands, deletes of the crew folders, and reads of credential files. It also limits Slack posts to your channel and tracker comments to one marked status comment per day. Every decision goes to `~/.local/state/crew/audit.log`.
3. **Rules.** `AGENTS.md` lists what agents can do alone, what needs you, and what they never do.
4. **The T3 policy.** Only Claude and Codex can run. New threads start in Auto mode.
5. **Ask first, then promote.** A new workflow asks you before it acts. After 10 approvals in a row, crew suggests that it acts alone.
6. **Backups.** The crew folders are saved every hour to `~/Library/Application Support/crew-backups` for 30 days.

## Known limit

An SSO session can reach every account that your SSO user can reach. The agent-only config removes production profiles, but only a cloud identity for agents with no production access closes this fully. Ask your cloud team for one.

## Sign-ins

Agents never complete a sign-in for you. For AWS SSO they start a device-code login and send you the link. You approve it on your phone.
