#!/usr/bin/env python3
"""Agent guard: a Claude Code PreToolUse hook.

It reads the tool call as JSON on stdin. Exit 0 allows the call. Exit 2 blocks it, and the
reason on stderr goes back to the agent. Each decision goes to the audit log.

Company values come from the file in AGENT_GUARD_CONFIG (for example
~/crew-company/config.json (its "guard" section)). This script has no company data.
Runs on the macOS system Python (3.9+), standard library only.
"""
import datetime
import fnmatch
import json
import os
import re
import shlex
import sys

PREFIX_CMDS = {"sudo", "env", "time", "nice", "nohup", "exec", "command", "xargs", "watch", "timeout"}
KUBE_TOOLS = {"kubectl", "helm", "k9s", "stern", "kubectx", "kubens"}

# MCP tools that only read. Everything else under these servers is a write.
SLACK_SEND = {"slack_send_message"}
JIRA_COMMENT = {"addOrEditJiraIssueComment"}
WRITE_TOOL_HINTS = (
    "send", "reply", "forward", "trash", "label", "spam", "draft", "create", "update", "edit",
    "delete", "transition", "executeWrite", "executeDestructive", "move", "duplicate", "restore",
    "schedule", "add_reaction", "upload", "complete_file", "set_", "spawn", "stop", "resolve",
)
GUARDED_MCP_SERVERS = ("Slack", "Gmail", "Google_Docs", "Google_Drive", "Google_Calendar",
                       "Atlassian", "Notion")


def expand(p):
    return os.path.expanduser(os.path.expandvars(p))


def load_config():
    path = os.environ.get("AGENT_GUARD_CONFIG")
    if not path:
        return None, "AGENT_GUARD_CONFIG is not set"
    try:
        with open(expand(path)) as f:
            return json.load(f), None
    except (OSError, ValueError) as e:
        return None, "cannot read guard config: %s" % e


def audit(cfg, tool, summary, allowed, reason):
    try:
        path = expand(cfg.get("audit_log", "~/.local/state/agents/audit.log"))
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "a") as f:
            f.write(json.dumps({
                "ts": datetime.datetime.now().astimezone().isoformat(timespec="seconds"),
                "tool": tool, "allowed": allowed, "reason": reason, "input": summary[:500],
            }) + "\n")
    except OSError:
        pass


# ---------- shell commands ----------

def tokenize(cmd):
    cmd = cmd.replace("\\\n", " ").replace("\n", " ; ")
    try:
        lex = shlex.shlex(cmd, posix=True, punctuation_chars=";&|()")
        lex.whitespace_split = True
        lex.commenters = ""
        return list(lex)
    except ValueError:
        return cmd.split()


def segments(tokens):
    segs, cur = [], []
    for t in tokens:
        if t and set(t) <= set(";&|()"):
            if cur:
                segs.append(cur)
            cur = []
        else:
            cur.append(t)
    if cur:
        segs.append(cur)
    return segs


def split_segment(seg):
    env, i = {}, 0
    while i < len(seg):
        t = seg[i]
        k = t.split("=", 1)[0]
        if "=" in t and not t.startswith("-") and re.match(r"^[A-Za-z_][A-Za-z0-9_]*$", k):
            env[k] = t.split("=", 1)[1]
            i += 1
        elif os.path.basename(t) in PREFIX_CMDS:
            i += 1
            while i < len(seg) and seg[i].startswith("-"):
                i += 1
        else:
            return env, os.path.basename(t), seg[i + 1:]
    return env, "", []


def flag(args, *names):
    for i, a in enumerate(args):
        for n in names:
            if a == n and i + 1 < len(args):
                return args[i + 1]
            if a.startswith(n + "="):
                return a.split("=", 1)[1]
    return ""


def matches(name, patterns):
    return bool(name) and any(fnmatch.fnmatchcase(name, p) for p in patterns)


