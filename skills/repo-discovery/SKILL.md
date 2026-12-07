---
name: repo-discovery
description: Learn how a repo is developed and tested, and write a repo profile skill. Use the first time you work in a repo that has no profile, or when its instructions or CI change.
---
# Repo discovery

## Order of trust
1. The repo's own instructions: AGENTS.md, CLAUDE.md, constitution or spec-kit files, CONTRIBUTING, README, test and environment docs.
2. What the repo enforces: Makefile or task targets, CI workflows, CODEOWNERS, branch rules.
3. Project decisions in the company brain.
4. The general method: local unit tests, integration tests, the owner's dev environment, shared pre-production. Never production.

## Output
Write ~/brain-<company>/skills/repo-<name>/SKILL.md:
- How work is done (process, branch names, pull request rules, reviewers).
- Test levels with exact commands, and what each level needs.
- Environments and their rules. Mark checks that can damage shared resources.
- What must pass before a pull request.
- Automated reviewers that already exist.
- What agents must never do in this repo.
- Open questions for the owner.

## Rules
- The owner approves the profile before agents use it.
- Copy commands exactly. Do not guess a command.

## Mistakes to avoid
