import { DateTime } from "luxon";
import { z } from "zod";
export const zone = "Europe/Istanbul",
  west = "America/Los_Angeles";
export const dt = (s: string, z = zone) =>
  DateTime.fromISO(s, { zone: z, locale: "en-US" });
export function local(s: string, z = zone) {
  const d = dt(s, z);
  return (
    d.isValid &&
    d.toFormat("yyyy-MM-dd'T'HH:mm") === s &&
    d.getPossibleOffsets().length === 1
  );
}
export const now = dt("2025-06-10T10:24"),
  day = (n: number) => now.plus({ days: n }).toISODate()!,
  time = (s: string) => dt(s).toFormat("h:mm a");
const str = z.string().trim().min(1).max(4000),
  stamp = z.string().refine((s) => local(s));
const event = z.strictObject({
  id: str,
  title: str,
  start: stamp,
  minutes: z.number().int().min(1).max(720),
  color: z.number().int(),
  remote: z.boolean().optional(),
});
const task = z.strictObject({
  id: str,
  title: str,
  owner: str,
  due: z.iso.date(),
  project: str,
  done: z.boolean(),
});
const draft = z.strictObject({
  id: str,
  to: z.email(),
  subject: str,
  body: str,
});
export type Event = z.infer<typeof event>;
export type Task = z.infer<typeof task>;
export type Draft = z.infer<typeof draft>;
export const schema = z.strictObject({
  revision: z.number().int(),
  sources: z
    .array(
      z.strictObject({
        app: z.enum(["Calendar", "Mail", "Notes", "Tasks"]),
        id: str,
        label: str,
      }),
    )
    .min(1),
  actions: z
    .array(
      z.discriminatedUnion("type", [
        z.strictObject({ type: z.literal("CREATE_EMAIL_DRAFT"), data: draft }),
        z.strictObject({ type: z.literal("CREATE_EVENT"), data: event }),
        z.strictObject({ type: z.literal("RESCHEDULE_EVENT"), data: event }),
        z.strictObject({
          type: z.literal("CREATE_TASK"),
          data: task,
          sentence: str,
        }),
        z.strictObject({ type: z.literal("UPDATE_TASK"), data: task }),
        z.strictObject({ type: z.literal("REQUEST_CLARIFICATION"), data: str }),
      ]),
    )
    .min(1)
    .max(30),
});
export type Plan = z.infer<typeof schema>;
export const address = (name: string) =>
  name.toLowerCase().replaceAll(" ", ".") + "@example.com";
export const mail = [
  [
    "Emma Wilson",
    "Design sync",
    "10:24 AM",
    "Hey Batu,\n\nSomething came up on Thursday. Could we move our design sync to Friday afternoon instead?\n\nThanks,\nEmma",
    "sync",
  ],
  [
    "Alex Chen",
    "Onboarding flow",
    "9:48 AM",
    "Morning Batu,\n\nI left two comments on the welcome screen. Can we try the shorter version in our next round?\n\nAlex",
    "",
  ],
  [
    "Sofia Davis",
    "Launch checklist",
    "9:12 AM",
    "Hi everyone,\n\nThe launch checklist is ready for a final pass. Please add your support rotation before lunch.",
    "",
  ],
  [
    "Noah Kim",
    "Research notes",
    "Yesterday",
    "Thanks for joining yesterday! I pulled the interview highlights into the research folder.",
    "",
  ],
  [
    "Maya Patel",
    "Authentication migration",
    "Yesterday",
    "Hey Batu, could you send me a quick update on the authentication migration?",
    "auth",
  ],
  [
    "Liam Brooks",
    "Roadmap review",
    "Mon",
    "Hi Batu,\n\nAre we still on for the roadmap review on Wednesday at 14:00 Istanbul time?\n\nLiam",
    "road",
  ],
  [
    "Olivia Lee",
    "San Francisco catch-up",
    "Mon",
    "Could we catch up on Friday at 10:00 San Francisco time? I’m available 08:00–17:00 local time that day.",
    "sf",
  ],
].map(([name, subject, date, body, key], i) => ({
  name,
  subject,
  date,
  body,
  key,
  id: String(i),
}));
export function seed() {
  const events: Event[] = [
    ["brief", "Team standup", -1, "09:00", 60, 2],
    ["plan", "Planning", -1, "13:00", 90, 0],
    ["pair", "Pair session", 0, "11:00", 60, 1],
    ["lunch", "Lunch", 0, "14:00", 60, 3],
    ["ux", "User research", 1, "09:30", 90, 1],
    ["road", "Roadmap review", 1, "15:00", 60, 0],
    ["sync", "Design sync", 2, "11:00", 60, 0],
    ["focus", "Focus time", 2, "14:00", 90, 2],
    ["team", "Team retro", 3, "09:00", 60, 3],
    ["client", "Client call", 3, "13:00", 90, 1],
  ].map(([id, title, n, t, minutes, color]) => ({
    id: String(id),
    title: String(title),
    start: day(+n) + "T" + t,
    minutes: +minutes,
    color: +color,
  }));
  const notes = [
    [
      "Weekly engineering sync",
      "Batu will finish the authentication endpoint by Friday.\nAlex will review the onboarding flow by Wednesday.\nEmma will prepare the customer interview summary next week.",
    ],
    [
      "Authentication migration",
      "We’re migrating sign-in in stages. Existing sessions stay active during the rollout.",
    ],
    [
      "Engineering decisions",
      "Decision: Keep the legacy login path available until the migration checks pass.",
    ],
    [
      "Launch preparation",
      "Start with the invited teams. Sofia owns the launch checklist and support coverage.",
    ],
    [
      "Customer onboarding feedback",
      "Three interviewees skipped workspace setup. Try showing a sample project first.",
    ],
    [
      "Product roadmap",
      "June priorities\n\n1. Simplify onboarding\n2. Test the new sign-in flow\n3. Review retention with research",
    ],
  ].map(([title, body], i) => ({
    title,
    body,
    id: String(i),
    modified: "Jun 9",
  }));
  const tasks: Task[] = [
    "Map legacy sessions",
    "Verify token refresh",
    "Test account recovery",
    "Review launch copy",
  ].map((title, i) => ({
    id: String(i),
    title,
    project: i === 3 ? "Launch" : "Authentication",
    due: day(i),
    done: i === 0,
    owner: i === 2 ? "Alex" : "Batu",
  }));
  return { events, tasks, notes, drafts: [] as Draft[], revision: 0 };
}
export type Workspace = ReturnType<typeof seed>;
export const iso = (d: DateTime) => d.toFormat("yyyy-MM-dd'T'HH:mm");
export function fits(e: Event, events: Event[]) {
  if (!event.safeParse(e).success) return false;
  const start = dt(e.start),
    end = start.plus({ minutes: e.minutes });
  function hours(z: string, a: number, b: number) {
    const s = start.setZone(z),
      f = end.setZone(z);
    return (
      s.weekday <= 5 &&
      s.hasSame(f, "day") &&
      s.hour >= a &&
      f.hour + f.minute / 60 <= b
    );
  }
  return (
    hours(zone, 9, 19) &&
    (!e.remote || hours(west, 8, 17)) &&
    !events.some(
      (x) =>
        x.id !== e.id &&
        dt(x.start) < end &&
        dt(x.start).plus({ minutes: x.minutes }) > start,
    )
  );
}
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
export const duplicate = (a: Task, b: Task) =>
  norm(a.title) === norm(b.title) && norm(a.owner) === norm(b.owner);