def check_invocation(cfg, tool, args, env):
    joined = " ".join([tool] + args + ["%s=%s" % kv for kv in env.items()])
    for p in cfg.get("blocked_patterns", []):
        if re.search(p, joined, re.I):
            return "'%s' command matches blocked pattern /%s/" % (tool, p)
    if len(args) == 1 and args[0] in ("--version", "-v", "help", "--help", "-h"):
        return None
    if tool == "aws":
        profile = flag(args, "--profile") or env.get("AWS_PROFILE") or os.environ.get("AWS_PROFILE", "")
        if not profile:
            return "aws needs an allowed profile (--profile or AWS_PROFILE)"
        if not matches(profile, cfg.get("allowed_aws_profiles", [])):
            return "aws profile '%s' is not allowed for agents" % profile
        dev = cfg.get("devbox", {})
        if len(args) >= 2 and args[0] == "ec2" and re.match(
                r"(start|stop|reboot|terminate|modify|create|delete)-", args[1]):
            ids = re.findall(r"i-[0-9a-f]{8,17}", " ".join(args))
            if not ids or any(i != dev.get("instance_id") for i in ids):
                return "agents can change only the owner's devbox (%s)" % dev.get("instance_id")
    if tool in KUBE_TOOLS:
        ctx = flag(args, "--context", "--kube-context")
        if not ctx:
            return "%s needs --context with an allowed context" % tool
        if not matches(ctx, cfg.get("allowed_kube_contexts", [])):
            return "kube context '%s' is not allowed for agents" % ctx
    return None


def check_bash(cfg, cmd):
    low = cmd.lower()
    # Secrets and full credential files.
    for p in cfg.get("secret_paths", []):
        full = expand(p)
        if p in cmd or full in cmd:
            return "the command touches a protected credential path (%s)" % p
    for d in cfg.get("protected_dirs", []):
        full = expand(d)
        if (d in cmd or full in cmd) and re.search(r"\brm\b|\brmdir\b|\bmv\b|\bgit\b.*\b(reset\s+--hard|clean\b|filter-branch|checkout\s+--\s|restore\s)|\bfind\b.*-delete", cmd):
            return "agents do not delete, move or reset the crew folders (%s)" % d
    if re.search(r"git\s+(reset\s+--hard|clean\s+-\w*[fd])", cmd) and any(expand(d) in os.getcwd() for d in cfg.get("protected_dirs", [])):
        return "agents do not reset or clean the crew folders"
    guarded = set(cfg.get("guarded_tools", []))
    found = False
    for seg in segments(tokenize(cmd)):
        env, tool, args = split_segment(seg)
        if tool in guarded:
            found = True
            r = check_invocation(cfg, tool, args, env)
            if r:
                return r
        if tool == "make" and cfg.get("devbox", {}).get("terraform_dir_marker", "") in os.getcwd() \
                and any(a.startswith("tf_") for a in args):
            return "agents never run devbox Terraform (make tf_*)"
        if tool == "terraform" and cfg.get("devbox", {}).get("terraform_dir_marker", "") in cmd + os.getcwd():
            return "agents never run devbox Terraform"
        if tool == "git" and args[:1] == ["push"]:
            if any(a in ("-f", "--force", "--force-with-lease") or a.startswith("--force") or
                   (a.startswith("+") and len(a) > 1) for a in args):
                return "agents never force-push"
            for b in cfg.get("protected_branches", []):
                if any(a == b or a.endswith(":" + b) or a.endswith("/" + b) for a in args[1:]):
                    return "agents never push to %s" % b
        if tool == "gh" and len(args) >= 2:
            sub = " ".join(args[:2])
            if sub in ("pr merge", "pr close", "pr reopen", "workflow run", "workflow enable",
                       "workflow disable", "run rerun", "release create", "repo delete", "repo edit"):
                return "'gh %s' needs owner approval" % sub
            if sub == "pr review" and any(a in ("--approve", "-a", "--request-changes", "-r") for a in args):
                return "approving or requesting changes needs owner approval"
            if sub == "pr edit" and any(a.startswith(("--add-reviewer", "--remove-reviewer",
                                                      "--add-assignee", "--remove-assignee")) for a in args):
                return "changing reviewers or assignees needs owner approval"
            if sub == "pr ready" and "--undo" in args:
                return "changing the PR state needs owner approval"
            if sub in ("pr comment", "issue comment", "pr review") and cfg.get("gitops_repo", "") in cmd:
                if re.search(r"stategraph|\b(plan|apply)\b", cmd, re.I):
                    return "no Stategraph, plan or apply words in %s comments" % cfg["gitops_repo"]
        if tool == "gh" and args[:1] == ["api"] and re.search(r"/merges?\b|/merge\b|-X\s*(DELETE|PUT)|--method\s*(DELETE|PUT)", cmd):
            return "this GitHub API call can merge or delete; it needs owner approval"
    # Nested forms (bash -c "...", scripts): a guarded tool name next to a blocked pattern.
    words = set(re.split(r"[\s'\"`;&|()$<>{}]+", cmd))
    if found or any(os.path.basename(w) in guarded for w in words):
        for p in cfg.get("blocked_patterns", []):
            if re.search(p, cmd, re.I):
                return "the command uses a guarded tool and matches /%s/" % p
    return None


