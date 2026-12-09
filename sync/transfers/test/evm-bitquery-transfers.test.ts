import { describe, expect, it, vi } from 'vitest';

import { buildQuery as buildArbitrumQuery } from '../trigger/chains/evm/arbitrum/bitquery/query';
import { transformResponse as transformArbitrumResponse } from '../trigger/chains/evm/arbitrum/bitquery/query';
import { buildQuery as buildBaseQuery } from '../trigger/chains/evm/base/bitquery/query';
import { transformResponse as transformBaseResponse } from '../trigger/chains/evm/base/bitquery/query';
import { arbitrumBitqueryConfig } from '../trigger/chains/evm/arbitrum/bitquery/config';
import { TRANSFER_TOPIC } from '../trigger/lib/constants';
import type {
  EvmBitQueryEventRow,
  EvmBitqueryEventsResponse,
  Facilitator,
  FacilitatorConfig,
  SyncConfig,
} from '../trigger/types';
import { Network, PaginationStrategy, QueryProvider } from '../trigger/types';

vi.mock('@trigger.dev/sdk/v3', () => ({
  logger: { log: vi.fn(), warn: vi.fn(), error: vi.fn() },
  schedules: { task: vi.fn() },
}));

const SIGNER = '0x402BB1A2B614E4FBA1A19B270FB8183FA7E18402';
const USDC_ARBITRUM = '0xaf88d065e77c8cC2239327C5EDb3A432268e5831';
const USDS_ARBITRUM = '0xD74f5255D557944cf7Dd0E45FF521520002D5748';
const BUYER = '0x1111111111111111111111111111111111111111';
const SELLER = '0x2222222222222222222222222222222222222222';

const usdcConfig: FacilitatorConfig = {
  address: SIGNER.toLowerCase(),
  token: { address: USDC_ARBITRUM, decimals: 6, symbol: 'USDC' },
  syncStartDate: new Date('2026-11-21T00:00:00Z'),
  enabled: true,
};

const usdsConfig: FacilitatorConfig = {
  address: SIGNER.toLowerCase(),
  token: { address: USDS_ARBITRUM, decimals: 18, symbol: 'USDs' },
  syncStartDate: new Date('2026-11-21T00:00:00Z'),
  enabled: true,
};

const facilitator: Facilitator = { id: 'sperax', addresses: {} };

const config: SyncConfig = {
  ...arbitrumBitqueryConfig,
  facilitators: [facilitator],
};

const since = new Date('2026-12-01T00:00:00.000Z');
const now = new Date('2026-12-01T01:00:00.000Z');

function event(
  token: string,
  value: string | undefined,
  overrides: Partial<EvmBitQueryEventRow> = {}
): EvmBitQueryEventRow {
  return {
    Block: { Time: '2026-12-01T00:30:00Z', Number: 531_000_000 },
    Transaction: {
      Hash: '0xABCDEF0000000000000000000000000000000000000000000000000000000001',
      From: SIGNER,
      Index: 1,
    },
    LogHeader: { Address: token, Index: 3, Removed: false },
    Log: {
      EnterIndex: 3,
      Index: 3,
      LogAfterCallIndex: null,
      SmartContract: token,
    },
    Arguments: [
      { Name: 'from', Value: { address: BUYER } },
      { Name: 'to', Value: { address: SELLER } },
      ...(value === undefined
        ? []
        : [{ Name: 'value', Value: { bigInteger: value } }]),
    ],
    ...overrides,
  };
}

function response(...events: EvmBitQueryEventRow[]): EvmBitqueryEventsResponse {
  return { EVM: { Events: events } };
}

describe('arbitrum bitquery sync config', () => {
  it('syncs the arbitrum chain from bitquery and is enabled', () => {
    expect(arbitrumBitqueryConfig.chain).toBe(Network.ARBITRUM);
    expect(arbitrumBitqueryConfig.provider).toBe(QueryProvider.BITQUERY);
    expect(arbitrumBitqueryConfig.paginationStrategy).toBe(
      PaginationStrategy.TIME_WINDOW
    );
    expect(arbitrumBitqueryConfig.enabled).toBe(true);
  });
});

