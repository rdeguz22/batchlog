// The only code that changes app data (Flux-style). appReducer(state, action) -> next state.
// It must stay pure: no localStorage, no clock, no hashing. Handlers pass in what they need
// (for example the current time) as part of the action.
import {
  addIngredient,
  createBatch,
  emptyDraft,
  nextReason,
  rememberAmounts,
  removeIngredient,
  saveReason,
  toggleMealDay,
  updateBasics,
  updateWeigh,
  withWeighDefaults,
  type BatchDraft,
} from '../model/batchDraft';
import { allFoods, createLabelFood } from '../model/foodRepository';
import {
  draftFrom,
  draftToGoal,
  pickPreset,
  setCalories,
  setMacro,
  type GoalDraft,
} from '../model/goalDraft';
import { copyHomeDraft, makeHomeDemoBatches, type HomeBatchDraft } from '../model/HomeData';
import { portionGrams, type LogTab } from '../model/logMethods';
import type { PresetName } from '../model/macros';
import { closeBatch, gramsLeft, logPortion } from '../model/nutrition';
import { emptyData } from '../model/storage';
import type { AppData, Container, FoodState, LogMethodId, Profile } from '../model/types';
import { validateContainer, validateGoal, validateLabel, type LabelForm } from '../model/validate';
import { findTransition, PREVIOUS, type ScreenId } from './transitions';

export interface UiState {
  screen: ScreenId;
  returnStack: ScreenId[];
  openBatchId: string | null;
  batchDraft?: BatchDraft; // the batch being created on S5–S7; discarded by Cancel (T30)
  logTab: LogTab; // which logging method is open on the Batch screen (F42)
  selectedContainer: string | null; // container picked on the Container tab (F44, F48)
  lastLoggedId: string | null; // shows the Portion logged card with Undo (F47)
  notice: string | null; // one-line confirmation, e.g. "Container saved" (I4)
  errors: Record<string, string>; // field -> message (I6)
  goalDraft: GoalDraft | null; // Daily Goal while typing; kept across S12 and Back to S2 (F8, F14)
}

export interface AppState {
  data: AppData; // saved (D1)
  ui: UiState; // never saved
}

// Every action is named after its transition in Figure 1.
export type Action =
  | { type: 'T6'; profile: Profile }
  | { type: 'T9'; preset: PresetName }
  | { type: 'T10'; value: string }
  | { type: 'T11'; field: 'protein' | 'carbs' | 'fat'; value: string }
  | { type: 'T19' | 'T51' | 'T52'; batchId: string }
  | { type: 'T26'; patch: Partial<Pick<BatchDraft, 'name' | 'days' | 'mealsPerDay'>> }
  | { type: 'T28'; index: number }
  | { type: 'T29'; today: string }
  | { type: 'T33'; food: string; state: FoodState; grams: number }
  | { type: 'T63'; index: number }
  | { type: 'T36'; label: LabelForm }
  | {
      type: 'T38';
      patch: Partial<Pick<BatchDraft, 'scaleReading' | 'potIndex' | 'customPot'>>;
    }
  | { type: 'T39'; startDate?: string; toggleDay?: number }
  | { type: 'T41'; id: string; today: string }
  | { type: 'T43'; tab: LogTab; container?: string }
  | {
      type: 'T44';
      method: LogMethodId;
      now: string;
      grams?: number;
      containerName?: string | null;
      leftNow?: number;
    }
  | { type: 'T47'; container: Container }
  | { type: 'T48'; today: string }
  | { type: string; [key: string]: unknown };

// Setup screens are never a place to "go back" to after setup is finished.
const SETUP: ScreenId[] = ['S2'];
// Moves that start a fresh history: the setup steps and the bottom navigation tabs.
const RESETS = new Set(['T6', 'T7', 'T14', 'T23', 'T55', 'T56', 'T64']);

export function initialState(data: AppData, screen: ScreenId = 'S4'): AppState {
  return {
    data,
    ui: {
      screen,
      returnStack: [],
      openBatchId: null,
      logTab: 'weight',
      selectedContainer: null,
      lastLoggedId: null,
      notice: null,
      errors: {},
      goalDraft: null,
    },
  };
}

