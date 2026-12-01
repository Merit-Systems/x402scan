import { useEffect } from 'react';

const RELOAD_KEY = 'chunk-load-reload-at';
// A second chunk failure this soon after an automatic reload means reloading
// isn't helping — stop and show the error instead of looping.
const RELOAD_COOLDOWN_MS = 60_000;

// Turbopack throws `ChunkLoadError: Failed to load chunk <url> from module <id>`;
// webpack throws `ChunkLoadError: Loading chunk <id> failed`. Both mean a script
// request failed (flaky network, blocked request, or a stale client after a
// deploy), not that app code is broken — a reload fetches a consistent set.
export const isChunkLoadError = (error: Error) =>
  error.name === 'ChunkLoadError' ||
  /Failed to load chunk|Loading (CSS )?chunk [\w-]+ failed/i.test(
    error.message
  );

const claimAutoReload = () => {
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < RELOAD_COOLDOWN_MS) return false;
    window.sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    return true;
  } catch {
    // No sessionStorage means no loop guard, so don't reload automatically.
    return false;
  }
};

/** Reloads the page once when `error` is a chunk load failure. */
export const useChunkLoadReload = (error: Error) => {
  const isChunkError = isChunkLoadError(error);

  useEffect(() => {
    if (isChunkError && claimAutoReload()) {
      window.location.reload();
    }
  }, [isChunkError]);

  return isChunkError;
};
