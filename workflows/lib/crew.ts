// Shared helpers for crew workflows. T3 ignores this subfolder as a workflow file;
// workflows import it. A change here needs `t3 service restart`.
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";

const { agent, step, ask, stop, skip, store } = T3;

export const HOME = homedir();
export const COMPANY = process.env.CREW_COMPANY || `${HOME}/crew-company`;
export const CREW = process.env.CREW_HOME || `${HOME}/crew`;
export const CONFIG = JSON.parse(readFileSync(`${COMPANY}/config.json`, "utf8"));
export const SEATS: string[] = CONFIG.accounts.builder;
export const REVIEWER: string = CONFIG.accounts.reviewer;
export const MODELS = CONFIG.models;
export const CHANNEL: string = CONFIG.chat.report_channel.id;
export const LIMITS = CONFIG.limits;
export const SCHEDULE = CONFIG.schedule;

// Prompt file: a company override wins over the crew default.
export const prompt = (file: string) =>
  existsSync(`${COMPANY}/workflows/prompts/${file}`)
    ? `${COMPANY}/workflows/prompts/${file}`
    : `${CREW}/workflows/prompts/${file}`;

export const brief = (file: string, inputs: Record<string, unknown>) =>
  `Read ${prompt(file)} and follow it exactly. The company folder is ${COMPANY}.\nInputs:\n` +
  Object.entries(inputs)
    .map(([k, v]) => `- ${k}: ${typeof v === "string" ? v : JSON.stringify(v)}`)
    .join("\n");

// A workflow runs only when `crew enable <name>` set this key to true.
export const enabledKey = (name: string) => store.entry(`crew/enabled/${name}`, Schema.Boolean);
export const requireEnabled = (name: string) =>
  Effect.gen(function* () {
    const on = yield* step(
      "enabled",
      { returns: Schema.Boolean },
      Effect.gen(function* () {
        const v = yield* enabledKey(name).get;
        return Option.isSome(v) && v.value;
      }),
    );
    if (!on) return yield* skip(`${name} is off (crew enable ${name})`);
  });

// Run an agent step on the Claude seats in order. The next seat runs when one fails.
export const onSeats = (name: string, model: string, text: string, returns: any, opts: Record<string, unknown> = {}) =>
  Effect.gen(function* () {
    let last = "no seats configured";
    for (let i = 0; i < SEATS.length; i++) {
      const r = yield* agent.try(i === 0 ? name : `${name}-seat${i + 1}`, {
        project: COMPANY,
        runtimeMode: "auto",
        timeout: "60 minutes",
        ...opts,
        brief: text,
        returns,
        model: { instanceId: SEATS[i], model },
      });
      if (r.outcome === "done") return r.value;
      last = r.reason;
    }
    return yield* stop(`${name} failed on all seats: ${last}`);
  });

// Post a Slack message in the report channel. Returns the message ts.
const Posted = Schema.Struct({ ts: Schema.NullOr(Schema.String) });
export const post = (name: string, text: string, threadTs: string | null = null) =>
  onSeats(
    name,
    MODELS.claude.fast,
    `Post this exact Slack message in channel ${CHANNEL}` +
      (threadTs ? ` as a reply in the thread with thread_ts ${threadTs}` : "") +
      `. Do not change the text. Return the ts of the posted message.\n---\n${text}\n---`,
    Posted,
    { timeout: "10 minutes" },
  );

// Ask a question that the owner can answer in T3 (Needs you) or in the Slack thread.
// The slack-answers workflow reads the thread and signals the answer.
const OpenQ = Schema.Struct({ runId: Schema.String, wait: Schema.String, threadTs: Schema.String, choices: Schema.Array(Schema.String), askedAt: Schema.String });
export const askBoth = (
  run: { id: string },
  name: string,
  opts: { title: string; choices: any[]; threadTs: string | null; timeout?: string; kind?: string; data?: unknown },
) =>
  Effect.gen(function* () {
    const values = opts.choices.map((c) => (typeof c === "string" ? c : c.value));
    if (opts.threadTs) {
      yield* step(
        `${name}/open`,
        { returns: Schema.Void },
        Effect.suspend(() =>
          store.entry(`crew/open/${run.id}/${name}`, OpenQ).set({
            runId: run.id, wait: name, threadTs: opts.threadTs as string, choices: values, askedAt: new Date().toISOString(),
          }),
        ),
      );
    }
    const answer = yield* ask(name, {
      title: opts.title,
      choices: opts.choices,
      ...(opts.kind ? { kind: opts.kind } : {}),
      ...(opts.data ? { data: opts.data } : {}),
      ...(opts.timeout ? { timeout: opts.timeout } : {}),
    });
    if (opts.threadTs) {
      yield* step(`${name}/close`, { returns: Schema.Void }, store.entry(`crew/open/${run.id}/${name}`, OpenQ).delete);
    }
    return answer;
  });

export const OpenQuestion = OpenQ;
