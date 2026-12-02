import { scanDb } from '@x402scan/scan-db';

import { mixedAddressSchema } from '@/lib/schemas';

import type { Chain } from '@/types/chain';
import type { AcceptsNetwork, ResourceOrigin } from '@x402scan/scan-db';

interface GetAcceptsAddressesInput {
  chain?: Chain;
  tags?: string[];
  originUrls?: string[];
}

export const getAcceptsAddresses = async (input: GetAcceptsAddressesInput) => {
  const t0 = performance.now();
  const { chain, tags, originUrls } = input;
  const accepts = await scanDb.accepts.findMany({
    include: {
      resourceRel: {
        select: {
          origin: true,
        },
      },
    },
    where: {
      network: chain as AcceptsNetwork,
      resourceRel: {
        deprecatedAt: null,
        tags: tags
          ? {
              some: {
                tag: { name: { in: tags } },
              },
            }
          : undefined,
        origin: originUrls
          ? {
              origin: { in: originUrls },
            }
          : undefined,
      },
    },
    // Several origins can declare the same payTo (e.g. an aggregator that
    // replays another seller's 402 challenge). Callers group a payTo under
    // origins[0], so this order decides attribution: an origin with a verified
    // ownership proof first, then the origin registered first. Without an
    // explicit order the label follows Postgres row order and flips between
    // chain views and cache cycles.
    orderBy: [
      { verified: 'desc' },
      { resourceRel: { origin: { createdAt: 'asc' } } },
      { id: 'asc' },
    ],
  });

  const tQuery = performance.now();
  console.log(
    `[accepts] prisma query=${(tQuery - t0).toFixed(0)}ms (${accepts.length} rows)`
  );

  return accepts
    .filter(accept => mixedAddressSchema.safeParse(accept.payTo).success)
    .reduce<Record<string, ResourceOrigin[]>>((acc, accept) => {
      if (!accept.payTo) {
        return acc;
      }
      if (acc[accept.payTo]) {
        const existingOrigin = acc[accept.payTo]!.find(
          origin => origin.id === accept.resourceRel.origin.id
        );
        if (!existingOrigin) {
          acc[accept.payTo]!.push(accept.resourceRel.origin);
        }
      } else {
        acc[accept.payTo] = [accept.resourceRel.origin];
      }
      return acc;
    }, {});
};
