#!/usr/bin/env python3
"""Build agent-only AWS config and kubeconfig that hold only allowed entries.

Usage:
  build_agent_creds.py --out ~/.agents/creds --aws-profiles a,b --kube-contexts 'predeploy-*'
It prints names only, never values. Standard library only (macOS system Python 3.9+).
"""
import argparse
import fnmatch
import json
import os
import subprocess
import sys


def parse_ini(text):
    sections, cur = [], None
    for line in text.splitlines():
        s = line.strip()
        if s.startswith("[") and s.endswith("]"):
            cur = {"header": s[1:-1].strip(), "lines": [], "keys": {}}
            sections.append(cur)
        elif cur is not None:
            cur["lines"].append(line)
            if "=" in s and not s.startswith(("#", ";")):
                k, v = s.split("=", 1)
                cur["keys"][k.strip()] = v.split("#", 1)[0].strip()
    return sections


def profile_name(header):
    if header == "default":
        return "default"
    if header.startswith("profile "):
        return header[len("profile "):].strip()
    return None


def write_private(path, text):
    tmp = path + ".tmp"
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write(text)
    os.replace(tmp, path)


def build_aws(src, allowed):
    secs = parse_ini(open(src).read())
    by_name = {profile_name(s["header"]): s for s in secs if profile_name(s["header"])}
    keep = {n for n in by_name if any(fnmatch.fnmatchcase(n, p) for p in allowed)}
    missing = [p for p in allowed if not any(fnmatch.fnmatchcase(n, p) for n in by_name)]
    extra = set()
    queue = list(keep)
    while queue:
        src_p = by_name[queue.pop()]["keys"].get("source_profile")
        if src_p and src_p not in keep and src_p in by_name:
            keep.add(src_p)
            extra.add(src_p)
            queue.append(src_p)
    others = set()
    for n in keep:
        k = by_name[n]["keys"]
        if k.get("sso_session"):
            others.add("sso-session " + k["sso_session"])
        if k.get("services"):
            others.add("services " + k["services"])
    out = ["# Agent-only AWS config. Built by build_agent_creds.py. Allowed profiles only."]
    for s in secs:
        n = profile_name(s["header"])
        if (n and n in keep) or (not n and s["header"] in others):
            out.append("\n[%s]" % s["header"])
            out.extend(l for l in s["lines"] if l.strip())
    return "\n".join(out) + "\n", sorted(keep), sorted(extra), missing


def build_kube(patterns, kubectl):
    raw = subprocess.run([kubectl, "config", "view", "--raw", "-o", "json"],
                         capture_output=True, text=True, timeout=20, check=True).stdout
    doc = json.loads(raw)
    name = lambda x: x.get("name", "")
    ctxs = [c for c in doc.get("contexts") or [] if any(fnmatch.fnmatchcase(name(c), p) for p in patterns)]
    clusters = {c["context"].get("cluster") for c in ctxs}
    users = {c["context"].get("user") for c in ctxs}
    out = {
        "apiVersion": "v1", "kind": "Config", "preferences": {},
        "current-context": sorted(name(c) for c in ctxs)[0] if ctxs else "",
        "contexts": ctxs,
        "clusters": [c for c in doc.get("clusters") or [] if name(c) in clusters],
        "users": [u for u in doc.get("users") or [] if name(u) in users],
    }
    # Warn when a kept user signs in with an AWS profile that is not in the agent config.
    profiles = []
    for u in out["users"]:
        ex = (u.get("user") or {}).get("exec") or {}
        args = ex.get("args") or []
        for i, a in enumerate(args):
            if a == "--profile" and i + 1 < len(args):
                profiles.append((name(u), args[i + 1]))
        for e in ex.get("env") or []:
            if e.get("name") == "AWS_PROFILE":
                profiles.append((name(u), e.get("value")))
    return json.dumps(out, indent=2), sorted(name(c) for c in ctxs), profiles


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--aws-profiles", default="")
    ap.add_argument("--kube-contexts", default="")
    ap.add_argument("--aws-config", default=os.path.expanduser("~/.aws/config"))
    ap.add_argument("--kubectl", default="kubectl")
    a = ap.parse_args()
    out = os.path.expanduser(a.out)
    os.makedirs(out, mode=0o700, exist_ok=True)
    os.chmod(out, 0o700)
    profiles = [p for p in a.aws_profiles.split(",") if p]
    if profiles:
        text, kept, extra, missing = build_aws(a.aws_config, profiles)
        write_private(os.path.join(out, "aws-config"), text)
        write_private(os.path.join(out, "aws-credentials"), "# Agent-only AWS credentials. Empty on purpose.\n")
        print("AWS profiles kept: %s" % ", ".join(kept))
        if extra:
            print("! kept only because an allowed profile uses them as source_profile: %s" % ", ".join(extra))
        if missing:
            print("! allowed but not found: %s" % ", ".join(missing))
    pats = [p for p in a.kube_contexts.split(",") if p]
    if pats:
        text, ctxs, uprof = build_kube(pats, a.kubectl)
        write_private(os.path.join(out, "kubeconfig"), text)
        print("kube contexts kept (%d): %s" % (len(ctxs), ", ".join(ctxs)))
        bad = [(u, p) for u, p in uprof if p not in profiles]
        for u, p in bad:
            print("! kube user %s signs in with AWS profile %s, which agents do not have" % (u, p))
    return 0


if __name__ == "__main__":
    sys.exit(main())