export function extract(body: string) {
  return body.split(/[.\n]/).flatMap((sentence) => {
    const m = sentence
      .trim()
      .match(
        /^(\w+) will (.+?)(?: by (Monday|Tuesday|Wednesday|Thursday|Friday)| next week)?$/i,
      );
    if (!m) return [];
    const [, owner, title, w] = m;
    const offset = w
      ? (["monday", "tuesday", "wednesday", "thursday", "friday"].indexOf(
          w.toLowerCase(),
        ) -
          now.weekday +
          8) %
        7
      : 0;
    return [
      {
        type: "CREATE_TASK" as const,
        sentence: sentence.trim(),
        data: {
          id: "commit-" + norm(owner + ":" + title),
          title: title[0].toUpperCase() + title.slice(1),
          owner,
          due: w ? day(offset) : "",
          done: false,
          project: "Engineering",
        },
      },
    ];
  });
}
export function plan(w: Workspace, source: string, choice = ""): Plan | null {
  const p: Plan = { revision: w.revision, sources: [], actions: [] };
  if (source === "notes") {
    const n = w.notes[0];
    p.sources.push({ app: "Notes", id: n.id, label: n.title });
    for (const a of extract(n.body))
      if (
        !w.tasks.some((t) => duplicate(t, a.data)) &&
        !p.actions.some(
          (b) => b.type === "CREATE_TASK" && duplicate(b.data, a.data),
        )
      )
        p.actions.push(a);
    return p.actions.length ? p : null;
  }
  const m = mail.find((x) => x.id === source);
  if (!m?.key || w.drafts.some((d) => d.id === "reply-" + source)) return null;
  p.sources.push({ app: "Mail", id: m.id, label: m.name + " · " + m.subject });
  const reply = (body: string) =>
    p.actions.push({
      type: "CREATE_EMAIL_DRAFT",
      data: {
        id: "reply-" + source,
        to: address(m.name),
        subject: "Re: " + m.subject,
        body,
      },
    });
  if (m.key === "auth") {
    const notes = w.notes.slice(1, 3),
      tasks = w.tasks.filter((t) => norm(t.project) === "authentication");
    for (const n of notes)
      p.sources.push({ app: "Notes", id: n.id, label: n.title });
    for (const t of tasks)
      p.sources.push({
        app: "Tasks",
        id: t.id,
        label: (t.done ? "Done · " : "Pending · ") + t.title,
      });
    const list = (done: boolean) =>
      tasks
        .filter((t) => t.done === done)
        .map((t) => t.title)
        .join(", ") || "None listed";
    reply(
      "Hey Maya,\n\n" +
        notes.map((n) => n.body).join("\n") +
        "\n\nCompleted: " +
        list(true) +
        "\nRemaining: " +
        list(false) +
        "\n\nBatu",
    );
  } else {
    const remote = m.key === "sf";
    const matches = w.events.filter((e) => norm(e.title) === norm(m.subject));
    if (remote && matches.length) return null;
    if (
      !remote &&
      (matches.length !== 1 ||
        (m.key === "sync" && dt(matches[0].start).weekday !== 4))
    )
      return null;
    const e = remote
      ? {
          id: "sf",
          title: m.subject,
          start: iso(dt(day(3) + "T10:00", west).setZone(zone)),
          minutes: 30,
          color: 2,
          remote: true,
        }
      : matches[0];
    p.sources.push({
      app: "Calendar",
      id: remote ? "week" : e.id,
      label: remote
        ? "Friday availability"
        : e.title + " · " + dt(e.start).toFormat("ccc h:mm a"),
    });
    if (m.key === "road") {
      const start = day(1) + "T" + m.body.match(/\d\d:\d\d/)![0];
      if (start === e.start) return null;
      if (choice === "change")
        p.actions.push({ type: "RESCHEDULE_EVENT", data: { ...e, start } });
      else if (choice === "reply")
        reply(
          "Hi Liam,\n\nI have " +
            dt(e.start).toFormat("cccc h:mm a") +
            " Istanbul time on my calendar. Could you confirm which time works?\n\nBatu",
        );
      else
        p.actions.push({
          type: "REQUEST_CLARIFICATION",
          data: choice === "keep" ? "Keep calendar time" : "Choose a time",
        });
    } else {
      if (!m.body.includes("Friday")) return null;
      const start =
        remote && fits(e, w.events)
          ? e.start
          : Array.from({ length: 12 }, (_, i) =>
              iso(dt(day(3) + "T13:00").plus({ minutes: i * 30 })),
            ).find((start) => fits({ ...e, start }, w.events));
      if (!start) return null;
      if (!remote) {
        const busy = w.events.find(
          (x) =>
            x.id !== e.id &&
            dt(x.start).plus({ minutes: x.minutes }).equals(dt(start)),
        );
        if (busy)
          p.sources.push({
            app: "Calendar",
            id: busy.id,
            label: busy.title + " ends at " + time(start),
          });
      }
      p.actions.push({
        type: remote ? "CREATE_EVENT" : "RESCHEDULE_EVENT",
        data: { ...e, start },
      });
      if (!remote) reply(syncReply(start));
    }
  }
  return p;
}
export const syncReply = (start: string) =>
  "Hey Emma,\n\n" +
  dt(start).toFormat("cccc 'at' h:mm a") +
  " works for me. I’ve updated the invite.\n\nThanks,\nBatu";
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
export function apply(w: Workspace, input: Plan) {
  const parsed = schema.safeParse(input);
  if (!parsed.success || input.revision !== w.revision) return w;
  const next = structuredClone(w);
  for (const a of parsed.data.actions) {
    switch (a.type) {
      case "REQUEST_CLARIFICATION":
        if (a.data !== "Keep calendar time") return w;
        break;
      case "CREATE_EMAIL_DRAFT":
        if (next.drafts.some((d) => d.id === a.data.id)) return w;
        next.drafts.unshift(a.data);
        break;
      case "UPDATE_TASK":
      case "CREATE_TASK": {
        const index = next.tasks.findIndex((t) => t.id === a.data.id);
        if (
          index < 0 !== (a.type === "CREATE_TASK") ||
          next.tasks.some((t) => t.id !== a.data.id && duplicate(t, a.data))
        )
          return w;
        if (index < 0) next.tasks.unshift(a.data);
        else next.tasks[index] = a.data;
        break;
      }
      default: {
        const e = a.data,
          old = next.events.find((t) => t.id === e.id);
        if (
          dt(e.start) <= now ||
          !old !== (a.type === "CREATE_EVENT") ||
          !fits(e, next.events) ||
          (old && (old.minutes !== e.minutes || old.remote !== e.remote)) ||
          (e.remote && !e.start.startsWith(day(3)))
        )
          return w;
        if (old) Object.assign(old, e);
        else next.events.push(e);
      }
    }
  }
  next.revision++;
  return next;
}
export type RecordEntry = {
  before: Workspace;
  after: Workspace;
  plan: Plan;
  undone?: boolean;
};
export function undo(w: Workspace, r: RecordEntry) {
  if (r.undone) return w;
  const next = structuredClone(w);
  for (const k of ["events", "drafts", "tasks"] as const) {
    for (const x of r.after[k]) {
      const old = r.before[k].find((t) => t.id === x.id);
      if (same(x, old)) continue;
      const i = next[k].findIndex((t) => t.id === x.id);
      if (!same(next[k][i], x)) return w;
      if (old) Object.assign(next[k][i], old);
      else next[k].splice(i, 1);
    }
  }
  if (next.events.some((e) => !fits(e, next.events))) return w;
  next.revision++;
  return next;
}
