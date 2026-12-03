import { describe, expect, it } from 'vitest';

import { buildBuyerSellersOrderByColumn } from './order-by';

describe('buildBuyerSellersOrderByColumn', () => {
  it('adds t.recipient as a tiebreaker for descending sorts', () => {
    const orderBy = buildBuyerSellersOrderByColumn({
      id: 'tx_count',
      desc: true,
    });

    expect(orderBy).toBe('"tx_count" DESC, t.recipient ASC');
  });

  it('adds t.recipient as a tiebreaker for ascending sorts', () => {
    const orderBy = buildBuyerSellersOrderByColumn({
      id: 'tx_count',
      desc: false,
    });

    expect(orderBy).toBe('"tx_count" ASC, t.recipient ASC');
  });
});
