import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Chain } from '@/types/chain';
import { FetchEvm } from './evm';

const { balance, execute, invalidate } = vi.hoisted(() => ({
  balance: vi.fn(),
  execute: vi.fn(),
  invalidate: vi.fn(),
}));

vi.mock('wagmi', () => ({
  useAccount: () => ({ address: '0x1111111111111111111111111111111111111111' }),
  useWalletClient: () => ({ data: {} }),
  useBalance: balance,
}));
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: invalidate }),
}));
vi.mock('@coinbase/cdp-hooks', () => ({
  useIsInitialized: () => ({ isInitialized: true }),
}));
vi.mock('@/app/(app)/_hooks/x402/evm-with-confirmation', () => ({
  useEvmX402FetchWithConfirmation: () => ({ mutate: execute }),
}));
vi.mock('../price-confirmation-dialog', () => ({
  PriceConfirmationDialog: () => null,
}));
vi.mock('@/app/(app)/_components/wallet/dialog', () => ({
  WalletDialog: ({ children }: React.PropsWithChildren) => children,
}));
vi.mock('next/image', () => ({ default: () => null }));

function render(required = 250000n) {
  return renderToStaticMarkup(
    <FetchEvm
      chain={Chain.BASE}
      maxAmountRequired={required}
      targetUrl="https://example.test/paid"
      allRequiredFieldsFilled
    />
  );
}

describe('Base USDC payment balance', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // The Vitest config uses the classic JSX runtime for Next components.
    vi.stubGlobal('React', React);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([undefined, 0n, 1000000n])(
    'offers a retry instead of using a failed read with cached balance %s',
    value => {
      balance.mockReturnValue({
        data: value === undefined ? undefined : { value, decimals: 6 },
        isSuccess: false,
        isError: true,
      });
      const html = render();
      expect(html).toContain('Retry USDC balance');
      expect(html).toContain('type="button"');
      expect(html).not.toContain('Add Funds');
      expect(html).not.toContain('Fetch');
      expect(invalidate).not.toHaveBeenCalled();
      expect(execute).not.toHaveBeenCalled();
    }
  );

  it.each([undefined, 0n, 1000000n])(
    'waits during a refresh with cached balance %s',
    value => {
      balance.mockReturnValue({
        data: value === undefined ? undefined : { value, decimals: 6 },
        isSuccess: value !== undefined,
        isFetching: true,
      });
      const html = render();
      expect(html).toContain('Checking USDC balance');
      expect(html).toContain('disabled');
      expect(html).not.toContain('Add Funds');
      expect(html).not.toContain('Fetch');
    }
  );

  it.each([
    { isPaused: true, value: 0n },
    { isPaused: true, value: 1000000n },
    { isPlaceholderData: true, value: 0n },
    { isPlaceholderData: true, value: 1000000n },
  ])('does not trust an unverified balance (%o)', result => {
    balance.mockReturnValue({
      ...result,
      data: { value: result.value, decimals: 6 },
      isSuccess: true,
      isFetching: false,
    });
    const html = render();
    expect(html).toContain('Retry USDC balance');
    expect(html).not.toContain('Add Funds');
    expect(html).not.toContain('Fetch');
    expect(invalidate).not.toHaveBeenCalled();
    expect(execute).not.toHaveBeenCalled();
  });

  it.each([undefined, NaN, Infinity, -1n])(
    'rejects unusable results (%s)',
    value => {
      balance.mockReturnValue({
        data: value === undefined ? undefined : { value, decimals: 6 },
        isSuccess: true,
      });
      expect(render()).toContain('Retry USDC balance');
    }
  );

  it('requires a new balance read if the decimals do not match USDC', () => {
    balance.mockReturnValue({
      data: { value: 250000n, decimals: 18 },
      isSuccess: true,
    });
    expect(render()).toContain('Retry USDC balance');
    expect(execute).not.toHaveBeenCalled();
  });

  it.each([0n, 249999n])(
    'offers funding for a confirmed balance of %s USDC units',
    value => {
      balance.mockReturnValue({
        data: { value, decimals: 6 },
        isSuccess: true,
      });
      expect(render()).toContain('Add Funds');
      expect(execute).not.toHaveBeenCalled();
    }
  );

  it('detects a one-unit shortfall when the display amounts round together', () => {
    balance.mockReturnValue({
      data: { value: 8589934592000001n, decimals: 6 },
      isSuccess: true,
    });
    expect(render(8589934592000002n)).toContain('Add Funds');
    expect(execute).not.toHaveBeenCalled();
  });

  it.each([0n, 250000n])('allows an exact balance of %s units', value => {
    balance.mockReturnValue({ data: { value, decimals: 6 }, isSuccess: true });
    const html = render(value);
    expect(html).toContain('Fetch');
    expect(html).not.toContain('Add Funds');
    expect(execute).not.toHaveBeenCalled();
  });
});
