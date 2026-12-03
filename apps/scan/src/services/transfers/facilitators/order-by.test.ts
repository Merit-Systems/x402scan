import { describe, expect, it } from 'vitest';

import { buildFacilitatorsOrderByColumn } from './order-by';

describe('buildFacilitatorsOrderByColumn', () => {
  it('adds facilitator_id as a tiebreaker for descending sorts', () => {
    const orderBy = buildFacilitatorsOrderByColumn({
      id: 'tx_count',
      desc: true,
    });

    expect(orderBy).toBe('"tx_count" DESC, facilitator_id ASC');
  });

  it('adds facilitator_id as a tiebreaker for ascending sorts', () => {
    const orderBy = buildFacilitatorsOrderByColumn({
      id: 'tx_count',
      desc: false,
    });

    expect(orderBy).toBe('"tx_count" ASC, facilitator_id ASC');
  });
});
