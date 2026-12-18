# Testing

BatchLog's Requirements Specification is its test plan. Every test is named after the requirement it checks (for example `F43: logs 410 g and leaves 1,790 g`), so a failing test names the broken requirement, and reading the test names gives you a description of how the app behaves. The suite is meant to be read: open `tests/unit/batchFlow.test.ts` and you get the batch part of the specification, written as checks.

This guide covers how to run the tests, what they cover (requirement by requirement), what is checked by hand and how, and how the files are organized.

## How to run the tests

Use Node 24, or 22.12 or newer in the 22 line (see [Instructions.md](Instructions.md)). From the project folder:

```bash
npm install
npm test                   # 257 unit tests (Vitest), about 1 second
npx playwright install chromium webkit   # once: downloads the two test browsers
npm run e2e                # 93 end-to-end tests × 2 browsers = 186 runs (Playwright), about 2 minutes
```

`npm run e2e` starts the dev server itself if one isn't already running on port 5173.

| Command                                         | What it runs                                                                                                            |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `npm run test:coverage`                         | The unit tests plus a coverage report for the model and state layers: a table in the terminal and `coverage/index.html` |
| `npx vitest run tests/unit/redo.test.ts`        | One unit file                                                                                                           |
| `npx playwright test tests/e2e/summary.spec.ts` | One end-to-end file                                                                                                     |
| `npx playwright test -g "F52"`                  | Every end-to-end test whose name contains F52                                                                           |
| `npx playwright test --project=webkit`          | One browser only                                                                                                        |
| `npx playwright test --headed`                  | Watch the browser while the tests run                                                                                   |
| `npm run lint` and `npm run typecheck`          | Code style (ESLint, Prettier) and types (TypeScript)                                                                    |

**Continuous integration.** GitHub Actions (`.github/workflows/ci.yml`) runs exactly this on every push to `main` and every pull request: `npm ci`, lint, typecheck, unit tests with coverage, the production build, then every end-to-end test in both browsers. A failing run attaches the Playwright HTML report and the coverage report as downloadable artifacts. On `main`, a second job publishes the build to GitHub Pages only if every check passed, so the hosted app is always built from code that passed every test. (The browser tests run against the dev server, and the build step checks that the same code also builds; C1 below covers the built site by hand.)

### Reading the results

- **Vitest** ends with `Test Files 16 passed (16)` and `Tests 257 passed (257)`. A failure prints the test's name, which starts with its requirement ID, then the expected and received values and the line that failed.
- **Playwright** prints one line per test and browser, and ends with `186 passed`. A failure names the browser and the test, says which element didn't appear or didn't match, and saves a screenshot and a trace to `test-results/`. `npx playwright show-trace test-results/<test>/trace.zip` replays a failed test step by step. In CI, the HTML report and `test-results/` are attached to a failed run.
- **Accessibility failures** list each WCAG rule broken, the screen it happened on and the element, e.g. `label-content-name-mismatch: ... on Daily Goal`.
- **Coverage:**
  - Statements 90%, branches 86%, functions 93%, lines 93%.
  - It covers `src/model`, `src/state` and the Back-gesture mapping.
  - The React screens aren't in this report because they are tested in real browsers by the end-to-end tests instead.
  - The uncovered lines are mostly defensive branches, such as a batch that no longer exists.

## What is tested

