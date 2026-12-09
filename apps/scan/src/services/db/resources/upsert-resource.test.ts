import { beforeEach, describe, expect, it, vi } from 'vitest';

import { upsertResource } from './resource';

const mocks = vi.hoisted(() => {
  const acceptsUpsert = vi.fn(
    (args: { create: { network: string; maxAmountRequired: string } }) =>
      Promise.resolve({ id: `accept-${args.create.network}` })
  );
  const tx = {
    $executeRaw: vi.fn(() => Promise.resolve(1)),
    resources: {
      findUnique: vi.fn(() => Promise.resolve(null)),
      upsert: vi.fn(() =>
        Promise.resolve({
          id: 'resource-1',
          resource: 'https://api.example.com/usds',
          origin: { origin: 'https://api.example.com' },
        })
      ),
    },
    accepts: { upsert: acceptsUpsert },
  };
  return {
    tx,
    acceptsUpsert,
    transaction: vi.fn((cb: (client: typeof tx) => unknown) => cb(tx)),
  };
});

vi.mock('@x402scan/scan-db', () => ({
  scanDb: { $transaction: mocks.transaction },
}));

vi.mock('@/lib/cache', () => ({
  createCachedArrayQuery: vi.fn(),
  createCachedPaginatedQuery: vi.fn(),
  createStandardCacheKey: vi.fn(),
}));

const USDC_ARBITRUM = '0xaf88d065e77c8cC2239327C5EDb3A432268e5831';
const USDS_ARBITRUM = '0xD74f5255D557944cf7Dd0E45FF521520002D5748';
const PAY_TO = '0x402bb1a2b614e4fba1a19b270fb8183fa7e18402';

const baseInput = {
  resource: 'https://api.example.com/usds',
  type: 'http' as const,
  x402Version: 2,
  lastUpdated: new Date(),
};

const accept = (
  network: string,
  maxAmountRequired: string,
  asset = USDS_ARBITRUM
) => ({
  scheme: 'exact',
  network,
  payTo: PAY_TO,
  maxAmountRequired,
  maxTimeoutSeconds: 60,
  asset,
});

const storedAmounts = () =>
  mocks.acceptsUpsert.mock.calls.map(
    ([args]) => [args.create.network, args.create.maxAmountRequired] as const
  );

describe('upsertResource', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('stores an Arbitrum USDs price above int64 as an exact string', async () => {
    await upsertResource({
      ...baseInput,
      accepts: [accept('eip155:42161', '25000000000000000000')],
    });

    expect(storedAmounts()).toEqual([['arbitrum', '25000000000000000000']]);
  });

  it('keeps a resource whose other accept has an unstorable amount', async () => {
    const result = await upsertResource({
      ...baseInput,
      accepts: [
        accept(
          'eip155:8453',
          '10000',
          '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'
        ),
        accept('eip155:42161', `1${'0'.repeat(78)}`),
      ],
    });

    expect(storedAmounts()).toEqual([['base', '10000']]);
    expect(result?.unsupportedAccepts).toHaveLength(1);
  });

  it('stores one accept when a network lists USDC and USDs', async () => {
    await upsertResource({
      ...baseInput,
      accepts: [
        accept('eip155:42161', '6000', USDC_ARBITRUM),
        accept('eip155:42161', '6000000000000000', USDS_ARBITRUM),
      ],
    });

    expect(storedAmounts()).toEqual([['arbitrum', '6000']]);
  });

  it('stores nothing when no accept is on an indexed network', async () => {
    const result = await upsertResource({
      ...baseInput,
      accepts: [accept('eip155:137', '10000')],
    });

    expect(result).toBeUndefined();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});
