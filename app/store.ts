import { create } from "zustand";
import {
  seed,
  mail,
  dt,
  now,
  undo,
  apply,
  type Plan,
  type Workspace,
  type RecordEntry,
} from "./engine";
export const apps = [
  "Mail",
  "Calendar",
  "Notes",
  "Tasks",
  "Activity",
  "Settings",
] as const;
export type App = (typeof apps)[number];
export const scenarios = [
  "Reschedule meeting",
  "Meeting to tasks",
  "Project update",
  "Conflicting times",
  "Across time zones",
];
export function initial(i = 0) {
  const source = ["0", "notes", "4", "5", "6"][i];
  return {
    w: seed(),
    scenario: i,
    source,
    selected: i === 1 ? "0" : source,
    unread: ["1", "2", "4"].filter((id) => id !== source),
    note: "0",
    folder: "Inbox",
    filter: "Inbox",
    event: "",
    task: "",
    week: 0,
    history: [] as RecordEntry[],
    stack: (i === 1 ? ["Notes"] : ["Calendar", "Mail"]) as App[],
    mini: [] as App[],
    preview: false,
    hidden: false,
    notice: "",
    choice: "",
    query: "",
    noteQuery: "",
    mobileList: false,
  };
}
export const useDesk = create(() => initial());
export const set = useDesk.setState,
  get = useDesk.getState;
export function open(app: App, id?: string) {
  const s = get();
  set({
    stack: [...s.stack.filter((x) => x !== app), app],
    mini: s.mini.filter((x) => x !== app),
  });
  if (!id) return;
  if (app === "Mail")
    set({ selected: id, folder: "Inbox", query: "", mobileList: false });
  if (app === "Tasks") set({ task: id, filter: "Inbox" });
  if (app === "Notes") set({ note: id, noteQuery: "" });
  if (app === "Calendar") {
    const e = s.w.events.find((x) => x.id === id);
    set({
      event: e ? id : "",
      week: e
        ? Math.round(
            dt(e.start).startOf("week").diff(now.startOf("week"), "weeks")
              .weeks,
          )
        : 0,
    });
  }
}
export function edit(changes: Partial<Workspace>) {
  const { w } = get();
  set({
    w: { ...w, ...changes, revision: w.revision + 1 },
    choice: "",
    notice: "",
  });
}
export function approve(p: Plan) {
  const { w, history } = get(),
    after = apply(w, p);
  if (after === w) return false;
  set({
    w: after,
    history: [{ before: w, after, plan: p }, ...history],
    hidden: true,
    preview: false,
    notice: p.actions
      .map(
        (a) =>
          ({
            CREATE_EMAIL_DRAFT: "Draft saved",
            CREATE_TASK: "Tasks created",
            UPDATE_TASK: "Task updated",
            CREATE_EVENT: "Meeting added",
            RESCHEDULE_EVENT: "Meeting moved",
            REQUEST_CLARIFICATION: "Calendar unchanged",
          })[a.type],
      )
      .filter((x, i, a) => a.indexOf(x) === i)
      .join(" · "),
  });
  for (const a of p.actions) {
    if (a.type === "CREATE_TASK") {
      set({ filter: "Inbox", task: "" });
      open("Tasks");
    }
    if (a.type === "CREATE_EVENT" || a.type === "RESCHEDULE_EVENT") {
      open("Calendar", a.data.id);
      set({ event: "" });
    }
    if (a.type === "CREATE_EMAIL_DRAFT") {
      set({
        selected: a.data.id,
        folder: "Drafts",
        query: "",
        mobileList: false,
      });
      open("Mail");
    }
  }
  return true;
}
export function revert(r: RecordEntry) {
  const s = get(),
    w = undo(s.w, r);
  if (w === s.w) return;
  set({
    w,
    history: s.history.map((x) => (x === r ? { ...x, undone: true } : x)),
    notice: "Changes undone",
    hidden: false,
    choice: "",
    task: "",
    event: "",
    folder: "Inbox",
    selected: mail.find((m) => m.id === s.source)?.id ?? "0",
  });
}
