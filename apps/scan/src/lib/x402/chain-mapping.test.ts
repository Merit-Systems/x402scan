import { describe, expect, it } from 'vitest';

import { normalizeChainId } from '@/lib/x402';

import { ChainIdToNetwork } from './chain-mapping';

describe('Arbitrum chain mapping', () => {
  it('maps the Arbitrum One chain id to arbitrum', () => {
    expect(ChainIdToNetwork[42161]).toBe('arbitrum');
  });

  it('normalizes the CAIP-2 id to the AcceptsNetwork value', () => {
    expect(normalizeChainId('eip155:42161')).toBe('arbitrum');
  });

  it('still normalizes the existing networks', () => {
    expect(normalizeChainId('eip155:8453')).toBe('base');
    expect(normalizeChainId('eip155:137')).toBe('polygon');
    expect(normalizeChainId('solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp')).toBe(
      'solana'
    );
  });
});
