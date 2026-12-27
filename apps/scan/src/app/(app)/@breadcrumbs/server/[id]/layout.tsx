import { Server, Wallet } from 'lucide-react';

import { Breadcrumb } from '../../_components/breadcrumb';

import { Separator } from '../../_components/separator';
import { getOriginFromParam } from '@/app/(app)/server/[id]/_lib/get-origin';
import { cleanExternalText, truncateAtDelimiter } from '@/lib/utils';

export default async function OriginLayout({
  params,
  children,
}: LayoutProps<'/server/[id]'>) {
  const { id } = await params;
  const origin = await getOriginFromParam(id);
  return (
    <>
      <Separator />
      <Breadcrumb href="/" image={null} name="Discover" Fallback={Server} />
      <Separator className="hidden md:block" />
      <Breadcrumb
        href={`/server/${id}`}
        image={origin.favicon}
        name={
          origin.title
            ? truncateAtDelimiter(cleanExternalText(origin.title))
            : new URL(origin.origin).hostname
        }
        Fallback={Wallet}
        mobileHideText
        className="hidden md:block min-w-0"
      />
      {children}
    </>
  );
}