// Leaving a screen clears its errors, its confirmation line, and the Undo card (F47).
const LEAVE = { errors: {}, lastLoggedId: null, notice: null };

function navigate(ui: UiState, id: string, to: ScreenId | typeof PREVIOUS): UiState {
  if (to === PREVIOUS) {
    const stack = [...ui.returnStack];
    let back = stack.pop();
    // e.g. T13 at the end of setup goes to Home, not back to About You.
    if (!back || SETUP.includes(back)) back = 'S4';
    return { ...ui, ...LEAVE, screen: back, returnStack: stack };
  }
  if (to === ui.screen) return ui;
  const returnStack = RESETS.has(id) ? [] : [...ui.returnStack, ui.screen];
  return { ...ui, ...LEAVE, screen: to, returnStack };
}

// Back and "done here" moves (T35, T37, T42) return to the screen below instead of stacking.
function returnTo(ui: UiState, to: ScreenId): UiState {
  const stack = [...ui.returnStack];
  if (stack[stack.length - 1] === to) stack.pop();
  return { ...ui, ...LEAVE, screen: to, returnStack: stack };
}

const stay = (state: AppState, field: string, message: string): AppState => ({
  ...state,
  ui: { ...state.ui, errors: { [field]: message }, notice: null },
});

const withDraft = (state: AppState, draft: BatchDraft): AppState => ({
  ...state,
  ui: { ...state.ui, batchDraft: draft, errors: {} },
});