Every requirement still in the specification (the login requirements F1–F5, F22 and D8, and F38 with weekday picking, were removed; see [Changelog.md](Changelog.md)) has at least one automated test, apart from C1, C5 and the Firefox half of C3, which are checked by hand ([below](#what-is-checked-by-hand)). This is enforced, not just claimed: `tests/unit/docs.test.ts` reads every test name and fails if any requirement ID from the specification stops appearing in one.

Unit files are in `tests/unit/`, end-to-end (e2e) files in `tests/e2e/`. Each table lists one example test per requirement; most requirements have several.

### Functional requirements

| ID  | Requirement (short)                                                          | Tested in                                                                  | Example test                                                                          |
| --- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| F6  | Save & next stores the profile (all optional)                                | `appReducer.test.ts`, `goalSuggest.test.ts`, `smoke.spec.ts`               | F6: Save & next stores the profile, blanks included, and opens Daily Goal             |
| F7  | Skip saves nothing                                                           | `appReducer.test.ts`, `smoke.spec.ts`                                      | F7: Skip opens Daily Goal and saves nothing                                           |
| F8  | Back during setup keeps entries                                              | `appReducer.test.ts`, `smoke.spec.ts`                                      | goes back a setup step from Daily Goal and keeps About You's entries (F8)             |
| F9  | Presets fill the goal and highlight                                          | `goalDraft.test.ts`, `macros.test.ts`                                      | F9: a preset fills all four fields and highlights its chip                            |
| F10 | Macros fill from calories (30/45/25)                                         | `macros.test.ts`, `goalDraft.test.ts`, `appReducer.test.ts`                | suggestMacros(2800) returns 210 g, 315 g, 78 g                                        |
| F11 | An edited macro is kept; difference over 100 kcal is stated                  | `goalDraft.test.ts`, `macros.test.ts`                                      | F11: an edited macro is kept and the difference is reported                           |
| F12 | Out-of-range goal or blank macro is refused                                  | `macros.test.ts`, `appReducer.test.ts`, `smoke.spec.ts`                    | F12: an out-of-range goal shows an error next to the field                            |
| F13 | Saving a goal returns to its opener, measured against it                     | `appReducer.test.ts`, `summary.spec.ts`                                    | F13: editing the goal from Summary returns to Summary measured against the new goal   |
| F14 | Macros Explainer opens; Got it returns                                       | `appReducer.test.ts`, `macros.test.ts`, `smoke.spec.ts`                    | F14: Got it returns to the screen that opened the Macros Explainer                    |
| F15 | Macros panel toggles on Home                                                 | `smoke.spec.ts`                                                            | F15: Macros opens a panel of protein, carbs and fat against the goal; again closes it |
| F16 | New Batch opens empty with 5 days, 1 meal                                    | `batchFlow.test.ts`, `batchDraft.test.ts`                                  | F16: Start a new batch opens an empty draft with 5 days and 1 meal                    |
| F17 | A fridge card opens its batch                                                | `batch.spec.ts`                                                            | F17: tapping a batch card in "In your fridge" opens that batch                        |
| F18 | A recent batch reopens New Batch prefilled                                   | `batchFlow.test.ts`, `batch.spec.ts`                                       | a saved batch shows under Recent batches and reuses its name and ingredients          |
| F19 | Edit goal opens Daily Goal filled in                                         | `smoke.spec.ts`                                                            | F19: Edit daily goal opens Daily Goal filled in with the saved goal                   |
| F20 | Log other food opens from Home and Summary                                   | `otherFood.test.ts`                                                        | F20 / F57: T22 opens it from Home and T61 Done returns Home                           |
| F21 | Bottom tabs open and highlight; tap area reaches the edge                    | `smoke.spec.ts`, `summary.spec.ts`, `summary.test.ts`                      | a tap below the floating tab bar, at the screen edge, still opens that tab            |
| F23 | Plan line updates with the pickers                                           | `nutrition.test.ts`, `batchFlow.test.ts`, `batch.spec.ts`                  | F23: the plan line updates when the pickers change                                    |
| F24 | Add ingredients opens for this batch                                         | `batchFlow.test.ts`                                                        | F24: Add ingredients opens Add Ingredients for this batch                             |
| F25 | ✕ removes an ingredient and totals drop                                      | `batchFlow.test.ts`, `batchDraft.test.ts`                                  | F25: ✕ removes that ingredient                                                        |
| F26 | Next disabled with a reason until name + ingredient                          | `batchFlow.test.ts`, `batch.spec.ts`                                       | F26: Next is greyed out with a reason until there is a name and an ingredient         |
| F27 | Cancel discards the draft                                                    | `batchFlow.test.ts`                                                        | F27: Cancel goes Home and discards the draft                                          |
| F28 | Search and Label tabs swap panels                                            | `batch.spec.ts`                                                            | F28: Search and Label tabs on Add Ingredients swap their panels                       |
| F29 | Search filters; no match offers the label form                               | `foods.test.ts`, `batch.spec.ts`                                           | F29: a search with no match offers the label form                                     |
| F30 | A food's grams field shows that amount's calories                            | `batchFlow.test.ts`, `batch.spec.ts`                                       | F30–F31: an open food shows its calories for the grams and state                      |
| F31 | Raw / cooked / dry changes the values                                        | `foods.test.ts`, `batchFlow.test.ts`, `batch.spec.ts`                      | cooked penne is 157 kcal per 100 g                                                    |
| F32 | Add puts a food in the batch; no grams is an error                           | `batchDraft.test.ts`, `batchFlow.test.ts`                                  | F32: no grams, or 0 g, adds nothing and asks for a weight                             |
| F33 | A label food is saved, added and searchable; decimals accepted               | `foods.test.ts`, `batchFlow.test.ts`, `batch.spec.ts`, `logOther.spec.ts`  | a 400 g serving with 840 kcal is 210 kcal per 100 g                                   |
| F34 | Back drops grams that weren't added                                          | `batchFlow.test.ts`, `batch.spec.ts`                                       | F34: Back drops grams that were typed but not added                                   |
| F35 | Cooked weight and grams per meal                                             | `nutrition.test.ts`, `batchDraft.test.ts`                                  | cookedWeight(4000, 1850) is 2,150 g, 430 g per meal                                   |
| F36 | A reading at or below the pot is refused                                     | `nutrition.test.ts`, `batchDraft.test.ts`, `batch.spec.ts`                 | validateWeigh rejects 1,800 with a 1,850 pot                                          |
| F37 | A batch runs day by day from the day it is saved; "Planned through" shows it | `schedule.test.ts`, `batchDraft.test.ts`, `batch.spec.ts`                  | F37: a batch starts on the day it is saved                                            |
| F39 | Show details toggles per-100 g values                                        | `batch.spec.ts`                                                            | F39: Show details reveals per-100 g values; tapping again hides them                  |
| F40 | Save batch opens it at 100% and adds it to Home                              | `batchDraft.test.ts`, `batchFlow.test.ts`, `batch.spec.ts`                 | F40 / D1: a saved batch opens at 100%, shows on Home, and survives a reload           |
| F41 | Back keeps the draft                                                         | `batchFlow.test.ts`                                                        | F41: Back reopens New Batch with the draft unchanged                                  |
| F42 | Each logging tab shows its own input                                         | `batchFlow.test.ts`, `batch.spec.ts`                                       | F42 / I13: each logging tab shows its own input and helper text                       |
| F43 | By weight: preview, log, card, grams left; suggested portion                 | `nutrition.test.ts`, `appReducer.test.ts`, `redo.test.ts`, `batch.spec.ts` | 410 g of a 2,200 g / 2,876 kcal batch is 536 kcal and leaves 1,790 g                  |
| F44 | Container logs its capacity                                                  | `nutrition.test.ts`, `batchFlow.test.ts`, `batch.spec.ts`                  | a 350 g / 750 g container logs 400 g                                                  |
| F45 | Weigh rest logs the difference                                               | `nutrition.test.ts`, `batchFlow.test.ts`                                   | 800 g left with 450 g on the scale logs 350 g                                         |
| F46 | Empty, 0 or too-large portions are refused                                   | `nutrition.test.ts`, `appReducer.test.ts`, `batch.spec.ts`                 | F46: a portion larger than what is left shows an error                                |
| F47 | Undo removes the portion; Redo puts it back                                  | `appReducer.test.ts`, `redo.test.ts`, `batch.spec.ts`                      | F47: Ctrl/⌘+Z undoes the last portion, but not while typing in a field                |
| F48 | Save a container, selected and confirmed                                     | `batchFlow.test.ts`, `batch.spec.ts`                                       | F48 / F44: a saved container is selected and can be logged                            |
| F49 | Close card vs link; offer to close when all logged                           | `nutrition.test.ts`, `batchFlow.test.ts`, `redo.test.ts`, `batch.spec.ts`  | once everything is logged it offers to close; Not yet keeps it open                   |
| F50 | Closed Batch message                                                         | `nutrition.test.ts`, `batch.spec.ts`                                       | 3% unlogged is a close match; 23% names the missing portions                          |
| F51 | Done returns to the batch's opener                                           | `batchFlow.test.ts`, `summary.spec.ts`                                     | F51: Done returns to the screen that opened the batch, not the closed Batch screen    |
| F52 | Summary: today, macros, portions, batches                                    | `summary.test.ts`, `summary.spec.ts`                                       | F52: after two portions, Summary shows calories, macros, each portion and each batch  |
| F53 | View summary opens open or closed batches                                    | `summary.test.ts`, `summary.spec.ts`                                       | F53 / F51: View summary opens an open batch and a closed one; Done returns            |
| F54 | Log a searched food to today                                                 | `otherFood.test.ts`, `logOther.spec.ts`                                    | F54: a weighed food from the list is logged and confirmed                             |
| F55 | Quick add needs a name and calories                                          | `otherFood.test.ts`, `logOther.spec.ts`                                    | F55: quick add refuses a missing name or calories, then logs once fixed               |
| F56 | ✕ removes a logged food (with Undo and Redo)                                 | `otherFood.test.ts`, `redo.test.ts`, `logOther.spec.ts`                    | F56: ✕ removes a logged food and lowers the total                                     |
| F57 | Done returns to the opener                                                   | `otherFood.test.ts`, `summary.spec.ts`                                     | F57: Log other food from Summary, then Done, returns to Summary with it counted       |
| F58 | Examples until the first batch, then recent batches                          | `smoke.spec.ts`                                                            | F58: examples show until the first batch; then recent batches show the date made      |
| F59 | This week vs 7 × the goal                                                    | `summary.test.ts`, `summary.spec.ts`                                       | F59: the week shows eaten against 7 × the goal, and each day can be read out          |

### Data requirements

| ID  | Requirement (short)                                                       | Tested in                                                              | Example test                                                              |
| --- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| D1  | Saved after every change, restored on reload; bad saved items are dropped | `storage.test.ts`, `batch.spec.ts`                                     | everything saved comes back unchanged after a reload                      |
| D2  | A batch stores every field                                                | `batchDraft.test.ts`                                                   | D2 / F40 createBatch › returns a batch with every field, open at 100%     |
| D3  | A log entry stores every field                                            | `nutrition.test.ts`                                                    | D3: the entry has every field                                             |
| D4  | A container stores its weights; capacity = full − empty                   | `batchFlow.test.ts`                                                    | D4: a container stores its name and weights; capacity is full minus empty |
| D5  | At least 15 bundled foods with numeric values                             | `foods.test.ts`                                                        | covers at least 15 foods, each with numeric values for every listed state |
| D6  | Today's totals use the local date; Home rolls over at midnight            | `home.test.ts`, `summary.test.ts`, `schedule.test.ts`, `smoke.spec.ts` | D6 today’s totals › count only entries from today’s local date            |
| D7  | The last amount per food is offered as a quick add                        | `batchDraft.test.ts`, `batchFlow.test.ts`                              | D7: the last amount used for each food is remembered                      |

### Interface and interaction requirements

`interface.spec.ts` walks through every screen in one **tour**: first launch, setup, Home empty and with demo data, the Reset confirmation, a whole batch (New Batch, both Add Ingredients tabs, Weigh Batch, Batch with and without a logged portion, the Container tab, the close confirmation, the "All logged" offer, Closed Batch), Log Other Food with an error showing, the Macros Explainer, and Summary with its table open. At **every stop** it runs these checks:

| Check                       | What it asserts                                                                                                               |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Accessibility (light, dark) | No automatic WCAG 2.1 AA violations, using axe-core, the engine behind most automated checkers: contrast, names, labels, ARIA |
| **I1**                      | The page is no wider than 375 px                                                                                              |
| **I2**                      | Every `[data-action]` element is at least 44 × 44 px                                                                          |
| **I7**                      | Every down or up chevron sits on a control that opens a panel, and no ▾ or ▼ is typed as text anywhere else                   |
| **I12**                     | Every visible button has a `data-action`, so only actions look tappable                                                       |

A new screen only needs adding to the tour to get all five checks.

| ID  | Requirement (short)                                      | Tested in                            | Example test                                                                    |
| --- | -------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------- |
| I3  | Unusable buttons are grey with a one-line reason         | `interface.spec.ts`                  | I3: Save batch is grey with a one-line reason until the batch can be saved      |
| I4  | Feedback within 300 ms                                   | `interface.spec.ts`                  | I4: the portion preview updates within 300 ms of typing                         |
| I5  | Calories say eaten, goal, left or estimated              | `interface.spec.ts`                  | I5: calorie figures on Home and New Batch say eaten, goal, left or estimated    |
| I6  | Errors beside the field, `role="alert"`, say how to fix  | `interface.spec.ts`                  | I6: an error sits next to its field, uses role="alert" and says how to fix it   |
| I8  | At 10% or less: orange gauge and "Almost gone"           | `batch.spec.ts`                      | I8: the gauge turns orange with "Almost gone" at 10% or less                    |
| I9  | Keyboard reaches everything with a visible focus outline | `interface.spec.ts`, `batch.spec.ts` | I9: after Add, keyboard focus stays on that food instead of jumping to the top  |
| I10 | Setup shows step counts; About You is optional           | `interface.spec.ts`                  | I10: setup screens show the step count and mark About You optional              |
| I11 | Start a new batch is full width and visible at 375 × 667 | `interface.spec.ts`                  | I11: Start a new batch is full width and visible without scrolling at 375 × 667 |
| I13 | One helper line per logging tab                          | `batch.spec.ts`                      | F42 / I13: each logging tab shows its own input and helper text                 |

I9 also covers Safari: WebKit moves focus with Option+Tab, and the test uses it there.

### Constraint requirements

| ID  | Requirement (short)                                     | How                                                                                    |
| --- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| C1  | Runs entirely in the browser with no server             | By hand (below); CI also builds the static site on every push                          |
| C2  | No external calls; works offline after first load       | `batch.spec.ts`: C2: after the first load, a whole batch works with the network off    |
| C3  | Works in Chrome, Safari and Firefox                     | Every e2e test runs in Chromium and WebKit (Safari's engine); Firefox by hand (below)  |
| C4  | The README states that data stays in one browser        | `docs.test.ts`: C4: README states that data stays in one browser and does not sync     |
| C5  | Runs with Node 24 / 22.12+ via npm install, npm run dev | By hand (below); CI runs `npm ci` and the whole suite on a clean machine on every push |

### Error cases and edge cases

The happy path is the smallest part of the suite. These are the error and edge cases we chose because a real user hits them:

- **Invalid input never changes data.** Every `[error]` transition in the state diagram has a test that checks two things: nothing is saved, and the message says how to fix the problem.
  - A goal under 1,000 or over 6,000 kcal, or a blank or negative macro (F12). A blank field is NaN, never 0, so it can't slip through as a valid zero.
  - Add with no grams or 0 g (F32), and an incomplete label (F33).
  - A scale reading at or below the pot (F36).
  - A portion that is empty, 0, or larger than what's left (F46), including a container bigger than what's left.
  - An invalid or duplicate container (F48), and a quick add without a name or calories (F55).
- **Refused transitions.** A transition that isn't an arrow out of the current screen leaves the state unchanged (`appReducer.test.ts`). Redo from the wrong screen, or with nothing undone, does nothing (`redo.test.ts`).
- **Undo and Redo boundaries.**
  - Undo twice does nothing the second time.
  - Undo and Redo end when you leave the screen, and a new change clears Redo.
  - Ctrl/⌘+Z in a text field does the browser's text undo, not the app's (`otherFood.test.ts`, `batchFlow.test.ts`, `redo.test.ts`, `batch.spec.ts`).
- **Broken storage** (`storage.test.ts`): JSON that won't parse, JSON of the wrong type, one field of the wrong shape, a goal without calories, a full quota, and storage turned off. Each one starts cleanly or warns instead of crashing.
- **Dates:** an 11 pm meal counts today, not tomorrow (UTC would get this wrong). Week totals run Monday to Sunday and use fixed clocks (`home.test.ts`, `summary.test.ts`, `schedule.test.ts`).
- **Numbers at the edges:**
  - Weighing 0 g on Weigh rest logs everything that was left.
  - A batch logged down to 0 g stays on Home until it is closed.
  - Nothing logged gives 0% logged, never NaN.
  - The suggested portion handles more portions than planned, and an empty batch.
  - Two entries logged in the same millisecond get different ids.
- **Empty states:** no batches (examples and Load demo data), nothing logged today, a first launch with nothing saved, and a Macros Explainer opened before calories are typed. None of them shows NaN.
- **Navigation edge cases:**
  - The phone's Back gesture is ignored on New Batch.
  - After Done, a single Back on Home leaves the app.
  - Back on Daily Goal behaves differently during setup and when editing a goal.
  - Done returns to whichever screen opened Batch, Closed Batch or Log Other Food.

### Beyond the requirement list

- **The state diagram is the code.**
  - `transitions.test.ts` checks the transition table against Figure 1, plus every added transition.
  - `docs.test.ts` checks that [docs/state-diagram.md](docs/state-diagram.md) shows exactly the transitions in the table.
  - Because every button carries its transition as `data-action`, e2e tests click `[data-action="T44"]`, the same name the diagram uses.
- **The documentation can't go stale.** `docs.test.ts` fails if a requirement loses its named test, if the diagram misses a transition, or if the README stops stating the C4 limitation.

### Bugs found by exploratory testing

Before submitting, we tried to break the app on purpose: odd inputs, Undo and Redo in every order, the phone's Back gesture, reloading mid-flow, hand-edited saved data, crossing midnight, and 320 px screens. A second pass read the code against the README. Each bug found now has a test, so it can't come back.

| Bug                                                                                                                  | Fix                                                                                           | Test                                                                                                       |
| -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Decimals (a label's 2.5 g of carbs) were silently refused: number fields only allowed whole numbers                  | Every number field accepts decimals (`step="any"`); the app's own checks decide what's valid  | F33: a label with decimals is saved, and its values show rounded                                           |
| A label food showed "C 8.333333333333334" per 100 g in search                                                        | Values are stored exactly and shown to one decimal place                                      | (same test)                                                                                                |
| A portion of 0.4 g was logged and listed as "0 g"                                                                    | A portion that rounds to 0 g is refused like 0 g                                              | a portion that rounds to 0 g is refused, so the log never shows "0 g"                                      |
| A hand-edited or damaged save (a batch missing fields) left a blank screen, and a goal without macros showed "NaN g" | Loading drops any saved item missing a field, and a goal needs all four numbers               | a list item missing fields is dropped and the rest are kept, …                                             |
| Home kept yesterday's date and totals if left open past midnight                                                     | Today is re-read at midnight, not only when the app is reopened                               | D6: Home rolls over to the new day at midnight while it stays open                                         |
| "Saved Box. It holds 200.20000000000002 g." after decimal container weights                                          | The message rounds like the rest of the screen                                                | F48: a container with decimal weights is confirmed in whole grams                                          |
| Home showed "81.4% left" where Batch and Summary showed "81%"                                                        | Rounded the same everywhere                                                                   | Home shows the percent left as a whole number, like Batch and Summary                                      |
| During setup, picking Maintain, going Back and entering details showed 2,750 on the chip but saved 2,600             | A picked preset follows the details on Save & next and Skip, as it already did on later edits | F6 / F8: a preset picked before going Back follows the details entered after                               |
| On Log Other Food, ✕ on a logged item (or Undo) emptied a half-typed Quick add or label form                         | The forms clear only after a new log                                                          | F56 / T65: removing a food, or Undo, keeps what is half typed in Quick add                                 |
| A 0.6 g portion was logged as 0.6 g but listed as "1 g"; a decimal scale reading gave a decimal cooked weight        | Portions and the cooked weight are whole grams, like ingredients                              | a decimal portion is logged as whole grams, …                                                              |
| A saved height of "tall" showed "NaN kcal" on every preset                                                           | Loading keeps only details of the right type                                                  | a detail of the wrong type is dropped, so the presets never show NaN kcal                                  |
| Weigh Batch showed two different messages for one too-low reading                                                    | One message, from the model, naming the pot                                                   | F36: Save batch explains why it is greyed out                                                              |
| Two portions logged in the same millisecond shared an id, so Undo removed both                                       | Portions get the same unique-id suffix as other food                                          | F47: two portions in the same millisecond get different ids, …                                             |
| Any amount could be any size: a 1,000,000,000 g ingredient put a 10-digit total on Home, overflowing the ring        | Every amount has an upper limit, far above a real one, with an inline message                 | upper limits (F12, F30, F33, F36, F48, F54, F55); F55: a mistyped huge quick add is refused with a message |
| On the label form, a browser bubble blocked the submit and left an older error next to a field that was now fine     | The app's own check runs on every submit, so the error always names the field that is wrong   | F33 on S11: after fixing one field, the error names the field that is still wrong                          |
| A tiny batch suggested "Use 0 g", which then couldn't be logged                                                      | No suggestion when the share rounds to 0 g                                                    | suggests nothing when the share would round to 0 g, …                                                      |
| "It holds 999999650 g" and "3404 kcal over your goal" had no thousands separators                                    | Formatted like every other number                                                             | F48: a container with decimal weights is confirmed in whole grams                                          |

## What is checked by hand

Everything else is automated. These checks need a person, a production build or a second machine:

| Requirement         | How to check it                                                                                                                                                                                                                                                  | Expected result                                                                                                                                                                                                                                                       |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **C1** no server    | Open the hosted app (https://rdeguz22.github.io/batchlog/), or run `npm run build` then `npm run preview` and open http://localhost:4173/batchlog/. Once it has loaded, open DevTools → Network, tick **Offline**, and create and log a batch without reloading. | Everything works offline, and the Network tab shows no requests after the first load: the site is static files only, with no server code. Reloading while offline is expected to fail, because the app doesn't install itself for offline launch (no service worker). |
| **C3** Firefox      | With `npm run dev` running, open http://localhost:5173/batchlog/ in Firefox. Do Task 2 (create and save a batch) and Task 3 (log a portion, then Undo and Redo).                                                                                                 | Same behaviour as Chrome and Safari: no layout breaks, and every step works.                                                                                                                                                                                          |
| **C5** fresh clone  | On a second machine or in an empty folder with Node 24: `git clone`, `npm install`, `npm run dev`. Then `npm ci && npm test && npx playwright install chromium webkit && npm run e2e`.                                                                           | The app opens on About You, and every test passes. (CI does this on a clean machine on every push.)                                                                                                                                                                   |
| **No colour alone** | Look at [docs/greyscale/](docs/greyscale/): Home, a nearly empty batch, Summary and Daily Goal with colour removed. Retake them after any colour change.                                                                                                         | Every state still reads: macros are named, "Almost gone" and "kcal over" are words, and a selected preset or tab turns solid dark.                                                                                                                                    |
| **Screen reader**   | Follow the VoiceOver script below.                                                                                                                                                                                                                               | Every control is announced with a name and role, and the task can be finished without looking.                                                                                                                                                                        |

### VoiceOver script (Task 2: create and save a batch)

Automated checks catch common mistakes, but not whether the app makes sense when you only hear it. On an iPhone, turn on VoiceOver (Settings → Accessibility), open the app, swipe right to move from item to item, and double-tap to activate. On a Mac, press ⌘F5 and use VO+→. You should hear:

1. **Home:** "Today, heading level 1", then the calorie card, the two quick actions, and "Start a new batch, button". Double-tap it.
2. **New Batch:**
   - Focus lands on "New batch, heading level 1".
   - "Batch name, text field": type "Chili".
   - "Days, 5" sits between the "Fewer days" and "More days" buttons.
   - "Next: weigh the batch, dimmed button", then its reason: "Add at least one ingredient to continue".
   - Double-tap "Add ingredients".
3. **Add Ingredients:**
   - "Add ingredients, heading level 1", then "In this batch: 0".
   - Each food reads as its name, a "state" group (raw / cooked), its values per 100 g, and "Add [food], button".
   - Activate "Add Onion", type 250 in "Grams of Onion", and activate "Add". You hear "In this batch: 1", and focus stays on Onion instead of jumping to the top.
   - Activate "Remove Onion", then "Undo"; Onion comes back. Then activate "Done".
4. **Weigh Batch:**
   - "Scale reading (g)": type 2200. The cooked weight is announced when it changes.
   - "What it's in" lists the pots, with "selected" on the large pot.
   - Activate "Save batch".
5. **Batch:**
   - "Chili, heading level 1", "Left in batch", "100% left, image".
   - Activate "Use … g" next to the suggestion, then "Log portion". "Portion logged" is announced, with its grams and calories.

**Pass:** every control is announced with a name and role, nothing is announced twice in a row, focus never jumps to the top unexpectedly, and the task can be finished without looking.

So far we have reviewed the accessibility tree that VoiceOver reads (with Playwright's `ariaSnapshot()`) for this task. That review found and fixed the focus jump after Add, and confirmed the names and order above. It isn't a substitute for a person using VoiceOver, which the course's accessibility lectures are clear about, so this script is part of our pre-submission checklist.

## Test organization

### Frameworks

- **[Vitest](https://vitest.dev/)** for unit tests of the model and state layers. They run in Node without a browser, all 257 in about a second, which is why most logic is tested here.
- **[Playwright](https://playwright.dev/)** for end-to-end tests in real Chromium and WebKit at a 390 px phone viewport. They test what only a browser can show: layout, focus, the Back gesture, offline use and timing.
- **[@axe-core/playwright](https://github.com/dequelabs/axe-core-npm)** for WCAG 2.1 AA checks inside the Playwright tour.
- **[@vitest/coverage-v8](https://vitest.dev/guide/coverage)** for the coverage report.

### Where tests live and what each file covers

```
tests/
├─ unit/        Vitest. One file per area; names start with the requirement ID.
│  └─ fixtures.ts  Builders for a test batch and saved data, so each test starts fresh
└─ e2e/         Playwright. User flows, interface rules and accessibility.
```

| File                       | Covers                                                                                                                                       |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `unit/appReducer.test.ts`  | Navigation rules (refused transitions, the return stack), setup and goal flows, editing your details after setup (T72–T74), logging and Undo |
| `unit/transitions.test.ts` | The transition table matches Figure 1 (including T29b), plus T14b and T62–T75; screens S2–S12 only                                           |
| `unit/macros.test.ts`      | Presets, the 30/45/25 suggestion, macro checks and rescaling, goal validation (F9–F12, F14)                                                  |
| `unit/goalDraft.test.ts`   | The Daily Goal form while it's being typed, including half-typed values (F9–F11)                                                             |
| `unit/goalSuggest.test.ts` | The calorie suggestion from About You and the presets built from it (F6, F9)                                                                 |
| `unit/batchDraft.test.ts`  | A batch being created: ingredients, weighing, validation, saving (F16–F41, D2, D7)                                                           |
| `unit/batchFlow.test.ts`   | The whole batch flow through the reducer: S5 → S6 → S7 → S8 → S9 (F16–F51, D4)                                                               |
| `unit/nutrition.test.ts`   | Batch math: cooked weight, portions, grams left, closing messages (F35, F43–F50, D3)                                                         |
| `unit/schedule.test.ts`    | Meal dates and local date keys (F37, D6)                                                                                                     |
| `unit/foods.test.ts`       | The bundled food list, search and label foods (D5, F29, F31, F33)                                                                            |
| `unit/otherFood.test.ts`   | Log Other Food: search, label, quick add, remove, Undo (F20, F54–F57)                                                                        |
| `unit/redo.test.ts`        | Redo after each Undo (T68–T71) and when it's cleared; the suggested portion; "all logged"                                                    |
| `unit/summary.test.ts`     | Daily and weekly totals with fixed dates; opening batches from Summary (F52, F53, F59)                                                       |
| `unit/home.test.ts`        | Today's totals (D6), demo data (T62), the phone Back gesture mapping                                                                         |
| `unit/storage.test.ts`     | Saving and loading, including every way localStorage can fail (D1)                                                                           |
| `unit/docs.test.ts`        | The docs match the code: state diagram, requirement coverage, the C4 statement                                                               |
| `e2e/smoke.spec.ts`        | First launch, setup, Reset all data, Home, the bottom navigation, the Back gesture                                                           |
| `e2e/batch.spec.ts`        | Creating, reusing, logging and closing a batch; Undo and Redo; working offline (C2)                                                          |
| `e2e/logOther.spec.ts`     | Log Other Food end to end                                                                                                                    |
| `e2e/summary.spec.ts`      | Summary end to end, including the week chart and table                                                                                       |
| `e2e/interface.spec.ts`    | The interface rules (I1–I7, I9–I12; I8 and I13 are in batch.spec.ts) and accessibility on every screen, in both themes                       |

### Conventions

- **Names start with the requirement ID**, followed by the behaviour in plain words: `F55: quick add refuses a missing name or calories, then logs once fixed`. Tests for added behaviour name their transition instead (`T68: …`).
- **Unit tests drive the reducer the way the app does.** They build a state, dispatch the same named transitions a tap would send, and check the result. So `run(onBatch(), { type: 'T44', ... }, { type: 'T46' })` reads as "open a batch, log a portion, undo".
- **E2E tests find elements the way a user or screen reader does**, by role and accessible name (`getByRole('button', { name: 'Undo' })`), or by `data-action` when the transition itself is the point. A test that can't find a button by its name has found an accessibility bug.
- **Each test is independent.**
  - Unit tests build fresh state from `fixtures.ts`.
  - Every e2e test gets a new browser context, so localStorage is empty unless the test seeds it in `beforeEach`.
  - Tests also pass in shuffled order (`npx vitest run --sequence.shuffle`) and when repeated (`npx playwright test --repeat-each=2`).
- **Tests are checked for teeth.** For the newest tests we briefly broke the code each one protects, confirmed it failed, then restored the code. Examples:
  - deleting a transition from the diagram;
  - removing a requirement ID from a test name;
  - putting a down chevron on View summary;
  - the bottom-nav positioning bug.

### Adding a test

1. Find the requirement's ID in the specification or [Changelog.md](Changelog.md).
2. Logic (math, validation, what a transition does): add an `it('F##: …')` to the unit file for that area.
3. Anything only a browser shows (layout, focus, timing, the Back gesture): add a `test('F##: …')` to the matching e2e file.
4. A new screen: add a stop to the tour in `interface.spec.ts`, and it gets every accessibility and layout check.
