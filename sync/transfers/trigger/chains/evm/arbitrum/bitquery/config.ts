import { FACILITATORS_BY_CHAIN } from '@/trigger/lib/facilitators';
import { ONE_MINUTE_IN_SECONDS } from '@/trigger/lib/constants';
import type { SyncConfig } from '@/trigger/types';
import { Network, PaginationStrategy, QueryProvider } from '@/trigger/types';
import { buildQuery, transformResponse } from './query';

const ONE_HOUR_IN_MS = 60 * 60 * 1000;

export const arbitrumBitqueryConfig: SyncConfig = {
  cron: '*/5 * * * *',
  maxDurationInSeconds: ONE_MINUTE_IN_SECONDS * 15,
  chain: Network.ARBITRUM,
  provider: QueryProvider.BITQUERY,
  apiUrl: 'https://streaming.bitquery.io/graphql',
  paginationStrategy: PaginationStrategy.TIME_WINDOW,
  timeWindowInMs: ONE_HOUR_IN_MS,
  limit: 25_000,
  facilitators: FACILITATORS_BY_CHAIN(Network.ARBITRUM),
  buildQuery,
  transformResponse,
  enabled: true,
  machine: 'medium-1x',
  splitSyncByFacilitator: true,
  useSyncState: true,
};
