<div align="center">

# UNO Tracker CCSS

**Live youth UNO team tournament platform for Community Centre volunteers, children, and big-screen spectators.**

Pairs a fast **Organiser Control** dashboard with a zero-chrome **Projector Mode**, smart 3-team matchmaking, synchronized broadcast stingers, and interactive 3D scenes over real-time Cloud Firestore.

[![Version](https://img.shields.io/badge/version-v2.0.0-D93025?style=flat-square)](https://github.com/zanceballos/uno-tracker-ccss)
[![React](https://img.shields.io/badge/React-19.3.1-1D4ED8?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.3.4-F5C400?style=flat-square&logo=vite&logoColor=111111)](https://vite.dev/)
[![Three.js](https://img.shields.io/badge/Three.js_0.187_%2B_R3F_9.8-18181B?style=flat-square&logo=threedotjs&logoColor=white)](https://r3f.docs.pmnd.rs/)
[![Firebase](https://img.shields.io/badge/Firebase-13.1.0-EA580C?style=flat-square&logo=firebase&logoColor=white)](https://firebase.google.com/)
[![License](https://img.shields.io/badge/License-Not_Specified-737380?style=flat-square)](#credits-attribution--license)

[Live App](https://uno-tracker-f0143.web.app) · [Quick Start](#getting-started-quick-start) · [Architecture](#system-architecture) · [Developer Cookbook](#developer-modification-cookbook) · [GitHub Repo](https://github.com/zanceballos/uno-tracker-ccss)

<!--
  Screenshots / Demo GIFs (add assets under docs/ and uncomment):
  ![Projector Mode — 3D Alternating Seating](docs/projector-3d-seating.png)
  ![3D Curved UNO Hall of Fame Gallery](docs/hall-of-fame-3d.gif)
  ![Organiser Control Dashboard](docs/organiser-dashboard.png)
-->

</div>

---

## Table of Contents

- [Real-World Use Cases & User Roles](#real-world-use-cases--user-roles)
- [Feature Overview (`v2.0.0`)](#feature-overview-v200)
- [System Architecture](#system-architecture)
- [Repository Structure & Tech Stack](#repository-structure--tech-stack)
- [Data Model & Engineering Invariants](#data-model--engineering-invariants)
- [Getting Started (Quick Start)](#getting-started-quick-start)
- [Developer Modification Cookbook](#developer-modification-cookbook)
- [Testing, Troubleshooting & Release Checklist](#testing-troubleshooting--release-checklist)
- [Version `2.0.0` Changelog Summary](#version-200-changelog-summary)
- [Credits, Attribution & License](#credits-attribution--license)

---

## Real-World Use Cases & User Roles

| Role | Routes | How UNO Tracker Serves Them |
|---|---|---|
| **Tournament Volunteers** *(Organisers)* | `/admin` | Guided **Next Step** checklist runs sessions, QR registration, team auto-assign/shuffling, inline team renaming, 15-minute round timers, score entry/edits/undo, walk-ins, withdrawals, alert previews, and ceremony replays. |
| **Children & Players** *(Mobile)* | `/`, `/join`, `/session`, `/leaderboards` | Scan the venue QR code to join anonymously (first names only), find their table and alternating seat in 3D/2D, and track live standings and personal stats. |
| **Spectators & Big Screen** *(Projector)* | `/display`, `/hall-of-fame` | Zero-chrome room-readable display featuring 3D *"Here Is Your Table"* auto-cycling seating, live rank overtakes, *"Resting / Cheering Squad"* badges, broadcast stingers, optional SFX, the 4-Act Champion Ceremony, and the 3D Curved Hall of Fame. |
| **CCSS Handover & Developers** | `src/config/`, `src/lib/`, `src/logic/` | Centralized branding/rewards config, single-source motion tokens, pure unit-tested tournament rules, atomic Firestore writes, and guarded lazy 3D modules. |

**Handled live-event edge cases:**
- **3-team sessions (`>= 4` vs `< 4` players/team):** Auto-selects **Split-Squad** (3 parallel 2-team tables, zero byes) or **Round-Robin + Rotating Bye** (*Cheering Squad*) with PPG-adjusted standings when games played are uneven.
- **Imbalanced or large tables:** Alternating seating hits the mathematical lower bound `max(0, 2M - N)` perimeter conflicts without hanging and falls back to 2D automatically above `N > 12`.
- **Mid-round dropouts, walk-ins & Final withdrawals:** Walk-ins join safely (new/emptied teams start level with the lowest team); unstarted rounds recalculate on dropout; if a Finalist withdraws before scoring, `reconcileFinalSeating` auto-promotes the next ranked team and broadcasts `TEAM_WITHDRAWN_PROMOTION`.
- **Flaky venue Wi-Fi & older laptops:** `<SyncStatusPill>` surfaces `synced / saving / saved / offline` state; all 3D canvases cap `dpr={[1, 1.5]}`, honor **Reduce Motion / 3D off**, and fall back cleanly to 2D on WebGL failure.

---

## Feature Overview (`v2.0.0`)

- **Core Tournament Flow:** Full lifecycle (`upcoming` → `registration` → `closed` → `round1`–`round3` → optional `playoff` → Top 3 `final` → `done` archive) with stage guards, **Go back one step**, score edit/undo, participation tracking, and point adjustment logs.
- **Editorial UNO Visual System *(New in `v2.0.0`)*:** Matte Black UNO Table Surface (`#111111` / `#1A1A1E`) paired with warm-paper (`#FAF8F2`) + matte ink (`#18181B`) editorial cards/stingers, `tabular-nums` typography, matte UNO Red (`#D93025`), Yellow (`#F5C400`), Green (`#15803D`), Blue (`#1D4ED8`) accents, and primitives in `src/components/uno/` (`UnoCard`, `WildCardEmblem`, `TeamCardChip`, `CardFanBackdrop`).
- **Smart Matchmaking & 3-Team Rotation *(New in `v2.0.0`)*:** `detectMatchmakingFormat` & `generateRoundPlan` (`src/logic/tables.js`) handle Split-Squad (`>= 4`/team), Round-Robin + Bye (`< 4`/team) with cumulative Bye fairness (`computeByePriority`), 3-way fallback, anti-repeat opponent & neighbor-seat shuffling, and volunteer overrides.
- **Interactive 3D *"Here Is Your Table"* *(New in `v2.0.0`)*:** Lazy R3F square-table seating (`TableSeatingCanvas.jsx`) driven by `computeAlternatingSeating`, `distributeSquareSides`, and `computeTableGeometryMetrics` (`src/logic/seating.js`), with clickable `PlayerStatsDrawer`, multi-table switcher + 8s Projector Auto-Cycle, 2D fallback (`TableSeating2D.jsx`) for `N > 12`, and strict GPU disposal.
- **3D Curved UNO Hall of Fame *(New in `v2.0.0`)*:** Concentric architectural corridor (`HallOfFameGallery.jsx`, `HallOfFameCanvas.jsx`, `galleryMath.js`) scaling `CURVE_RADIUS` past `MAX_BASE_COUNT = 12` sessions, procedural 800×1000 4:5 `CanvasTexture` posters & plaques (`textures.js`), damped `CurvedCameraRig` (wheel/drag/keys/parallax/Auto-Tour), and right-side Framer Motion `HallOfFameModal`.
- **Custom Team Renaming *(New in `v2.0.0`)*:** Inline renaming (`InlineTeamName.jsx`, 1–24 chars, unique per session, empty resets to default) decoupled from immutable `team.id` and locked UNO `color` / `colorIndex`, syncing live across Standings, Brackets, 3D Tables, Projector, and archived `pastSessions` via `renameTeam` (`runTransaction`).
- **Bespoke Framer Motion System *(New in `v2.0.0`)*:** Centralized tokens (`src/lib/motion.ts`) with dual-speed ergonomics (`volunteerSnappy` vs. theatrical Projector timings), `<BootSplash>`, `<CardFlipLoader>`, `layoutId` pills, `layout="position"` rank overtakes, `<RollingNumber>`, SVG `pathLength` bracket connectors, and global **Reduce Motion** toggle (`MotionProvider.jsx`).
- **11 Broadcast Stingers & 4-Act Champion Ceremony *(New in `v2.0.0`)*:** Firestore-synced `activeTransitionEvent` alerts (`SESSION_OPENED`, `TEAMS_LOCKED`, `ROUND_STARTING` with `3 → 2 → 1 → DEAL`, `TABLE_SUBMITTED`, `ROUND_ENDED`, `TIEBREAKER_TRIGGERED`, `TEAM_WITHDRAWN_PROMOTION`, `FINALISTS_LOCKED`, `GRAND_FINAL_STARTING`, `FINAL_ENDED_TALLYING`, `SESSION_ARCHIVED`), deduplicated FIFO `useTransitionQueue` (`lastSeenId` refresh safety), muted-by-default Web Audio SFX (`broadcastAudio.js`), **Admin → Settings** `TransitionPreviewDrawer`, and imperative `useAnimate()` 4-Act `ChampionCeremony.jsx`.
- **Accessibility, Performance & Attribution:** `WebGLErrorBoundary` + `webglcontextlost` 2D fallbacks on every `<Canvas>`, `dpr={[1, 1.5]}`, `prefers-reduced-motion`, and monochrome partner footer (`Footer.jsx` — CCSS, NTU, NTU CSL, GitHub; hidden in Projector Mode).

---

## System Architecture

### 1. High-Level System Architecture

```mermaid
flowchart LR
  subgraph Clients["Browser Clients"]
    AdminUI["Organiser Control (/admin)"]
    ProjectorUI["Projector Mode (/display & /hall-of-fame)"]
    PlayerUI["Player Mobile (/join, /session, /leaderboards)"]
  end

  subgraph AppCore["React 19 + Vite SPA"]
    Hooks["Hooks (useSession, useScores, useTransitionQueue)"]
    Engine["Pure Tournament Engine (src/logic/*)"]
    Motion["Framer Motion + Web Audio SFX"]
    Three["Lazy R3F 3D Scenes + WebGLErrorBoundary"]
  end

  subgraph Firebase["Firebase Backend"]
    Auth["Firebase Auth (Email/Password + Anonymous)"]
    DB["Cloud Firestore (onSnapshot + Batch / Transaction)"]
    Hosting["Firebase Hosting (dist/)"]
  end

  AdminUI --> Hooks
  ProjectorUI --> Hooks
  PlayerUI --> Hooks
  Hooks --> Engine
  Hooks --> Motion
  Hooks --> Three
  Hooks <-->|"Real-time onSnapshot"| DB
  AdminUI -->|"Atomic writes"| DB
  PlayerUI -->|"Join / Leave tx"| DB
  AdminUI --> Auth
  PlayerUI --> Auth
  Hosting -.->|"Serves static SPA"| Clients
```

*Dual-role clients share a pure rule engine, lazy-loaded 3D scenes, and real-time Firestore listeners backed by Firebase Auth and Hosting.*

### 2. Tournament Lifecycle & Broadcast Flow

```mermaid
stateDiagram-v2
  [*] --> upcoming: Create Session
  upcoming --> registration: SESSION_OPENED
  registration --> closed: TEAMS_LOCKED
  closed --> league: ROUND_STARTING (3-2-1-DEAL)

  state "League Rounds (Standard / Split-Squad / Round-Robin + Bye)" as league {
    [*] --> Round1
    Round1 --> Round2: TABLE_SUBMITTED & ROUND_ENDED
    Round2 --> Round3: Optional 3rd Round
  }

  league --> playoff: Top-3 Cut Deadlock (TIEBREAKER_TRIGGERED)
  league --> final: Top 3 Locked (FINALISTS_LOCKED -> GRAND_FINAL_STARTING)
  playoff --> final: Tie Settled (FINALISTS_LOCKED -> GRAND_FINAL_STARTING)
  final --> final: Withdrawal (Auto-Promote + TEAM_WITHDRAWN_PROMOTION)
  final --> done: FINAL_ENDED_TALLYING -> 4-Act Ceremony
  done --> [*]: Archived to 3D Hall of Fame (SESSION_ARCHIVED)
```

*Each stage transition, tiebreaker, withdrawal auto-promotion, and archive action updates Firestore state and triggers its synchronized broadcast stinger.*

### 3. Real-Time Sync & Broadcast Event Pipeline

```mermaid
sequenceDiagram
  actor Volunteer
  participant Admin as "Admin UI (actions.js)"
  participant FS as "Cloud Firestore"
  participant Queue as "useTransitionQueue"
  participant Proj as "Projector Mode (/display)"

  Volunteer->>Admin: Save score / Advance stage
  Admin->>FS: Atomic writeBatch / runTransaction (+ activeTransitionEvent)
  FS-->>Queue: onSnapshot update (activeTransitionEvent.id)
  Note over Queue: Compares against seeded lastSeenId (skips stale alerts on reload)
  Queue->>Proj: Unpacks meta.followUp chain into FIFO queue
  Proj-->>Volunteer: Plays Stinger & SFX -> auto-dismiss / Esc skip -> Ceremony handoff
```

*Atomic Firestore writes attach a uniquely ID'd `activeTransitionEvent` consumed by Projector Mode's deduplicated FIFO queue without replaying past alerts on refresh.*

---

## Repository Structure & Tech Stack

| Layer | Library & Version (`package.json`) | Purpose |
|---|---|---|
| UI & Routing | `react` `^19.3.1`, `react-dom` `^19.3.1`, `react-router-dom` `^7.18.4` | SPA views & role routes |
| Build & Styling | `vite` `^8.3.4`, `tailwindcss` `^4.3.3`, `@tailwindcss/vite` `^4.3.3` | Bundling, JSX/TS support, matte UNO `@theme` tokens |
| Motion | `framer-motion` `^15.0.3` | Dual-speed springs, layout overtakes, 4-Act Ceremony |
| 3D Graphics | `three` `^0.187.0`, `@react-three/fiber` `^9.8.2`, `@react-three/drei` `^10.7.9` | 3D seating table, curved Hall of Fame, hero UNO card |
| Backend | `firebase` `^13.1.0` | Cloud Firestore, Auth, Hosting |
| Quality & Tests | `eslint` `^10.13.0`, Node `node --test` | Linting + 43 unit tests |

<details>
<summary><b>Annotated Folder Tree</b></summary>

```text
uno-tracker/
├── index.html / vite.config.js / package.json
├── firebase.json / .firebaserc / firestore.rules / .env.example
├── public/                              # favicon.svg (UNO Wild Card), qr-code.png, partners/ (CCSS & NTU logos)
└── src/
    ├── main.jsx / App.jsx / firebase.js / index.css / Admin.jsx
    ├── config/tournament.js             # Branding, URLs, rewards, credits & partner strip config
    ├── lib/                             # motion.ts, transitionEvents.js, broadcastAudio.js
    ├── logic/                           # Pure rules + tests: tables, seating, ranking, scoring, teamName, flow, guard, modes, late, participants, teams, playerStats, *.test.js
    ├── hooks/                           # useSession, useScores, usePast, useAuth, useOnline, use3DPref, useTransitionQueue
    ├── admin/                           # actions.js, NextStep, TeamEditor, InlineTeamName, AutoAssign, PointsEditor, SessionTools, RoundGuide, Tracking
    ├── pages/                           # Welcome, Join, Play, Live, Display, HallOfFame, Leaderboards, Results, Waiting
    └── components/
        ├── uno/                         # UnoCard, WildCardEmblem, TeamCardChip, CardFanBackdrop
        ├── motion/                      # MotionProvider, ChampionCeremony, Loaders, TactilePrimitives
        ├── transitions/                 # ProjectorStingerHost, OrganiserRibbonHost, EarlyMilestoneStingers, MidGameStingers, FinalsStingers, CountdownRule, TransitionPreviewDrawer
        ├── tableSeating/                # TableSeatingSection, TableSeatingCanvas, TableSeating2D, PlayerStatsDrawer, textures.js
        ├── hallOfFame/                  # HallOfFameGallery, HallOfFameCanvas, CurvedCameraRig, ChampionExhibit, GalleryArchitecture, TrackingSpotlight, HallOfFameModal, galleryMath.js, textures.js, buildExhibits.js, useExhibitSharedResources.js
        ├── three/                       # UnoCardShowcase, UnoCardCanvas, UnoCardFallback, WebGLErrorBoundary
        └── Footer.jsx / NavBar.jsx / Layout.jsx / StandingsTable.jsx / TournamentBracket.jsx / ...
```

</details>

---

## Data Model & Engineering Invariants

<details>
<summary><b>Firestore Collections & Document Schemas</b></summary>

- **`meta/active`**: `{ sessionId }` — Active live session pointer.
- **`admins/{uid}`**: Document presence grants Organiser write access (`firestore.rules`).
- **`sessions/{sid}`**: `{ name, date, status, mode, rounds, format: { playersPerTeam, threeTeamMode }, deleted, seating, roundMeta, roundEndsAt, activeTransitionEvent, createdAt }`
  - **`teams/{tN}`**: `{ number, name, color, colorIndex, size, points, finalAward?, finalCards? }`
  - **`players/{pid}`**: `{ name, teamId, points, createdAt }`
  - **`scores/{round_table}`**: `{ award, winnerId, leaders, wentOut, cards, participants? }`
  - **`adjustments/{aid}`**: `{ teamId, team, from, to, at }`
- **`pastSessions/{sid}`**: `{ name, date, standings: [{ id, number, name, points, finalAward, color, colorIndex, members }], players, winners: [{ round, table, teamIds, team, members, points }], participation: [{ name, teamId, team, played }], finishedAt }`

</details>

> [!IMPORTANT]
> ### Core Rules — Read Before Editing
> 1. **Key by `team.id`, never `team.name`:** `team.name` is mutable via `renameTeam`; `team.id`, `team.color`, and `team.colorIndex` are immutable.
> 2. **Never write `undefined` to Firestore:** Use `null` or sanitize payloads with `stripUndefined()` (`src/lib/transitionEvents.js`).
> 3. **Reads before writes in `runTransaction`:** Execute all `tx.get()` calls before any `tx.update()` / `tx.set()` (see `renameTeam` in `src/admin/actions.js` and `src/pages/Join.jsx`).
> 4. **Preserve `lastSeenId` seeding:** `useTransitionQueue` seeds `lastSeenId` on load so Projector refreshes never replay old stingers.
> 5. **Dispose R3F GPU resources on unmount:** Call `.dispose()` on procedural `CanvasTexture`, geometry, and material instances in all 3D scenes.
> 6. **Lazy-load and guard `<Canvas>` components:** Keep Three.js behind `React.lazy`, cap `dpr={[1, 1.5]}`, and wrap with `WebGLErrorBoundary` + `webglcontextlost` 2D fallbacks.

---

## Getting Started (Quick Start)

**Prerequisites:** Node.js `20.19+` / `22+`, npm, a Firebase project (**Cloud Firestore** + **Email/Password** & **Anonymous** Auth), and optionally `firebase-tools`.

```bash
git clone https://github.com/zanceballos/uno-tracker-ccss.git
cd uno-tracker-ccss
npm install
cp .env.example .env   # Fill in your Firebase Web SDK config values
npm run dev
```

| Script | Command | Purpose |
|---|---|---|
| Dev Server | `npm run dev` | Start Vite dev server |
| Unit Tests | `npm test` | Run 43 logic tests (`node --test src/logic/*.test.js`) |
| Lint | `npm run lint` | Run ESLint |
| Build / Preview | `npm run build` / `npm run preview` | Build `dist/` and preview locally |

### Environment Variables

Find these in **Firebase Console → Project settings → Your apps → Web app → SDK config** (never commit `.env`).

| Variable Name | Required? | Purpose | Example Format |
|---|---|---|---|
| `VITE_FIREBASE_API_KEY` | Yes | Firebase Web API key | `AIzaSy...` |
| `VITE_FIREBASE_AUTH_DOMAIN` | Yes | Auth domain | `your-project.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | Yes | Firestore project ID | `your-project-id` |
| `VITE_FIREBASE_STORAGE_BUCKET` | Yes | Storage bucket | `your-project.firebasestorage.app` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Yes | Cloud Messaging sender ID | `123456789012` |
| `VITE_FIREBASE_APP_ID` | Yes | Firebase Web App ID | `1:123456789012:web:abcdef123456` |

**Organiser setup & deploy:** Create an Email/Password user in Firebase Auth, copy their UID, and create `admins/<UID>` in Firestore. Deploy hosting with `firebase login && npm run build && firebase deploy --only hosting`. Apply `firestore.rules` in Firebase Console (or add `"firestore": { "rules": "firestore.rules" }` to `firebase.json` to deploy via CLI).

---

## Developer Modification Cookbook

| Task | Exact File(s) to Edit |
|---|---|
| Change UNO colors, surface palette, or fonts | `src/index.css`, `src/components/teamColors.js`, `src/components/uno/UnoCard.jsx` |
| Update branding, live URL, rewards, or credits | `src/config/tournament.js` (`TOURNAMENT_CONFIG`, `STATUS_META`) |
| Adjust springs, dual-speed timings, or Ceremony acts | `src/lib/motion.ts` (`MOTION_SPRINGS`, `TIMINGS`) |
| Add or edit a Broadcast Transition Alert | `src/lib/transitionEvents.js`, `src/components/transitions/ProjectorStingerHost.jsx` (+ `*Stingers.jsx`), `src/admin/actions.js` |
| Update matchmaking, bye rules, or tiebreakers | `src/logic/tables.js`, `src/logic/ranking.js`, `src/logic/scoring.js` + `src/logic/tournament.test.js` |
| Change alternating seating or `N > 12` 2D fallback | `src/logic/seating.js` (`MAX_3D_SEATS`), `src/components/tableSeating/TableSeatingSection.jsx` + `src/logic/seating.test.js` |
| Customize 3D Hall of Fame layout or posters | `src/components/hallOfFame/galleryMath.js`, `CurvedCameraRig.jsx`, `textures.js` |
| Update Attribution Footer links or partner logos | `src/config/tournament.js` (`partners`, `credits`), `src/components/Footer.jsx` |
| Preview broadcast alerts without playing a match | Open `/admin` → **Settings** → **Preview Broadcast Alerts** (`src/components/transitions/TransitionPreviewDrawer.jsx`) |

---

## Testing, Troubleshooting & Release Checklist

```bash
npm test && npm run lint && npm run build
```

**Troubleshooting FAQ:**
- **Blank 3D canvas / WebGL context lost:** Toggle 3D off or enable **Reduce Motion** in **Admin → Settings** or `/display`; `WebGLErrorBoundary` drops cleanly to 2D.
- **Projector missed or stuck on a stinger:** Reloading `/display` intentionally skips historical events (`lastSeenId`). Fire a test alert via **Admin → Settings → Preview Broadcast Alerts**, or press `Esc` / **Skip** to dismiss.
- **Broadcast SFX is silent:** Muted by default (`uno-broadcast-sfx` in `localStorage`) for autoplay compliance—click **SFX: Off** on `/display` once to unlock audio.
- **Firestore permission or empty-state errors locally:** Verify all 6 `VITE_FIREBASE_*` keys in `.env`, Auth providers enabled, and `admins/<UID>` created.
- **`firebase-tools` global `EACCES` error:** Use `npx firebase-tools deploy --only hosting`.

**Pre-Event Venue Check:**
- [ ] Open `/admin` on the volunteer laptop and `/display` fullscreen on the projector (toggle **SFX: On** if speakers are attached).
- [ ] Confirm `<SyncStatusPill>` reads **Synced** on venue Wi-Fi and fire one test alert from **Settings → Preview Broadcast Alerts**.
- [ ] Scan the QR code on `/` with a phone to confirm `https://uno-tracker-f0143.web.app` loads.
- [ ] Remind kids and volunteers to enter **first names or nicknames only**.

---

## Version `2.0.0` Changelog Summary

- **`v2.0.0`:** Smart 3-team matchmaking (Split-Squad vs. Round-Robin + Bye + PPG fairness), interactive 3D square-table *"Here Is Your Table"* seating (`N <= 12` + 2D fallback), 3D Curved UNO Hall of Fame gallery with procedural `CanvasTexture` posters & Auto-Tour, custom team renaming with locked UNO colors, centralized Framer Motion system (`src/lib/motion.ts`), 11 Firestore-synced broadcast stingers + Web Audio SFX + Preview Drawer, 4-Act `useAnimate()` Champion Ceremony, Grand Final withdrawal auto-promotion, 43 unit tests, custom UNO tab favicon, and CCSS/NTU attribution footer.
- **`v1.x`:** Initial Community Centre release with `choose` / `mixed` registration, 3/2/1 scoring, late-joiner safeguards, first-name display, team replacement, and Firebase Hosting setup.

---

## Credits, Attribution & License

- **[Care Community Services Society (CCSS)](https://www.ccsscares.sg/about-us/)** — Youth programme partner & tournament host
- **[Nanyang Technological University (NTU)](https://www.ntu.edu.sg/)** — **NTU Community Service Learning (CSL)** Module (*Care, Serve, Learn*, Group 2 Tuesday)
- **Repository:** [github.com/zanceballos/uno-tracker-ccss](https://github.com/zanceballos/uno-tracker-ccss)

**Maintainer & Project Team:** Muhammad Izzan Bin Razak ([@zanceballos](https://github.com/zanceballos)), Lim Chin Neng, Gia Bianca Napay Castillo, Ong Si Qi, Sun Mohan, and Moh Wen Jun Dominic.

**License:** No `LICENSE` file is currently present in this repository. Add one (e.g., MIT) before open-source release and update the license badge accordingly.
