import { untrack } from "svelte";
import { goto } from "$app/navigation";
import { navigating, page } from "$app/state";

/**
 * Mirror page filter state into the address bar without loading anything:
 * a shallow, history-replacing goto (SvelteKit 3's replacement for
 * `replaceState`).
 *
 * Unlike `replaceState`, a shallow goto is a real navigation: it cancels one
 * already in flight. Pages call this on mount and after their data loads, so
 * it is skipped when:
 *  - the URL would not change, or
 *  - the user is already leaving for another page. A write then would pin the
 *    new URL onto the old page, and the target page would never render (e.g.
 *    going back to a release while a failed run is still loading).
 */
export function replaceUrl(url: URL): void {
  if (url.href === window.location.href) return;
  // Untracked: callers run inside effects that must not re-run on navigation.
  if (untrack(() => isLeavingPage(url))) return;
  void goto(url, { shallow: true, replace: true });
}

/**
 * Same-page navigations don't count: an earlier filter write that is still
 * settling must not swallow the next one.
 */
function isLeavingPage(url: URL): boolean {
  const current = page.url.pathname;
  // Back/forward moves window.location (which callers build `url` from)
  // before SvelteKit sets `navigating`, so compare the written path as well.
  if (url.pathname !== current) return true;
  return navigating.to !== null && navigating.to.url.pathname !== current;
}
