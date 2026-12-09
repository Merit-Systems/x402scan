import { createEvmBitqueryTransferQuery } from '../../bitquery-transfers';

export const { buildQuery, transformResponse } =
  createEvmBitqueryTransferQuery('base');
