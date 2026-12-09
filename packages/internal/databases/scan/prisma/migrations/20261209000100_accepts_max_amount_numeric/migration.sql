-- Store maxAmountRequired as an arbitrary-precision integer. It is an amount in
-- the asset's smallest unit, and an 18-decimal token overflows BIGINT (int64)
-- at about 9.22 tokens, which made registering a priced endpoint fail.
-- NUMERIC(78, 0) holds any uint256, the widest value an EVM token amount takes.
-- Existing rows keep their values: BIGINT widens to NUMERIC without loss.
ALTER TABLE "public"."Accepts"
  ALTER COLUMN "maxAmountRequired" TYPE DECIMAL(78, 0);
