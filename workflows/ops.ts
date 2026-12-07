// Scheduled crew workflows: slack-answers, summaries, tracker-updates, nightly-review, weekly-cleanup.
// Each one is off until `crew enable <name>`.
import { execFileSync } from "node:child_process";
import { COMPANY, SCHEDULE, MODELS, brief, onSeats, post, askBoth, requireEnabled, OpenQuestion } from "./lib/crew.ts";

const { workflow, step, title, tags, every, daily, store, signal, runs, Tick } = T3;
const S = Schema;
const mid = MODELS.claude.mid;
const fast = MODELS.claude.fast;
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: SCHEDULE.timezone || "UTC" });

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

// ---------------------------------------------------------------- slack-answers
// Reads owner replies in the Slack threads of open questions and answers them.
const Answer = S.Struct({ runId: S.String, wait: S.String, choice: S.String, reason: S.String });
const Answers = S.Struct({ answers: S.Array(Answer) });

workflow(
  "slack-answers",
  { version: 1, payload: Tick, triggers: [every("10 minutes")], concurrency: 1 },
  Effect.fn(function* () {
    yield* requireEnabled("slack-answers");
    const open = yield* step("open", { returns: S.Array(OpenQuestion) }, Effect.gen(function* () {
      const rows = yield* store.entries("crew/open/", OpenQuestion);
      return rows.map((r) => r.value);
    }));
    if (open.length === 0) return yield* T3.skip("no open questions");
    yield* title(`Slack answers: ${open.length} open`);
    const found = yield* onSeats("read", fast, brief("slack-answers.md", { OPEN: open }), Answers, { timeout: "15 minutes" });
    const sent = yield* step("signal", { returns: S.Number }, Effect.gen(function* () {
      let n = 0;
      for (const a of found.answers) {
        yield* signal({ runId: a.runId, wait: a.wait }, { choice: a.choice, reason: a.reason || undefined });
        yield* store.entry(`crew/open/${a.runId}/${a.wait}`, OpenQuestion).delete;
        n++;
      }
      return n;
    }));
    return { answered: sent };
  }),
);

// ---------------------------------------------------------------- summaries
const Summary = S.Struct({ text: S.String, empty: S.Boolean });
const RunRow = S.Struct({ id: S.String, workflow: S.String, title: S.String, status: S.String, detail: S.String });

for (const at of SCHEDULE.summaries || []) {
  const name = `summary-${at.replace(":", "")}`;
  workflow(
    name,
    { version: 1, payload: Tick, triggers: [daily(at)], concurrency: 1 },
    Effect.fn(function* () {
      yield* requireEnabled("summaries");
      yield* title(`Summary ${at}`);
      const active = yield* step("runs", { returns: S.Array(RunRow) }, Effect.gen(function* () {
        const rows: any[] = yield* runs({});
        return rows
          .filter((r) => ["code-change", "pr-followup", "review-request", "intake-item"].includes(String(r.workflow)))
          .filter((r) => !["completed", "cancelled", "skipped"].includes(r.status) || (r.endedAt && Date.now() - Date.parse(r.endedAt) < 12 * 3600 * 1000))
          .slice(0, 40)
          .map((r) => ({ id: r.id, workflow: String(r.workflow), title: r.title || "", status: r.status, detail: r.detail || "" }));
      }));
      const sum = yield* onSeats("write", mid, brief("summary.md", { AT: at, RUNS: active }), Summary, { timeout: "20 minutes" });
      if (sum.empty) return yield* T3.skip("nothing to report");
      yield* post("post", sum.text);
      return { items: active.length };
    }),
  );
}

// ---------------------------------------------------------------- tracker-updates
workflow(
  "tracker-updates",
  { version: 1, payload: Tick, triggers: [daily(SCHEDULE.jira_daily_update || "19:00")], concurrency: 1 },
  Effect.fn(function* () {
    yield* requireEnabled("tracker-updates");
    yield* title(`Tracker updates ${today()}`);
    const r = yield* onSeats("update", mid, brief("tracker-updates.md", { DATE: today() }), S.Struct({ commented: S.Number, notes: S.String }), { timeout: "45 minutes" });
    return r;
  }),
);

