import { useAccount, useBalance as useBalanceWagmi } from 'wagmi';

import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { CHAIN_ID } from '@/types/chain';

import type { Token } from '@/types/token';
import type { UseBalanceParameters } from 'wagmi';
import type { Address } from 'viem';
import type { UseBalanceReturnType } from '../types';

interface Props {
  token: Token;
  address?: Address;
  query?: UseBalanceParameters['query'];
}

const rawBalanceSchema = z.bigint().nonnegative();

interface EvmTokenBalance extends UseBalanceReturnType {
  rawBalance: bigint | undefined;
  isPaused: boolean;
  isPlaceholderData: boolean;
}

export const useEvmTokenBalance = (props: Props): EvmTokenBalance => {
  const queryClient = useQueryClient();

  const { token, address: addressOverride, query } = props ?? {};

  const { address } = useAccount();

  const addressToQuery = addressOverride ?? address ?? undefined;

  const result = useBalanceWagmi({
    address: addressToQuery,
    token: token.address as Address,
    chainId: CHAIN_ID[token.chain],
    query,
  });

  return {
    ...result,
    rawBalance:
      result.data?.decimals === token.decimals
        ? rawBalanceSchema.safeParse(result.data.value).data
        : undefined,
    data: result.data
      ? Number(result.data.value) / 10 ** result.data.decimals
      : undefined,
    invalidate: () => {
      void queryClient.invalidateQueries({ queryKey: result.queryKey });
    },
  };
};
