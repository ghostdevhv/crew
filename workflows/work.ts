// Work pipeline: intake -> intake-item -> code-change / review-request -> pr-followup.
// Each workflow is off until `crew enable <name>`. Prompts are in ./prompts.
import { renameSync, existsSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import {
  COMPANY, CONFIG, SEATS, REVIEWER, MODELS, LIMITS, SCHEDULE,
  brief, onSeats, post, askBoth, requireEnabled,
} from "./lib/crew.ts";

const { workflow, step, agent, stop, title, tags, subject, every, store, start, within, sleep, pullRequests } = T3;

const S = Schema;
const clones: Record<string, string> = (CONFIG.code && CONFIG.code.clones) || {};
const repoPath = (repo: string) => clones[repo] || "";
const deepest = MODELS.claude.deepest;
const strong = MODELS.claude.strong;
const mid = MODELS.claude.mid;

const moveBrief = (from: string, to: string, id: string) =>
  Effect.sync(() => {
    const src = `${COMPANY}/briefs/${from}/${id}.md`;
    const dir = `${COMPANY}/briefs/${to}`;
    mkdirSync(dir, { recursive: true });
    if (existsSync(src)) renameSync(src, `${dir}/${id}.md`);
    return `${dir}/${id}.md`;
  });

const commit = (msg: string) =>
  Effect.sync(() => {
    try {
      execFileSync("git", ["-C", COMPANY, "add", "-A"]);
      if (!execFileSync("git", ["-C", COMPANY, "status", "--porcelain"]).toString().trim()) return "clean";
      execFileSync("git", ["-C", COMPANY, "commit", "-qm", msg]);
      return "committed";
    } catch (e) {
      return `commit failed: ${String(e).slice(0, 160)}`;
    }
  });

// ---------------------------------------------------------------- schemas
const Item = S.Struct({
  id: S.String,             // stable id, for example "jira:ABC-12" or "slack:C123/1712.33"
  kind: S.Literals(["work", "review", "question"]),
  title: S.String,
  source: S.String,         // link to the source
  requester: S.String,
  urgent: S.Boolean,
  project: S.String,        // proposed project slug, or "unknown"
  size: S.Literals(["small", "medium", "large"]),
  route: S.Literals(["agents", "owner"]),
  repo: S.String,           // repo name, or "" if none
  reason: S.String,         // one line: why this size and route
  briefFile: S.String,      // path of the brief in briefs/new/
});
const Collected = S.Struct({ items: S.Array(Item), problems: S.Array(S.String) });

const Task = S.Struct({
  id: S.String, title: S.String, repo: S.String, size: S.String,
  large: S.Boolean, briefFile: S.String, threadTs: S.NullOr(S.String), source: S.String,
});
const Context = S.Struct({ contextFile: S.String, conflicts: S.Array(S.String) });
const Plan = S.Struct({ planFile: S.String, summary: S.String, needsApproval: S.Boolean, why: S.String });
const Built = S.Struct({ branch: S.String, worktree: S.String, summary: S.String, checksPassed: S.Boolean });
const Tested = S.Struct({ passed: S.Boolean, evidenceFile: S.String, summary: S.String });
const Verdict = S.Struct({ verdict: S.Literals(["ship", "fix", "start-over"]), findingsFile: S.String, summary: S.String });
const Opened = S.Struct({ prUrl: S.String });
const Note = S.Struct({ notes: S.String });
const ProjectMatch = S.Struct({ slug: S.String, isNew: S.Boolean, reason: S.String, questions: S.Array(S.String) });

const PrJob = S.Struct({ prUrl: S.String, repo: S.String, threadTs: S.NullOr(S.String), title: S.String });
const Handled = S.Struct({ actions: S.Array(S.String), needsOwner: S.Array(S.String), pushed: S.Boolean });
const PrState = S.Struct({ state: S.String, fingerprint: S.String });
const Review = S.Struct({ prUrl: S.String, repo: S.String, threadTs: S.NullOr(S.String), title: S.String });
const Draft = S.Struct({ draftFile: S.String, summary: S.String, blocking: S.Number });

// ---------------------------------------------------------------- pr-followup
export const prFollowup = workflow(
  "pr-followup",
  { version: 1, payload: PrJob },
  Effect.fn(function* (job, run) {
    yield* requireEnabled("pr-followup");
    yield* title(`Follow-up ${job.title}`);
    yield* subject(job.prUrl);
    yield* tags(["pr-followup"]);
    const project = repoPath(job.repo);
    if (!project) return yield* stop(`no local clone for ${job.repo} in config.json code.clones`);
    const last = store.entry(`prf/${run.id}/fingerprint`, S.String);

    for (let i = 1; i <= 300; i++) {
      yield* sleep(`nap-${i}`, "30 minutes");
      const now = yield* step(
        `read-${i}`,
        { returns: PrState },
        Effect.gen(function* () {
          const pr = yield* pullRequests.read({ project, url: job.prUrl });
          const p: any = pr;
          const fp = JSON.stringify([p.state, p.checks, (p.reviews || []).length, (p.comments || []).length, p.updatedAt]);
          return { state: String(p.state), fingerprint: fp };
        }),
      );
      if (now.state === "merged" || now.state === "closed") {
        yield* post(`ended-${i}`, `🏁 ${job.title}: pull request ${now.state}. <${job.prUrl}|PR>`, job.threadTs);
        return { state: now.state };
      }
      const changed = yield* step(
        `changed-${i}`,
        { returns: S.Boolean },
        Effect.gen(function* () {
          const prev = yield* last.get;
          if (Option.isSome(prev) && prev.value === now.fingerprint) return false;
          yield* last.set(now.fingerprint);
          return true;
        }),
      );
      if (!changed) continue;
      const h = yield* onSeats(
        `handle-${i}`,
        strong,
        brief("pr-followup.md", { PR_URL: job.prUrl, REPO_PATH: project, THREAD_TS: job.threadTs }),
        Handled,
        { project, workspace: { type: "worktree", baseRef: "HEAD" }, timeout: "90 minutes" },
      );
      if (h.needsOwner.length > 0) {
        yield* post(`owner-${i}`, `🔔 ${job.title} needs you:\n• ${h.needsOwner.join("\n• ")}`, job.threadTs);
      }
    }
    return yield* stop("follow-up limit reached");
  }),
);

// ---------------------------------------------------------------- review-request
export const reviewRequest = workflow(
  "review-request",
  { version: 1, payload: Review, asks: { review: "Review to post" } },
  Effect.fn(function* (r, run) {
    yield* requireEnabled("review-request");
    yield* title(`Review ${r.title}`);
    yield* subject(r.prUrl);
    yield* tags(["review-request"]);
    const project = repoPath(r.repo) || COMPANY;
    const [codex, sec] = yield* Effect.all(
      [
        agent.try("codex-review", {
          project, runtimeMode: "auto", timeout: "60 minutes",
          model: { instanceId: REVIEWER, model: MODELS.codex.strong },
          brief: brief("review-request.md", { PR_URL: r.prUrl, ROLE: "code-review" }),
          returns: Draft,
        }),
        agent.try("security-review", {
          project, runtimeMode: "auto", timeout: "60 minutes",
          model: { instanceId: SEATS[0], model: strong },
          brief: brief("review-request.md", { PR_URL: r.prUrl, ROLE: "security-review" }),
          returns: Draft,
        }),
      ],
      { concurrency: 2 },
    );
    const files = [codex, sec].filter((x) => x.outcome === "done").map((x: any) => x.value.draftFile);
    if (files.length === 0) return yield* stop("both reviews failed");
    const merged = yield* onSeats("merge-drafts", mid, brief("review-merge.md", { PR_URL: r.prUrl, DRAFTS: files }), Draft);
    const top = yield* post("post-draft", `👀 Review draft for <${r.prUrl}|${r.title}>: ${merged.summary}\nDraft: ${merged.draftFile}\nReply "post", "skip", or type changes.`, r.threadTs);
    const answer = yield* askBoth(run, "approve-review", {
      kind: "review",
      title: `Post the review on ${r.title}? ${merged.summary}`,
      choices: ["post", "skip", { value: "change", description: "Type the changes.", requireReason: true }],
      threadTs: r.threadTs || top.ts,
      timeout: "3 days",
    });
    if (Option.isNone(answer) || answer.value.choice === "skip") return yield* stop("not posted");
    yield* onSeats(
      "post-review",
      mid,
      brief("review-post.md", { PR_URL: r.prUrl, DRAFT_FILE: merged.draftFile, CHANGES: answer.value.reason || "" }),
      Note,
      { project },
    );
    return { posted: true };
  }),
);

// ---------------------------------------------------------------- code-change
export const codeChange = workflow(
  "code-change",
  { version: 1, payload: Task, concurrency: LIMITS.parallel_tasks, asks: { plan: "Plan approval", task: "Task decision" } },
  Effect.fn(function* (t, run) {
    yield* requireEnabled("code-change");
    yield* title(`Task ${t.title}`);
    yield* tags(["code-change", t.repo]);
    const project = repoPath(t.repo);
    if (!project) return yield* stop(`no local clone for ${t.repo} in config.json code.clones`);

    const briefFile = yield* step("claim", { returns: S.String }, moveBrief("backlog", "active", t.id));
    let threadTs = t.threadTs;
    if (!threadTs) {
      const top = yield* post("start", `🛠️ Started: ${t.title} (${t.repo}, ${t.size}). <${t.source}|source>`);
      threadTs = top.ts;
    }

    const ctx = yield* onSeats("context", strong,
      brief("code-context.md", { TASK_ID: t.id, BRIEF_FILE: briefFile, REPO: t.repo, REPO_PATH: project }), Context, { project });
    if (ctx.conflicts.length > 0) {
      yield* post("conflicts", `⚠️ Conflicts found:\n• ${ctx.conflicts.join("\n• ")}\nContext: ${ctx.contextFile}`, threadTs);
      const a = yield* askBoth(run, "conflicts-ok", {
        kind: "task", title: `${t.title}: conflicts found. Continue?`,
        choices: ["continue", "stop", { value: "answer", description: "Type the answer.", requireReason: true }],
        threadTs, timeout: "3 days",
      });
      if (Option.isNone(a) || a.value.choice === "stop") return yield* stop("stopped at conflicts");
    }

    let plan = yield* onSeats("plan", t.large ? deepest : strong,
      brief("code-plan.md", { TASK_ID: t.id, BRIEF_FILE: briefFile, CONTEXT_FILE: ctx.contextFile, LARGE: t.large }), Plan, { project });
    for (let round = 1; round <= 2 && (t.large || plan.needsApproval); round++) {
      yield* post(`plan-post-${round}`, `📋 Plan: ${plan.summary}\nWhy approval: ${plan.why}\nFile: ${plan.planFile}\nReply "approve", "stop", or type changes.`, threadTs);
      const a = yield* askBoth(run, `plan-ok-${round}`, {
        kind: "plan", title: `Approve the plan for ${t.title}?`,
        choices: ["approve", "stop", { value: "change", description: "Type the changes.", requireReason: true }],
        threadTs, timeout: "3 days",
      });
      if (Option.isNone(a) || a.value.choice === "stop") return yield* stop("plan not approved");
      if (a.value.choice === "approve") break;
      plan = yield* onSeats(`replan-${round}`, t.large ? deepest : strong,
        brief("code-plan.md", { TASK_ID: t.id, BRIEF_FILE: briefFile, CONTEXT_FILE: ctx.contextFile, LARGE: t.large, CHANGES: a.value.reason || "" }), Plan, { project });
    }
    if (!t.large && !plan.needsApproval) yield* post("plan-info", `📋 Plan (no approval needed): ${plan.summary}`, threadTs);

    const result = yield* within(`repo-${t.repo}`, { limit: LIMITS.per_repo_tasks },
      Effect.gen(function* () {
        const build = yield* agent("build", {
          project, runtimeMode: "auto", timeout: `${LIMITS.task_timebox_hours} hours`,
          workspace: { type: "worktree", baseRef: "HEAD" },
          model: { instanceId: SEATS[0], model: strong },
          brief: brief("code-build.md", { TASK_ID: t.id, PLAN_FILE: plan.planFile, CONTEXT_FILE: ctx.contextFile, REPO: t.repo }),
          returns: Built,
        });
        const test = yield* agent("test", {
          thread: build.thread, timeout: "2 hours",
          brief: brief("code-test.md", { TASK_ID: t.id, REPO: t.repo, WORKTREE: build.value.worktree }),
          returns: Tested,
        });
        yield* post("tested", `🧪 Tests: ${test.value.passed ? "pass" : "fail"}. ${test.value.summary}`, threadTs);

        let shipped = false;
        let last = "";
        for (let round = 1; round <= LIMITS.review_rounds; round++) {
          const [rv, sv] = yield* Effect.all([
            agent.try(`review-${round}`, {
              project: build.value.worktree, runtimeMode: "auto", timeout: "60 minutes",
              model: { instanceId: REVIEWER, model: MODELS.codex.strong },
              brief: brief("code-review.md", { TASK_ID: t.id, WORKTREE: build.value.worktree, CONTEXT_FILE: ctx.contextFile, ROLE: "code-review" }),
              returns: Verdict,
            }),
            agent.try(`security-${round}`, {
              project: build.value.worktree, runtimeMode: "auto", timeout: "60 minutes",
              model: { instanceId: SEATS[SEATS.length - 1], model: t.large ? deepest : strong },
              brief: brief("code-review.md", { TASK_ID: t.id, WORKTREE: build.value.worktree, CONTEXT_FILE: ctx.contextFile, ROLE: "security-review" }),
              returns: Verdict,
            }),
          ], { concurrency: 2 });
          const verdicts = [rv, sv].map((x: any) => (x.outcome === "done" ? x.value : { verdict: "fix", findingsFile: "", summary: `review failed: ${x.reason}` }));
          last = verdicts.map((v: any) => `${v.verdict}: ${v.summary}`).join(" | ");
          yield* post(`verdict-${round}`, `🔍 Review round ${round}: ${last}`, threadTs);
          if (verdicts.every((v: any) => v.verdict === "ship")) { shipped = true; break; }
          if (verdicts.some((v: any) => v.verdict === "start-over")) break;
          yield* agent(`fix-${round}`, {
            thread: build.thread, timeout: "2 hours",
            brief: brief("code-fix.md", { FINDINGS: verdicts.map((v: any) => v.findingsFile).filter(Boolean) }),
            returns: Tested,
          });
        }
        return { build: build.value, buildThread: build.thread, test: test.value, shipped, last };
      }));

    if (!result.shipped) {
      const a = yield* askBoth(run, "not-shipped", {
        kind: "task", title: `${t.title}: reviews did not pass (${result.last}). What now?`,
        choices: ["open the PR anyway", "stop", { value: "guide", description: "Type guidance.", requireReason: true }],
        threadTs, timeout: "3 days",
      });
      if (Option.isNone(a) || a.value.choice !== "open the PR anyway") return yield* stop("reviews did not pass");
    }

    const opened = yield* agent("open-pr", {
      thread: result.buildThread, timeout: "30 minutes",
      brief: brief("code-open-pr.md", { TASK_ID: t.id, SOURCE: t.source, EVIDENCE_FILE: result.test.evidenceFile }),
      returns: Opened,
    });
    yield* post("pr", `✅ Pull request ready for review: <${opened.value.prUrl}|${t.title}>`, threadTs);
    yield* step("follow", { returns: S.Void },
      Effect.asVoid(start(prFollowup, { prUrl: opened.value.prUrl, repo: t.repo, threadTs, title: t.title }, { key: `prf/${opened.value.prUrl}/` })));
    yield* onSeats("wrap-up", mid, brief("code-wrap-up.md", { TASK_ID: t.id, PR_URL: opened.value.prUrl, CONTEXT_FILE: ctx.contextFile }), Note);
    yield* step("done", { returns: S.String }, moveBrief("active", "done", t.id));
    yield* step("commit", { returns: S.String }, commit(`task ${t.id}: pull request opened`));
    return { prUrl: opened.value.prUrl };
  }),
);

// ---------------------------------------------------------------- intake-item
export const intakeItem = workflow(
  "intake-item",
  { version: 2, payload: Item, asks: { intake: "New request", project: "New project" } },
  Effect.fn(function* (it, run) {
    yield* title(`${it.urgent ? "🔴 " : ""}${it.title}`);
    yield* tags(["intake", it.kind]);
    const proj = yield* onSeats("project", mid, brief("project-match.md", { ITEM: it }), ProjectMatch);
    const top = yield* post("announce",
      `${it.urgent ? "🔴 *urgent* · " : ""}🆕 *${it.title}*\nFrom ${it.requester} · <${it.source}|source>\n` +
      `Project: *${proj.slug}*${proj.isNew ? " (new project, made now)" : ""}. ${proj.reason}\n` +
      `Proposed: ${it.size} · ${it.route === "agents" ? "agents can take it" : "for you"}. ${it.reason}\n` +
      (proj.isNew ? `*First, anything special for ${proj.slug}?*\n• ${proj.questions.join("\n• ")}\nReply "nothing special" or type notes.\n\n*Then reply with one:*\n` : "*Reply with one:*\n") +
      `• *go*: agents plan and build. They ask you only for sensitive changes.\n` +
      `• *go large*: agents write a plan first and wait for your OK.\n` +
      `• *mine*: you do it. It goes to your action items.\n` +
      `• *skip*: not needed. It is archived.\n` +
      `Also: "project: <name>" (move it) · "urgent" · "not urgent"`);
    if (proj.isNew) {
      const n = yield* askBoth(run, "project-notes", {
        kind: "project",
        title: `New project ${proj.slug}: anything special to look for?`,
        choices: ["nothing special", { value: "notes", description: "Type channels, meetings, repos, people or rules.", requireReason: true }],
        threadTs: top.ts,
        timeout: "2 days",
      });
      const notes = Option.isSome(n) ? (n.value.reason || n.value.choice) : "no answer";
      yield* onSeats("project-notes-record", mid, brief("project-notes.md", { SLUG: proj.slug, NOTES: notes, QUESTIONS: proj.questions }), Note);
    }
    const a = yield* askBoth(run, "decide", {
      kind: "intake",
      title: `${it.urgent ? "URGENT · " : ""}${it.title} (${it.kind}, ${it.size})`,
      choices: ["go", "go large", "mine", "skip", { value: "reply", description: "Type a project, urgency or other answer.", requireReason: true }],
      threadTs: top.ts,
      timeout: "7 days",
    });
    const choice = Option.isSome(a) ? a.value.choice : "timeout";
    const note = Option.isSome(a) ? a.value.reason || "" : "";
    yield* onSeats("record", mid, brief("intake-record.md", { ITEM: it, CHOICE: choice, NOTE: note }), Note);
    if (choice !== "go" && choice !== "go large") {
      yield* step("commit", { returns: S.String }, commit(`intake ${it.id}: ${choice}`));
      return { choice };
    }
    yield* step("backlog", { returns: S.String }, moveBrief("new", "backlog", it.id.replace(/[^A-Za-z0-9._-]/g, "_")));
    const id = it.id.replace(/[^A-Za-z0-9._-]/g, "_");
    yield* step("start", { returns: S.Void }, Effect.asVoid(
      it.kind === "review"
        ? start(reviewRequest, { prUrl: it.source, repo: it.repo, threadTs: top.ts, title: it.title }, { key: `review/${id}/` })
        : start(codeChange, {
            id, title: it.title, repo: it.repo, size: it.size, large: choice === "go large" || it.size === "large",
            briefFile: `${COMPANY}/briefs/backlog/${id}.md`, threadTs: top.ts, source: it.source,
          }, { key: `task/${id}/` }),
    ));
    return { choice, started: it.kind };
  }),
);

// ---------------------------------------------------------------- intake
const seenKey = (id: string) => store.entry(`intake/seen/${id}`, S.String);
const sinceKey = store.entry("intake/since", S.String);

workflow(
  "intake",
  { version: 1, payload: T3.Tick, triggers: [every(SCHEDULE.intake_every || "1 hour")], concurrency: 1 },
  Effect.fn(function* () {
    yield* requireEnabled("intake");
    const since = yield* step("since", { returns: S.String }, Effect.gen(function* () {
      const v = yield* sinceKey.get;
      return Option.isSome(v) ? v.value : new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    }));
    const found = yield* onSeats("collect", mid, brief("intake-collect.md", { SINCE: since }), Collected, { timeout: "45 minutes" });
    const fresh = yield* step("dedupe", { returns: S.Array(Item) }, Effect.gen(function* () {
      const out = [];
      for (const it of found.items) {
        const seen = yield* seenKey(it.id).get;
        if (Option.isNone(seen)) { yield* seenKey(it.id).set(new Date().toISOString()); out.push(it); }
      }
      yield* sinceKey.set(new Date().toISOString());
      return out;
    }));
    yield* title(`Intake: ${fresh.length} new`);
    yield* step("fan-out", { returns: S.Void }, Effect.gen(function* () {
      for (const it of fresh) yield* start(intakeItem, it, { key: `item/${it.id}/` });
    }));
    return { new: fresh.length, problems: found.problems };
  }),
);
