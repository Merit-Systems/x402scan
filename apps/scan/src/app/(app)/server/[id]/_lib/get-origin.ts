import { cache } from 'react';

import { notFound, redirect } from 'next/navigation';
import { z } from 'zod';

import { getOriginIdByHost } from '@/services/db/resources/origin';
import { api } from '@/trpc/server';

const safeDecode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/**
 * Loads the origin for a `/server/[id]` route param. Origins are keyed by
 * UUID, but people also type or link `/server/example.com` — redirect those to
 * the canonical UUID URL, and 404 anything that matches no origin.
 */
export const getOriginFromParam = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) {
    const originId = await getOriginIdByHost(safeDecode(id));
    if (!originId) notFound();
    redirect(`/server/${originId}`);
  }

  return (await api.public.origins.get(id)) ?? notFound();
});