export function appReducer(state: AppState, action: Action): AppState {
  const t = findTransition(state.ui.screen, action.type);
  if (!t) return state; // not an arrow out of this screen: refused

  // Data changes first, then navigation.
  switch (action.type) {
    // ---------- S2 About You ----------
    case 'T6': {
      // F6: save whatever was entered (all optional), then Daily Goal.
      const { profile } = action as Extract<Action, { type: 'T6' }>;
      return { data: { ...state.data, profile }, ui: navigate(state.ui, t.id, t.to) };
    }

    case 'T7':
      // F7: Skip saves nothing.
      return { data: { ...state.data, profile: {} }, ui: navigate(state.ui, t.id, t.to) };

    // ---------- S3 Daily Goal ----------
    case 'T9':
    case 'T10':
    case 'T11': {
      // F9–F11: self-transitions that only change the form, so the screen stays.
      const draft = state.ui.goalDraft ?? draftFrom(state.data.goal);
      const a = action as Extract<Action, { type: 'T9' | 'T10' | 'T11' }>;
      const next =
        a.type === 'T9'
          ? pickPreset(a.preset)
          : a.type === 'T10'
            ? setCalories(draft, a.value)
            : setMacro(draft, a.field, a.value);
      return { ...state, ui: { ...state.ui, goalDraft: next, errors: {} } };
    }

    case 'T13': {
      // F12 / F13: an invalid goal is T12 (stay and show the error); a valid one is saved.
      const goal = draftToGoal(state.ui.goalDraft ?? draftFrom(state.data.goal));
      const result = validateGoal(goal);
      if (!result.ok) return stay(state, result.field, result.message);
      return {
        data: { ...state.data, goal },
        ui: { ...navigate(state.ui, t.id, t.to), goalDraft: null },
      };
    }

    case 'T14b':
      // Back while editing a saved goal: drop the unsaved changes.
      return { ...state, ui: { ...navigate(state.ui, t.id, t.to), goalDraft: null } };

    case 'T64':
      // Replaces Log out (no accounts): erase everything and run setup again.
      return { data: emptyData(), ui: navigate(state.ui, t.id, t.to) };

    // ---------- S4 Home ----------
    case 'T18':
    case 'T56':
      return {
        ...state,
        ui: {
          ...navigate(state.ui, t.id, t.to),
          batchDraft: emptyDraft(),
        },
      };

    case 'T20':
      return {
        ...state,
        ui: {
          ...navigate(state.ui, t.id, t.to),
          batchDraft: copyHomeDraft(action.draft as HomeBatchDraft) as BatchDraft,
        },
      };

    case 'T30':
      return {
        ...state,
        ui: {
          ...navigate(state.ui, t.id, t.to),
          batchDraft: undefined,
        },
      };

    case 'T62': {
      if (state.data.batches.length || typeof action.today !== 'string') return state;

      return {
        ...state,
        data: {
          ...state.data,
          batches: makeHomeDemoBatches(action.today),
        },
      };
    }
    case 'T19':
    case 'T51':
    case 'T52': {
      const batchId = action.batchId as string;
      const ui = navigate(state.ui, t.id, t.to);
      return {
        ...state,
        ui: { ...ui, openBatchId: batchId, logTab: 'weight', selectedContainer: null },
      };
    }

    // ---------- S5 New Batch ----------
    case 'T26': {
      const d = state.ui.batchDraft;
      if (!d) return state;
      return withDraft(state, updateBasics(d, (action as Extract<Action, { type: 'T26' }>).patch));
    }

    case 'T27': {
      if (!state.ui.batchDraft) return state;
      return { ...state, ui: navigate(state.ui, t.id, t.to) };
    }

    case 'T28': {
      const d = state.ui.batchDraft;
      if (!d) return state;
      return withDraft(state, removeIngredient(d, action.index as number));
    }

    case 'T29': {
      // Next is refused until there is a name and an ingredient (T29b, F26).
      const d = state.ui.batchDraft;
      if (!d || nextReason(d)) return state;
      return {
        ...state,
        ui: {
          ...navigate(state.ui, t.id, t.to),
          batchDraft: withWeighDefaults(d, action.today as string),
        },
      };
    }

    // ---------- S6 Add Ingredients ----------
    case 'T33': {
      // Add one food with its grams; it goes in the batch tray straight away.
      const d = state.ui.batchDraft;
      if (!d) return state;
      const a = action as Extract<Action, { type: 'T33' }>;
      const result = addIngredient(d, { food: a.food, state: a.state, grams: a.grams });
      if (!result.ok) return stay(state, result.field, result.message);
      return {
        data: {
          ...state.data,
          lastAmounts: rememberAmounts(state.data.lastAmounts ?? {}, [result.added]),
        },
        ui: { ...state.ui, batchDraft: result.draft, errors: {}, notice: null },
      };
    }

    case 'T63': {
      // ✕ on a tray chip takes that ingredient back out.
      const d = state.ui.batchDraft;
      if (!d) return state;
      return withDraft(state, removeIngredient(d, action.index as number));
    }

    case 'T35':
    case 'T37':
      // Done and Back both return to New Batch; added foods are already in the draft.
      return { ...state, ui: returnTo(state.ui, 'S5') };

    case 'T36': {
      // F33: a food from a nutrition label is saved for search and added to the batch.
      const d = state.ui.batchDraft;
      if (!d) return state;
      const label = action.label as LabelForm;
      const check = validateLabel(label, allFoods(state.data.customFoods));
      if (!check.ok) return stay(state, check.field, check.message);
      const food = createLabelFood({ ...label, name: label.name.trim() });
      const result = addIngredient(d, { food: food.name, state: 'cooked', grams: label.grams });
      if (!result.ok) return stay(state, 'label', result.message);
      return {
        data: { ...state.data, customFoods: [...state.data.customFoods, food] },
        ui: { ...state.ui, batchDraft: result.draft, errors: {}, notice: null },
      };
    }

    // ---------- S7 Weigh & Schedule ----------
    case 'T38': {
      const d = state.ui.batchDraft;
      if (!d) return state;
      return withDraft(state, updateWeigh(d, (action as Extract<Action, { type: 'T38' }>).patch));
    }

    case 'T39': {
      const d = state.ui.batchDraft;
      if (!d) return state;
      const a = action as Extract<Action, { type: 'T39' }>;
      let next = d;
      if (a.startDate !== undefined) next = updateWeigh(next, { startDate: a.startDate });
      if (a.toggleDay !== undefined) next = toggleMealDay(next, a.toggleDay);
      return withDraft(state, next);
    }

    case 'T41': {
      // F40: save at 100% and open the new batch. Back can't return to the finished draft,
      // so the history starts over and Done goes Home.
      const d = state.ui.batchDraft;
      if (!d) return state;
      const reason = saveReason(d);
      if (reason) return stay(state, 'save', reason);
      const a = action as Extract<Action, { type: 'T41' }>;
      const batch = createBatch(d, a.id, a.today, allFoods(state.data.customFoods));
      return {
        data: { ...state.data, batches: [...state.data.batches, batch] },
        ui: {
          ...state.ui,
          ...LEAVE,
          screen: 'S8',
          returnStack: [],
          openBatchId: batch.id,
          batchDraft: undefined,
          logTab: 'weight',
          selectedContainer: null,
        },
      };
    }

    case 'T42':
      return { ...state, ui: returnTo(state.ui, 'S5') };

    // ---------- S8 Batch ----------
    case 'T43': {
      const a = action as Extract<Action, { type: 'T43' }>;
      return {
        ...state,
        ui: {
          ...state.ui,
          logTab: a.tab,
          selectedContainer: a.container ?? state.ui.selectedContainer,
          errors: {},
        },
      };
    }

    case 'T44': {
      // Log a portion. Invalid input becomes T45: the screen stays and shows the error.
      const batch = state.data.batches.find((b) => b.id === state.ui.openBatchId);
      if (!batch || batch.closed) return state;
      const a = action as Extract<Action, { type: 'T44' }>;
      if (a.method === 'other') return state;
      const left = gramsLeft(batch, state.data.log);
      const grams = portionGrams(
        { method: a.method, grams: a.grams, containerName: a.containerName, leftNow: a.leftNow },
        state.data.containers,
        left,
      );
      if (!grams.ok) return stay(state, grams.field, grams.message);
      const result = logPortion(batch, state.data.log, grams.grams, a.method, new Date(a.now));
      if (!result.ok) return stay(state, result.field, result.message);
      return {
        data: { ...state.data, log: [...state.data.log, result.entry] },
        ui: { ...state.ui, errors: {}, notice: null, lastLoggedId: result.entry.id },
      };
    }

    case 'T46': {
      // Undo: the inverse of "add this entry" is "remove this entry" (command pattern).
      const id = state.ui.lastLoggedId;
      if (!id) return state;
      return {
        data: { ...state.data, log: state.data.log.filter((e) => e.id !== id) },
        ui: { ...state.ui, lastLoggedId: null },
      };
    }

    case 'T47': {
      // F48: saved, added to the Container tab, selected, and confirmed.
      const c = action.container as Container;
      const container = { ...c, name: c.name.trim() };
      const check = validateContainer(container, state.data.containers);
      if (!check.ok) return stay(state, check.field, check.message);
      return {
        data: { ...state.data, containers: [...state.data.containers, container] },
        ui: {
          ...state.ui,
          logTab: 'container',
          selectedContainer: container.name,
          errors: {},
          notice: `Saved ${container.name}. It holds ${container.fullWeight - container.emptyWeight} g.`,
        },
      };
    }

    case 'T48': {
      // F49: Closed Batch replaces the Batch screen, so its Done returns to whoever opened
      // the batch (Home or Summary), not to a batch that is no longer open.
      const batch = state.data.batches.find((b) => b.id === state.ui.openBatchId);
      if (!batch || batch.closed) return state;
      const closed = closeBatch(batch, action.today as string);
      return {
        data: {
          ...state.data,
          batches: state.data.batches.map((b) => (b.id === closed.id ? closed : b)),
        },
        ui: { ...state.ui, ...LEAVE, screen: 'S9' },
      };
    }

    // TODO: a case for each remaining data-changing transition (T58, T60 ...),
    // following validate -> call the model -> return next state.

    default:
      return { ...state, ui: navigate(state.ui, t.id, t.to) };
  }
}
