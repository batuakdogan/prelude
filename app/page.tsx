"use client";
import { useState, useEffect, type ReactNode } from "react";
import { motion, MotionConfig } from "motion/react";
import {
  ChevronDown,
  RotateCcw,
  Wifi,
  BatteryFull,
  Minus,
  X,
  Maximize2,
} from "lucide-react";
import {
  apps,
  type App,
  open,
  set,
  get,
  useDesk,
  scenarios,
  initial,
} from "./store";
import { Mail, Calendar, Notes, Tasks, Activity } from "./programs";
import Assistant from "./assistant";
function Mark() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          transform={"translate(" + i * 6 + " 0)"}
          d="M1 20 6 4h4L5 20Z"
        />
      ))}
    </svg>
  );
}

function Icon({ i }: { i: number }) {
  return (
    <svg viewBox="0 0 48 48" width="46" height="46" aria-hidden>
      <defs>
        <linearGradient id={"g" + i} x2="0" y2="1">
          <stop
            stopColor={
              [
                "#62cfff",
                "#ff8277",
                "#ffde71",
                "#73c6ff",
                "#59d2ba",
                "#e3e7ec",
              ][i]
            }
          />
          <stop
            offset="1"
            stopColor={
              [
                "#136ce3",
                "#f03942",
                "#f1ae24",
                "#246adf",
                "#147e79",
                "#929fad",
              ][i]
            }
          />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="46"
        height="46"
        rx="12"
        fill={"url(#g" + i + ")"}
        stroke="#ffffff77"
      />
      <g fill="white">
        {
          [
            <g key="m">
              <rect x="7" y="12" width="34" height="25" rx="4" />
              <path
                d="M7 15 22 26Q24 27 26 26L41 15"
                fill="none"
                stroke="#409cef"
                strokeWidth="2"
              />
            </g>,
            <g key="c">
              <path d="M1 15H47V35Q47 47 35 47H13Q1 47 1 35Z" />
              <text
                x="24"
                y="12"
                fontWeight="700"
                fontSize="9"
                textAnchor="middle"
              >
                TUE
              </text>
              <text
                x="24"
                y="40"
                fill="#202733"
                fontSize="26"
                fontWeight="550"
                textAnchor="middle"
              >
                10
              </text>
            </g>,
            <g key="n">
              <rect x="9" y="7" width="30" height="35" rx="4" />
              <path
                d="M14 16H34M14 22H34M14 28H34M14 34H26"
                stroke="#dea444"
                strokeWidth="2"
              />
            </g>,
            <path
              key="t"
              d="M12 24 21 33 37 15"
              stroke="white"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />,
            <path
              key="a"
              d="M6 25H14L20 12 27 36 33 21 36 25H42"
              fill="none"
              stroke="white"
              strokeWidth="3"
              strokeLinejoin="round"
            />,
            <g key="s">
              {[14, 24, 34].map((y, j) => (
                <g key={y}>
                  <path
                    d={"M10 " + y + "h28"}
                    stroke="#445166"
                    strokeWidth="3"
                  />
                  <circle
                    cx={j === 1 ? 31 : 17}
                    cy={y}
                    r="4"
                    stroke="#677589"
                  />
                </g>
              ))}
            </g>,
          ][i]
        }
      </g>
    </svg>
  );
}
function Frame({ app, children }: { app: App; children: ReactNode }) {
  const { stack, mini } = useDesk(),
    index = stack.indexOf(app),
    active = stack.at(-1) === app;
  const [pos, move] = useState<{ left: number; top: number }>(),
    [max, toggle] = useState(false);
  const hidden = index < 0 || mini.includes(app);
  function close(min = false) {
    set({
      stack: stack.filter((x) => x !== app),
      mini: min ? [...mini, app] : mini.filter((x) => x !== app),
    });
  }
  return (
    <motion.section
      aria-label={app}
      inert={hidden}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{
        opacity: hidden ? 0 : 1,
        scale: hidden ? 0.65 : 1,
        y: hidden ? 120 : 0,
      }}
      transition={{ duration: 0.2 }}
      onPointerDownCapture={() => {
        if (!active) open(app);
      }}
      onFocusCapture={() => {
        if (!active) open(app);
      }}
      className={app + (active ? " front" : "") + (max ? " maximized" : "")}
      style={{ ...(!max && pos ? pos : {}), zIndex: index + 1 }}
    >
      <header
        onDoubleClick={() => toggle(!max)}
        onPointerDown={(e) => {
          if (max || e.button || (e.target as Element).closest("button"))
            return;
          const el = e.currentTarget.parentElement!,
            r = el.getBoundingClientRect(),
            dx = e.clientX - r.left,
            dy = e.clientY - r.top;
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.onpointermove = (v) =>
            move({
              left: Math.max(0, Math.min(innerWidth - r.width, v.clientX - dx)),
              top: Math.max(38, Math.min(innerHeight - 145, v.clientY - dy)),
            });
          e.currentTarget.onlostpointercapture = () => {
            el.querySelector("header")!.onpointermove = null;
          };
        }}
      >
        <div className="lights">
          {["Close", "Minimize", "Maximize"].map((x, i) => (
            <button
              key={x}
              aria-label={x + " " + app}
              title={x}
              onClick={() => (i === 2 ? toggle(!max) : close(!!i))}
            >
              {i === 0 ? <X /> : i === 1 ? <Minus /> : <Maximize2 />}
            </button>
          ))}
        </div>
        {app}
      </header>
      {children}
    </motion.section>
  );
}
function Settings() {
  return (
    <article>
      <Mark />
      <h2>About Prelude</h2>
      <p>
        A simulated desktop with a local, deterministic assistant. Changes stay
        in this tab until reset or reload.
      </p>
      <p>
        Tuesday, June 10, 2025 · 10:24 AM
        <br />
        Europe/Istanbul · Workday 9 AM – 7 PM
      </p>
      <p>
        Built by Batu Akdoğan
        <br />
        <a
          href="https://github.com/batuakdogan"
          target="_blank"
          rel="noreferrer"
        >
          https://github.com/batuakdogan
        </a>
      </p>
      <button
        className="primary"
        onClick={() => set({ hidden: false, notice: "" })}
      >
        Show suggestion
      </button>
    </article>
  );
}
export default function Desktop() {
  const { scenario, stack, mini } = useDesk(),
    [generation, reset] = useState(0);
  function load(i: number) {
    set(initial(i));
    reset((x) => x + 1);
    (document.activeElement as HTMLElement)?.blur();
  }
  useEffect(() => {
    function resize() {
      document.querySelectorAll("section").forEach((el) => {
        if (el.style.left) {
          el.style.left =
            Math.max(
              0,
              Math.min(parseFloat(el.style.left), innerWidth - el.offsetWidth),
            ) + "px";
          el.style.top =
            Math.min(parseFloat(el.style.top), innerHeight - 145) + "px";
        }
      });
    }
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <main key={generation}>
        <nav>
          <button onClick={() => open("Settings")}>
            <Mark />
            Prelude
          </button>
          <label>
            <select
              aria-label="Scenario"
              value={scenario}
              onChange={(e) => load(+e.target.value)}
            >
              {scenarios.map((s, i) => (
                <option value={i} key={s}>
                  {s}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
          <button
            title="Reset scenario"
            aria-label="Reset scenario"
            onClick={() => load(get().scenario)}
          >
            <RotateCcw size={15} />
            <span>Reset</span>
          </button>
          <div className="grow" />
          <Wifi />
          <BatteryFull />
          <span title="Simulated date">Tue Jun 10</span>10:24 AM
        </nav>
        {apps.map((app, i) => (
          <Frame app={app} key={app}>
            {
              [
                <Mail key="m" />,
                <Calendar key="c" />,
                <Notes key="n" />,
                <Tasks key="t" />,
                <Activity key="a" />,
                <Settings key="s" />,
              ][i]
            }
          </Frame>
        ))}
        <Assistant />
        <footer>
          {apps.map((a, i) => (
            <motion.button
              key={a}
              aria-label={a}
              className={stack.includes(a) || mini.includes(a) ? "running" : ""}
              whileHover={{ scale: 1.13, y: -4 }}
              transition={{ type: "spring", stiffness: 450, damping: 25 }}
              onClick={() => open(a)}
            >
              <Icon i={i} />
              <small>{a}</small>
            </motion.button>
          ))}
        </footer>
      </main>
    </MotionConfig>
  );
}
