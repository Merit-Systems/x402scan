import { describe, expect, it } from 'vitest';

import { toBaseUnitAmount } from '../trigger/lib/amount';

describe('toBaseUnitAmount', () => {
  it('passes 6-decimal amounts through unchanged', () => {
    expect(toBaseUnitAmount('6000', 6)).toBe(6000);
    expect(toBaseUnitAmount('0', 6)).toBe(0);
    expect(toBaseUnitAmount(10_000n, 6)).toBe(10_000);
  });

  it('scales an 18-decimal amount down to 6-decimal base units', () => {
    // 0.006 USDs (6e15 atomic units) is the same payment as 0.006 USDC
    expect(toBaseUnitAmount('6000000000000000', 18)).toBe(6000);
    // 1 USDs
    expect(toBaseUnitAmount('1000000000000000000', 18)).toBe(1_000_000);
  });

  it('does not lose precision or overflow on large 18-decimal amounts', () => {
    // 30.34 tokens does not fit in int64 as atomic units (issue #1281)
    expect(toBaseUnitAmount('30340000000000000000', 18)).toBe(30_340_000);
    // 1 billion tokens
    expect(toBaseUnitAmount('1000000000000000000000000000', 18)).toBe(
      1_000_000_000_000_000
    );
  });

  it('rounds to the nearest base unit', () => {
    expect(toBaseUnitAmount('1499999999999', 18)).toBe(1);
    expect(toBaseUnitAmount('1500000000000', 18)).toBe(2);
    expect(toBaseUnitAmount('499999999999', 18)).toBe(0);
  });

  it('scales up tokens with fewer than 6 decimals', () => {
    expect(toBaseUnitAmount('25', 2)).toBe(250_000);
  });

  it('rejects amounts that are not integers', () => {
    expect(() => toBaseUnitAmount('1.5', 18)).toThrow();
    expect(() => toBaseUnitAmount('abc', 6)).toThrow();
  });
});
