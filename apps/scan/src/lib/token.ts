import { getAssetDecimals } from './tokens/stablecoins';
import { formatCurrency } from './utils';

/** An integer amount held as a decimal, such as a Prisma `Decimal(78, 0)`. */
interface IntegerDecimal {
  toFixed: (decimalPlaces?: number) => string;
}

/**
 * Read an integer token amount as a bigint. A stored `maxAmountRequired` is a
 * Decimal(78, 0) because 18-decimal amounts overflow int64, and `Number()` on
 * it would silently lose precision above 2^53.
 */
export const toBigInt = (amount: IntegerDecimal): bigint =>
  BigInt(amount.toFixed(0));

export const convertTokenAmount = (amount: bigint, decimals = 6) => {
  // Convert to string, then use string manipulation to preserve precision
  const amountStr = amount.toString();

  if (amountStr.length <= decimals) {
    // Amount is less than 1 token (e.g., 500000 -> 0.5)
    return parseFloat(`0.${amountStr.padStart(decimals, '0')}`);
  } else {
    // Amount is 1+ tokens (e.g., 1500000 -> 1.5)
    const integerPart = amountStr.slice(0, -decimals);
    const decimalPart = amountStr.slice(-decimals);
    return parseFloat(`${integerPart}.${decimalPart}`);
  }
};

export const formatTokenAmount = (amount: bigint, decimals = 6) => {
  return formatCurrency(convertTokenAmount(amount, decimals));
};

/**
 * Convert maxAmountRequired to a JSON-safe number of whole tokens on accepts
 * records, scaled by each accept's own asset decimals.
 */
export const serializeAccepts = <
  T extends {
    maxAmountRequired: IntegerDecimal;
    network: string;
    asset?: string | null;
  },
>(
  accepts: T[]
) =>
  accepts.map(a => ({
    ...a,
    maxAmountRequired: convertTokenAmount(
      toBigInt(a.maxAmountRequired),
      getAssetDecimals(a.network, a.asset)
    ),
  }));
