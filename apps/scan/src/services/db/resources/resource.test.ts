import { describe, expect, it } from 'vitest';

import { upsertResourceSchema } from './resource-schema';

const validAccepts = [
  {
    scheme: 'exact',
    network: 'eip155:8453',
    payTo: '0x1234567890123456789012345678901234567890',
    maxAmountRequired: '10000',
    maxTimeoutSeconds: 60,
    asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
  },
];

describe('upsertResourceSchema', () => {
  it('defaults method to empty string when omitted', () => {
    const result = upsertResourceSchema.safeParse({
      resource: 'https://api.example.com/foo',
      type: 'http',
      x402Version: 2,
      lastUpdated: new Date(),
      accepts: validAccepts,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.method).toBe('');
    }
  });

  it('preserves explicit method', () => {
    const result = upsertResourceSchema.safeParse({
      resource: 'https://api.example.com/foo',
      method: 'POST',
      type: 'http',
      x402Version: 2,
      lastUpdated: new Date(),
      accepts: validAccepts,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.method).toBe('POST');
    }
  });

  it('accepts non-exact x402 schemes for supported networks', () => {
    const result = upsertResourceSchema.safeParse({
      resource: 'https://api.example.com/upto',
      type: 'http',
      x402Version: 2,
      lastUpdated: new Date(),
      accepts: [
        {
          scheme: 'upto',
          network: 'eip155:8453',
          payTo: '0x1234567890123456789012345678901234567890',
          description: 'Up to priced endpoint',
          maxAmountRequired: '10000',
          mimeType: 'application/json',
          maxTimeoutSeconds: 60,
          asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
        },
      ],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.accepts[0]?.scheme).toBe('upto');
      expect(result.data.accepts[0]?.network).toBe('base');
    }
  });

  // Regression: stable-apartment.vercel.app advertised a payTo with valid hex
  // but invalid EIP-55 checksum. viem's isAddress defaults to strict checksum
  // validation, which rejected it and surfaced as `database: Resource failed
  // to upsert` because upsertResource silently returns undefined on parse
  // failure. Accept hex-valid addresses regardless of casing.
  it('accepts EVM payTo with non-checksum (mixed-case) hex', () => {
    const result = upsertResourceSchema.safeParse({
      resource: 'https://stable-apartment.vercel.app/api/markets',
      type: 'http',
      x402Version: 2,
      lastUpdated: new Date(),
      accepts: [
        {
          scheme: 'exact',
          network: 'eip155:8453',
          payTo: '0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18',
          maxAmountRequired: '10000',
          maxTimeoutSeconds: 300,
          asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
        },
      ],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.accepts[0]?.payTo).toBe(
        '0x742d35cc6634c0532925a3b844bc9e7595f2bd18'
      );
    }
  });

  describe('Arbitrum', () => {
    const arbitrumAccept = {
      scheme: 'exact',
      payTo: '0x402bb1a2b614e4fba1a19b270fb8183fa7e18402',
      maxTimeoutSeconds: 60,
      asset: '0xD74f5255D557944cf7Dd0E45FF521520002D5748',
      // 25 USDs in wei: past int64, the value that broke register-origin.
      maxAmountRequired: '25000000000000000000',
    };
    const parse = (network: string) =>
      upsertResourceSchema.safeParse({
        resource: 'https://api.example.com/arbitrum',
        type: 'http',
        x402Version: 2,
        lastUpdated: new Date(),
        accepts: [{ ...arbitrumAccept, network }],
      });

    it.each(['eip155:42161', 'arbitrum'])(
      'normalizes %s to the arbitrum network',
      network => {
        const result = parse(network);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.accepts[0]?.network).toBe('arbitrum');
        }
      }
    );

    it('keeps an amount past int64 as an exact string', () => {
      const result = parse('eip155:42161');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.accepts[0]?.maxAmountRequired).toBe(
          '25000000000000000000'
        );
      }
    });
  });
});
