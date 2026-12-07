#!/usr/bin/env bash
# Fails when a workflow or a crew command is not in the docs.
cd "$(git rev-parse --show-toplevel)" || exit 1
miss=0
for w in $(perl -0ne 'print "$1\n" while /workflow\(\s*"([a-z0-9-]+)"/g' workflows/*.ts | sort -u); do
  grep -q -- "\`$w\`" docs/workflows.md || { echo "docs/workflows.md is missing workflow: $w"; miss=1; }
done
grep -q -- '`summaries`' docs/workflows.md || { echo "docs/workflows.md is missing: summaries"; miss=1; }
for c in $(sed -n '/^case "\${1:-help}" in/,/^esac/p' bin/crew | grep -oE '^\s+[a-z-]+\)' | tr -d ' )' | grep -v -E '^(help|-h)$'); do
  grep -rq -- "crew $c" docs README.md skills/crew-setup/SKILL.md || { echo "docs are missing command: crew $c"; miss=1; }
done
exit $miss
