import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getL3ForProbe } from '@agentcash/discovery';

import { registerResource, validateResource } from './resources';
import { upsertResource } from '@/services/db/resources/resource';
import { listOriginsWithResources } from '@/services/db/resources/origin';
import { upsertResourceResponse } from '@/services/db/resources/response';
import { Chain } from '@/types/chain';

import type { EndpointMethodAdvisory } from '@agentcash/discovery';

// Only the Prisma client and side-effecting services are mocked; validation,
// chain normalization, registration filtering and the upsert schema/filter
// all run for real.
const db = vi.hoisted(() => {
  const tx = {
    $executeRaw: vi.fn(),
    resources: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    accepts: {
      upsert: vi.fn(),
    },
  };
  return {
    tx,
    scanDb: {
      $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
      resourceOrigin: { findMany: vi.fn() },
    },
  };
});

vi.mock('@x402scan/scan-db', () => ({ scanDb: db.scanDb }));
vi.mock('@/env', () => ({ env: {} }));
vi.mock('@/lib/redis', () => ({ getRedisClient: () => null }));
vi.mock('next/server', () => ({ after: vi.fn() }));
vi.mock('@/lib/discord-notifications', () => ({ notifyNewServer: vi.fn() }));
vi.mock('@/services/scraper', () => ({ scrapeOriginData: vi.fn() }));
vi.mock('@/services/discovery', () => ({ fetchDiscoveryDocument: vi.fn() }));
vi.mock('@/services/verification/accepts-verification', () => ({
  verifyAcceptsOwnership: vi.fn(),
}));
vi.mock('@/services/db/resources/response', () => ({
  upsertResourceResponse: vi.fn(),
}));

const RESOURCE_URL = 'https://usecruce.xyz/x402/to/wBRL';
const USDT = '0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e';
const USDC = '0xcebA9300f2b948710d2653dD7B07f33A8B32118C';
const PAY_TO = '0x242C4917FdaFB48A845BFD4356D81AE45EE6E77e';

const usdtAccept = {
  scheme: 'exact',
  network: 'eip155:42220',
  amount: '5000000',
  asset: USDT,
  payTo: PAY_TO,
  maxTimeoutSeconds: 300,
  extra: { name: 'Tether USD', version: '1', assetTransferMethod: 'eip3009' },
};
const usdcAccept = {
  ...usdtAccept,
  asset: USDC,
  extra: { name: 'USDC', version: '2', assetTransferMethod: 'eip3009' },
};

// Decoded PAYMENT-REQUIRED header of `GET https://usecruce.xyz/x402/to/wBRL`.
const liveChallenge = {
  x402Version: 2,
  error: 'Payment required',
  resource: {
    url: RESOURCE_URL,
    description:
      "5 dollars of Brazilian reais on Celo. Pay 5 USDT or USDC; the wBRL goes back to the wallet that paid, at the best price across Celo's venues, with a guaranteed minimum or a full refund.",
    mimeType: 'application/json',
  },
  accepts: [usdtAccept, usdcAccept],
};

/** Builds the advisory the same way probing does, from a raw 402 body. */
function advisoryFor(
  paymentRequiredBody: typeof liveChallenge
): EndpointMethodAdvisory {
  const l3 = getL3ForProbe(
    [
      {
        path: '/x402/to/wBRL',
        method: 'GET',
        authHint: 'paid',
        protocols: ['x402'],
        paymentRequiredBody,
      },
    ],
    '/x402/to/wBRL',
    'GET'
  );
  if (!l3) throw new Error('probe produced no advisory');
  return { ...l3, method: 'GET' };
}

const register = (advisory: EndpointMethodAdvisory) =>
  registerResource(RESOURCE_URL, advisory, {
    method: 'GET',
    notifyNewServer: false,
    skipMetadataScrape: true,
  });

