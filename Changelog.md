# Changelog

Every change to the requirements since our Requirements Specification (submitted 2026-11-20), with the reason for each. Requirement IDs (F, D, I, C) and transition IDs (T) are the ones in the specification and its state diagram (Figure 1). Removed IDs are not renumbered. The state diagram as built, with every transition added here, is [docs/state-diagram.md](docs/state-diagram.md).

**How the changes came about.** Most changes have one of three sources, and most entries say which:

1. **Instructor feedback** after the specification: removing login.
2. **What we found while building and testing:** for example, the checkbox flow on Add Ingredients lost work, and the planned Back handling trapped users.
3. **Design principles**, applied in a final pass: undo and redo, acting at once on reversible actions, suggesting rather than deciding for the user, proposing before acting, larger and edge-placed tap targets (Fitts' law), and accessibility.

Entries are grouped by topic, so related changes sit together, and each heading carries the date of the change. Requirements not listed here were built exactly as written; the list is at the end.

## Removed login and sign-up (F1–F5, F22, D8, S1, T1–T5, T8, T24) — 2026-12-10

**Change:** Removed requirements F1, F2, F3, F4, F5, F22 and D8, the Login / Sign up screen (S1), and its transitions.

**Original:** Users sign up with a name, email and password (with confirmation) or log in (F1–F4), can request a password reset (F5) and log out (F22); passwords are stored as a SHA-256 hash (D8).

**Reason:** Instructor feedback. Accounts on a device with no server only separated data on that one device (our own C4), so they protected nothing while adding the slowest step to every first use. D8 also needed HTTPS for `crypto.subtle`, which made local testing harder. Without login, first launch opens About You (S2), and every later launch opens Home. A saved daily goal is what marks setup as finished.

**Knock-on changes:**

- The "Hi, [name]" greeting (F2) is gone.
- Task 1 is now "set a daily goal" instead of "create an account and set a daily goal".
- D1's list of saved data no longer includes an account.
- F8 ("Back on About You or on Daily Goal during setup, the previous step opens") now covers only T14, Daily Goal back to About You with entries kept. About You is the first screen, so during setup it has no Back step (T8 went to Login).
- I9's test plan ("tab through Login and New Batch") now starts from Home (see [Test methods](#three-manual-checks-are-now-automated-tests-i7-i9-c4--2026-12-13)).

## Data stays in one browser, with no accounts (C4) — 2026-12-10

**Change:** Revised requirement C4.

**Original:** Accounts exist only on the device they were created on; this limitation is stated in the README.

**Revised:** There are no accounts; all data stays in the browser it was entered in and does not sync between devices. This limitation is stated in the README.

**Reason:** Follows from removing login (above).

## Added Reset all data to start over (T64) — 2026-12-10

**Change:** Added new requirement: Reset all data (transition T64, Home → About You).

**Original:** Not in the specification. Log out (F22) was the only way to start over.

**Revised:** In Home's ⋯ menu, Reset all data asks for confirmation ("Erase everything?"), then deletes the goal, batches, log and containers from this device and starts setup again.

**Reason:** Log out (F22) was the only way to start over. Without accounts, users (and testers resetting between sessions) still need one. It asks first because it can't be undone.

## Back from Daily Goal returns to where you came from (T14b) — 2026-12-10

**Change:** Added new transition T14b (Daily Goal → previous screen).

**Original:** Not in the specification. Figure 1's only Back from Daily Goal was T14, to About You.

**Revised:** Back on Daily Goal while editing a saved goal returns to Home or Summary and discards unsaved changes. During first-launch setup, Back still goes to About You (T14).

**Reason:** Figure 1 only had Back to About You, which made sense during setup but not when Daily Goal is opened from Home or Summary with Edit goal (T21, T53).

## Ingredients are added one at a time, into a tray (F30, F32, F34, T63) — 2026-12-10

**Change:** Revised requirements F30, F32 and F34; added transition T63.

**Original:** F30: checking a food shows a grams field and updates a selected count. F32: "Add N ingredients" adds every checked food at once, or names a food with no grams and adds nothing. F34: Back returns without the unconfirmed selections.

**Revised:** Tapping a food's + opens its grams field. **Add** puts that food in the batch straight away and shows it in an "In this batch" tray, where ✕ removes it (T63). Done (T35) returns to New Batch. Back (T37) returns too, dropping only grams that were typed but never added. In the state diagram, T33 is now "add a food with its grams" and T35 is "done" (they were "select food + grams" and "add N ingredients").

**Reason:** With checkboxes, the selection and the batch were two separate lists: work was easy to lose with one Back, and an error on one food blocked the others. Adding each food as it's entered gives immediate feedback (the tray and running total update at once, I4), and the in-class request to "add several ingredients before saving" is still met, since the batch isn't saved until Weigh & Schedule (now Weigh Batch).

## Removed the placeholder barcode Scan tab (not in the specification) — 2026-12-10

**Change:** Removed a Scan tab from Add Ingredients. No requirement changed: F28 is built as written.

**Original:** The specification's F28 has only Search and Label tabs. An early build added a third, placeholder Scan tab for barcodes.

**Reason:** Barcode scanning needs a camera library and a barcode database or API, which conflicts with C1 and C2 (no server, no external calls, works offline). A tab that did nothing would also break I12 (only working controls look tappable). The Label tab already covers packaged foods by copying the nutrition label. It is recorded here because the tab was in the code until commit 19a3ad1.

## Added Load demo data for testers (T62) — 2026-12-07

**Change:** Added new requirement: Load demo data (T62, Home).

**Original:** Not in the specification.

**Revised:** With no batches, Home's empty fridge offers Load demo data, which adds the two example recipes as batches with nothing logged.

**Reason:** Lets a grader or tester reach the Batch, Close and Summary screens in one tap instead of building a batch first. It only appears when there are no batches, and it never marks food as eaten.

## Macros Explainer shows your own goal's numbers (F14) — 2026-12-12

**Change:** Revised requirement F14.

**Original:** The Macros Explainer opens from "What are macros?" or the info icon; Got it returns to the screen that opened it.

**Revised:** As before, and the explainer also shows the user's own goal as calories and percent per macro (e.g. "195 g × 4 = 780 kcal · 30%"). Opened from Daily Goal, it explains the goal being typed. The phone's Back gesture works like Got it.

**Reason:** Testers asked why macros matter. Their own numbers answer that better than a generic definition, and showing the split connects the 30/45/25 suggestion (F10) to grams.

## Log Other Food gets a Label tab and stays on screen after logging (F54, F55, S11) — 2026-12-12

**Change:** Revised requirements F54 and F55 (T58, T59).

**Original:** F54: search and add an amount (T57, T58). F55: Quick add with a name and calories (T59, drawn as "quick add [error]").

**Revised:** Log Other Food has Search, Label and Quick add tabs, laid out like Add Ingredients. The Label tab logs a food copied from a nutrition label and saves it for search (the F33 rules, sent as T58). T59 covers both a successful quick add and the error case; both stay on the screen. Each log shows a one-line confirmation, and today's total is shown at the bottom.

**Reason:** Figure 1's S11 lists "Search | Label | Quick add", but F54–F55 only described two of them; the Label tab reuses the Add Ingredients form instead of a second implementation. A successful quick add also stays on S11, so it shares T59 rather than needing a new arrow.

## Summary's week runs Monday to Sunday, with a chart and a table (F59) — 2026-12-13

**Change:** Revised requirement F59 (built, though marked Nice).

**Original:** A weekly section shows calories eaten this week versus 7 × the daily goal and how many are left.

**Revised:** As before, with the week defined as Monday to Sunday, plus a column per day against the daily goal line. Tapping or focusing a day reads out its total, and "Show as table" lists every day.

**Reason:** "This week" needed a definition; Monday-first matches a calendar's work week. The per-day columns show at a glance which days went over, and the table keeps every value available without reading the chart (accessibility).

## Undo for removed foods and ingredients (F56, T65–T67) — 2026-12-13

**Change:** Revised requirement F56; added transitions T65, T66 and T67.

**Original:** F56: ✕ on a tray item removes it and today's total updates.

**Revised:** ✕ on a logged food (T60), on a New Batch ingredient (T28) or on an Add Ingredients tray chip (T63) removes it and shows "Removed [food]. Undo". Undo puts it back where it was (T65 on Log Other Food, T66 on New Batch, T67 on Add Ingredients). Ctrl+Z / ⌘Z does the same, and also undoes the last logged portion on the Batch screen (T46). Leaving the screen ends the chance to undo.

**Reason:** Logging a portion already had Undo (F47), but removing had none, so one mistaken tap lost data. Reversible actions should happen immediately with a way back, rather than asking for confirmation every time. Undo uses the same command pattern as F47 (the removed item is kept as a memento). The shortcut never fires while typing in a field, so the browser's own text undo still works there.

## Redo puts back what Undo took back (T68–T71) — 2026-12-13

**Change:** Added new transitions T68 (Batch), T69 (Log Other Food), T70 (New Batch) and T71 (Add Ingredients).

**Original:** Not in the specification. The specification had Undo for a logged portion only (T46).

**Revised:** After Undo, a "Took back 410 g. Redo" or "Put back Penne. Redo" line replaces the Undo. Redo does the undone action again (logs the same portion, or removes the same item), and offers Undo again. Ctrl+Y, Ctrl+Shift+Z or ⌘⇧Z does the same. It's a one-step redo: any other change on the screen clears it, as a new command clears a redo stack, and leaving the screen ends it.

**Reason:** A standard undo design has both an undo and a redo stack, with Ctrl+Z and Ctrl+Y as the shortcuts. Undo already kept what it reversed (a memento), so Redo reuses it.

## Suggested next portion on the Batch screen (not in the specification) — 2026-12-13

**Change:** Added new requirement: a suggested next portion on the Batch screen's By weight tab.

**Original:** Not in the specification. The grams field had placeholder text only.

**Revised:** Under the grams field, "Suggested: what's left ÷ 4 meals left" with a **Use 435 g** button. Meals left are the planned meals (days × meals per day) minus the portions logged from this batch, so the suggestion follows what was actually eaten. Tapping it fills the field; nothing is logged until Log portion. Once more portions are logged than planned, it suggests the rest of the batch. It replaces the planned portion, which used to show as greyed-out text inside the field.

**Reason:** Mixed initiative: the app suggests and the user decides, as with the 30/45/25 macro split (F10). A one-tap suggestion lets the user recognise the right amount instead of recalling it. It also stops using placeholder text as information, since it disappeared as soon as the user started typing.

## The app offers to close a batch once it's all logged (F49) — 2026-12-13

**Change:** Revised requirement F49.

**Original:** "When 10% or less of a batch is left, a Close batch card shows cooked, logged, and unlogged grams; above 10%, a 'Close this batch early' link shows instead. Closing marks the batch closed with today's date, removes it from 'In your fridge,' and opens Closed Batch."

**Revised:** As before. In addition, once everything is logged (1% or less left), the logging card is replaced at the top of the screen by "All logged. Close [batch]?" with **Not yet** and **Close batch**. Not yet hides the offer until the batch is next opened.

**Reason:** Propose, and don't act unless told: at that point the user almost certainly wants to close the batch, but closing can't be undone, so the app asks and doesn't act on its own. Before, the close card sat below two other cards, and logging was impossible anyway.

## Bottom navigation tabs can be tapped down to the screen edge (F21) — 2026-12-13

**Change:** Revised requirement F21 (bottom navigation).

**Original:** "When the user taps a bottom navigation tab, that screen opens and its tab is highlighted."

**Revised:** As before, and the tab bar still floats above the bottom edge, but each tab's tap area runs down to the edge of the screen and across the gaps between tabs.

**Reason:** Fitts' law and the barrier effect: a target on the screen edge can't be overshot. A floating bar loses that advantage, because a thumb that lands below it hits nothing. Making the tap area reach the edge brings it back without changing the look.

## The phone's Back gesture works on every screen — 2026-12-13

**Change:** Revised the Back-gesture design in Architecture ("The browser Back button").

**Original:** Back maps to the on-screen Back transitions (T8, T14, T37, T42) and is refused anywhere else.

**Revised:** Back sends each screen's own Back, Done or Got it transition: T14 or T14b on Daily Goal, T37, T42, T49, T50, T61 and T16. On Home, Summary, and About You during setup, Back leaves the app as usual. (When About You is opened later to edit your details, Back returns to Daily Goal: see the T72–T74 entry.) On New Batch, Back is ignored, because that screen's only way out is Cancel (T30), which discards the draft.

**Reason:** Phone users expect Back to work on every screen, including Done-style screens. But a single accidental swipe on New Batch shouldn't throw away a half-built batch, and Back shouldn't trap users inside the app on Home.

## Buttons use filled shapes instead of outlines in the redesign (I2, I11) — 2026-12-12

**Change:** Revised requirements I2 and I11 with the visual redesign.

**Original:** I2: every tappable element has a visible outline, and every target is at least 44 × 44 px. I11: Start a new batch is a full-width _outlined_ button visible without scrolling at 375 × 667.

**Revised:** I2: every tappable element has a visible shape (a border, a filled background or a tinted chip), and every target is still at least 44 × 44 px; I12 still holds, so only elements with a `data-action` look tappable. I11: Start a new batch is a full-width _filled_ button (the strongest style in the app), visible without scrolling at 375 × 667.

**Reason:** The redesign moved to a current mobile style (filled primary buttons, segmented controls, tinted chips). The in-class finding behind I2 ("draw a box around every button") was that buttons had to be recognisable as buttons; a filled or tinted shape does that at least as well as a thin outline. The finding behind I11 ("New batch wasn't prominent enough") is answered better by a filled button, plus a raised New batch tab. The 44 px size, the I12 rule and keyboard focus outlines (I9) are unchanged and are tested on every screen.

## Three manual checks are now automated tests (I7, I9, C4) — 2026-12-13

**Change:** Revised the "How to test" column for I7, I9 and C4. The requirements themselves are unchanged.

**Original:** I7: "Manual review." I9: "E2E: tab through Login and New Batch, assert focus order." C4: "Manual: README review."

**Revised:**

- **I7** is automated. On every screen of the interface tour, a test checks that each down or up chevron sits on a control that opens a panel (`aria-expanded` or a disclosure `<summary>`), and that no ▾ or ▼ is typed as text anywhere else.
- **I9** tabs from the top of Home to Start a new batch and checks for a visible focus outline. It also checks that focus stays on a food after Add, instead of jumping to the top of the page.
- **C4** is automated by `tests/unit/docs.test.ts`, which fails if the README's Known limitations stops saying that data does not sync between devices.

**Reason:** The rubric asks for manual checks to be the exception. I7 and C4 turned out to be checkable by code. The Login screen that I9's plan started from no longer exists, and the focus check after Add was added after a screen-reader review found that focus jumped to the top. The same file also checks that every requirement in the specification is named by a test, so the coverage claimed in Testing.md can't silently go stale.

## Requires Node 22.12 or 24, not Node 20 (C5) — 2026-11-20

**Change:** Revised requirement C5.

**Original:** A team member can run the app with Node 20 or later using npm install and npm run dev.

**Revised:** Node 24 (LTS) or 22.12 and newer in the 22 line, using npm install and npm run dev.

**Reason:** Our test runner, Vitest 5, does not support Node 20 or the odd-numbered Node 25. We tested on Node 24 and 22.12, so `package.json` declares exactly those in `engines`. Node 26 is newer than our testing, so Instructions.md says to use Node 24 if `node --version` prints v26.

## About You sets the Daily Goal presets (F6, F9) — 2026-12-13

**Change:** Revised requirements F6 and F9.

**Original:** F6: Save & next stores the profile (all optional). F9: the presets are Cut 2,200, Maintain 2,600 and Bulk 3,000 kcal.

**Revised:** Save & next stores the profile (all optional). When height, weight and age are given, the Daily Goal presets use it: Maintain is the estimated daily intake (Mifflin-St Jeor resting energy × 1.55 for training most days, rounded to the nearest 50 kcal), and Cut and Bulk are 400 kcal either side. Without them, the presets stay 2,200 / 2,600 / 3,000. A preset you picked follows your details if you change them, including after Back to About You during setup.

**Reason:** What we found while testing: About You asked for height, weight and sex, but nothing used the answers, so every user saw the same Daily Goal screen. We first added a separate suggestion card with a "Use" button, then folded the suggestion into the presets. That leaves one fewer control on the screen, and the preset users already tap becomes personal.

## Removed picking which weekdays you'll eat (F37, F38, D2) — 2026-12-14

**Change:** Removed requirement F38 and the weekday buttons on Weigh & Schedule. Revised requirements F37 and D2. Added "Planned through …" on Home, the Batch screen and Summary.

**Original:**

- F37: "When the user picks a start date and the days they will eat from the batch, the end date and the list of meal dates update, skipping days that are off."
- F38: "When all seven days are turned off, 'Pick at least one day' appears and Save batch is disabled."
- D2 listed "meal days" among a batch's saved fields.

**Revised:**

- **F37:** you pick only the start date. The batch runs one day after another from it (a 3-day batch from Monday is Monday to Wednesday), and Weigh & Schedule lists those dates and the end date.
- **Planned through:** after saving, the end date ("Planned through Wed, Dec 16") shows on the batch's Home card, on the Batch screen and on its Summary row.
- **F38 and D2:** F38 is gone, and batches no longer save meal days.

**Reason:**

- **Confusing in testing.** In team testing, the seven weekday buttons confused users. A 3-day batch showed all seven days switched on, which read as "I'll eat this on 7 days".
- **Two fixes didn't help.** We tried two alternatives: an outlined "on but not needed" state, and capping the picks at the number of days. Both added rules to explain, for a choice most batches don't need.
- **No use after saving.** The picked days had no effect once the batch was saved. Nothing used them, and logging works on any day.
- **What's left.** Removing them leaves one clear choice, the start date. That's enough to show when a batch should be finished, which is now visible everywhere the batch appears.
- **Skipping a day is simple.** If you skip a day, you just don't log that day.

## Edit your details after setup (T72–T74) — 2026-12-14

**Change:** Added new requirement: editing height, weight, age and sex after setup. Added transitions T72 (Daily Goal → About You), T73 (save details, back to Daily Goal) and T74 (Back to Daily Goal without saving).

**Original:** Not in the specification.

**Revised:**

- **The link:** when you edit a saved goal, Daily Goal shows **Edit your details**, or **Add your details for a suggested goal** if you skipped them during setup.
- **The screen:** About You opens as **Your details**, filled in with what you saved. It has no step count and no Skip, just **Save**.
- **Save:** returns to Daily Goal, and the presets update straight away from the new details. A preset you had already picked keeps its name and takes its new calories.
- **Back:** the on-screen arrow or the phone's Back gesture returns without saving.
- **First-time setup:** unchanged. These arrows are refused during setup, where About You is step 1.

**Reason:**

- **The gap:** after setup, nothing led back to About You. The only way to change your details was Reset all data, which also erases every batch and log entry. The specification has no requirement for editing details later.
- **Why it matters now:** since About You sets the presets (F6, above), stale details give stale suggestions. Someone who loses 15 lb over a semester would keep seeing a Maintain goal for their old weight.
- **Why from Daily Goal:** the details only affect the goal, so the link sits where that effect is visible, rather than in a settings page.

## Change an ingredient's grams after adding it (T75) — 2026-12-14

**Change:** Added new requirement: changing the grams of an ingredient already in the batch. Added transition T75 (Add Ingredients).

**Original:** Not in the specification. With F30–F32 as built, adding a food that was already in the batch added to its amount (500 g, then 300 g, made 800 g).

**Revised:**

- On Add Ingredients, a food that's already in the batch shows **"✓ 500 g"** in place of the **+** or **"+ 500 g"** button, so it's clear it's in the batch.
- Tapping it opens the grams field filled in with that amount and already selected, so typing replaces it. **Update** sets the new amount instead of adding to it.
- An empty field or 0 g is refused with the same error as Add; ✕ on the tray chip is how to take a food out.

**Reason:** Found in team testing. After adding a food, there was no way to correct its amount. Typing it again doubled it, and the only fix was ✕ and adding it again, which nobody would guess. Weighing mistakes are common, since ingredients are weighed one by one in the kitchen. Correcting one should be one tap on the food, which also means the row tells you what's already in the pot.

## Save a container from inside the Container tab (F48) — 2026-12-14

**Change:** Revised where requirement F48 appears on the Batch screen. What it does is unchanged.

**Original:** "When the user saves a container with a name, empty weight above 0, and full weight above empty, it is saved, added to the Container tab, selected, and confirmed." As built, Save a container was its own card below Log a portion.

**Revised:**

- **No container saved yet:** the Container tab shows the Save a container form, and Log portion is hidden there, since there's nothing to log with yet.
- **After a save:** the new container is selected and confirmed, and Log portion appears. **Save another container** reopens the form, and **Cancel** closes it.
- **Card removed:** the separate card is gone.

**Reason:**

- **Wrong order.** In team testing, the separate card read in the wrong order: you have to save a container before you can log with one, but the form came after the logging card. Its own "No containers yet. Save one below." line pointed users down the page.
- **Why not just move the card up.** Moving it above Log a portion would have pushed the everyday action down for a form used once.
- **What we built.** Putting the form where it's needed keeps logging at the top, and makes setting up a container the first step of logging with one.

## Removed the start date: a batch starts the day it's saved (F37, T39) — 2026-12-14

**Change:** Revised requirement F37 again, after the weekday entry above. Removed transition T39 (pick start date) and the "When you'll eat it" section on Weigh & Schedule, which is renamed **Weigh Batch** (S7).

**Original:** As revised above, F37 had the user pick a start date, and Weigh & Schedule listed every meal date and the end date.

**Revised:**

- **F37:** a batch starts on the day it is saved and runs one day after another for its number of days. "Planned through …" on the Home card, the Batch screen and the Summary row still shows the end date.
- **The screen:** with nothing left to schedule, Weigh & Schedule only weighs the batch, so it is renamed Weigh Batch (S7). Its heading reads "Weigh the batch", and New Batch's button reads "Next: weigh the batch".

**Reason:**

- **It repeated what you'd just chosen.** Found while walking through the demo: the date list only restated the days picked on New Batch, and the start date was almost always today, since you weigh a batch right after cooking it.
- **One less decision.** Removing it leaves the screen with one job, weighing, and makes saving a batch one step shorter.
- **Nothing is lost.** The end date still shows wherever the batch does, as "Planned through …".

## Upper limits on every amount (F12, F30, F33, F36, F48, F54, F55) — 2026-12-18

**Change:** Revised requirements F12, F30, F33, F36, F48, F54 and F55: each check now has an upper limit as well as a lower one.

**Original:** Each of these only refused amounts that were missing, zero or negative (F12 also capped calories at 6,000). Nothing stopped a gram or calorie count from being any size.

**Revised:** An inline message, in the same place as the existing errors (I6), refuses:

- an ingredient or food over 20,000 g (F30, F54);
- a scale reading over 50,000 g (F36);
- a container whose full weight is over 10,000 g (F48);
- a quick add, or a label serving, over 10,000 kcal (F33, F55);
- over 1,000 g of protein, carbs or fat in a goal or a label serving (F12, F33).

**Reason:** Found by exploratory testing before submission. A mistyped extra digit, or a pasted "1e9", was saved as it was: a 1,000,000,000 g ingredient made a 10-digit calorie total that overflowed the ring on Home, and a container saved with a typo can't be removed. Each limit is far above any real kitchen amount, so only mistakes reach it.

## Requirements built as specified

Every other requirement in the specification was built as written: F7, F10, F11, F13, F15–F20, F23–F29, F31, F35, F39–F47, F50–F53, F57, F58, D1 (less the account, see Login), D3–D7, I1, I3–I10, I12, I13 and C1–C3. [Testing.md](Testing.md) maps each one to its tests, and `tests/unit/docs.test.ts` fails if any requirement in the specification loses its named test.
