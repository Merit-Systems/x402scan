import { describe, expect, it } from 'vitest';

import { isStorableAmount, selectStorableAccepts } from './storable-accepts';

const accept = (
  network: string,
  maxAmountRequired: string,
  scheme = 'exact',
  asset = '0xasset'
) => ({ scheme, network, maxAmountRequired, asset });

describe('isStorableAmount', () => {
  it('stores amounts past int64, the overflow behind the register-origin failure', () => {
    // 2^63 is the first value a BIGINT column rejects.
    expect(isStorableAmount('9223372036854775808')).toBe(true);
    // 25 USDs in wei.
    expect(isStorableAmount('25000000000000000000')).toBe(true);
  });

  it('stores up to uint256 max and no further', () => {
    const uint256Max = (2n ** 256n - 1n).toString();
    expect(uint256Max).toHaveLength(78);
    expect(isStorableAmount(uint256Max)).toBe(true);
    expect(isStorableAmount(`1${'0'.repeat(78)}`)).toBe(false);
  });

  it('ignores leading zeros when counting digits', () => {
    expect(isStorableAmount(`000${'9'.repeat(78)}`)).toBe(true);
  });

  it('rejects anything that is not a non-negative integer', () => {
    for (const bad of ['', '-1', '1.5', '1e18', '0x10', ' 5', 'abc']) {
      expect(isStorableAmount(bad)).toBe(false);
    }
  });
});

describe('selectStorableAccepts', () => {
  it('skips an unstorable accept without dropping the rest', () => {
    const good = accept('base', '10000');
    const bad = accept('solana', '1.5');
    const { storable, skipped } = selectStorableAccepts([bad, good]);
    expect(storable).toEqual([good]);
    expect(skipped).toEqual([bad]);
  });

  it('keeps the first accept when one network lists two assets', () => {
    const usdc = accept('arbitrum', '6000', 'exact', '0xusdc');
    const usds = accept('arbitrum', '6000000000000000', 'exact', '0xusds');
    const { storable, skipped } = selectStorableAccepts([usdc, usds]);
    expect(storable).toEqual([usdc]);
    expect(skipped).toEqual([usds]);
    expect(selectStorableAccepts([usds, usdc]).storable).toEqual([usds]);
  });

  it('keeps accepts that differ in scheme or network', () => {
    const accepts = [
      accept('base', '1'),
      accept('arbitrum', '1'),
      accept('base', '1', 'upto'),
    ];
    const { storable, skipped } = selectStorableAccepts(accepts);
    expect(storable).toEqual(accepts);
    expect(skipped).toEqual([]);
  });

  it('does not let a skipped accept claim its (scheme, network) slot', () => {
    const bad = accept('arbitrum', '1e18');
    const good = accept('arbitrum', '1000000000000000000');
    const { storable } = selectStorableAccepts([bad, good]);
    expect(storable).toEqual([good]);
  });
});
