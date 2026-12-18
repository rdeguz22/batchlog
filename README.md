# BatchLog

A batch-first calorie tracker for people who meal prep. Final project for CS 3484 (GUI Programming), Northeastern University, Fall 2026.

| Name             | Role        |
| ---------------- | ----------- |
| Rico de Guzman   | Contributor |
| Ethan Dsouza     | Contributor |
| Rhyam Jain       | Contributor |
| Yuvaraj Goenka   | Contributor |
| Jordan Singleton | Contributor |

| Document                                             | What it's for                                                                      |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **[Live app](https://rdeguz22.github.io/batchlog/)** | BatchLog on GitHub Pages: open it on a phone, nothing to install                   |
| [Instructions.md](Instructions.md)                   | Use the hosted app or run it from a fresh clone, and run the tests                 |
| README.md (this file)                                | What BatchLog is, how it is built, and why                                         |
| [Changelog.md](Changelog.md)                         | Every change to our Requirements Specification, with the reason for each           |
| [Testing.md](Testing.md)                             | What the test suite covers, how to run and read it, and what is checked by hand    |
| [docs/state-diagram.md](docs/state-diagram.md)       | The state diagram as built (Figure 1, updated), checked against the code by a test |

## Problem and solution

Meal prep is how many people eat well on a budget, and it is also where calorie tracking breaks down, because portions are never even. A pot of pasta split by eye into containers is uneven, so logging each container as "one serving" is wrong every day, and generic "homemade pasta" entries can miss by hundreds of calories. MyFitnessPal, Cronometer and MacroFactor can log a cooked recipe by weight only through workarounds, and they model a recipe rather than a batch: none of them track how much food is left, compare what was logged with what was cooked, or help when no scale is nearby. BatchLog is for people who batch-cook at least once a week and track calories toward a goal. For example, many people cook one big pot on Sunday to save money and time, often in a shared kitchen with one scale or none at all, so they need to log from a container they weighed once. Young professionals prep lunches for the work week and log on their phone at a desk, far from the scale where the food was weighed. People training toward a goal, such as cutting or bulking for the gym or a sport, care about protein and need every portion to be accurate, not just close. All of them log several times a day, often one-handed, in a few seconds, so the problem isn't missing data but friction in those short, repeated moments, which makes it an interface problem.

BatchLog makes the **batch** the main object. You set a daily goal once: fill in About You and the Maintain, Cut and Bulk presets are worked out from your height, weight, age and sex, or type your own number, and the app suggests protein, carbs and fat for it. To start a batch you name it, choose how many days and meals it should last, and add ingredients from a built-in food list or a nutrition label. Once it's cooked you weigh the whole pot and pick the pot so its weight is subtracted, and the batch starts on the day you save it. Each batch then has its own screen where you log portions by weight, by a container you weighed once, or by weighing what's left. Whichever way you weigh it, every portion becomes grams and counts toward today's goal the same way. A gauge shows what remains, the app suggests the next portion, and Undo takes back your last portion if you made a mistake. When the batch is gone, closing it shows how much of what you cooked got logged. Summary shows today and this week against your goal, and food from outside a batch goes in through search, a label, or a calories-only quick add.

### The seven tasks, as built

