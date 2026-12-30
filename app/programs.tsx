import { useState } from "react";
import { motion } from "motion/react";
import {
  Inbox,
  FileText,
  SquarePen,
  Search,
  Reply,
  MailOpen,
  Mail as Envelope,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Check,
  ArrowLeft,
} from "lucide-react";
import {
  address,
  mail,
  day,
  dt,
  now,
  time,
  fits,
  undo,
  duplicate,
  type Draft,
  type Task,
  type Event,
} from "./engine";
import { set, edit, useDesk, revert, open } from "./store";
function SearchBox({
  value,
  onChange,
}: {
  value: string;
  onChange: (s: string) => void;
}) {
  return (
    <label className="search">
      <Search size={15} />
      <input
        type="search"
        placeholder="Search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
function Avatar({ name }: { name: string }) {
  return (
    <span className="avatar" data-name={name[0]}>
      {name
        .split(" ")
        .map((x) => x[0])
        .join("")}
    </span>
  );
}
export function Mail() {
  const { w, folder, selected, query, unread, mobileList } = useDesk();
  const inbox = folder === "Inbox",
    m = mail.find((x) => x.id === selected),
    d = w.drafts.find((x) => x.id === selected);
  function compose(reply = false) {
    const draft = {
      id: crypto.randomUUID(),
      to: reply && m ? address(m.name) : "",
      subject: reply && m ? "Re: " + m.subject : "",
      body: "",
    };
    edit({ drafts: [draft, ...w.drafts] });
    set({
      folder: "Drafts",
      selected: draft.id,
      query: "",
      mobileList: false,
      hidden: true,
    });
  }
  function update(change: Partial<Draft>) {
    edit({ drafts: w.drafts.map((x) => (x === d ? { ...x, ...change } : x)) });
  }
  return (
    <div className={"split mail " + (mobileList ? "listing" : "")}>
      <aside>
        <div className="row">
          {["Inbox", "Drafts"].map((f, i) => (
            <button
              key={f}
              className={folder === f ? "chosen" : ""}
              onClick={() =>
                set({
                  folder: f,
                  ...(!i
                    ? { source: "0", hidden: false, choice: "", notice: "" }
                    : {}),
                  query: "",
                  selected: i ? (w.drafts[0]?.id ?? "") : "0",
                  mobileList: true,
                })
              }
            >
              {i ? <FileText /> : <Inbox />}
              {f} <small>{i ? w.drafts.length : unread.length}</small>
            </button>
          ))}
          <button title="Compose" onClick={() => compose()}>
            <SquarePen />
          </button>
        </div>
        <SearchBox value={query} onChange={(query) => set({ query })} />
        {(inbox ? mail : w.drafts)
          .filter((x) =>
            Object.values(x)
              .join(" ")
              .toLowerCase()
              .includes(query.toLowerCase()),
          )
          .map((x) => {
            const name = "name" in x ? x.name : x.to || "New draft";
            return (
              <motion.button
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={"message " + (selected === x.id ? "selected" : "")}
                key={x.id}
                onClick={() => {
                  set({
                    selected: x.id,
                    mobileList: false,
                    ...(inbox
                      ? {
                          unread: unread.filter((y) => y !== x.id),
                          source: x.id,
                          hidden: false,
                          choice: "",
                          preview: false,
                          notice: "",
                        }
                      : {}),
                  });
                  (document.activeElement as HTMLElement)?.blur();
                }}
              >
                {unread.includes(x.id) && <i />}
                <div>
                  <small>{"date" in x ? x.date : "Draft"}</small>
                  <b>{name}</b>
                </div>
                <strong>{x.subject || "No subject"}</strong>
                <p>{x.body}</p>
              </motion.button>
            );
          })}
        {!inbox && !w.drafts.length && <article>No drafts yet</article>}
      </aside>
      <article>
        <button className="back" onClick={() => set({ mobileList: true })}>
          <ArrowLeft />
          {folder}
        </button>
        {inbox && m ? (
          <div>
            <div className="row">
              <h2 className="grow">{m.subject}</h2>
              <button
                title={unread.includes(m.id) ? "Mark read" : "Mark unread"}
                onClick={() =>
                  set({
                    unread: unread.includes(m.id)
                      ? unread.filter((x) => x !== m.id)
                      : [...unread, m.id],
                  })
                }
              >
                {unread.includes(m.id) ? <MailOpen /> : <Envelope />}
              </button>
            </div>
            <div className="sender">
              <Avatar name={m.name} />
              <div>
                <b title={address(m.name)}>{m.name}</b>
                <small>To me</small>
              </div>
              <small>{m.date}</small>
            </div>
            <p className="body">{m.body}</p>
            <button className="secondary" onClick={() => compose(true)}>
              <Reply />
              Reply
            </button>
          </div>
        ) : d ? (
          <motion.div
            className="form"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            key={d.id}
          >
            <h2>Draft</h2>
            <input
              placeholder="To"
              value={d.to}
              onChange={(e) => update({ to: e.target.value })}
            />
            <input
              placeholder="Subject"
              value={d.subject}
              onChange={(e) => update({ subject: e.target.value })}
            />
            <textarea
              aria-label="Draft body"
              value={d.body}
              onChange={(e) => update({ body: e.target.value })}
            />
            <div className="row">
              <button
                className="primary"
                onClick={() =>
                  set({ notice: "Draft saved locally", hidden: true })
                }
              >
                Save draft
              </button>
              <button
                onClick={() => {
                  edit({ drafts: w.drafts.filter((x) => x !== d) });
                  set({
                    selected: w.drafts.find((x) => x !== d)?.id ?? "",
                    mobileList: true,
                  });
                }}
              >
                <Trash2 />
                Discard
              </button>
            </div>
          </motion.div>
        ) : (
          <p>Select a message</p>
        )}
      </article>
    </div>
  );
}
export function Calendar() {
  const { week, w, event } = useDesk(),
    monday = now.startOf("week").plus({ weeks: week });
  const dates = Array.from({ length: 5 }, (_, i) => monday.plus({ days: i }));
  const current = w.events.find((e) => e.id === event);
  return (
    <div className="cal">
      <div className="toolbar">
        <h2>{dates[4].toFormat("MMMM yyyy")}</h2>
        <small>Europe/Istanbul</small>
        <div className="grow" />
        <button title="Previous week" onClick={() => set({ week: week - 1 })}>
          <ChevronLeft />
        </button>
        <button onClick={() => set({ week: 0 })}>Today</button>
        <button title="Next week" onClick={() => set({ week: week + 1 })}>
          <ChevronRight />
        </button>
        <button title="New event" onClick={() => set({ event: "new" })}>
          <Plus />
        </button>
      </div>
      <div className="days">
        <div />
        {dates.map((d) => (
          <div key={d.day} className={d.hasSame(now, "day") ? "today" : ""}>
            {d.toFormat("ccc")} <b>{d.day}</b>
          </div>
        ))}
      </div>
      <div className="gridCal">
        <div>
          {Array.from({ length: 10 }, (_, i) => (
            <small key={i}>{monday.set({ hour: 9 + i }).toFormat("h a")}</small>
          ))}
        </div>
        {dates.map((d) => (
          <div key={d.day} />
        ))}
        {w.events
          .filter((e) => dates.some((d) => d.hasSame(dt(e.start), "day")))
          .map((e) => {
            const d = dt(e.start);
            return (
              <motion.button
                layout
                key={e.id}
                transition={{ duration: 0.4 }}
                className={"appointment c" + e.color}
                title={e.title + " · " + time(e.start)}
                style={{
                  left:
                    "calc(var(--ruler) + (100% - var(--ruler)) * " +
                    (d.weekday - 1) / 5 +
                    " + 2px)",
                  top: (d.hour - 9 + d.minute / 60) * 10 + "%",
                  height: e.minutes / 6 + "%",
                }}
                onClick={() => set({ event: e.id })}
              >
                <b>{e.title}</b>
                {e.minutes >= 60 && <span>{time(e.start)}</span>}
              </motion.button>
            );
          })}
      </div>
      {event && (
        <EventForm
          key={event}
          item={
            current ?? {
              id: "new",
              title: "",
              start: dates[1].toISODate() + "T09:00",
              minutes: 60,
              color: 0,
            }
          }
        />
      )}
    </div>
  );
}
function EventForm({ item }: { item: Event }) {
  const [e, change] = useState(item),
    { w } = useDesk(),
    ok = fits(e, w.events) && (!e.remote || e.start.startsWith(day(3))),
    rest = w.events.filter((x) => x.id !== e.id);
  return (
    <div className="modal form">
      <h2>{item.title || "New event"}</h2>
      <input
        placeholder="Event title"
        value={e.title}
        onChange={(v) => change({ ...e, title: v.target.value })}
      />
      <label>
        Europe/Istanbul
        <input
          type="datetime-local"
          value={e.start}
          onChange={(v) => change({ ...e, start: v.target.value })}
        />
      </label>
      <label>
        Minutes
        <input
          type="number"
          value={e.minutes}
          onChange={(v) => change({ ...e, minutes: +v.target.value })}
        />
      </label>
      {!ok && e.title && (
        <small>Check for overlap or hours outside the workday.</small>
      )}
      <div className="row">
        <button
          className="primary"
          disabled={!ok}
          onClick={() => {
            edit({
              events: [
                ...rest,
                { ...e, id: e.id === "new" ? crypto.randomUUID() : e.id },
              ],
            });
            set({
              event: "",
              week: Math.round(
                dt(e.start).startOf("week").diff(now.startOf("week"), "weeks")
                  .weeks,
              ),
            });
          }}
        >
          Save
        </button>
        <button onClick={() => set({ event: "" })}>Cancel</button>
        {item.id !== "new" && (
          <button
            title="Delete event"
            onClick={() => {
              edit({ events: rest });
              set({ event: "" });
            }}
          >
            <Trash2 />
          </button>
        )}
      </div>
    </div>
  );
}
export function Notes() {
  const { w, note, noteQuery } = useDesk(),
    n = w.notes.find((x) => x.id === note)!;
  function update(title: string, body: string) {
    edit({
      notes: w.notes.map((x) =>
        x === n ? { ...n, title, body, modified: "Jun 10 · 10:24 AM" } : x,
      ),
    });
  }
  return (
    <div className="split">
      <aside>
        <SearchBox
          value={noteQuery}
          onChange={(noteQuery) => set({ noteQuery })}
        />
        {w.notes
          .filter((x) =>
            (x.title + x.body).toLowerCase().includes(noteQuery.toLowerCase()),
          )
          .map((x) => (
            <button
              key={x.id}
              className={x === n ? "selected" : ""}
              onClick={() =>
                set({
                  note: x.id,
                  ...(x.id === "0"
                    ? { source: "notes", hidden: false, notice: "" }
                    : {}),
                })
              }
            >
              {x.title || "Untitled"}
            </button>
          ))}
      </aside>
      <article className="form">
        <small>Edited {n.modified}</small>
        <input
          aria-label="Note title"
          value={n.title}
          onChange={(e) => update(e.target.value, n.body)}
        />
        <textarea
          aria-label="Note content"
          value={n.body}
          onChange={(e) => update(n.title, e.target.value)}
        />
      </article>
    </div>
  );
}
export function Tasks() {
  const { w, filter, task } = useDesk(),
    items = w.tasks.filter(
      (t) =>
        filter === "Inbox" ||
        (filter === "Completed"
          ? t.done
          : !t.done &&
            (filter === "Today" ? t.due === day(0) : t.due > day(0))),
    );
  return (
    <div className="split">
      <aside>
        {["Inbox", "Today", "Upcoming", "Completed"].map((x) => (
          <button
            key={x}
            className={filter === x ? "selected" : ""}
            onClick={() => set({ filter: x })}
          >
            {x}
          </button>
        ))}
      </aside>
      <article>
        <div className="row">
          <h2 className="grow">{filter}</h2>
          <button title="New task" onClick={() => set({ task: "new" })}>
            <Plus />
          </button>
        </div>
        {!items.length && <p>No tasks here</p>}
        {Array.from(new Set(items.map((x) => x.project))).map((project) => (
          <div key={project}>
            <h3>{project}</h3>
            {items
              .filter((t) => t.project === project)
              .map((t) => (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={t.id}
                  className={"row task " + (t.done ? "done" : "")}
                >
                  <button
                    aria-label={"Toggle " + t.title}
                    onClick={() =>
                      edit({
                        tasks: w.tasks.map((x) =>
                          x === t ? { ...x, done: !x.done } : x,
                        ),
                      })
                    }
                  >
                    {t.done && <Check />}
                  </button>
                  <button onClick={() => set({ task: t.id })}>
                    {t.title}
                    <small>
                      {t.owner} · {dt(t.due).toFormat("MMM d")}
                    </small>
                  </button>
                </motion.div>
              ))}
          </div>
        ))}
      </article>
      {task && (
        <TaskForm
          key={task}
          item={
            w.tasks.find((x) => x.id === task) ?? {
              id: "new",
              title: "",
              owner: "Batu",
              project: "Personal",
              due: day(0),
              done: false,
            }
          }
        />
      )}
    </div>
  );
}
function TaskForm({ item }: { item: Task }) {
  const [t, change] = useState(item),
    { w } = useDesk(),
    rest = w.tasks.filter((x) => x.id !== item.id);
  return (
    <div className="modal form">
      <h2>Task details</h2>
      {(["title", "owner", "project", "due"] as const).map((k) => (
        <label key={k}>
          {k}
          <input
            type={k === "due" ? "date" : "text"}
            value={t[k]}
            onChange={(e) => change({ ...t, [k]: e.target.value })}
          />
        </label>
      ))}
      <div className="row">
        <button
          className="primary"
          disabled={
            !t.title.trim() ||
            !t.owner.trim() ||
            !t.project.trim() ||
            !t.due ||
            rest.some((x) => duplicate(t, x))
          }
          onClick={() => {
            edit({
              tasks: [
                { ...t, id: t.id === "new" ? crypto.randomUUID() : t.id },
                ...rest,
              ],
            });
            set({ task: "", filter: "Inbox" });
          }}
        >
          Save
        </button>
        <button onClick={() => set({ task: "" })}>Cancel</button>
        {item.id !== "new" && (
          <button
            title="Delete task"
            onClick={() => {
              edit({ tasks: rest });
              set({ task: "" });
            }}
          >
            <Trash2 />
          </button>
        )}
      </div>
    </div>
  );
}
export function Activity() {
  const { history, w } = useDesk();
  return (
    <article>
      {!history.length && <p>Approved actions will appear here.</p>}
      {history.map((r) => (
        <details key={r.after.revision}>
          <summary>
            Jun 10 · 10:24 AM · {r.plan.sources[0].app} ·{" "}
            {r.undone ? "Undone" : "Applied"}
          </summary>
          <h3>Approved changes</h3>
          {r.plan.actions.map((a, i) => (
            <p key={i}>
              {a.type.replaceAll("_", " ")} —{" "}
              {typeof a.data === "string"
                ? a.data
                : "body" in a.data
                  ? a.data.body
                  : a.data.title +
                    ("start" in a.data
                      ? " · " + a.data.start
                      : " · " + a.data.owner + " " + a.data.due)}
            </p>
          ))}
          <h3>Evidence</h3>
          {r.plan.sources.map((s) => (
            <button key={s.app + s.id} onClick={() => open(s.app, s.id)}>
              {s.label}
            </button>
          ))}
          <button
            className="secondary"
            disabled={undo(w, r) === w}
            onClick={() => revert(r)}
          >
            Undo
          </button>
        </details>
      ))}
    </article>
  );
}
