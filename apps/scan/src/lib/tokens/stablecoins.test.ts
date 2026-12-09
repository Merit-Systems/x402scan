import { describe, expect, it } from 'vitest';

import { convertTokenAmount, serializeAccepts, toBigInt } from '../token';
import {
  DEFAULT_ASSET_DECIMALS,
  findStablecoin,
  getAssetDecimals,
} from './stablecoins';

const decimal = (integer: string) => ({ toFixed: () => integer });

const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
const USDC_ARBITRUM = '0xaf88d065e77c8cC2239327C5EDb3A432268e5831';
const USDS_ARBITRUM = '0xD74f5255D557944cf7Dd0E45FF521520002D5748';
const USDC_SOLANA = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

describe('getAssetDecimals', () => {
  it('uses 6 decimals for USDC on every indexed chain', () => {
    expect(getAssetDecimals('base', USDC_BASE)).toBe(6);
    expect(getAssetDecimals('arbitrum', USDC_ARBITRUM)).toBe(6);
    expect(getAssetDecimals('solana', USDC_SOLANA)).toBe(6);
  });

  it('uses 18 decimals for USDs on Arbitrum', () => {
    expect(getAssetDecimals('arbitrum', USDS_ARBITRUM)).toBe(18);
  });

  it('matches EVM addresses regardless of casing', () => {
    expect(getAssetDecimals('arbitrum', USDS_ARBITRUM.toLowerCase())).toBe(18);
    expect(getAssetDecimals('arbitrum', USDS_ARBITRUM.toUpperCase())).toBe(18);
  });

  it('matches Solana mints case-sensitively', () => {
    expect(findStablecoin('solana', USDC_SOLANA.toLowerCase())).toBeUndefined();
  });

  it('does not apply a token to a network it does not live on', () => {
    expect(findStablecoin('base', USDS_ARBITRUM)).toBeUndefined();
    expect(getAssetDecimals('base', USDS_ARBITRUM)).toBe(
      DEFAULT_ASSET_DECIMALS
    );
  });

  it('falls back to 6 decimals for an unknown or missing asset', () => {
    expect(
      getAssetDecimals('base', '0x0000000000000000000000000000000000000001')
    ).toBe(6);
    expect(getAssetDecimals('base', null)).toBe(6);
    expect(getAssetDecimals('base', undefined)).toBe(6);
  });
});

describe('toBigInt', () => {
  it('reads a small decimal', () => {
    expect(toBigInt(decimal('123'))).toBe(123n);
  });

  it('reads a decimal without losing precision above 2^53', () => {
    expect(toBigInt(decimal('9007199254740993123456789'))).toBe(
      9007199254740993123456789n
    );
  });
});

describe('serializeAccepts', () => {
  it('shows a USDs amount of 6e15 wei as 0.006', () => {
    const [accept] = serializeAccepts([
      {
        network: 'arbitrum',
        asset: USDS_ARBITRUM,
        maxAmountRequired: decimal('6000000000000000'),
      },
    ]);
    expect(accept?.maxAmountRequired).toBe(0.006);
  });

  it('shows a USDs amount above int64 without overflow', () => {
    const [accept] = serializeAccepts([
      {
        network: 'arbitrum',
        asset: USDS_ARBITRUM,
        maxAmountRequired: decimal('25000000000000000000'),
      },
    ]);
    expect(accept?.maxAmountRequired).toBe(25);
  });

  it('keeps a USDC amount at 6 decimals', () => {
    const [accept] = serializeAccepts([
      {
        network: 'base',
        asset: USDC_BASE,
        maxAmountRequired: decimal('10000'),
      },
      {
        network: 'arbitrum',
        asset: USDC_ARBITRUM,
        maxAmountRequired: decimal('6000'),
      },
    ]);
    expect(accept?.maxAmountRequired).toBe(0.01);
    expect(
      serializeAccepts([
        {
          network: 'arbitrum',
          asset: USDC_ARBITRUM,
          maxAmountRequired: decimal('6000'),
        },
      ])[0]?.maxAmountRequired
    ).toBe(0.006);
  });
});

describe('convertTokenAmount', () => {
  it('scales by the given decimals', () => {
    expect(convertTokenAmount(6_000_000_000_000_000n, 18)).toBe(0.006);
    expect(convertTokenAmount(1_500_000n)).toBe(1.5);
  });
});
