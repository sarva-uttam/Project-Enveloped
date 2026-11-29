import { describe, expect, it } from 'vitest';
import TIMELINE from '../src/content/story-timeline.json';
import { STEP_TIMES, STORY_STEPS, chapterAt, planMove } from '../src/views/story';

describe('story recording timeline', () => {
  it('has one settle moment per step, in order, inside the recording', () => {
    expect(STEP_TIMES).toHaveLength(STORY_STEPS.length);
    STEP_TIMES.forEach((t, i) => { if (i) expect(t).toBeGreaterThan(STEP_TIMES[i - 1]); });
    expect(STEP_TIMES[STEP_TIMES.length - 1]).toBeLessThanOrEqual(TIMELINE.duration);
  });
  it('records where the footage came from', () => {
    expect(TIMELINE.source).toMatch(/christmas-magic/);
  });
});

describe('moving between steps', () => {
  it('plays forward faster than real time, within readable limits', () => {
    for (let i = 1; i < STEP_TIMES.length; i++) {
      const m = planMove(STEP_TIMES[i - 1], STEP_TIMES[i]);
      expect(m.kind).toBe('play');
      if (m.kind !== 'play') continue;
      expect(m.rate).toBeGreaterThanOrEqual(1.5);
      expect(m.rate).toBeLessThanOrEqual(4);
      // Never longer than about three seconds of watching.
      expect((STEP_TIMES[i] - m.from) / m.rate).toBeLessThanOrEqual(3);
    }
  });
  it('jumps (with a fade) instead of playing backwards', () => {
    expect(planMove(STEP_TIMES[3], STEP_TIMES[1]).kind).toBe('jump');
  });
  it('does nothing when already on the moment', () => {
    expect(planMove(STEP_TIMES[2], STEP_TIMES[2]).kind).toBe('none');
  });
  it('starts a long multi-step move closer to the target instead of racing', () => {
    const m = planMove(STEP_TIMES[0], STEP_TIMES[4]);
    expect(m.kind).toBe('play');
    if (m.kind === 'play') expect(m.from).toBeGreaterThan(STEP_TIMES[0]);
  });
  it('the text follows the moment actually on screen', () => {
    expect(chapterAt(STEP_TIMES[0])).toBe(0);
    expect(chapterAt((STEP_TIMES[1] + STEP_TIMES[2]) / 2)).toBe(1);
    expect(chapterAt(STEP_TIMES[4] + 1)).toBe(4);
  });
});
