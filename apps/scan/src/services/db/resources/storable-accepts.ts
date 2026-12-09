/**
 * Widest integer `Accepts.maxAmountRequired` can hold. The column is
 * Decimal(78, 0): 78 digits fit any uint256, the largest EVM token amount.
 */
const MAX_AMOUNT_DIGITS = 78;

/** True when the amount is a non-negative integer the column can store. */
export const isStorableAmount = (amount: string): boolean =>
  /^\d+$/.test(amount) &&
  amount.replace(/^0+(?=\d)/, '').length <= MAX_AMOUNT_DIGITS;

/**
 * Split advertised accepts into the ones to store and the ones to skip.
 *
 * An accept is skipped when its amount cannot be stored, so one bad accept
 * never fails the whole resource. Accepts are unique per (scheme, network), so
 * when a resource lists several assets on one network (USDC and USDs on
 * Arbitrum) the first listed wins, which is the one the seller prefers.
 * Deciding that here, rather than letting concurrent upserts race for the
 * same row, keeps the stored accept deterministic.
 */
export const selectStorableAccepts = <
  T extends { scheme: string; network: string; maxAmountRequired: string },
>(
  accepts: T[]
) => {
  const storable: T[] = [];
  const skipped: T[] = [];
  const seen = new Set<string>();
  for (const accept of accepts) {
    const key = `${accept.scheme}:${accept.network}`;
    if (!isStorableAmount(accept.maxAmountRequired) || seen.has(key)) {
      skipped.push(accept);
      continue;
    }
    seen.add(key);
    storable.push(accept);
  }
  return { storable, skipped };
};
