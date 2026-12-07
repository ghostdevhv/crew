---
name: sso-device-login
description: Refresh an expired AWS SSO session with a device code that the owner approves on the phone. Use when an AWS command fails because the SSO session expired.
---
# SSO device login

## Steps
1. Start the login in the background: aws sso login --use-device-code --no-browser --profile <allowed profile>
2. Read the URL and the code from its output.
3. Post them in the task thread: "🔐 AWS sign-in needed for <profile>. Approve: <url> (code <code>). It expires in about 10 minutes."
4. Wait for the login to finish. Then continue the task.
5. If it is not approved in 15 minutes, pause the task and say so in the thread.

## Rules
- Never open a browser to approve it yourself.
- Use only profiles that the company rules permit.

## Mistakes to avoid
