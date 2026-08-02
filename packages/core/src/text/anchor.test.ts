import { describe, expect, it } from 'vitest';

import { buildAnchor, CONTEXT_CHARS } from './anchor.js';
import { normalizeText } from './normalize.js';

const article = normalizeText(
  'The authority approved the programme on Monday. The dredging would remove 240,000 cubic ' +
    'metres of sediment, and critics argue the seagrass beds will not recover. A spokesperson ' +
    'declined to comment on the objections.'
);

const rangeOf = (phrase: string): [number, number] => {
  const start = article.text.indexOf(phrase);
  if (start < 0) throw new Error(`fixture does not contain "${phrase}"`);
  return [start, start + phrase.length];
};

describe('buildAnchor', () => {
  it('quotes the selected text exactly', () => {
    const anchor = buildAnchor(article, ...rangeOf('critics argue'));
    expect(anchor.quote.exact).toBe('critics argue');
  });

  it('carries enough context on both sides to relocate the quote', () => {
    const anchor = buildAnchor(article, ...rangeOf('critics argue'));
    expect(anchor.quote.prefix).toHaveLength(CONTEXT_CHARS);
    expect(anchor.quote.suffix).toHaveLength(CONTEXT_CHARS);
    const reconstructed = anchor.quote.prefix + anchor.quote.exact + anchor.quote.suffix;
    expect(article.text).toContain(reconstructed);
  });

  it('records the position it was built from', () => {
    const [start, end] = rangeOf('240,000 cubic metres');
    expect(buildAnchor(article, start, end).position).toEqual({ start, end });
  });

  it('truncates context at the start of the text rather than padding it', () => {
    const anchor = buildAnchor(article, 0, 3);
    expect(anchor.quote.prefix).toBe('');
    expect(anchor.quote.exact).toBe('The');
  });

  it('truncates context at the end of the text', () => {
    const anchor = buildAnchor(article, article.text.length - 11, article.text.length);
    expect(anchor.quote.suffix).toBe('');
    expect(anchor.quote.exact).toBe('objections.');
  });

  it('disambiguates two occurrences of the same phrase by their context', () => {
    const repeated = normalizeText('the authority said no. Later the authority said yes.');
    const phrase = 'the authority said';
    const first = repeated.text.indexOf(phrase);
    const second = repeated.text.indexOf(phrase, first + 1);
    const a = buildAnchor(repeated, first, first + phrase.length);
    const b = buildAnchor(repeated, second, second + phrase.length);
    expect(a.quote.exact).toBe(b.quote.exact);
    expect(a.quote.suffix).not.toBe(b.quote.suffix);
  });

  it('refuses an empty or inverted range', () => {
    expect(() => buildAnchor(article, 5, 5)).toThrow(RangeError);
    expect(() => buildAnchor(article, 9, 4)).toThrow(RangeError);
    expect(() => buildAnchor(article, 0, article.text.length + 1)).toThrow(RangeError);
  });
});
