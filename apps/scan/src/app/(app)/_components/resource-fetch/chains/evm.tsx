import { useWalletClient } from 'wagmi';

import { useIsInitialized } from '@coinbase/cdp-hooks';

import { Button } from '@/components/ui/button';

import { ConnectWalletState } from '../1-connect';
import { LoadingState } from '../2-loading-balance';
import { AddFundsState } from '../3-add-funds';
import { FetchState } from '../4-fetch';
import { PriceConfirmationDialog } from '../price-confirmation-dialog';

import { useEvmTokenBalance } from '@/app/(app)/_hooks/balance/token/use-evm-token-balance';
import { useEvmX402FetchWithConfirmation } from '@/app/(app)/_hooks/x402/evm-with-confirmation';

import { convertTokenAmount } from '@/lib/token';
import { usdc } from '@/lib/tokens/usdc';

import type { SupportedChain } from '@/types/chain';
import type { UseMutationOptions } from '@tanstack/react-query';
import type { X402FetchResponse } from '@/app/(app)/_hooks/x402/types';

interface Props<TData = unknown> {
  chain: SupportedChain;
  allRequiredFieldsFilled: boolean;
  maxAmountRequired: bigint;
  targetUrl: string;
  requestInit?: RequestInit | ((chain: SupportedChain) => RequestInit);
  options?: Omit<UseMutationOptions<X402FetchResponse<TData>>, 'mutationFn'>;
  isTool?: boolean;
  text?: string;
}

export const FetchEvm: React.FC<Props> = ({
  chain,
  allRequiredFieldsFilled,
  maxAmountRequired,
  targetUrl,
  requestInit,
  options,
  isTool = false,
  text,
}) => {
  const { data: walletClient, isLoading: isLoadingWalletClient } =
    useWalletClient();
  const { isInitialized } = useIsInitialized();

  const {
    mutate: execute,
    isPending,
    priceIncreaseInfo,
    confirmPriceIncrease,
    cancelPriceIncrease,
  } = useEvmX402FetchWithConfirmation({
    targetUrl,
    value: maxAmountRequired,
    chain,
    init: requestInit instanceof Function ? requestInit(chain) : requestInit,
    options: {
      ...options,
      onError: (...args) => {
        const [error] = args;
        // Don't call the original onError for price confirmation required
        if (
          error instanceof Error &&
          error.message === 'PRICE_CONFIRMATION_REQUIRED'
        ) {
          return;
        }
        options?.onError?.(...args);
      },
    },
    isTool,
  });

  const {
    data: balance,
    isLoading: isLoadingBalance,
    isSuccess,
    isFetching,
    isPaused,
    isPlaceholderData,
    invalidate,
  } = useEvmTokenBalance({
    token: usdc(chain),
  });

  if (!walletClient) {
    return <ConnectWalletState chain={chain} />;
  }

  if (isLoadingBalance) {
    return <LoadingState chain={chain} maxAmountRequired={maxAmountRequired} />;
  }

  // If price increase is detected, show the dialog first to let the user
  // understand the price change before checking balance
  if (priceIncreaseInfo) {
    return (
      <>
        <FetchState
          isPending={isPending}
          allRequiredFieldsFilled={allRequiredFieldsFilled}
          // Pass undefined to let the hook use its internal max value state
          // (either initial value or confirmed increased price if applicable)
          execute={() => execute(undefined)}
          isLoading={isLoadingWalletClient || !isInitialized}
          chains={[chain]}
          maxAmountRequired={maxAmountRequired}
          text={text}
        />
        <PriceConfirmationDialog
          open={true}
          onOpenChange={open => {
            if (!open) {
              cancelPriceIncrease();
            }
          }}
          onConfirm={confirmPriceIncrease}
          oldPrice={priceIncreaseInfo.oldPrice}
          newPrice={priceIncreaseInfo.newPrice}
        />
      </>
    );
  }

  // A paused refresh can report success with cached data. Require a completed
  // balance read before offering a deposit or letting the user request the resource.
  if (
    isFetching ||
    isPaused ||
    isPlaceholderData ||
    !isSuccess ||
    balance === undefined ||
    !Number.isFinite(balance) ||
    balance < 0
  ) {
    return (
      <Button
        type="button"
        variant="primaryOutline"
        size="lg"
        className="w-full"
        disabled={isFetching}
        onClick={invalidate}
      >
        {isFetching ? 'Checking USDC balance…' : 'Retry USDC balance'}
      </Button>
    );
  }

  // Check if we need to show insufficient funds for the initial price
  if (!balance || balance < convertTokenAmount(maxAmountRequired)) {
    return (
      <AddFundsState chain={chain} maxAmountRequired={maxAmountRequired} />
    );
  }

  return (
    <FetchState
      isPending={isPending}
      allRequiredFieldsFilled={allRequiredFieldsFilled}
      // Pass undefined to let the hook use its internal max value state
      // (either initial value or confirmed increased price if applicable)
      execute={() => execute(undefined)}
      isLoading={isLoadingWalletClient || !isInitialized}
      chains={[chain]}
      maxAmountRequired={maxAmountRequired}
      text={text}
    />
  );
};
