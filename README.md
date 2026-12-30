# Prelude

Prelude is a simulated desktop that turns context from Mail, Calendar, Notes and Tasks into actions you can inspect, edit and undo. It runs in the browser with synthetic data. It has no access to native applications and never sends email.

![Prelude with a design sync email and the current workweek](docs/desktop.png)

[Mobile view](docs/mobile.png) · [Review sheet](docs/mobile-review.png) · [Generated draft](docs/draft.png) · [Rescheduled meeting](docs/moved.png)

## Try the demo

Choose a scenario in the menu bar. Switching scenarios, resetting or reloading starts a fresh session.

1. **Reschedule meeting.** Review Emma’s email and the client call that ends at 2:30 PM. Press Tab with desktop focus or click the keycap to move the original event and save a reply. Try Undo, then extend the client call to 120 minutes and watch the proposed time change.
2. **[Meeting to tasks](docs/tasks.png).** Edit the weekly sync transcript. Review the commitments, choose an exact date for “next week” or deselect that task, then apply.
3. **[Project update](docs/update.png).** Inspect the linked notes and task statuses. Toggle a task in Tasks and review the revised draft.
4. **[Conflicting times](docs/conflict.png).** Compare Liam’s message with the calendar. Explicitly choose to keep the event, move it or save a clarification.
5. **[Across time zones](docs/timezone.png).** Compare San Francisco and Istanbul working hours and approve a mutually available alternative.

Escape collapses or dismisses a suggestion. Open Settings to show it again. Activity lists approved actions and offers undo while the affected records are unchanged and the old time is still free.

## Architecture

- Next.js App Router, strict TypeScript, Tailwind CSS, custom window surfaces and Motion for React. The wallpaper and dock graphics ship locally.
- Zustand in [store.ts](app/store.ts) coordinates windows, selection, revisions and session history. [programs.tsx](app/programs.tsx) contains the app views.
- The React-independent [context engine](app/engine.ts) uses immutable message keys for intent, matching subjects for event identity and stable note IDs for project evidence. It recognizes one commitment per sentence in the form “Name will action by Weekday”. Missing or vague dates require review.
- [Review](app/assistant.tsx) collects edits and links to evidence. Zod checks a closed action union. The engine rejects stale revisions, conflicting events and duplicate records. It applies each batch to a private copy and publishes only a complete result. Undo checks affected records before restoring them.
- Luxon resolves local wall times using Europe/Istanbul and America/Los_Angeles. The simulated clock is Tuesday, June 10, 2025 at 10:24 AM in Istanbul. The calendar covers weekdays from 9 AM to 7 PM. The San Francisco example supplies Friday availability from 8 AM to 5 PM Pacific. Scheduling searches half-hour intervals and rejects ambiguous or nonexistent timestamps.

## Run locally

Use Node.js 22.21 or later in the 22.x series and npm.

```sh
npm ci
npm run dev -- --port 3001
```

Open [localhost](http://localhost:3001). No environment variables or credentials are required.

## Verification and deployment

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm start -- --port 3001
```

With the server running and Google Chrome installed, run `npm run qa` in another terminal. Playwright exercises the scenarios and window controls and refreshes the screenshots in `docs/`. Set `PRELUDE_URL` to test a different local port.

For Vercel, import the repository, choose the Next.js preset, select Node.js 22.x and keep the default root and build settings. The package build script uses Webpack.

## Scope

The deterministic planner is the default and only implementation. Its rules cover the supplied examples and supported edits. It cannot interpret arbitrary mail or infer unsupplied availability. A future intent extractor could supply validated intent data before planning, with local rules as the fallback. No hosted inference or data transmission is enabled. Drafts, edits and history stay in memory.

## Author

Built by Batu Akdoğan  
https://github.com/batuakdogan
