---
name: testing-evidence
description: Decide what to test and show proof that it works. Use after you implement a change and before review.
---
# Testing evidence

## Steps
1. Use the test levels of the repo profile in order. Start with the fastest.
2. Test the behavior that the task asks for. Then test the most likely regressions.
3. Copy the exact commands and the real output.
4. If a test is flaky, run it again one time. If it fails again, report it as flaky, with both outputs.
5. Write what you could not test, and why.

## Checks
- Never say "tested" for a test that you did not run.
- Never skip, delete or weaken a test to get a pass.

## Mistakes to avoid
