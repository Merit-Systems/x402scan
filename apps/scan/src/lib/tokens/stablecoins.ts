import { Chain } from '@/types/chain';

import { USDC_ADDRESS } from '../utils';

/** Decimals assumed for an asset that is not a known stablecoin. */
export const DEFAULT_ASSET_DECIMALS = 6;

const USDS_ARBITRUM_ADDRESS =
  '0xd74f5255d557944cf7dd0e45ff521520002d5748' as const;

interface Stablecoin {
  symbol: 'USDC' | 'USDs';
  decimals: number;
  chain: Chain;
  address: string;
}

const STABLECOINS: readonly Stablecoin[] = [
  ...Object.values(Chain).map(chain => ({
    symbol: 'USDC' as const,
    decimals: 6,
    chain,
    address: USDC_ADDRESS[chain],
  })),
  {
    symbol: 'USDs',
    decimals: 18,
    chain: Chain.ARBITRUM,
    address: USDS_ARBITRUM_ADDRESS,
  },
];

// EVM addresses compare case-insensitively (checksum casing varies between
// sources); Solana mints are case-sensitive base58.
const normalizeAddress = (chain: string, address: string) =>
  chain === Chain.SOLANA ? address : address.toLowerCase();

/** The USD-pegged stablecoin an accept is priced in, if it is one we know. */
export const findStablecoin = (
  network: string,
  asset: string | null | undefined
): Stablecoin | undefined => {
  if (!asset) return undefined;
  const address = normalizeAddress(network, asset);
  return STABLECOINS.find(
    coin =>
      coin.chain === network &&
      normalizeAddress(coin.chain, coin.address) === address
  );
};

/**
 * Decimals of the token an accept is priced in. `maxAmountRequired` is in the
 * token's smallest unit, so it must be scaled by the asset's own decimals:
 * USDC has 6, USDs has 18.
 */
export const getAssetDecimals = (
  network: string,
  asset: string | null | undefined
): number => findStablecoin(network, asset)?.decimals ?? DEFAULT_ASSET_DECIMALS;
