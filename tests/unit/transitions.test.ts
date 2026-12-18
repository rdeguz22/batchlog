import { describe, expect, it } from 'vitest';
import { SCREEN_COMPONENTS } from '../../src/screens';
import { PREVIOUS, SCREENS, TRANSITIONS } from '../../src/state/transitions';

describe('transition table matches Figure 1', () => {
  // Login was removed (instructor feedback): T1–T5, T8 and T24 are gone, and T39 (pick start
  // date) went with the start date. IDs are not renumbered.
  const REMOVED = ['T1', 'T2', 'T3', 'T4', 'T5', 'T8', 'T24', 'T39'];

  it('has T6–T61 minus the login arrows and T39, plus T14b and T29b, each once', () => {
    const ids = TRANSITIONS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (let i = 1; i <= 61; i++) {
      if (REMOVED.includes(`T${i}`)) expect(ids).not.toContain(`T${i}`);
      else expect(ids).toContain(`T${i}`);
    }
    expect(ids).toContain('T14b');
    expect(ids).toContain('T29b');
  });

  it('adds T62–T75 for the changes recorded in Changelog.md', () => {
    const ids = TRANSITIONS.map((t) => t.id);
    for (const id of [
      'T62',
      'T63',
      'T64',
      'T65',
      'T66',
      'T67',
      'T68',
      'T69',
      'T70',
      'T71',
      'T72',
      'T73',
      'T74',
      'T75',
    ])
      expect(ids).toContain(id);
  });

  it('only uses states S2–S12', () => {
    for (const t of TRANSITIONS) {
      expect(SCREENS).toHaveProperty(t.from);
      if (t.to !== PREVIOUS) expect(SCREENS).toHaveProperty(t.to);
    }
  });

  it('every state has a screen component', () => {
    for (const id of Object.keys(SCREENS)) expect(SCREEN_COMPONENTS).toHaveProperty(id);
  });
});
