import { describe, expect, it } from 'vitest';

import { hashNormalized, normalizeText, toNormalizedRange, toRawRange } from './normalize.js';

const norm = (raw: string): string => normalizeText(raw).text;

describe('typographic folding', () => {
  it('folds curly quotes and apostrophes to straight ones', () => {
    expect(norm('“It’s fine,” she said')).toBe('"It\'s fine," she said');
  });

  it('folds every dash variant to a hyphen', () => {
    expect(norm('2019–2025 — the − sign')).toBe('2019-2025 - the - sign');
  });

  it('expands ligatures and other NFKC compatibility forms', () => {
    expect(norm('the ﬁrst oﬃce')).toBe('the first office');
    expect(norm('½ a litre')).toBe('1⁄2 a litre');
  });

  it('matches a combining sequence against its precomposed form', () => {
    expect(norm('André Gide')).toBe(norm('André Gide'));
  });
});

describe('invisible characters', () => {
  it('removes zero-width and soft-hyphen characters', () => {
    expect(norm('cor­po​rate‍gov﻿ernance')).toBe('corporategovernance');
  });

  it('makes smuggled zero-width text identical to the visible text', () => {
    expect(norm('ver​if‌ied')).toBe('verified');
  });
});

describe('whitespace', () => {
  it('collapses runs to a single space', () => {
    expect(norm('two   words\n\n\tapart')).toBe('two words apart');
  });

  it('trims both ends', () => {
    expect(norm('\n  padded  \n')).toBe('padded');
  });

  it('folds a non-breaking space to an ordinary one', () => {
    expect(norm('240,000 cubic metres')).toBe('240,000 cubic metres');
  });

  it('is empty for whitespace-only input', () => {
    expect(norm('   \n\t ')).toBe('');
  });
});

describe('the index map', () => {
  it('points back at the raw offsets of a folded quote', () => {
    const raw = 'She said “no comment” yesterday.';
    const normalized = normalizeText(raw);
    const start = normalized.text.indexOf('"no comment"');
    const range = toRawRange(normalized, start, start + '"no comment"'.length);
    expect(raw.slice(range.start, range.end)).toBe('“no comment”');
  });

  it('survives leading whitespace and collapsed runs', () => {
    const raw = '\n\n  The   authority   said\n';
    const normalized = normalizeText(raw);
    expect(normalized.text).toBe('The authority said');
    const range = toRawRange(normalized, 4, 13);
    expect(raw.slice(range.start, range.end)).toBe('authority');
  });

  it('maps a multi-character NFKC expansion back to the single source character', () => {
    const raw = 'a ﬁx';
    const normalized = normalizeText(raw);
    expect(normalized.text).toBe('a fix');
    const range = toRawRange(normalized, 2, 5);
    expect(raw.slice(range.start, range.end)).toBe('ﬁx');
  });

  it('collapses an empty range to a point', () => {
    const normalized = normalizeText('abc');
    expect(toRawRange(normalized, 1, 1)).toEqual({ start: 1, end: 1 });
  });

  it('rejects a range outside the normalised text', () => {
    const normalized = normalizeText('abc');
    expect(() => toRawRange(normalized, 0, 4)).toThrow(RangeError);
    expect(() => toRawRange(normalized, 2, 1)).toThrow(RangeError);
  });

  it('has one map entry per normalised character', () => {
    const normalized = normalizeText('  “A—Bﬁ  C  ');
    expect(normalized.rawStart).toHaveLength(normalized.text.length);
    expect(normalized.rawEnd).toHaveLength(normalized.text.length);
  });
});

describe('the inverse index map', () => {
  it('round-trips a range through raw coordinates and back', () => {
    const raw = 'The  “authority”   said no.';
    const normalized = normalizeText(raw);
    const start = normalized.text.indexOf('"authority"');
    const end = start + '"authority"'.length;
    const rawRange = toRawRange(normalized, start, end);
    expect(toNormalizedRange(normalized, rawRange.start, rawRange.end)).toEqual({ start, end });
  });

  it('moves a bound landing on collapsed whitespace forward to the next word', () => {
    const raw = 'one     two';
    const normalized = normalizeText(raw);
    // Raw offset 4 is inside the run of spaces.
    const range = toNormalizedRange(normalized, 4, raw.length);
    expect(normalized.text.slice(range.start, range.end)).toBe('two');
  });

  it('maps a selection that begins at the very start of the raw text', () => {
    const raw = '  padded selection here';
    const normalized = normalizeText(raw);
    const range = toNormalizedRange(normalized, 0, raw.length);
    expect(normalized.text.slice(range.start, range.end)).toBe('padded selection here');
  });

  it('rejects a range outside the raw input', () => {
    const normalized = normalizeText('abc');
    expect(() => toNormalizedRange(normalized, 0, 99)).toThrow(RangeError);
    expect(() => toNormalizedRange(normalized, 2, 1)).toThrow(RangeError);
  });
});

describe('content hashing', () => {
  it('is stable across representations that render identically', async () => {
    const curly = await hashNormalized('The “dredging” programme — 2019–2025');
    const straight = await hashNormalized('The "dredging"  programme - 2019-2025 ');
    expect(curly).toBe(straight);
  });

  it('changes when the words change', async () => {
    const before = await hashNormalized('objections were dismissed');
    const after = await hashNormalized('objections were upheld');
    expect(before).not.toBe(after);
  });

  it('is 64 lowercase hex characters, as the schema requires', async () => {
    expect(await hashNormalized('anything')).toMatch(/^[0-9a-f]{64}$/);
  });
});