beforeEach(() => {
  vi.clearAllMocks();
  db.tx.resources.findUnique.mockResolvedValue(null);
  db.tx.resources.upsert.mockImplementation(
    ({ create }: { create: { resource: string } }) =>
      Promise.resolve({
        id: 'resource-1',
        ...create,
        origin: { id: 'origin-1', origin: 'https://usecruce.xyz' },
      })
  );
  db.tx.accepts.upsert.mockImplementation(
    ({ create }: { create: { network: string; asset: string } }) =>
      Promise.resolve({
        id: `accept-${create.network}-${create.asset}`,
        ...create,
      })
  );
});

describe('Celo (eip155:42220) registration', () => {
  it('registers the live v2 challenge and lists it under celo', async () => {
    const advisory = advisoryFor(liveChallenge);

    expect(validateResource(RESOURCE_URL, advisory)).toEqual(
      expect.objectContaining({ valid: true })
    );

    const result = await register(advisory);

    expect(result.success).toBe(true);
    expect(db.tx.accepts.upsert).toHaveBeenCalledTimes(2);
    expect(
      db.tx.accepts.upsert.mock.calls.map(call => call[0].create)
    ).toEqual([
      expect.objectContaining({
        scheme: 'exact',
        network: 'celo',
        asset: USDT,
        payTo: PAY_TO.toLowerCase(),
        maxAmountRequired: 5000000n,
        maxTimeoutSeconds: 300,
      }),
      expect.objectContaining({
        network: 'celo',
        asset: USDC,
        maxAmountRequired: 5000000n,
      }),
    ]);

    const storedResponse = vi.mocked(upsertResourceResponse).mock.calls[0]?.[1];
    expect(storedResponse).toEqual(liveChallenge);
    db.scanDb.resourceOrigin.findMany.mockResolvedValue([
      {
        id: 'origin-1',
        origin: 'https://usecruce.xyz',
        ogImages: [],
        resources: [
          {
            id: 'resource-1',
            resource: RESOURCE_URL,
            metadata: null,
            accepts: [{ network: 'celo' }],
            response: { response: storedResponse },
            tags: [],
          },
        ],
      },
    ]);

    const listed = await listOriginsWithResources({});
    expect(listed[0]?.resources[0]?.success).toBe(true);
    const defaultWhere =
      db.scanDb.resourceOrigin.findMany.mock.calls[0]?.[0].include.resources
        .include.accepts.where;
    expect(defaultWhere.network.in).toContain('celo');

    await listOriginsWithResources({ chain: Chain.CELO });
    const chainWhere =
      db.scanDb.resourceOrigin.findMany.mock.calls[1]?.[0].include.resources
        .include.accepts.where;
    expect(chainWhere.network).toBe('celo');
  });

  it('keeps the eip155:42220 option through registration and upsert next to an unsupported network', async () => {
    const polygonAccept = {
      ...usdcAccept,
      network: 'eip155:137',
      asset: '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359',
    };
    const advisory = advisoryFor({
      ...liveChallenge,
      accepts: [polygonAccept, usdcAccept],
    });

    const result = await register(advisory);
    if (!result.success) throw new Error('registration failed');

    expect(result.registrationDetails.providedAccepts).toEqual([
      expect.objectContaining({
        network: 'celo',
        asset: USDC,
        maxAmountRequired: '5000000',
      }),
    ]);

    vi.clearAllMocks();
    const upserted = await upsertResource({
      resource: RESOURCE_URL,
      method: 'GET',
      type: 'http',
      x402Version: 2,
      lastUpdated: new Date(),
      accepts: [polygonAccept, usdcAccept].map(({ amount, ...accept }) => ({
        ...accept,
        maxAmountRequired: amount,
      })),
    });

    expect(upserted?.accepts.map(accept => accept.network)).toEqual(['celo']);
    expect(upserted?.unsupportedAccepts).toEqual([
      expect.objectContaining({ network: 'polygon' }),
    ]);
  });
});