// ---------------------------------------------------------------- nightly-review
workflow(
  "nightly-review",
  { version: 1, payload: Tick, triggers: [daily(SCHEDULE.nightly_review || "23:00")], concurrency: 1 },
  Effect.fn(function* () {
    yield* requireEnabled("nightly-review");
    const d = yield* step("date", { returns: S.String }, Effect.sync(today));
    yield* title(`Nightly review ${d}`);
    const r = yield* onSeats("review", mid, brief("nightly-review.md", { DATE: d }), S.Struct({ proposals: S.Number, file: S.String }), { timeout: "60 minutes" });
    yield* step("commit", { returns: S.String }, commit(`nightly review ${d}`));
    if (r.proposals > 0) yield* post("post", `🌙 ${r.proposals} proposed changes to memory and skills for ${d}. The morning check-in asks you about them. File: ${r.file}`);
    return r;
  }),
);

// ---------------------------------------------------------------- weekly-cleanup
const [wday, wtime] = String(SCHEDULE.weekly_cleanup || "Sun 10:00").split(" ");
const dayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(wday);

workflow(
  "weekly-cleanup",
  { version: 1, payload: Tick, triggers: [daily(wtime || "10:00", { weekdays: [dayIndex < 0 ? 0 : dayIndex] })], concurrency: 1, asks: { cleanup: "Weekly cleanup" } },
  Effect.fn(function* (_tick, run) {
    yield* requireEnabled("weekly-cleanup");
    const d = yield* step("date", { returns: S.String }, Effect.sync(today));
    yield* title(`Weekly cleanup ${d}`);
    const found = yield* onSeats("scan", mid, brief("weekly-cleanup.md", { DATE: d }), S.Struct({ questions: S.Array(S.String), file: S.String }), { timeout: "60 minutes" });
    if (found.questions.length === 0) return yield* T3.skip("memory is clean");
    const top = yield* post("post", `🧹 *Weekly cleanup ${d}*\n${found.questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}\nReply in this thread, for example "2: still true".`);
    const a = yield* askBoth(run, "answers", {
      kind: "cleanup", title: `Weekly cleanup ${d}: ${found.questions.length} questions`,
      choices: [{ value: "answers", description: "Type numbered answers.", requireReason: true }, "skip"],
      threadTs: top.ts, timeout: "3 days",
    });
    if (Option.isNone(a) || a.value.choice === "skip") return { answered: false };
    yield* onSeats("apply", mid, brief("weekly-cleanup-apply.md", { DATE: d, FILE: found.file, ANSWERS: a.value.reason || "" }), S.Struct({ changed: S.Number }));
    yield* step("commit", { returns: S.String }, commit(`weekly cleanup ${d}`));
    return { answered: true };
  }),
);

// ---------------------------------------------------------------- ask-test
// Setup check for slack-answers: posts a question and waits for a reply in its Slack thread.
workflow(
  "ask-test",
  { version: 1, payload: S.Struct({ note: S.optional(S.String) }), asks: { test: "Setup test" } },
  Effect.fn(function* (_p, run) {
    yield* title("Slack answers test");
    const top = yield* post("post", "🧪 crew test: reply *yes* or *no* in this thread. slack-answers reads it within 10 minutes.");
    const a = yield* askBoth(run, "answer", { kind: "test", title: "Setup test: reply yes or no in the Slack thread", choices: ["yes", "no"], threadTs: top.ts, timeout: "1 day" });
    const got = Option.isSome(a) ? a.value.choice : "timeout";
    yield* post("result", `🧪 Got your answer: *${got}*. slack-answers works.`, top.ts);
    return { answer: got };
  }),
);