# ---------- MCP tools ----------

def load_state(cfg):
    try:
        with open(expand(cfg.get("state_file", "~/.local/state/agents/guard-state.json"))) as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def save_state(cfg, state):
    path = expand(cfg.get("state_file", "~/.local/state/agents/guard-state.json"))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        json.dump(state, f)


def check_mcp(cfg, tool, inp):
    parts = tool.split("__")
    server, name = (parts[1] if len(parts) > 1 else ""), (parts[-1] if parts else "")
    if not any(s in server for s in GUARDED_MCP_SERVERS):
        return None
    if "Slack" in server and name in SLACK_SEND:
        ch = inp.get("channel_id") or inp.get("channel") or ""
        if ch not in cfg.get("slack_allowed_channels", []):
            return "agents post only in the owner's agent channel (not %s)" % ch
        return None
    if "Atlassian" in server and name in JIRA_COMMENT:
        body = inp.get("commentBody") or inp.get("body") or inp.get("comment") or ""
        if isinstance(body, dict):
            body = json.dumps(body)
        if cfg.get("jira_comment_marker", "") not in str(body)[:80]:
            return "a Jira comment must start with %s" % cfg.get("jira_comment_marker")
        if inp.get("commentId"):
            return "editing an existing Jira comment needs owner approval"
        key = inp.get("issueIdOrKey") or inp.get("issueKey") or ""
        today = datetime.date.today().isoformat()
        state = load_state(cfg)
        done = state.setdefault("jira_comments", {})
        if done.get(key) == today:
            return "only one status comment per ticket per day (%s)" % key
        done[key] = today
        save_state(cfg, state)
        return None
    if any(h.lower() in name.lower() for h in WRITE_TOOL_HINTS):
        return "'%s' writes to %s; agents only read there" % (name, server)
    return None


def main():
    try:
        payload = json.load(sys.stdin)
    except ValueError:
        print("agent guard: cannot read the hook input; blocked to be safe", file=sys.stderr)
        return 2
    cfg, err = load_config()
    if cfg and "guard" in cfg:
        cfg = cfg["guard"]
    if err:
        print("agent guard: %s; blocked to be safe" % err, file=sys.stderr)
        return 2
    tool = payload.get("tool_name", "")
    inp = payload.get("tool_input") or {}
    if tool == "Bash":
        summary = inp.get("command", "")
        reason = check_bash(cfg, summary)
    elif tool.startswith("mcp__"):
        summary = tool + " " + json.dumps(inp)[:300]
        reason = check_mcp(cfg, tool, inp)
    elif tool in ("Read", "Edit", "Write", "MultiEdit"):
        summary = inp.get("file_path", "")
        reason = None
        for p in cfg.get("secret_paths", []):
            if expand(summary).startswith(expand(p)):
                reason = "this file is a protected credential path"
    else:
        return 0
    audit(cfg, tool, summary, reason is None, reason or "ok")
    if reason:
        print("Blocked by the agent guard: %s. Do not try another way. Tell the owner if the task needs it."
              % reason, file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
