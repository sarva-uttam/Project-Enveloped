import { describe, expect, it } from 'vitest';
import { SCREEN_RATIO, STORY_STEPS, needsBackdrop, storySection } from '../src/views/story';

describe('Inside an invitation (four approved illustrations)', () => {
  it('uses the four steps in the approved order', () => {
    expect(STORY_STEPS.map((s) => s.title)).toEqual(['Enter', 'Explore', 'Discover', 'Read']);
    expect(STORY_STEPS.map((s) => s.key)).toEqual(['1-enter', '2-explore', '3-discover', '4-read']);
  });
  it('shows wider artwork whole (backdrop) and screen-shaped artwork full screen, never cropping important content', () => {
    expect(needsBackdrop(STORY_STEPS[0].ratio)).toBe(true);
    expect(needsBackdrop(STORY_STEPS[1].ratio)).toBe(true);
    expect(needsBackdrop(STORY_STEPS[2].ratio)).toBe(false);
    expect(needsBackdrop(STORY_STEPS[3].ratio)).toBe(false);
    expect(Math.abs(STORY_STEPS[3].ratio - SCREEN_RATIO)).toBeLessThan(0.01);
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
