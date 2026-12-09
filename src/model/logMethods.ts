// The three ways to log a portion (F42–F45). They differ only in how they turn input into
// grams; validation, the confirmation card, and Undo are shared (logPortion in nutrition.ts).
import type { Container, LogMethodId } from './types';
import { validateWeighRest, type ValidationResult } from './validate';

export type LogInput =
  | { method: 'weight'; grams: number }
  | { method: 'container'; container: Container }
  | { method: 'weighRest'; leftNow: number };

export type LogTab = Exclude<LogMethodId, 'other'>;

export interface LogMethod {
  id: LogTab;
  label: string;
  helper: string; // I13: one line of helper text per tab
  toGrams: (input: LogInput, gramsLeft: number) => number;
}

// D4 / F44
export function capacity(c: Container): number {
  return c.fullWeight - c.emptyWeight;
}

export const LOG_METHODS: LogMethod[] = [
  {
    id: 'weight',
    label: 'By weight',
    helper: 'Weigh your plate and enter the grams.',
    toGrams: (input) => (input.method === 'weight' ? input.grams : NaN),
  },
  {
    id: 'container',
    label: 'Container',
    helper: 'Pick a saved container you filled to the top.',
    toGrams: (input) => (input.method === 'container' ? capacity(input.container) : NaN),
  },
  {
    id: 'weighRest',
    label: 'Weigh rest',
    helper: 'Weigh what’s left and we’ll log the difference.',
    // F45: 800 g left, 450 g on the scale now -> 350 g
    toGrams: (input, left) => (input.method === 'weighRest' ? left - input.leftNow : NaN),
  },
];

// What a Log portion tap sends, whichever tab is open.
export interface PortionRequest {
  method: LogTab;
  grams?: number; // By weight
  containerName?: string | null; // Container
  leftNow?: number; // Weigh rest
}

// Turns a request into grams with the matching strategy, or says why it can't.
// The shared check against grams left happens afterwards in logPortion (F46).
export function portionGrams(
  req: PortionRequest,
  containers: Container[],
  gramsLeft: number,
): { ok: true; grams: number } | Extract<ValidationResult, { ok: false }> {
  const method = LOG_METHODS.find((m) => m.id === req.method)!;
  if (req.method === 'container') {
    const container = containers.find((c) => c.name === req.containerName);
    if (!container)
      return { ok: false, field: 'portion', message: 'Pick the container you filled.' };
    return { ok: true, grams: method.toGrams({ method: 'container', container }, gramsLeft) };
  }
  if (req.method === 'weighRest') {
    const leftNow = req.leftNow ?? NaN;
    const check = validateWeighRest(leftNow, gramsLeft);
    if (!check.ok) return check;
    return { ok: true, grams: method.toGrams({ method: 'weighRest', leftNow }, gramsLeft) };
  }
  return {
    ok: true,
    grams: method.toGrams({ method: 'weight', grams: req.grams ?? NaN }, gramsLeft),
  };
}
