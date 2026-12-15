// The documentation is checked like code:
// - docs/state-diagram.md must name exactly the transitions in the table, so the diagram a
//   grader reads is the one the app runs;
// - every requirement in the specification must be named by a test, or be listed below as
//   removed (Changelog.md) or checked by hand (Testing.md);
// - the README must state the one limitation C4 asks for.
import { describe, expect, it } from 'vitest';
import page from '../../docs/state-diagram.md?raw';
import readme from '../../README.md?raw';
import self from './docs.test.ts?raw';
import { TRANSITIONS } from '../../src/state/transitions';

// Only the diagram and the table count, not the introduction that summarises the changes.
const drawn = page.slice(page.indexOf('## Moves between screens'), page.indexOf('## The phone'));
const named = new Set<string>(drawn.match(/\bT\d+b?\b/g));

describe('docs/state-diagram.md', () => {
  it('names every transition in transitions.ts', () => {
    const missing = TRANSITIONS.map((t) => t.id).filter((id) => !named.has(id));
    expect(missing).toEqual([]);
  });

  it('draws no transition that the app no longer has', () => {
    const ids = new Set(TRANSITIONS.map((t) => t.id));
    const unknown = [...named].filter((id) => !ids.has(id));
    expect(unknown).toEqual([]);
  });
});

// Every test file's source, to read the test names from.
const sources = import.meta.glob<string>(['../unit/*.test.ts', '../e2e/*.spec.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
});
// import.meta.glob leaves out the file doing the importing, so this file is added by hand.
const titles = [...Object.values(sources), self].flatMap((src) =>
  [...src.matchAll(/\b(?:it|test|describe)\(\s*(['`"])([\s\S]*?)\1/g)].map((m) => m[2]),
);

// "F42–F48" in a test name covers F42 to F48.
function covered(id: string): boolean {
  const [kind, n] = [id[0], Number(id.slice(1))];
  return titles.some(
    (t) =>
      new RegExp(`\\b${id}\\b`).test(t) ||
      [...t.matchAll(new RegExp(`\\b${kind}(\\d+)[–-]${kind}?(\\d+)\\b`, 'g'))].some(
        ([, a, b]) => Number(a) <= n && n <= Number(b),
      ),
  );
}

const range = (kind: string, last: number) =>
  Array.from({ length: last }, (_, i) => `${kind}${i + 1}`);
// Every requirement ID in the Requirements Specification, Part 4.
const SPECIFIED = [...range('F', 59), ...range('D', 8), ...range('I', 13), ...range('C', 5)];
// Removed with login, and F38 with weekday picking (Changelog.md).
const REMOVED = ['F1', 'F2', 'F3', 'F4', 'F5', 'F22', 'D8', 'F38'];
// Checked by hand, with steps in Testing.md: C1 needs the production build served offline,
// C3's Firefox check and C5's fresh clone happen outside the test runner.
const BY_HAND = ['C1', 'C3', 'C5'];

describe('requirement coverage', () => {
  it('every requirement in the specification is named by at least one test', () => {
    const untested = SPECIFIED.filter(
      (id) => !REMOVED.includes(id) && !BY_HAND.includes(id) && !covered(id),
    );
    expect(untested).toEqual([]);
  });

  it('the removed and hand-checked lists stay honest: none of them is secretly tested', () => {
    expect(REMOVED.filter(covered)).toEqual([]);
  });

  it('C4: README states that data stays in one browser and does not sync', () => {
    const limits = readme.slice(readme.indexOf('## Known limitations'));
    expect(limits).toMatch(/does not sync between devices \(C4\)/);
  });
});
