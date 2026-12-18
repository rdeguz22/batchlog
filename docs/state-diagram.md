# State diagram, as built

This is Figure 1 of our Requirements Specification, redrawn from the code. It lists exactly the transitions in [`src/state/transitions.ts`](../src/state/transitions.ts). `tests/unit/docs.test.ts` fails if a transition is added to or removed from that table without updating this page, so the diagram can't drift from the code.

The original figure is kept at [state-diagram.png](state-diagram.png) for comparison. The differences are:

- **S1 Login / Sign up is gone,** together with T1–T5, T8 and T24. First launch opens About You (S2), and a saved goal sends later launches straight to Home.
- **New arrows:** T14b (Back while editing a goal), T62 (load demo data), T63 (✕ on a tray chip), T64 (Reset all data), the three Undos for removals (T65–T67), the four Redos (T68–T71), editing your details after setup (T72–T74), and changing an ingredient's grams (T75).
- **T39 (pick start date) is gone,** and S7 is renamed Weigh Batch. A batch now starts on the day it is saved.
- **Two arrows were renamed** for the revised Add Ingredients flow: T33 now adds one food at a time, and T35 is Done.

[Changelog.md](../Changelog.md) gives the reason for each change.

## Moves between screens

"Screen that opened it" is the return stack: Daily Goal, Batch, Closed Batch, Log Other Food and the Macros Explainer can each be opened from more than one place, and Done / Got it / Save goes back to whichever screen opened them.

```mermaid
stateDiagram-v2
  S2: S2 About You
  S3: S3 Daily Goal
  S4: S4 Home
  S5: S5 New Batch
  S6: S6 Add Ingredients
  S7: S7 Weigh Batch
  S8: S8 Batch
  S9: S9 Closed Batch
  S10: S10 Summary
  S11: S11 Log Other Food
  S12: S12 Macros Explainer
  state "screen that opened it" as PREV

  [*] --> S2: first launch, no goal saved
  [*] --> S4: every later launch
  S2 --> S3: T6 save and next · T7 skip
  S3 --> S2: T14 back (setup) · T72 edit your details
  S2 --> PREV: T73 save details · T74 back (editing details)
  S3 --> S12: T15 what are macros?
  S3 --> PREV: T13 finish setup / save goal · T14b back (editing goal)
  S12 --> PREV: T16 got it
  S4 --> S5: T18 start a new batch · T20 reuse recent batch
  S4 --> S8: T19 open batch card
  S4 --> S3: T21 edit goal
  S4 --> S11: T22 log other food
  S4 --> S10: T23 Summary tab
  S4 --> S12: T25 macros info
  S4 --> S2: T64 reset all data
  S5 --> S6: T27 add ingredients
  S5 --> S7: T29 next
  S5 --> S4: T30 cancel
  S6 --> S5: T35 done · T37 back
  S7 --> S8: T41 save batch
  S7 --> S5: T42 back
  S8 --> S9: T48 close batch
  S8 --> PREV: T49 done
  S9 --> PREV: T50 done
  S10 --> S8: T51 view open batch
  S10 --> S9: T52 view closed batch
  S10 --> S3: T53 edit goal
  S10 --> S11: T54 log other food
  S10 --> S4: T55 Home tab
  S10 --> S5: T56 New batch tab
  S11 --> PREV: T61 done
```

## Events that stay on the same screen

These self-transitions update the screen without leaving it. **[error]** means invalid input: the data is unchanged and an inline error explains how to fix it (I6).

| Screen             | Transitions                                                                                                                                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S3 Daily Goal      | T9 pick preset · T10 enter calories (macros auto-fill) · T11 edit a macro · T12 invalid goal [error]                                                                                                                                              |
| S4 Home            | T17 toggle macros panel · T62 load demo data                                                                                                                                                                                                      |
| S5 New Batch       | T26 change name / days / meals per day · T28 remove ingredient · T29b Next disabled [shows reason] · T66 undo remove ingredient · T70 redo remove ingredient                                                                                      |
| S6 Add Ingredients | T31 switch Search / Label tab · T32 search · T33 add a food with its grams · T34 switch raw / cooked / dry · T36 save label food [error] · T63 remove ingredient from tray · T67 undo remove · T71 redo remove · T75 change an ingredient's grams |
| S7 Weigh Batch     | T38 enter scale reading / pot [error] · T40 toggle details                                                                                                                                                                                        |
| S8 Batch           | T43 switch log tab · T44 log portion · T45 invalid portion [error] · T46 undo · T47 save container [error] · T68 redo log portion                                                                                                                 |
| S11 Log Other Food | T57 switch tab / search · T58 add food · T59 quick add [error] · T60 remove item · T65 undo remove item · T69 redo remove item                                                                                                                    |
| S2, S9, S10, S12   | None: these screens only lead elsewhere.                                                                                                                                                                                                          |

## The phone's Back gesture

Back sends the same transition as the screen's own Back, Done or Got it button (`src/hooks/useHashBack.ts`):

| Screen                   | Back gesture sends                                                             |
| ------------------------ | ------------------------------------------------------------------------------ |
| S2 About You             | T74 back to Daily Goal when editing your details; during setup, leaves the app |
| S3 Daily Goal            | T14 during setup, T14b when editing a saved goal                               |
| S6, S7, S8, S9, S11, S12 | T37, T42, T49, T50, T61, T16                                                   |
| S5 New Batch             | Nothing: Back is ignored, so a stray swipe can't throw the draft away          |
| S4 Home, S10 Summary     | Leaves the app, as Back does on any site's first page                          |
