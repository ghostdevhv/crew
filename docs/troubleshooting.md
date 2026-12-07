# Troubleshooting

Run `crew doctor` first. Then use this list. Each item is a real problem that crew setup already avoids.

| Symptom | Cause | Fix |
|---|---|---|
| T3 settings are greyed out; "Add environment" shows | The desktop app and the service use the same data folder | Quit the app. Open it with `open --env T3CODE_HOME="$HOME/.t3-desktop" -a "T3 Code (Beta)"`. Pair it with `t3 pair`. |
| "Environment rejected this client's credentials" | The app uses an old saved credential | Remove the old environment in the app. Pair again with a new `t3 pair` link, pasted as text. |
| A thread says the provider is disabled | You used the display name, not the id | Use `claudeAgent`, `claudeAgent_claude_seat_2` or `codex`. |
| Codex uses `~/.codex`, not `~/.agents/codex` | The T3 UI did not save the field | Run `crew providers`. |
| Agents do not get their settings, env or guard | A T3 policy with `maxRuntimeMode` locks provider settings | Use the policy from `crew policy` (no runtime cap). |
| Agents do not see the skills | T3 does not pass skill folders to the model | Agents use `skills/README.md`. Run `crew agents` to rebuild the index. |
| Calendar does not work | The connector is added but not authorized | Authorize it on claude.ai for each seat account. |
| The check-in does not post | Slack posting is off | `crew live` |
