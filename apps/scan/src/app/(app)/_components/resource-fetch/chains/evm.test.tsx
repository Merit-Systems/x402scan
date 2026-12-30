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

vi.mock('wagmi', () => ({ useWalletClient: () => ({ data: {} }) }));
vi.mock('@coinbase/cdp-hooks', () => ({
  useIsInitialized: () => ({ isInitialized: true }),
}));
vi.mock('@/app/(app)/_hooks/balance/token/use-evm-token-balance', () => ({
  useEvmTokenBalance: balance,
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

function render() {
  return renderToStaticMarkup(
    <FetchEvm
      chain={Chain.BASE}
      maxAmountRequired={250000n}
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

  it.each([undefined, 0, 1])(
    'offers a retry instead of using a failed read with cached balance %s',
    data => {
      balance.mockReturnValue({
        data,
        isSuccess: false,
        isError: true,
        invalidate,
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

  it.each([undefined, 0, 1])(
    'waits during a refresh with cached balance %s',
    data => {
      balance.mockReturnValue({
        data,
        isSuccess: data !== undefined,
        isFetching: true,
        invalidate,
      });
      const html = render();
      expect(html).toContain('Checking USDC balance');
      expect(html).toContain('disabled');
      expect(html).not.toContain('Add Funds');
      expect(html).not.toContain('Fetch');
    }
  );

  it.each([
    { isPaused: true, data: 0 },
    { isPaused: true, data: 1 },
    { isPlaceholderData: true, data: 0 },
    { isPlaceholderData: true, data: 1 },
  ])('does not trust an unverified balance (%o)', result => {
    balance.mockReturnValue({
      ...result,
      isSuccess: true,
      isFetching: false,
      invalidate,
    });
    const html = render();
    expect(html).toContain('Retry USDC balance');
    expect(html).not.toContain('Add Funds');
    expect(html).not.toContain('Fetch');
    expect(invalidate).not.toHaveBeenCalled();
    expect(execute).not.toHaveBeenCalled();
  });

  it.each([undefined, NaN, Infinity, -1])(
    'rejects unusable results (%s)',
    data => {
      balance.mockReturnValue({ data, isSuccess: true, invalidate });
      expect(render()).toContain('Retry USDC balance');
    }
  );

  it.each([0, 0.249999])(
    'offers funding for a confirmed USDC balance of %s',
    data => {
      balance.mockReturnValue({ data, isSuccess: true, invalidate });
      expect(render()).toContain('Add Funds');
      expect(execute).not.toHaveBeenCalled();
    }
  );

  it('keeps the normal request available after a successful retry', () => {
    balance.mockReturnValue({ data: 0.25, isSuccess: true, invalidate });
    expect(render()).toContain('Fetch');
    expect(execute).not.toHaveBeenCalled();
  });
});
