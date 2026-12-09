import { Activity, Wrench } from 'lucide-react';

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';

import { Favicon } from '@/app/(app)/_components/favicon';
import { cleanExternalText } from '@/lib/utils';

import { formatTokenAmount } from '@/lib/token';
import { getAssetDecimals } from '@/lib/tokens/stablecoins';

import type { RouterOutputs } from '@/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';

interface Props {
  resource: NonNullable<
    RouterOutputs['public']['agents']['get']
  >['resources'][number];
}

export const ToolCard: React.FC<Props> = ({ resource }) => {
  const pricedAccept = resource.accepts.find(
    accept => accept.maxAmountRequired !== '0'
  );
  return (
    <Card>
      <CardHeader className="overflow-hidden">
        <div className="flex items-center justify-between gap-2 w-full overflow-hidden">
          <div className="flex items-center gap-2 space-y-0 flex-1 overflow-hidden">
            <Favicon url={resource.favicon} Fallback={Wrench} />
            <CardTitle className="flex-1 truncate text-sm md:text-base">
              {resource.resource}
            </CardTitle>
            <span className="text-sm font-mono text-primary font-bold">
              {formatTokenAmount(
                BigInt(pricedAccept?.maxAmountRequired ?? 0),
                pricedAccept
                  ? getAssetDecimals(pricedAccept.network, pricedAccept.asset)
                  : undefined
              )}
            </span>
          </div>
          <div className="flex items-center gap-0.5">
            <Activity className="size-3" />
            <p className="text-sm text-muted-foreground">
              {resource.usageCount}
            </p>
          </div>
        </div>
        <CardDescription className="line-clamp-2 text-xs md:text-sm">
          {cleanExternalText(
            resource.accepts.find(accept => accept.description)?.description ??
              ''
          )}
        </CardDescription>
      </CardHeader>
    </Card>
  );
};

export const LoadingToolCard = () => {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 space-y-0">
            <Skeleton className="size-4" />
            <Skeleton className="w-24 h-4" />
            <Skeleton className="w-8 h-4" />
          </div>
        </div>
        <Skeleton className="h-4 w-full" />
      </CardHeader>
    </Card>
  );
};