describe('arbitrum bitquery buildQuery', () => {
  it('queries the arbitrum network, not base', () => {
    const query = buildArbitrumQuery(config, usdcConfig, since, now);
    expect(query).toContain('EVM(dataset: combined, network: arbitrum)');
    expect(query).not.toContain('network: base');
  });

  it.each([
    ['USDC', usdcConfig, USDC_ARBITRUM],
    ['USDs', usdsConfig, USDS_ARBITRUM],
  ])('filters %s transfers submitted by the facilitator', (_, fc, token) => {
    const query = buildArbitrumQuery(config, fc, since, now);
    expect(query).toContain(`is: "${token.toLowerCase()}"`);
    expect(query).toContain(`is: "${SIGNER.toLowerCase()}"`);
    expect(query).toContain(TRANSFER_TOPIC.replace(/^0x/, ''));
    expect(query).toContain('Removed: false');
  });

  it('treats the window as [since, now) by shaving 1ms off the upper bound', () => {
    const query = buildArbitrumQuery(config, usdcConfig, since, now);
    expect(query).toContain('since: "2026-12-01T00:00:00.000Z"');
    expect(query).toContain('till: "2026-12-01T00:59:59.999Z"');
  });

  it('applies the configured row limit', () => {
    const query = buildArbitrumQuery(
      { ...config, limit: 123 },
      usdcConfig,
      since,
      now
    );
    expect(query).toContain('limit: { count: 123 }');
  });

  it('keeps the base query pointed at base', () => {
    const query = buildBaseQuery(config, usdcConfig, since, now);
    expect(query).toContain('EVM(dataset: combined, network: base)');
  });
});

describe('arbitrum bitquery transformResponse', () => {
  it('records a USDs transfer with 18 decimals normalized to base units', () => {
    // 0.006 USDs = 6e15 atomic units
    const [row] = transformArbitrumResponse(
      response(event(USDS_ARBITRUM, '6000000000000000')),
      config,
      facilitator,
      usdsConfig
    );

    expect(row).toEqual({
      address: USDS_ARBITRUM.toLowerCase(),
      transaction_from: SIGNER.toLowerCase(),
      sender: BUYER,
      recipient: SELLER,
      amount: 6000,
      block_timestamp: new Date('2026-12-01T00:30:00Z'),
      tx_hash:
        '0xabcdef0000000000000000000000000000000000000000000000000000000001',
      log_index: 3,
      chain: 'arbitrum',
      provider: QueryProvider.BITQUERY,
      decimals: 18,
      facilitator_id: 'sperax',
    });
  });

  it('records a USDC transfer with 6 decimals unchanged', () => {
    const [row] = transformArbitrumResponse(
      response(event(USDC_ARBITRUM, '10000')),
      config,
      facilitator,
      usdcConfig
    );

    expect(row?.amount).toBe(10_000);
    expect(row?.decimals).toBe(6);
    expect(row?.address).toBe(USDC_ARBITRUM.toLowerCase());
  });

  it('keeps amounts above int64 finite and exact to the base unit', () => {
    const [row] = transformArbitrumResponse(
      response(event(USDS_ARBITRUM, '30340000000000000000')),
      config,
      facilitator,
      usdsConfig
    );

    expect(row?.amount).toBe(30_340_000);
  });

  it('skips events with missing arguments or non-integer amounts', () => {
    const rows = transformArbitrumResponse(
      response(
        event(USDS_ARBITRUM, undefined),
        event(USDS_ARBITRUM, '1.5'),
        event(USDS_ARBITRUM, '2000000000000000')
      ),
      config,
      facilitator,
      usdsConfig
    );

    expect(rows).toHaveLength(1);
    expect(rows[0]?.amount).toBe(2000);
  });

  it('transforms base events exactly as before', () => {
    const [row] = transformBaseResponse(
      response(event(USDC_ARBITRUM, '10000')),
      { ...config, chain: 'base' },
      facilitator,
      usdcConfig
    );

    expect(row?.amount).toBe(10_000);
    expect(row?.chain).toBe('base');
  });
});
