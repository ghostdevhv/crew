// Morning check-in: gather -> report -> questions -> record -> commit.
// Company values come from ~/crew-company/config.json (or $CREW_COMPANY/config.json).
// A company can override a prompt by putting a file with the same name in ~/crew-company/workflows/prompts/.
// Slack posting is off until the store key "checkin/post-to-slack" is true.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";

const { workflow, step, agent, ask, stop, title, tags, daily, Tick, store } = T3;

const HOME = homedir();
const COMPANY = process.env.CREW_COMPANY || `${HOME}/crew-company`;
const CREW = process.env.CREW_HOME || `${HOME}/crew`;
const CONFIG = JSON.parse(readFileSync(`${COMPANY}/config.json`, "utf8"));
const SEATS = CONFIG.accounts.builder;
const MODELS = CONFIG.models.claude;
const CHECKIN_AT = CONFIG.schedule.checkin || "08:00";
const ANSWERS_UNTIL = CONFIG.schedule.questions_wait_until || "20:00";
const TZ = CONFIG.schedule.timezone || "UTC";

const prompt = (file) =>
  existsSync(`${COMPANY}/workflows/prompts/${file}`)
    ? `${COMPANY}/workflows/prompts/${file}`
    : `${CREW}/workflows/prompts/${file}`;

const lastSuccess = store.entry("checkin/last-success", Schema.String);
const postToSlack = store.entry("checkin/post-to-slack", Schema.Boolean);

const Plan = Schema.Struct({
  since: Schema.String,
  today: Schema.String,
  post: Schema.Boolean,
  answerWindow: Schema.String,
});
const Gathered = Schema.Struct({
  reportFile: Schema.String,
  questions: Schema.Array(Schema.String),
  focus: Schema.Array(Schema.String),
  problems: Schema.Array(Schema.String),
});
const Reported = Schema.Struct({
  posted: Schema.Boolean,
  parentTs: Schema.NullOr(Schema.String),
  preview: Schema.String,
});
const Recorded = Schema.Struct({
  recorded: Schema.Number,
  open: Schema.Number,
  notes: Schema.String,
});

// Run an agent step on the first seat; if it fails (for example a usage limit), run it on the next seat.
const onSeats = (name, model, brief, returns, timeout) =>
  Effect.gen(function* () {
    const base = { project: COMPANY, brief, returns, timeout, runtimeMode: "auto" };
    let last = "no seats configured";
    for (let i = 0; i < SEATS.length; i++) {
      const r = yield* agent.try(i === 0 ? name : `${name}-seat${i + 1}`, {
        ...base,
        model: { instanceId: SEATS[i], model },
      });
      if (r.outcome === "done") return r.value;
      last = r.reason;
    }
    return yield* stop(`${name} failed on all seats: ${last}`);
  });

const brief = (file, inputs) =>
  `Read ${prompt(file)} and follow it exactly. The company folder is ${COMPANY}.\nInputs:\n` +
  Object.entries(inputs)
    .map(([k, v]) => `- ${k}: ${typeof v === "string" ? v : JSON.stringify(v)}`)
    .join("\n");

workflow(
  "daily-checkin",
  {
    version: 2,
    payload: Tick,
    triggers: [daily(CHECKIN_AT)],
    concurrency: 1,
    asks: { checkin: "Morning check-in" },
  },
  Effect.fn(function* () {
    const plan = yield* step(
      "plan",
      { returns: Plan },
      Effect.gen(function* () {
        const last = yield* lastSuccess.get;
        const post = yield* postToSlack.get;
        const now = new Date();
        const local = new Date(now.toLocaleString("en-US", { timeZone: TZ }));
        const today = now.toLocaleDateString("en-CA", { timeZone: TZ });
        const since = Option.isSome(last)
          ? last.value
          : new Date(now.getTime() - 24 * 3600 * 1000).toISOString();
        const [h, m] = ANSWERS_UNTIL.split(":").map(Number);
        const minutesLeft = h * 60 + m - (local.getHours() * 60 + local.getMinutes());
        return {
          since,
          today,
          post: Option.isSome(post) ? post.value : false,
          answerWindow: `${Math.max(minutesLeft, 60)} minutes`,
        };
      }),
    );
    yield* title(`Check-in ${plan.today}${plan.post ? "" : " (preview)"}`);
    yield* tags(["checkin"]);

    const gathered = yield* onSeats(
      "gather",
      MODELS.mid,
      brief("daily-checkin-gather.md", { SINCE: plan.since, TODAY: plan.today }),
      Gathered,
      "90 minutes",
    );

    const reported = yield* onSeats(
      "report",
      MODELS.strong,
      brief("daily-checkin-report.md", { TODAY: plan.today, REPORT_FILE: gathered.reportFile, POST: plan.post }),
      Reported,
      "30 minutes",
    );

    let answersT3 = "";
    if (gathered.questions.length > 0) {
      const answer = yield* ask("answers", {
        kind: "checkin",
        title: `Check-in ${plan.today}: ${gathered.questions.length} questions. Answer in the Slack thread, or type answers here.`,
        choices: [
          { value: "answers", description: "Type the answers in the reason box, numbered.", requireReason: true },
          "answered-in-slack",
          "skip",
        ],
        data: { questions: gathered.questions, report: gathered.reportFile },
        timeout: plan.answerWindow,
      });
      answersT3 = Option.isSome(answer) ? answer.value.reason || answer.value.choice : "";
    }

    const recorded =
      gathered.questions.length > 0
        ? yield* onSeats(
            "record",
            MODELS.mid,
            brief("daily-checkin-record.md", {
              TODAY: plan.today,
              QUESTIONS: gathered.questions.map((q, i) => `${i + 1}. ${q}`).join(" | "),
              ANSWERS_T3: answersT3,
              PARENT_TS: reported.parentTs,
            }),
            Recorded,
            "30 minutes",
          )
        : { recorded: 0, open: 0, notes: "no questions" };

    const commit = yield* step(
      "commit",
      { returns: Schema.String },
      Effect.sync(() => {
        try {
          execFileSync("git", ["-C", COMPANY, "add", "-A"]);
          const changed = execFileSync("git", ["-C", COMPANY, "status", "--porcelain"]).toString().trim();
          if (!changed) return "nothing to commit";
          execFileSync("git", ["-C", COMPANY, "commit", "-qm", `check-in ${plan.today}`]);
          return "committed";
        } catch (e) {
          return `commit failed: ${String(e).slice(0, 200)}`;
        }
      }),
    );

    yield* step(
      "finish",
      { returns: Schema.Void },
      Effect.suspend(() => lastSuccess.set(new Date().toISOString())),
    );

    return {
      today: plan.today,
      posted: reported.posted,
      preview: reported.preview,
      questions: gathered.questions.length,
      recorded: recorded.recorded,
      problems: gathered.problems,
      commit,
    };
  }),
);
