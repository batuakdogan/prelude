import { it, expect } from "vitest";
import {
  seed,
  plan,
  apply,
  undo,
  dt,
  west,
  local,
  fits,
  extract,
  schema,
  type Plan,
} from "./engine";
const w = seed(),
  move = plan(w, "0")!,
  after = apply(w, move),
  entry = { before: w, after, plan: move };
const sync = w.events.find((e) => e.id === "sync")!;
const event = (start: string) => ({ ...sync, start: "2025-06-13T" + start });
const moved = (p: Plan | null) => p?.actions[0].data;
it("matches by meeting subject independent of order", () =>
  expect(
    moved(plan({ ...w, events: [...w.events].reverse() }, "0")),
  ).toMatchObject({ id: "sync" }));
it("rejects ambiguous matches", () =>
  expect(
    plan({ ...w, events: [...w.events, { ...sync, id: "other" }] }, "0"),
  ).toBeNull());
it("ignores unknown intent", () => expect(plan(w, "2")).toBeNull());
it("reschedules the original with duration intact", () =>
  expect(after.events.find((x) => x.id === "sync")).toEqual(event("14:30")));
it("preserves longer durations", () =>
  expect(
    moved(plan({ ...w, events: [{ ...sync, minutes: 90 }] }, "0")),
  ).toMatchObject({ minutes: 90 }));
it("replans around an occupied slot", () =>
  expect(
    moved(
      plan(
        {
          ...w,
          events: [
            ...w.events,
            { ...event("14:30"), id: "block", title: "Busy" },
          ],
        },
        "0",
      ),
    ),
  ).toMatchObject({ start: "2025-06-13T15:30" }));
it("returns no action when full", () =>
  expect(
    plan(
      {
        ...w,
        events: [
          sync,
          { ...event("13:00"), minutes: 360, id: "block", title: "Busy" },
        ],
      },
      "0",
    ),
  ).toBeNull());
it.each([
  ["08:59", false],
  ["09:00", true],
  ["18:00", true],
  ["18:01", false],
] as const)("workday %s", (t, ok) => expect(fits(event(t), [])).toBe(ok));
it("allows adjacent slots but rejects overlaps", () => {
  expect(fits(event("14:29"), w.events)).toBe(false);
  expect(fits(event("14:30"), w.events)).toBe(true);
});
it("rescheduling creates no duplicates", () =>
  expect(after.events).toHaveLength(10));
it("rejects duplicate create event", () =>
  expect(
    apply(w, {
      ...move,
      actions: [{ type: "CREATE_EVENT", data: event("14:30") }],
    }),
  ).toBe(w));
it("creates a matching draft", () =>
  expect(after.drafts[0]).toMatchObject({
    to: "emma.wilson@example.com",
    body: expect.stringContaining("Friday at 2:30 PM"),
  }));
it("links source records", () =>
  expect(move.sources.map((x) => x.id)).toEqual(["0", "sync", "client"]));
it("extracts transcript owners and relative dates", () =>
  expect(
    extract(w.notes[0].body).map((x) => [x.data.owner, x.data.due]),
  ).toEqual([
    ["Batu", "2025-06-13"],
    ["Alex", "2025-06-11"],
    ["Emma", ""],
  ]));
it("requires review for vague dates", () =>
  expect(apply(w, plan(w, "notes")!)).toBe(w));
it("suppresses existing commitments", () => {
  const p = plan(w, "notes")!;
  p.actions.pop();
  const n = apply(w, p);
  expect(n.tasks).toHaveLength(6);
  expect(plan(n, "notes")?.actions).toHaveLength(1);
});
it("uses latest edited note", () => {
  const n = seed();
  n.notes[0].body = "Sam will test search by Monday.";
  expect(moved(plan(n, "notes"))).toMatchObject({
    owner: "Sam",
    due: "2025-06-16",
  });
});
it("separates done and pending", () =>
  expect(moved(plan(w, "4"))).toMatchObject({
    body: expect.stringContaining(
      "Completed: Map legacy sessions\nRemaining: Verify token refresh, Test account recovery",
    ),
  }));
it("reflects task changes and decisions", () => {
  const n = seed();
  n.tasks[1].done = true;
  n.notes[2].body = "Pause testing";
  const d = apply(n, plan(n, "4")!).drafts[0];
  expect(d.body).toContain("Pause testing");
  expect(d.body).toContain(
    "Completed: Map legacy sessions, Verify token refresh",
  );
});
it("rejects stale revisions", () => {
  const n = { ...w, revision: 1 };
  expect(apply(n, move)).toBe(n);
});
it("validates action data", () =>
  expect(
    schema.safeParse({ ...move, actions: [{ type: "CREATE_EVENT", data: {} }] })
      .success,
  ).toBe(false));
it("rejects unsupported actions", () =>
  expect(
    schema.safeParse({ ...move, actions: [{ type: "SEND_EMAIL", data: {} }] })
      .success,
  ).toBe(false));
it("rolls back an earlier move if the draft already exists", () => {
  const n = { ...w, drafts: after.drafts };
  expect(apply(n, move)).toBe(n);
  expect(n.events.find((x) => x.id === "sync")?.start).toBe("2025-06-12T11:00");
});
it("is idempotent", () => expect(apply(after, move)).toBe(after));
it("undo restores both records", () =>
  expect(undo(after, entry)).toEqual({ ...w, revision: 2 }));
it("undo preserves other edits", () => {
  const n = structuredClone(after);
  n.tasks[0].title = "Edited";
  expect(undo(n, entry).tasks[0].title).toBe("Edited");
});
it("undo protects subsequent draft edits", () => {
  const n = structuredClone(after);
  n.drafts[0].body = "Edited";
  expect(undo(n, entry)).toBe(n);
});
it("undo cannot introduce an overlap", () => {
  const n = { ...after, events: [...after.events, { ...sync, id: "busy" }] };
  expect(undo(n, entry)).toBe(n);
});
it("requires conflict choice", () => expect(apply(w, plan(w, "5")!)).toBe(w));
it("keeps calendar on clarification", () => {
  const n = apply(w, plan(w, "5", "reply")!);
  expect(n.events).toEqual(w.events);
  expect(n.drafts[0].body).toContain("3:00 PM");
});
it("changes only by choice", () =>
  expect(
    apply(w, plan(w, "5", "change")!).events.find((e) => e.id === "road")
      ?.start,
  ).toBe("2025-06-11T14:00"));
it("finds a common hour in Istanbul and California", () => {
  const e = apply(w, plan(w, "6")!).events.at(-1)!;
  expect(e.start).toBe("2025-06-13T18:00");
  expect(dt(e.start).setZone(west).hour).toBe(8);
  expect(fits({ ...e, start: "2025-06-13T20:00" }, [])).toBe(false);
});
it("handles DST changes", () => {
  expect(dt("2025-03-08T18:00").setZone(west).hour).toBe(7);
  expect(dt("2025-03-09T18:00").setZone(west).hour).toBe(8);
});
it("rejects ambiguous local time", () =>
  expect(local("2025-11-02T01:30", west)).toBe(false));
it("rejects nonexistent local time", () =>
  expect(local("2025-03-09T02:30", west)).toBe(false));
it("plans all scenarios locally", () =>
  expect(
    ["0", "notes", "4", "5", "6"].map((s) => plan(w, s)?.actions.length),
  ).toEqual([2, 3, 1, 1, 1]));