| Task                             | Screens                                                        | Changed from the specification?                                                                                                   |
| -------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 1. Set a daily goal              | About You (S2, optional) → Daily Goal (S3)                     | Yes: no account is created first (see [Changelog](Changelog.md#removed-login-and-sign-up-f1f5-f22-d8-s1-t1t5-t8-t24--2026-12-10)) |
| 2. Create and save a batch       | New Batch (S5) → Add Ingredients (S6) → Weigh Batch (S7)       | Ingredients are added one at a time, into a tray                                                                                  |
| 3. Log a portion by weight       | Batch (S8), By weight tab                                      | Adds a suggested portion and Redo                                                                                                 |
| 4. Log a portion without a scale | Batch (S8), Container tab: save the box once, then log with it | Saving a container moved into the Container tab                                                                                   |
| 5. Finish and close a batch      | Batch (S8), Weigh rest tab → Closed Batch (S9)                 | The app offers to close once everything is logged                                                                                 |
| 6. Log food from outside a batch | Log Other Food (S11)                                           | Adds a Label tab, and Undo for removals                                                                                           |
| 7. Review progress               | Home (S4), Summary (S10), Macros Explainer (S12)               | Summary adds a week chart with a table view                                                                                       |

## Architecture overview

This section carries forward Part 3 of our Requirements Specification and updates it to what we built. Where the build differs from the plan, the difference and its reason are given in place, and [What changed from the specification's architecture](#what-changed-from-the-specifications-architecture) summarises them.

### Platform and technology stack

BatchLog is a phone-first web app (375 px and up, I1), because it is used in the kitchen with a phone in one hand. It has no server and calls no API: data is saved in the browser's localStorage, and food values come from a bundled `foods.json` (USDA FoodData Central values), so it works offline (C1, C2). Because the build is static files only, it is hosted for free on GitHub Pages; the Vite `base` setting (`/batchlog/`) matches the Pages address, and screens are addressed with `#S8`-style hashes, so a reload on any screen never asks the host for a page that doesn't exist.

| Tool                                   | Version | Used for                                                                                                                   |
| -------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------- |
| TypeScript                             | 6       | All source and tests; catches type mistakes in the nutrition math                                                          |
| React                                  | 18      | The view layer; `useReducer` runs the state machine                                                                        |
| Vite                                   | 8       | Dev server and production build                                                                                            |
| Vitest (+ `@vitest/coverage-v8`)       | 5       | Unit tests for the model and state layers, with a coverage report                                                          |
| Playwright                             | 1.55    | End-to-end tests in Chromium and WebKit at a 390 px phone viewport                                                         |
| `@axe-core/playwright`                 | 4.14    | Automated WCAG 2.1 AA checks on every screen, light and dark                                                               |
| ESLint (with `react-hooks`) + Prettier | 10 / 3  | Code style, and the rules of hooks                                                                                         |
| GitHub Actions                         | n/a     | CI: lint, typecheck, unit tests with coverage, build and e2e on every push; deploys `main` to GitHub Pages after they pass |
| GitHub Pages                           | n/a     | Hosting: serves the static build at https://rdeguz22.github.io/batchlog/                                                   |

We kept the stack from the specification because (1) all five of us had used it in earlier assignments, (2) React's reducer pattern implements our state diagram directly, and (3) it runs in any phone browser with no install step and no server, which our constraints require. We added three tools during development: axe-core for accessibility testing, coverage reporting, and CI. [Testing.md](Testing.md) describes each one.

### Three layers

BatchLog separates into three layers, each in its own directory. The model and state layers are plain TypeScript with no React, so they are unit-tested without a browser. Only the view layer uses React.

| Layer | Directory                         | Responsibility                                                                                                                                                                                                                |
| ----- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Model | `src/model/`                      | The data types and every domain rule: nutrition math, macro splits, meal dates, daily and weekly totals, validation, logging methods, food lookups and storage. It knows nothing about screens.                               |
| State | `src/state/`                      | `transitions.ts` is the state diagram as a table (69 transitions over 11 screens). `appReducer.ts` applies one named transition to the current state and returns the next one. It is the **only** code that changes app data. |
| View  | `src/screens/`, `src/components/` | React components that receive the state as props and draw the current screen. They report what the user did by dispatching a named transition, and never change data or open another screen themselves.                       |

**The transition name is the seam between the layers.** Tapping **Log portion** (T44) dispatches `{ type: 'T44', grams: 410, ... }`.

- `appReducer` looks up T44 for the current screen in `transitions.ts`. Anything that isn't an arrow out of this screen is refused, and the state comes back unchanged.
- It validates the input through the model and returns the next state.
- React re-renders what changed, and `usePersist` saves the data.

Every button that changes the data or the screen also carries its transition's name as `data-action="T44"`, so the diagram, the code and the tests share one vocabulary. A test clicks `[data-action="T44"]`, and a reader can find T44 in [docs/state-diagram.md](docs/state-diagram.md).

### Component relationships

```mermaid
flowchart TB
  subgraph Browser["Events from outside React"]
    POP["popstate: phone Back gesture"]
    VIS["visibilitychange: back after midnight"]
    KEY["keydown: Ctrl or Cmd + Z, Ctrl + Y"]
  end
  subgraph View["View: src/screens, src/components"]
    APP["App.tsx: useReducer, usePersist, useHashBack"]
    SCR["Screen components S2 to S12, registry in screens/index.ts"]
    SHARED["Shared components: FoodPicker, FoodSearchList, ProgressBar, Gauge, UndoNotice, BottomNav, TopBar, Header, ErrorMessage, Stepper, Icon"]
    HOOKS["Hooks: useToday, useUndoShortcut, useFocusHeading, useRestoreFocus"]
  end
  subgraph State["State: src/state"]
    RED["appReducer.ts: state and action to next state, return stack, undo and redo mementos"]
    TBL["transitions.ts: SCREENS and the transition table"]
  end
  subgraph Model["Model: src/model"]
    DOM["nutrition, macros, goalSuggest, totals, schedule, validate, logMethods, batchDraft, goalDraft, otherFood, HomeData, clock"]
    REPO["foodRepository, over data/foods.json"]
    STORE["storage.ts, over localStorage"]
  end
  POP --> APP
  VIS --> HOOKS
  KEY --> HOOKS
  APP -- "state as props, dispatch" --> SCR
  SCR --> SHARED
  SCR --> HOOKS
  SCR -- "dispatch(T#)" --> RED
  RED -. "reads" .-> TBL
  RED -- "calls" --> DOM
  DOM -. "food lookups" .-> REPO
  SCR -. "derived values" .-> DOM
  APP -- "save on change" --> STORE
```

Solid arrows send an action or change data, and dotted arrows only read. Screens may call the model's pure functions to **compute** what they show (today's totals, grams left, the suggested portion), but only the reducer changes data. This diagram replaces the specification's Figure 2 ([docs/component_diagram.png](docs/component_diagram.png)), which still showed the Login screen and treated Back as a `hashchange` event.

### React components with Flux-style state

All app data flows one way: a screen dispatches a named transition, `appReducer` returns the next state, React re-renders, and an effect saves the data ([docs/data_flow.png](docs/data_flow.png), unchanged from the specification).

- **Props down, callbacks up.** `App` owns the reducer and passes every screen `{ state, dispatch }` (`src/screens/types.ts`). No child changes its parent's state.
- **Where typing lives.** A form that belongs to one screen, such as a grams field or Quick add, keeps what's typed in that screen's own `useState`, so leaving the screen discards it (F34). A form whose work spans screens keeps its draft in `ui` through a transition on each change: the goal being set (kept across the Macros Explainer and Back to About You, F8), and the batch being created (its name, ingredients and scale reading, kept from New Batch to Weigh Batch until Save or Cancel, F27). Either way the live previews update on every keystroke (I4), and nothing reaches saved data until it is confirmed.
- **The return stack.** Screens that open from more than one place push the current screen onto `ui.returnStack`, so Done, Got it and Save return to whichever screen opened them (F13, F14, F51, F57). Bottom-navigation tabs and setup steps start a fresh stack.
- **Saved vs. session state.** `AppState` has two halves.
  - `data` is saved: goal, batches, log, containers, custom foods and last amounts.
  - `ui` is never saved: current screen, return stack, errors, drafts, and the Undo and Redo mementos. A reload therefore never reopens a half-finished form.

### Event-driven programming

BatchLog does nothing except in response to events. Each element's React handler either updates the screen's local state or dispatches a transition. Events from outside React are handled in hooks, each with its own `useEffect` setup and cleanup:

| Hook              | Event                                            | What it does                                                                                                                                               |
| ----------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `usePersist`      | the data changed (after render)                  | Saves through `storage.ts`; returns `false` if saving failed, so `App` shows a one-line warning                                                            |
| `useHashBack`     | `popstate` (phone Back)                          | Sends the screen's own Back, Done or Got it transition; see the Back button under [Anticipated challenges](#anticipated-challenges-and-how-we-solved-them) |
| `useToday`        | a timer set for midnight, and `visibilitychange` | Re-reads the clock at midnight and when the app comes back to the front, so today's totals reset at midnight (D6)                                          |
| `useUndoShortcut` | `keydown`                                        | Ctrl/⌘+Z triggers the Undo on screen, and Ctrl+Y or Ctrl/⌘+Shift+Z the Redo. Ignored while typing in a field                                               |
| `useFocusHeading` | a screen opened                                  | Moves keyboard and screen-reader focus to the new screen's heading                                                                                         |
| `useRestoreFocus` | a row re-rendered                                | Puts focus back on the food just added, instead of letting it fall to the top of the page                                                                  |

The sequence for logging a portion ([docs/log_portion_sequence.png](docs/log_portion_sequence.png)) is unchanged from the specification:

- Typing only updates the Batch screen's preview.
- Log portion (T44) either shows an error (T45) or adds the entry with an Undo card.
- Undo (T46) removes it, and Redo (T68) puts it back.

### Data and persistence

- **One owner per resource.** `storage.ts` is the only module that touches localStorage, and `foodRepository.ts` the only one that reads `foods.json`. A hosted back end or a food API would each replace one file.
- **One versioned key.** Everything is saved as one JSON object under `batchlog`, with a `schemaVersion` field.
- **Defensive loading.** `load()` checks each saved field separately, so one bad field (an older version, a hand edit) falls back to its default instead of crashing the first screen. A goal without numeric calories and macros counts as "no goal", which restarts setup instead of showing NaN. In the lists, an item missing a field a screen reads (or a batch with no cooked weight) is dropped and the rest are kept, and a detail in `profile` of the wrong type is dropped so no preset shows "NaN kcal".
- **Saving can fail.** If localStorage is full, turned off or blocked, the app keeps running from memory, and a red line at the top says changes won't be kept. `storage.test.ts` covers each case.
- **Derived values are never stored.** Grams left in a batch is the cooked weight minus that batch's log entries, and every daily or weekly total is computed from the log when shown (`nutrition.ts`, `totals.ts`). This is what makes Undo exact: there is no second copy to keep in sync.

| Saved data (`AppData`) | Contents                                                                                                                           | Requirement |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `goal`                 | Calories, protein, carbs, fat. Its presence marks setup as finished                                                                | F12, F13    |
| `profile`              | Optional height, weight, age, sex                                                                                                  | F6          |
| `batches`              | Name, ingredients, days, meals per day, pot and cooked weight, totals, start date (the day it was saved), created and closed dates | D2          |
| `log`                  | id, batch id or food name, grams, calories and macros, method, timestamp                                                           | D3          |
| `containers`           | Name, empty and full weight; capacity is derived                                                                                   | D4          |
| `customFoods`          | Foods entered from a nutrition label, searchable afterwards                                                                        | F33         |
| `lastAmounts`          | The last grams used for each food, offered as a one-tap "+ 500 g"                                                                  | D7          |

### Key design decisions

1. **Flux-style one-way data flow, with one reducer as the state machine.** BatchLog is a state machine: 11 screens joined by 69 named transitions (Figure 1). Flux matches that shape exactly. Screens never change data. They dispatch a named transition, such as `{ type: 'T44', grams: 410 }`, and `appReducer.ts`, a pure function from (state, action) to the next state, is the only code that changes data. We chose this over classic MVC, where views and controllers can each update a shared model, for four reasons:
   - **The diagram is enforced, not just drawn.** `transitions.ts` lists the arrows that leave each screen, and the reducer refuses any action that isn't one of them, so the app can't reach a state the diagram doesn't allow. A unit test checks that `docs/state-diagram.md` and the table agree.
   - **Every number stays consistent.** Totals, grams left and progress are computed from saved data each time they are shown, never stored, so Home, Summary and the batch screen can't disagree.
   - **Undo and Redo come almost free.** Every change passes through one function, so recording what a change did (item 2) happens there, not in each screen.
   - **It is tested without a browser.** The reducer stays pure because handlers pass in what it needs, such as `now` and `today`, instead of the reducer reading the clock, storage or the DOM. Saving happens afterwards in one hook (`usePersist`). The reducer and model are covered by unit tests that run in about a second.
2. **Undo and Redo as commands, with mementos (Lecture 9).**
   - Logging a portion and removing it are direct inverses (T44 / T46).
   - Removing a logged food or an ingredient stores what was removed and where it was (a memento), so Undo puts it back in the same place (T65–T67).
   - Undo in turn stores what it reversed, so Redo can do it again (T68–T71). That makes a one-step redo stack, and any new change clears it, the way a new command clears a redo stack.
   - One `useUndoShortcut` hook serves all four screens. Removals use one `UndoNotice` component; a logged portion shows its own "Portion logged" card, because it also says what was logged.
3. **Reversible actions act at once; only two ask first.** Every log and every removal happens immediately, with Undo. Only **Reset all data** and **Close batch** can't be undone, so only those two ask for confirmation. Asking before every action would train users to tap Yes without reading; saving the question for the irreversible ones keeps it meaningful (Lecture 11, reversible vs. non-reversible responses).
4. **Logging methods as interchangeable strategies.** By weight, Container and Weigh rest differ only in how they turn input into grams. Each entry in `LOG_METHODS` has a label, a helper line (I13) and a `toGrams` function, and all three share one validation path (F46), one confirmation card and one Undo (F47). A fourth method would be a `LOG_METHODS` entry, its input on the Batch screen, and a branch in `portionGrams` for any check of its own.
5. **The app suggests, the user decides (mixed initiative, Lecture 12).**
   - Calories fill protein, carbs and fat from a 30/45/25 split (F10). Once you edit a macro, your split is kept and rescaled when calories change (F11).
   - On a batch, **Use 435 g** suggests what's left divided by the meals left. It updates as you eat, and it only fills the field when tapped.
   - When everything is logged, the batch offers to close, but never closes on its own (Lecture 13: propose, but don't act unless told).
6. **Shared behaviour is shared code.**
   - Add Ingredients and Log Other Food use the same food row, grams panel and label form (`FoodPicker.tsx`), and the same search list.
   - Home, Summary and Log Other Food use the same totals (`totals.ts`), and Home and Summary the same progress bar.
   - The removals on New Batch, Add Ingredients and Log Other Food use one `UndoNotice`.
   - Each screen tells a shared component which transition to send, so the component stays generic.
7. **Accessibility is part of the architecture, not added on top (Lectures 15–17).**
   - Every interactive element is a real `<button>` or form control, so keyboard access, screen readers and the native `disabled` state work for free (I3, I9).
   - Errors use `role="alert"` next to their field (I6).
   - Opening a screen moves focus to its heading, and adding a food keeps focus on that food.
   - Charts have a table view, colour is never the only signal, and the whole tour is checked with axe in both themes.
8. **Design tokens and themes.** Colours, type and spacing are CSS custom properties in `styles.css`. There is a light and a dark theme, picked by the system setting, and every colour pair was checked for contrast. Components never hard-code a colour. One lime accent marks the brand and the next action, orange is kept for one meaning only (a batch that's almost gone), and red is kept for errors, so going over your goal is shown plainly, not as a failure.
9. **Local storage instead of a back end.** The app works offline in the kitchen and needs no server (C1, C2). The trade-off is that data stays in one browser (C4), as stated under [Known limitations](#known-limitations).

### Anticipated challenges, and how we solved them

The specification listed four challenges. Here is what happened to each, plus two we didn't anticipate.

**Local dates vs. UTC (D6).** Solved as planned. All date keys are built from local time in `schedule.ts`, and every read of the current time goes through `clock.ts`. Unit tests pass dates in, so they never read the clock; the browser tests fix it with Playwright's `page.clock`, and CI runs the unit tests in a time zone behind UTC so a return to UTC dates would fail. An 11 pm meal counts toward today (`home.test.ts`, `summary.test.ts`).

**Unreliable localStorage.** Solved as planned, and stricter: as well as wrapping every read and write in try/catch, `load()` checks the shape of each field (see [Data and persistence](#data-and-persistence)).

**Password hashing needs a secure page (D8).** No longer applies, because login was removed after instructor feedback ([Changelog](Changelog.md#removed-login-and-sign-up-f1f5-f22-d8-s1-t1t5-t8-t24--2026-12-10)).

**The browser Back button.** Redesigned. The plan was to push a history entry on forward moves and replace it on commits. That left screens where Back either left the app by surprise or reopened a finished draft. Instead, `useHashBack` keeps one **guard** history entry while Back must stay in the app:

- Back pops the guard, the hook sends the screen's own Back transition, and the next screen gets a fresh guard.
- On Home, Summary, and About You during setup, there is no guard, so Back leaves the app as usual. When About You is opened to edit your details, Back returns to Daily Goal (T74).
- On New Batch, Back is ignored, so a stray swipe can't throw away a draft.
- The URL hash names the screen (`#S8`).

**Unplanned: two log entries in the same millisecond.** Entry IDs come from the time, so a fast double add could create two entries with the same ID, and ✕ or Undo on one would remove both. The reducer now adds a suffix to a repeated ID, for portions and other food alike (`otherFood.test.ts`, `appReducer.test.ts`).

**Unplanned: a "fixed" tab bar that wasn't fixed.** The screen's fade-in animates a transform on `<main>`. In Chrome, a transformed parent makes a `position: fixed` child position itself against that parent instead of the screen, so on long pages the tab bar sat at the end of the page. WebKit doesn't do this, which is why nobody noticed on iPhones. `BottomNav` now renders into `<body>` through a React portal.

### Extension points

The parts that vary are registries, so each kind of change stays in one place:

- **A new screen:** one component, one `SCREENS` entry, its rows in `transitions.ts`, one line in `screens/index.ts`, and its reducer cases. The interface tour in `tests/e2e/interface.spec.ts` then needs one more stop, which runs every accessibility and layout check on it.
- **A new logging method:** a `LOG_METHODS` entry, plus its input on the Batch screen (see decision 4).
- **A new food source:** replace `foodRepository.ts`.
- **A hosted back end:** replace `storage.ts`.
- **A new transition:** a row in `transitions.ts`. `transitions.test.ts` checks the table against Figure 1, and `docs.test.ts` fails until [docs/state-diagram.md](docs/state-diagram.md) shows the new transition too.

### What changed from the specification's architecture

**Screens and transitions**

- **Planned:** screens S1–S12 and transitions T1–T61.
- **Built:** screens S2–S12 and 69 transitions. Login's transitions and T39 (pick start date) are gone, and T14b and T62–T75 were added.
- **Why:** login was removed, and each piece of new behaviour needed its own arrow. Every change is in [Changelog.md](Changelog.md).

**Accounts**

- **Planned:** an account with a hashed password in the model (D8).
- **Built:** no account; a saved goal marks setup as done.
- **Why:** instructor feedback. Accounts on a single device protected nothing.

**The Back gesture**

- **Planned:** push a history entry on forward moves, replace it on commits, and refuse everything else.
- **Built:** a guard history entry. Each screen's Back maps to its own transition, and New Batch ignores Back.
- **Why:** the plan trapped or surprised users on several screens (see the Back button above).

**Undo**

- **Planned:** a direct-coded inverse, for portions only.
- **Built:** a direct inverse for portions, mementos for removals, and a one-step Redo.
- **Why:** removing an item had no way back, so one mistaken tap lost data.

**Logging strategies**

- **Planned:** each strategy owns its input component, with `toGrams(input, batch)`.
- **Built:** strategies hold a label, a helper line and `toGrams(input, gramsLeft)`, and the Batch screen draws the inputs.
- **Why:** the three inputs share layout and preview code, which was simpler to keep in one component. Weigh rest needs only the grams left, not the whole batch.

**Saving**

- **Planned:** a `useEffect` in `App`.
- **Built:** the same effect, moved into a `usePersist` hook.
- **Why:** every concern from outside React gets its own named hook (see the table above).

**Daily totals**

- **Planned:** computed on each screen.
- **Built:** one `totals.ts` module, used by Home, Summary and Log Other Food.
- **Why:** three screens need the same numbers, and one implementation can't disagree with itself.

**Shared components**

- **Planned:** Header, Gauge, BottomNav, ErrorMessage and FoodSearchList.
- **Built:** those, plus FoodPicker, ProgressBar, UndoNotice, TopBar, Stepper and Icon.
- **Why:** behaviour that appeared on two or more screens was extracted (decision 6).

## How in-class testing shaped the build

Our specification linked each in-class testing finding to requirements. This table shows where each one ended up.

| Testing finding                                                | In the build                                                                                                 |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Login fields were confusing; add a confirm-password field      | Login was removed entirely after instructor feedback (F1–F5)                                                 |
| Setup should be optional, with Back and Save & next; say "sex" | About You is marked optional, with Skip; Back on Daily Goal returns to it with entries kept (F6–F8, I10)     |
| Use pickers for days and meals per day                         | − / + steppers (F16, F23)                                                                                    |
| Add a grams field when adding an ingredient                    | + opens a grams field that shows that amount's calories (F30)                                                |
| Allow adding several ingredients before saving                 | Each food goes into an "In this batch" tray as it's added; the batch is saved only at the end (F32, revised) |
| Fill macros from calories and rescale when one changes         | Built (F10, F11); the Macros Explainer shows the user's own numbers (F14)                                    |
| The weigh page had too much information                        | Per-100 g details are hidden behind Show details (F39)                                                       |
| Unclear whether calories were estimated or eaten               | Every figure says eaten, goal, left or estimated (I5)                                                        |
| Explain why macros matter                                      | Macros Explainer, opened from Home and Daily Goal (F14)                                                      |
| Draw a box around every button; make navigation buttons bigger | Every tap target is at least 44 × 44 px and has a visible shape; tested on every screen (I2, revised)        |
| Grey out unusable buttons and say why                          | Next and Save batch are disabled with a one-line reason (F26, F36, I3)                                       |
| The triangle icon was used for more than dropdowns             | Down and up chevrons appear only on panels that open in place; now an automated check (I7)                   |
| Open a batch's summary from Summary                            | View summary on every batch row (F53)                                                                        |
| Example batches made Task 3 too easy; show recent batches      | Examples show only until the first batch, then Recent batches with dates (F18, F58)                          |
| The New batch action wasn't prominent enough                   | A full-width filled button on Home, plus a raised New batch tab (I11)                                        |
| Testers thought example batches were buttons                   | Only elements with a `data-action` look tappable; tested on every screen (I12)                               |
| Terms like "weigh rest" confused new users                     | One line of helper text under each logging tab (I13)                                                         |

## Repository structure

```
.
├─ index.html                 Page shell: theme colour, icon, the #root element
├─ src/
│  ├─ main.tsx                Entry point: loads fonts and styles, mounts <App>
│  ├─ App.tsx                 Owns useReducer; runs usePersist and useHashBack; shows the current screen
│  ├─ styles.css              Design tokens (colour, type, light and dark themes) and shared styles
│  ├─ data/foods.json         20 bundled foods (per 100 g, per state) and 4 pot weights
│  ├─ model/                  Domain logic, no React
│  │  ├─ types.ts             The saved data's shape (D1–D4)
│  │  ├─ storage.ts           The only code that touches localStorage (load, save, emptyData)
│  │  ├─ foodRepository.ts    The only reader of foods.json; search and label foods
│  │  ├─ nutrition.ts         Batch math: cooked weight, grams left, portions, closing, suggested portion
│  │  ├─ macros.ts            Presets, the 30/45/25 suggestion, macro checks and rescaling
│  │  ├─ goalSuggest.ts       Calorie suggestion from About You (Mifflin-St Jeor) and the presets built from it (F6)
│  │  ├─ goalDraft.ts         The Daily Goal form while it's being typed
│  │  ├─ batchDraft.ts        A batch being created (S5–S7): ingredients, weigh, save
│  │  ├─ logMethods.ts        The three logging strategies
│  │  ├─ otherFood.ts         Food outside a batch: log, quick add, remove, restore
│  │  ├─ totals.ts            Daily and weekly totals from the log
│  │  ├─ schedule.ts          Local date keys and meal dates
│  │  ├─ validate.ts          Every validation rule and its message
│  │  ├─ HomeData.ts          Example recipes and demo batches
│  │  └─ clock.ts             The one place that reads the current time
│  ├─ state/
│  │  ├─ transitions.ts       Screens S2–S12 and all 69 transitions
│  │  └─ appReducer.ts        (state, action) → next state; return stack; Undo and Redo mementos
│  ├─ hooks/                  usePersist, useHashBack, useToday, useUndoShortcut, useFocusHeading, useRestoreFocus
│  ├─ screens/                One component per screen (S2–S12), with stylesheets where needed; index.ts is the registry
│  └─ components/             Shared pieces: FoodPicker, FoodSearchList, ProgressBar, Gauge, UndoNotice,
│                             BottomNav, TopBar, Header, Stepper, ErrorMessage, Icon, format.ts
├─ tests/
│  ├─ unit/                   Vitest: the model and the reducer, named by requirement ID (16 files + fixtures)
│  └─ e2e/                    Playwright: user flows, interface rules and accessibility (5 files)
├─ docs/
│  ├─ state-diagram.md        The state diagram as built (Mermaid), checked against transitions.ts
│  ├─ state-diagram.png       The specification's original Figure 1, kept for comparison
│  ├─ data_flow.png           One-way data flow (Figure 3)
│  ├─ log_portion_sequence.png  Logging a portion (Figure 4)
│  ├─ component_diagram.png   The specification's Figure 2, replaced by the diagram above
│  └─ greyscale/              Screens with colour removed, for the "no colour alone" check
├─ .github/workflows/ci.yml   CI: lint, typecheck, unit tests with coverage, build, e2e; then deploy main to Pages
├─ vite.config.ts             Build, dev server, and Vitest and coverage settings
├─ playwright.config.ts       Browsers (Chromium, WebKit), 390 px viewport, dev server
└─ eslint.config.js           Lint rules, including the rules of hooks
```

## Contributing

1. Branch from `main`, e.g. `feat/S10-summary` or `fix/T45-portion-error`.
2. Keep the reducer pure: no localStorage, clock or DOM inside it. Pass what it needs in the action (e.g. `now`, `today`).
3. A new transition goes in `transitions.ts` and `docs/state-diagram.md`; a new screen also goes in the interface tour.
4. Name tests after the requirement they check (`F43: ...`), so the suite reads as the specification.
5. Open a pull request listing the states and transitions it covers. CI must pass, and one teammate reviews.

## Known limitations

- **No accounts and no server:** data stays in the browser it was entered in and does not sync between devices (C4). A private window or clearing site data starts fresh.
- **A small food list:** about 20 common meal-prep foods are bundled. Anything else goes in from its nutrition label (after which it can be searched) or as a calories-only quick add.
- **One-step Redo:** Undo and Redo cover the last action on the current screen. There is no full history across screens.
- **Firefox is checked by hand:** automated tests run in Chromium and WebKit (Safari's engine); see Testing.md.
- **Saved containers can't be edited or removed:** a container with a wrong weight stays in the list until Reset all data. The upper limit on weights catches the worst typos; an edit or ✕ with Undo is the next feature we would add.
- **A reload during a flow starts it again:** drafts (a batch being created, a goal being typed) live in session state on purpose, so a reload returns to Home or to the first setup step. Everything saved is kept.
