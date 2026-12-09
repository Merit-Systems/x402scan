import {
  optionalIndexedChainSchema,
  optionalSupportedChainSchema,
} from '@/lib/schemas';

/** Parse a chain used to filter indexed data (any chain x402scan indexes). */
export const parseChain = (chain: string | string[] | null | undefined) => {
  const result = optionalIndexedChainSchema.safeParse(chain);
  if (!result.success) {
    return undefined;
  }
  return result.data;
};

/** Parse a chain a wallet can transact on (a subset of the indexed chains). */
export const parseSupportedChain = (
  chain: string | string[] | null | undefined
) => {
  const result = optionalSupportedChainSchema.safeParse(chain);
  if (!result.success) {
    return undefined;
  }
  return result.data;
};
