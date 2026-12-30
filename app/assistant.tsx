import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { X, ArrowUpRight, CornerDownLeft, ChevronUp } from "lucide-react";
import {
  plan,
  apply,
  dt,
  west,
  day,
  syncReply,
  undo,
  type Plan,
} from "./engine";
import { useDesk, set, open, approve, revert } from "./store";
export default function Assistant() {
  const { w, hidden, source, choice, history, notice } = useDesk();
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => set({ notice: "" }), 9000);
    return () => clearTimeout(id);
  }, [notice]);
  const p = plan(w, source, choice);
  if (notice)
    return (
      <div className="assistant">
        <div className="bar" role="status">
          {notice}
          <div className="grow" />
          {history[0]?.after === w && undo(w, history[0]) !== w && (
            <button onClick={() => revert(history[0])}>Undo</button>
          )}
          <button title="Dismiss" onClick={() => set({ notice: "" })}>
            <X />
          </button>
        </div>
      </div>
    );
  if (hidden) return null;
  if (!p) {
    const unavailable =
      (source === "6" && !w.events.some((e) => e.id === "sf")) ||
      (source === "0" &&
        w.events.some(
          (e) =>
            e.id === "sync" &&
            e.title === "Design sync" &&
            dt(e.start).weekday === 4,
        ) &&
        !w.drafts.some((d) => d.id === "reply-0"));
    return unavailable ? (
      <div className="assistant">
        <div className="bar">
          No clear Friday slot. Check calendar availability.
          <button onClick={() => open("Calendar", "week")}>Calendar</button>
          <button title="Dismiss" onClick={() => set({ hidden: true })}>
            <X />
          </button>
        </div>
      </div>
    ) : null;
  }
  return <Review key={w.revision + source + choice} original={p} />;
}
function Review({ original }: { original: Plan }) {
  const { w, preview, source, choice } = useDesk();
  const [p, update] = useState(original),
    [skip, omit] = useState<number[]>([]);
  const filtered = {
    ...p,
    actions: p.actions.filter((_, i) => !skip.includes(i)),
  };
  const first = p.actions[0],
    conflict = source === "5",
    tasks = source === "notes",
    remote = source === "6";
  const valid = apply(w, filtered) !== w;
  const title = conflict
    ? "Meeting times disagree. Which should I use?"
    : tasks
      ? "Create " + filtered.actions.length + " tasks from the engineering sync"
      : remote
        ? "Find a time that works across both time zones"
        : first.type === "RESCHEDULE_EVENT"
          ? "Move design sync to " +
            dt(first.data.start).toFormat("cccc 'at' h:mm a") +
            " and draft a reply."
          : "Draft an authentication update for Maya.";
  function change(i: number, field: string, value: string) {
    const copy = structuredClone(p),
      a = copy.actions[i];
    if (typeof a.data !== "string") Object.assign(a.data, { [field]: value });
    if (field === "start" && copy.actions[1]?.type === "CREATE_EMAIL_DRAFT")
      copy.actions[1].data.body = syncReply(value);
    update(copy);
  }
  function dismiss() {
    set({ hidden: true, preview: false });
  }
  function submit() {
    if (valid && (!conflict || choice) && ((!tasks && !remote) || preview))
      approve(filtered);
    else set({ preview: true });
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (preview) set({ preview: false });
        else dismiss();
      }
      if (
        e.key === "Tab" &&
        !e.shiftKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey &&
        e.target === document.body &&
        !e.repeat &&
        (!preview || valid)
      ) {
        e.preventDefault();
        submit();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <motion.div
      className={"assistant " + (preview ? "expanded" : "")}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {preview && (
        <div className="review">
          <div className="row">
            <b className="grow">Review actions</b>
            <button title="Collapse" onClick={() => set({ preview: false })}>
              <X />
            </button>
          </div>
          {conflict && (
            <>
              <p>
                Mail · Wednesday 2:00 PM
                <br />
                Calendar ·{" "}
                {dt(w.events.find((x) => x.id === "road")!.start).toFormat(
                  "cccc h:mm a",
                )}
                <br />
                Both in Europe/Istanbul
              </p>
              <div className="row">
                {["keep", "change", "reply"].map((x, i) => (
                  <button
                    className={choice === x ? "primary" : "secondary"}
                    key={x}
                    onClick={() => set({ choice: x })}
                  >
                    {
                      [
                        "Keep calendar",
                        "Use email time",
                        "Draft clarification",
                      ][i]
                    }
                  </button>
                ))}
              </div>
            </>
          )}
          {remote && (
            <p>
              Requested 10 AM in San Francisco is{" "}
              {dt(day(3) + "T10:00", west)
                .setZone("Europe/Istanbul")
                .toFormat("h a")}{" "}
              in Istanbul, after the 7 PM close. Friday availability starts at 8
              AM Pacific.
            </p>
          )}
          {p.actions.map((a, i) => {
            const d = a.data;
            if (typeof d === "string") return null;
            if ("start" in d)
              return (
                <div className="form" key={i}>
                  <b>
                    Calendar · {d.title} · {d.minutes} min
                  </b>
                  <small>
                    {remote
                      ? "Friday · Europe/Istanbul"
                      : dt(w.events.find((e) => e.id === d.id)!.start).toFormat(
                          "cccc h:mm a",
                        ) +
                        " → " +
                        dt(d.start).toFormat("cccc h:mm a")}
                  </small>
                  <input
                    aria-label="Meeting time"
                    type="datetime-local"
                    min={remote ? day(3) + "T18:00" : undefined}
                    value={d.start}
                    onChange={(e) => change(i, "start", e.target.value)}
                  />
                  {remote && (
                    <span>
                      {dt(d.start).toFormat("h:mm a")} Europe/Istanbul ·{" "}
                      {dt(d.start).setZone(west).toFormat("h:mm a")}{" "}
                      America/Los_Angeles
                    </span>
                  )}
                </div>
              );
            if ("body" in d)
              return (
                <div key={i} className="form">
                  <b>Mail · Draft to {d.to}</b>
                  <textarea
                    aria-label="Proposed reply"
                    value={d.body}
                    onChange={(e) => change(i, "body", e.target.value)}
                  />
                </div>
              );
            return (
              <div key={i} className="form">
                <label>
                  <input
                    type="checkbox"
                    checked={!skip.includes(i)}
                    onChange={(e) =>
                      omit(
                        e.target.checked
                          ? skip.filter((x) => x !== i)
                          : [...skip, i],
                      )
                    }
                  />{" "}
                  {a.type === "CREATE_TASK" && a.sentence}
                </label>
                <input
                  aria-label="Task title"
                  value={d.title}
                  onChange={(e) => change(i, "title", e.target.value)}
                />
                <div className="row">
                  <input
                    aria-label="Assignee"
                    value={d.owner}
                    onChange={(e) => change(i, "owner", e.target.value)}
                  />
                  <input
                    aria-label="Due date"
                    type="date"
                    value={d.due}
                    onChange={(e) => change(i, "due", e.target.value)}
                  />
                </div>
                {!d.due && !skip.includes(i) && (
                  <small>Ambiguous deadline · choose a date or deselect</small>
                )}
              </div>
            );
          })}
          <h3>Sources</h3>
          {p.sources.map((s) => (
            <button
              className="source"
              key={s.app + s.id}
              onClick={() => {
                open(s.app, s.id);
                set({ preview: false });
              }}
            >
              {s.app} · {s.label}
              <ArrowUpRight />
            </button>
          ))}
          {!valid && (!conflict || choice) && (
            <p>Check selected fields, duplicates and availability.</p>
          )}
        </div>
      )}
      <div className="bar">
        <svg viewBox="0 0 24 24" width="23" fill="currentColor">
          <path d="M1 20 6 4h4L5 20ZM7 20 12 4h4L11 20ZM13 20 18 4h4L17 20Z" />
        </svg>
        <span className="grow">{preview ? "Apply changes?" : title}</span>
        {!preview && (
          <button onClick={() => set({ preview: true })}>
            Review <ChevronUp />
          </button>
        )}
        {(preview || (!conflict && !tasks && !remote)) && (
          <button
            className="key"
            aria-label="Apply"
            disabled={!valid}
            onClick={submit}
          >
            {preview ? "Apply" : "Tab"}
            <CornerDownLeft />
          </button>
        )}
        {!preview && (
          <button aria-label="Dismiss" onClick={dismiss}>
            <X />
          </button>
        )}
      </div>
    </motion.div>
  );
}
