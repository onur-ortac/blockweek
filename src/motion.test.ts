import { describe, expect, it } from 'vitest';
import { parseDuration } from './motion';

describe('MOTION-01: duration tokens', () => {
  it('reads milliseconds and the seconds the production build minifies to', () => {
    expect(parseDuration('180ms')).toBe(180);
    expect(parseDuration(' .34s')).toBe(340);
    expect(parseDuration('0.2s')).toBe(200);
    expect(parseDuration('')).toBe(0);
  });
});
