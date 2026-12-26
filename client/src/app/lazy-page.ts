import type { ComponentType } from "react";

const RELOADED_AT_KEY = "tasker:reloaded-at";
/** Failing again this soon means that a reload doesn't help. */
const RELOAD_PAUSE_MS = 30_000;

/** The code of a page couldn't be loaded. Only a reload can solve this. */
export class PageLoadError extends Error {
  constructor(cause: unknown) {
    super("Check your connection and try again.", { cause });
    this.name = "PageLoadError";
  }
}

/**
 * The files of a page get new names with each release, so a tab that was opened
 * before a release can't find them anymore. A reload gets it the new version.
 */
const reloadForNewVersion = (error: unknown): Promise<never> => {
  const reloadedAt = Number(sessionStorage.getItem(RELOADED_AT_KEY));
  if (!navigator.onLine || Date.now() - reloadedAt < RELOAD_PAUSE_MS) {
    throw new PageLoadError(error);
  }
  sessionStorage.setItem(RELOADED_AT_KEY, String(Date.now()));
  window.location.reload();
  // Keeps the current page on screen until the browser has reloaded it.
  return new Promise(() => {});
};

/** Adapts a module with a default-exported component to a lazy route. */
export const page =
  (load: () => Promise<{ default: ComponentType }>) => async () => ({
    Component: (await load().catch(reloadForNewVersion)).default,
  });
