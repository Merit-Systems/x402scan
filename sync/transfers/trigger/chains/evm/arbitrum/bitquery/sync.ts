import { createChainSyncTask } from '../../../../sync';
import { arbitrumBitqueryConfig } from './config';

export const arbitrumBitquerySyncTransfers = createChainSyncTask(
  arbitrumBitqueryConfig
);
