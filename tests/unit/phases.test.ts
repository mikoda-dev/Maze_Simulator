import { expect, it } from 'vitest';
import { defaults, generators, searches } from '../../src/core.ts';
import { simulate } from '../../src/simulation.ts';
import { describeStep } from '../../src/phases.ts';
import { read } from '../../src/events.ts';

it('all generation and search events expose a phase at the displayed step', () => {
  for (const mode of ['search', 'generate'] as const) {
    for (const id of mode === 'search' ? searches : generators) {
      const run = simulate({ ...defaults, width: 11, height: 11 }, mode, id);
      expect(describeStep(run, 0).phase).toBe('開始前');
      for (let step = 1; step <= run.tape.length; step++) {
        const description = describeStep(run, step);
        expect(description.phase).toBeTruthy();
        expect(description.detail).toBeTruthy();
      }
      expect(describeStep(run, run.tape.length).phase).toBe('完了');
    }
  }
});
it('distinguishes Wilson loop erasure from committing the surviving path', () => {
  const run = simulate(defaults, 'generate', 'wilson');
  const phases = new Map<string, string>();
  for (let step = 1; step <= run.tape.length; step++) {
    phases.set(read(run.tape, step - 1)[0], describeStep(run, step).phase);
  }
  expect(phases.get('erase')).toBe('ループの消去');
  expect(phases.get('commitWalk')).toBe('経路の確定');
});
