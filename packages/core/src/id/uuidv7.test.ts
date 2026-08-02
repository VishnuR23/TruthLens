import { describe, expect, it } from 'vitest';

import { uuidv7 } from './uuidv7.js';

const SCHEMA_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('uuidv7', () => {
  it('matches the pattern the schema enforces', () => {
    for (let i = 0; i < 200; i += 1) {
      expect(uuidv7()).toMatch(SCHEMA_PATTERN);
    }
  });

  it('sorts chronologically as a string', () => {
    const early = uuidv7(1_700_000_000_000);
    const late = uuidv7(1_800_000_000_000);
    expect([late, early].sort()).toEqual([early, late]);
  });

  it('encodes the timestamp in the first six bytes', () => {
    const at = 0x0123456789ab;
    expect(uuidv7(at).replace(/-/g, '').slice(0, 12)).toBe('0123456789ab');
  });

  it('does not collide within a millisecond', () => {
    const at = Date.now();
    const ids = new Set(Array.from({ length: 1000 }, () => uuidv7(at)));
    expect(ids.size).toBe(1000);
  });
});
