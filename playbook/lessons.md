# Lessons

Each line: date, lesson, why.

- 2026-12-07: Use the device-code SSO login (aws sso login --use-device-code). The owner approves on the phone. Agents never complete SSO in a browser.
- 2026-12-07: An SSO token can reach every account of the owner, production included. Only an agent identity with non-production access closes this gap.
- 2026-12-07: A file of agent credentials with only non-production profiles and contexts removes production from the agent view. A name guard alone does not.
- 2026-12-07: Read the deploy workflows of a GitOps repo before agents touch it. An approved pull request can deploy before merge.
- 2026-12-07: A desktop app and a background service must not use the same data folder. Give the app its own folder and pair it with the service.
- 2026-12-07: The platform can save a provider setting in the UI but not apply it. Check the saved settings file and test from a real agent session.
- 2026-12-07: Each claude.ai connector is per account. Connect and authorize it on each seat. Then test with one read-only call.
- 2026-12-07: Each repo can have its own development and test method. Read its instructions first. Use a general method only where the repo says nothing.
- 2026-12-07: Do not paste secrets into chat. Write them to a private file from the clipboard and check them without printing the values.
- 2026-12-07: A shared lab allow-list can contain the IP of a colleague. Do not replace it. Agree on a stable address, for example a VPN exit IP.
- 2026-12-07: A platform can scan skill folders but not give them to the model. Keep a skill index and a rule "read the matching SKILL.md". It works in every harness.
- 2026-12-07: A T3 policy with maxRuntimeMode makes T3 ignore each provider's config home and env. Agents then run on the default config, with no guard. Do not set maxRuntimeMode. Set runtimeMode in each workflow step.
