'use client';

import { useEffect } from 'react';

import posthog from 'posthog-js';

import { Button } from '@/components/ui/button';

import { ErrorCard } from './_components/error/card';
import { useChunkLoadReload } from './_components/error/chunk-load';

import type { Metadata } from 'next';
import type { NextErrorProps } from '@/types/next-error';

import '@/app/globals.css';

export const metadata: Metadata = {
  title: 'Error',
  description: 'An error has occurred.',
};

export default function GlobalError(props: NextErrorProps) {
  const { error } = props;

  // Errors caught by this boundary never reach window.onerror, so PostHog's
  // exception autocapture misses them. Declared before the reload hook so the
  // event is queued (and flushed on unload) before the page reloads.
  useEffect(() => {
    posthog.captureException(error, {
      source: 'global-error',
      digest: error.digest,
    });
  }, [error]);

  const isChunkError = useChunkLoadReload(error);

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased bg-card h-screen w-screen flex flex-col items-center justify-center">
        {isChunkError ? (
          <ErrorCard
            title="Couldn't Load This Page"
            description="Part of the app failed to download. This is usually a network hiccup or a new release. Reload to try again."
            actions={
              <Button
                variant="outline"
                className="w-full"
                onClick={() => window.location.reload()}
              >
                Reload
              </Button>
            }
          />
        ) : (
          <ErrorCard errorProps={props} />
        )}
      </body>
    </html>
  );
}
