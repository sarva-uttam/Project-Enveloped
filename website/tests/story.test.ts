import { describe, expect, it } from 'vitest';
import { SCREEN_RATIO, STORY_STEPS, storySection, visibleSpan } from '../src/views/story';

describe('Inside an invitation (four approved illustrations)', () => {
  it('uses the four steps in the approved order', () => {
    expect(STORY_STEPS.map((s) => s.title)).toEqual(['Enter', 'Explore', 'Discover', 'Read']);
    expect(STORY_STEPS.map((s) => s.key)).toEqual(['1-enter', '2-explore', '3-discover', '4-read']);
  });
  it('fills the phone screen with every picture and keeps each important feature in view at its focal point', () => {
    for (const s of STORY_STEPS) {
      const [l, r] = visibleSpan(s);
      expect(l).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThanOrEqual(s.w + 0.001);
      expect(l).toBeLessThanOrEqual(s.keep[0]);
      expect(r).toBeGreaterThanOrEqual(s.keep[1]);
    }
    // Enter and Explore are wider than the screen, so they are cropped (not letterboxed) around their focal points.
    expect(STORY_STEPS[0].w / STORY_STEPS[0].h).toBeGreaterThan(SCREEN_RATIO + 0.01);
    expect(STORY_STEPS[1].w / STORY_STEPS[1].h).toBeGreaterThan(SCREEN_RATIO + 0.01);
    expect(Math.abs(STORY_STEPS[3].w / STORY_STEPS[3].h - SCREEN_RATIO)).toBeLessThan(0.01);
    const html = storySection();
    expect(html).not.toMatch(/story-shot__backdrop|story-shot--contain|object-fit: contain/);
    expect(html).toContain('object-position: 57% 50%');
  });
  it('describes the pictures as illustrations, with short stage descriptions and no video', () => {
    for (const s of STORY_STEPS) {
      expect(s.alt.startsWith('Illustration:')).toBe(true);
      expect(s.text.length).toBeLessThan(90);
    }
    const html = storySection();
    expect(html).toContain('Illustrations of');
    expect(html).not.toMatch(/<video|\.webm|recording/i);
  });
});
