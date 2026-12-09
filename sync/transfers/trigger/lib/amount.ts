import { USDC_DECIMALS } from './constants';

const BASE_UNIT_DECIMALS = BigInt(USDC_DECIMALS);

/**
 * Normalizes a raw on-chain token amount (atomic units) to the 6-decimal base
 * unit that `TransferEvent.amount` is stored in and that every aggregate and
 * UI formatter reads it as. USDC moves through unchanged; an 18-decimal
 * stablecoin such as USDs is scaled down so 0.006 USDs (6e15 atomic units) is
 * stored as 6000, the same as 0.006 USDC. The conversion is done in BigInt so
 * 18-decimal amounts neither lose precision nor overflow before the final
 * Number conversion, and the result is rounded to the nearest base unit.
 */
export function toBaseUnitAmount(
  rawAmount: string | bigint,
  tokenDecimals: number
): number {
  const raw = BigInt(rawAmount);
  const decimals = BigInt(tokenDecimals);

  if (decimals === BASE_UNIT_DECIMALS) {
    return Number(raw);
  }

  if (decimals < BASE_UNIT_DECIMALS) {
    return Number(raw * 10n ** (BASE_UNIT_DECIMALS - decimals));
  }

  const divisor = 10n ** (decimals - BASE_UNIT_DECIMALS);
  const quotient = raw / divisor;
  const roundsUp = (raw % divisor) * 2n >= divisor;
  return Number(roundsUp ? quotient + 1n : quotient);
}
