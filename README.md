# BatchLog

BatchLog is a calorie tracker built for people who meal prep. Instead of logging every ingredient each time you eat, you log the batch once: weigh the cooked food in the pot, then log each portion by weight, by a saved container, or by weighing what's left. When the batch is gone, close it and see how much of it you actually logged.

Final project for CS 3484 (GUI Programming), Northeastern University.

## Team

| Name             | Role        |
| ---------------- | ----------- |
| Rico de Guzman   | Contributor |
| Ethan Dsouza     | Contributor |
| Yuvaraj Goenka   | Contributor |
| Jordan Singleton | Contributor |
| Rhyam Jain       | Contributor |

## Run it

Requires [Node.js](https://nodejs.org/) 24 (LTS) or 22.12+. Odd-numbered versions such as Node 25 are not supported by Vitest.

```bash
git clone https://github.com/rdeguz22/batchlog.git
cd batchlog
npm install
npm run dev
```

Then open the link Vite prints (http://localhost:5173/batchlog/).

| Command             | What it does                                                  |
| ------------------- | ------------------------------------------------------------- |
| `npm run dev`       | Starts the dev server with live reload                        |
| `npm run build`     | Type-checks, then builds the static site into `dist/`         |
| `npm run typecheck` | Runs the TypeScript compiler without building                 |
| `npm test`          | Runs the unit tests (Vitest)                                  |
| `npm run e2e`       | Runs the end-to-end tests (Playwright) in Chromium and WebKit |
| `npm run lint`      | Checks the code with ESLint and Prettier                      |
| `npm run format`    | Formats the code with Prettier                                |

Before the first `npm run e2e`, install the test browsers once with `npx playwright install`.

## How it's built

React 18 and TypeScript, bundled with Vite. There is no server and no external API: all data is saved in the browser's localStorage, and food values come from a bundled `foods.json` (USDA FoodData Central).

The app uses React components for the view and one Flux-style reducer for state. Navigation follows our [state diagram](docs/state-diagram.png), except that Login (S1, T1–T5, T8, T24) was removed after instructor feedback: first launch opens About You, and every later launch opens Home.

```
src/
├─ main.tsx, App.tsx      Entry point; App owns useReducer and runs the effects
├─ model/                 Pure TypeScript, no React: nutrition math, macros, schedule,
│                         validation, logging methods, food lookups, storage, clock
├─ state/
│  ├─ transitions.ts      Screens S2–S12 and their transitions from the state diagram
│  └─ appReducer.ts       (state, action) -> next state; the only code that changes data
├─ hooks/                 usePersist, useHashBack, useToday, useFocusHeading
├─ screens/               One React component per screen (S2–S12)
├─ components/            Shared pieces: Header, Gauge, BottomNav, ErrorMessage, FoodSearchList
└─ data/foods.json
tests/
├─ unit/                  Vitest tests for the model and reducer, named by requirement ID
└─ e2e/                   Playwright tests for full user flows
docs/                     State diagram and architecture figures
```

Data flows one way. A screen calls `dispatch({ type: 'T44', grams: 410, ... })`, `appReducer` checks that T44 is an allowed transition from the current screen, calls the model, and returns the next state. React re-renders what changed, and `usePersist` saves the data. Screens never change data or open other screens themselves. See `docs/data_flow.png` and `docs/component_diagram.png`.

## Tests

Our requirements (F6–F59, D1–D7, I1–I13, C1–C5 in the requirements specification) are the test plan, and each test is named after the requirement it checks. Requirements that aren't built yet are listed as `todo` in `tests/unit/todo.test.ts` and `fixme` in `tests/e2e/`. When you build one, move its test into a real test file.

## Contributing

1. Pick an issue and assign yourself.
2. Branch from `main`: `feat/S8-batch-screen` or `fix/T45-portion-error`.
3. Keep the reducer pure: no localStorage, clock, or hashing inside it. Pass what it needs in the action.
4. Open a pull request that lists the states and transitions it covers. One teammate reviews before it merges.
5. `npm test` and `npm run lint` must pass.

## Known limitations

- There are no accounts and no server: data stays in the browser where it was entered and does not sync between devices (C4).
- Clearing browser data deletes all saved batches.

## Changes from the state diagram

The app follows [Figure 1](docs/state-diagram.png) with these changes. Each one is a row in `src/state/transitions.ts`, and the reducer refuses any transition that isn't listed.

- **Login removed** (S1, T1–T5, T8, T24) after instructor feedback. There are no accounts: first launch opens About You (S2), and every later launch opens Home. A saved daily goal is what marks setup as finished.
- **T14b** (Daily Goal → previous screen): Back while editing a saved goal goes back to Home or Summary and throws away unsaved changes. During first-launch setup, Back still goes to About You (T14).
- **T62** (Home): Load demo data adds two sample batches with nothing logged. It only appears when there are no batches.
- **T63** (Add Ingredients): ✕ on a tray chip removes that ingredient from the batch.
- **T64** (Home → About You): Reset all data replaces Log out. It's in the ⋯ menu, asks for confirmation first, erases everything on this device, and starts setup again.
- **Add Ingredients** adds each food to the batch as soon as you tap Add, and Done returns to New Batch. This replaces checking several foods and tapping "Add N ingredients" (F30–F32). The Scan tab was dropped, leaving Search and Label.

## Behavior notes

- **Start a new batch** (T18, and the New batch tab T56) opens New Batch with an empty draft: 5 days, 1 meal per day. Cancel (T30) throws the draft away.
- **Examples and recent batches** (T20): with no batches, Home offers two example recipes. After the first batch is saved, they're replaced by up to five recent batches with the date each was made (F58). Tapping one copies its name, days and ingredients into a new draft. The original batch isn't changed. Example calories are estimates, not food you've eaten.
- **In your fridge** shows every batch that isn't closed, including one logged down to 0 g, so it can still be closed. At 10% or less left, the gauge turns orange and shows "Almost gone" (I8), and the Batch screen shows the Close batch card (F49).
- **The daily goal form** (S3) keeps what you've typed when you go to the Macros Explainer or back to About You. Typing calories fills in protein, carbs and fat at 30/45/25. If you edit a macro yourself, later calorie changes keep your split instead.
- **Grams left in a batch** is always calculated from the log, never stored, so Undo (T46) puts back exactly what was logged.
