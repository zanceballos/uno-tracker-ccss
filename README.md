<div align="center">

# UNO Tracker CCSS

**A live UNO team tournament app built for Community Centre volunteers, children, and big-screen projectors.**

[![Version](https://img.shields.io/badge/version-v2.0.0-D93025?style=flat-square)](https://github.com/zanceballos/uno-tracker-ccss)
[![React + Vite](https://img.shields.io/badge/React_19_+_Vite_8-1D4ED8?style=flat-square)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js_+_R3F-18181B?style=flat-square)](https://r3f.docs.pmnd.rs/)
[![Firebase](https://img.shields.io/badge/Firebase-EA580C?style=flat-square)](https://firebase.google.com/)

[Live App](https://uno-tracker-f0143.web.app) · [Quick Start](#quick-start) · [How It Works](#how-it-works) · [Making Changes](#where-to-make-changes)

</div>

---

## Who It's For

| View | URL | What It Does |
|---|---|---|
| **Volunteers** *(Organiser Control)* | `/admin` | Run sessions step-by-step: QR sign-ups, team setup & renaming, 15-min round timers, score entry, undo/edits, and ceremony controls. |
| **Players** *(Mobile)* | `/`, `/join`, `/session` | Kids scan the QR code to join (first names only), check their assigned table & seat, and view live standings. |
| **Big Screen** *(Projector Mode)* | `/display`, `/hall-of-fame` | Clean, room-readable screen showing 3D table seating, live rank changes, round alerts, the Champion Ceremony, and past winners. |

---

## Key Features (`v2.0.0`)

- **Modern UNO Look & Feel:** Flat, high-contrast card design using matte UNO Red, Yellow, Green, and Blue—built to stay readable on a classroom projector.
- **Smart 3-Team Matchmaking:** Automatically picks the best format so kids don't face the same opponents every round—**Split-Squad** (parallel 2-team tables when teams have 4+ players) or **Round-Robin with a Rotating Cheering Squad** (when teams are smaller), with fair point calculations.
- **3D "Here Is Your Table":** Interactive 3D table that seats players from different teams **alternately** so teammates don't sit side-by-side. Automatically falls back to a clean 2D layout for 13+ players or older laptops.
- **3D Curved Hall of Fame:** Virtual gallery displaying past tournament champions as framed UNO posters, complete with an **Auto-Tour** mode for the projector.
- **Custom Team Names (Locked Colors):** Teams can pick fun custom names while keeping their assigned UNO color everywhere in the app.
- **Live Broadcast Alerts & Champion Ceremony:** Full-screen countdowns (`3 → 2 → 1 → DEAL`), round summaries, optional sound effects, and a 4-part Champion reveal synced automatically to the projector.
- **Built for Real Events:** Handles late walk-ins, score fixes, tiebreakers, flaky Wi-Fi indicators, and mid-game withdrawals (auto-promoting the next team if a finalist drops out).

---

## How It Works

Volunteers control the event from `/admin`. Every update saves safely to **Cloud Firestore**, which instantly updates both the **Projector** and **Player** screens in real time.

```mermaid
flowchart LR
  Admin["Volunteers (/admin)"] -->|"Saves rounds & scores"| DB["Cloud Firestore"]
  Players["Players (/join)"] -->|"Joins session"| DB
  DB -->|"Live sync"| Projector["Projector (/display & /hall-of-fame)"]
  DB -->|"Live sync"| Players
```

**Typical tournament flow:**
`Create Session` → `QR Registration` → `Lock Teams` → `League Rounds (1–3)` → `Optional Tiebreaker` → `Top 3 Grand Final` → `Champion Ceremony` → `Saved to Hall of Fame`

---

## Quick Start

**Requirements:** Node.js `20+`, npm, and a Firebase project with **Cloud Firestore** and **Authentication** (Email/Password + Anonymous) enabled.

```bash
git clone https://github.com/zanceballos/uno-tracker-ccss.git
cd uno-tracker-ccss
npm install
cp .env.example .env
npm run dev
```

Fill in `.env` with your Firebase Web SDK keys (from **Firebase Console → Project Settings**):

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

**Useful commands:**

```bash
npm run dev      # Start local dev server
npm test         # Run 43 tournament & seating unit tests
npm run lint     # Check code style with ESLint
npm run build    # Build production bundle to dist/
```

**Admin setup & deployment:**
1. Create an Email/Password user in Firebase Auth, copy their UID, and add an empty document at `admins/<UID>` in Firestore so they can access `/admin`.
2. Deploy with `npm run build && npx firebase-tools deploy --only hosting`.

---

## Where to Make Changes

| Want to update... | Edit these file(s) |
|---|---|
| Branding, live URL, rewards, or partner credits | `src/config/tournament.js`, `src/components/Footer.jsx` |
| UNO colors, fonts, or card styling | `src/index.css`, `src/components/uno/` |
| Animation speed or ceremony timing | `src/lib/motion.ts` |
| Broadcast alerts & sound effects | `src/lib/transitionEvents.js`, `src/components/transitions/` |
| Matchmaking, scoring, or tiebreakers | `src/logic/tables.js`, `src/logic/ranking.js`, `src/logic/scoring.js` |
| 3D Table seating or 2D fallback limit | `src/logic/seating.js`, `src/components/tableSeating/` |
| 3D Hall of Fame gallery & posters | `src/components/hallOfFame/` |
| Test alerts without playing a match | Go to `/admin` → **Settings** → **Preview Broadcast Alerts** |

<details>
<summary><b>Developer Notes & Project Structure (Click to expand)</b></summary>

**Tech Stack:** React 19, Vite 8, Tailwind CSS 4, Framer Motion 15, Three.js + React Three Fiber, Firebase 13.

**Folder Overview:**
- `src/admin/` — Organiser dashboard UI and Firestore writes (`actions.js`)
- `src/pages/` — Main routes (`Welcome`, `Join`, `Display`, `HallOfFame`, etc.)
- `src/logic/` — Pure tournament rules, seating math, and unit tests (`*.test.js`)
- `src/hooks/` — Real-time Firestore listeners (`useSession`, `useScores`, `useTransitionQueue`)
- `src/components/` — UNO card primitives (`uno/`), animations (`motion/`, `transitions/`), and lazy 3D scenes (`tableSeating/`, `hallOfFame/`, `three/`)

**Good to know before editing:**
- Always reference teams by `team.id` (never `team.name`, since teams can be renamed).
- Never write `undefined` values to Firestore (use `null` or `stripUndefined()`).
- Keep all 3D `<Canvas>` components lazy-loaded, wrapped in `WebGLErrorBoundary`, and dispose procedural textures on unmount.

</details>

---

## Event-Day Checklist (For Volunteers)

- [ ] Open `/admin` on the volunteer laptop and `/display` fullscreen on the projector.
- [ ] Click **SFX: Off → On** on `/display` if venue speakers are connected (muted by default).
- [ ] Check that the status pill reads **Synced** and test one alert in **Settings → Preview Broadcast Alerts**.
- [ ] Remind players to enter **first names or nicknames only** when scanning the QR code.
- [ ] *If a laptop lags:* Turn off 3D or enable **Reduce Motion** in Settings—the app switches cleanly to 2D.

---

## Credits & Attribution

Built in collaboration with:
- **[Care Community Services Society (CCSS)](https://www.ccsscares.sg/about-us/)** — Youth programme partner & tournament host
- **[Nanyang Technological University (NTU)](https://www.ntu.edu.sg/)** — **NTU Community Service Learning (CSL)** Module (*Care, Serve, Learn*, Group 2 Tuesday)
- **GitHub:** [zanceballos/uno-tracker-ccss](https://github.com/zanceballos/uno-tracker-ccss)

**Project Team:** Muhammad Izzan Bin Razak ([@zanceballos](https://github.com/zanceballos)), Lim Chin Neng, Gia Bianca Napay Castillo, Ong Si Qi, Sun Mohan, and Moh Wen Jun Dominic.

*License not yet specified—add a `LICENSE` file (e.g., MIT) before open-sourcing.*
