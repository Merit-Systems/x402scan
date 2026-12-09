import { arbitrum, base, optimism, polygon } from 'wagmi/chains';

export enum Chain {
  BASE = 'base',
  SOLANA = 'solana',
  POLYGON = 'polygon',
  OPTIMISM = 'optimism',
  ARBITRUM = 'arbitrum',
}

export type EvmChain = Exclude<Chain, Chain.SOLANA>;

export const SUPPORTED_CHAINS = [Chain.BASE, Chain.SOLANA] as const;

export type SupportedChain = (typeof SUPPORTED_CHAINS)[number];

/**
 * Chains whose x402 resources can be registered and listed, and whose
 * settlements are indexed. A superset of SUPPORTED_CHAINS: in-app wallets
 * (composer, funding, onramp) can only pay on SUPPORTED_CHAINS, but resources
 * that accept payment on an indexed chain are still catalogued.
 */
export const INDEXED_CHAINS = [...SUPPORTED_CHAINS, Chain.ARBITRUM] as const;

export type IndexedChain = (typeof INDEXED_CHAINS)[number];

export type SupportedEVMChain = Exclude<SupportedChain, Chain.SOLANA>;

export const CHAIN_LABELS = {
  [Chain.BASE]: 'Base',
  [Chain.SOLANA]: 'Solana',
  [Chain.POLYGON]: 'Polygon',
  [Chain.OPTIMISM]: 'Optimism',
  [Chain.ARBITRUM]: 'Arbitrum',
} satisfies Record<Chain, string>;

export const CHAIN_ICONS = {
  [Chain.BASE]: '/base.png',
  [Chain.SOLANA]: '/solana.png',
  [Chain.POLYGON]: '/polygon.png',
  [Chain.OPTIMISM]: '/optimism.png',
  [Chain.ARBITRUM]: '/arbitrum.png',
} satisfies Record<Chain, string>;

export const CHAIN_ID = {
  [Chain.BASE]: base.id,
  [Chain.POLYGON]: polygon.id,
  [Chain.OPTIMISM]: optimism.id,
  [Chain.ARBITRUM]: arbitrum.id,
  [Chain.SOLANA]: 0,
} satisfies Record<Chain, number>;
