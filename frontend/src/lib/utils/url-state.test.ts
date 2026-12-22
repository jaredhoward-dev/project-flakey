import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// vi.mock is hoisted, so the spy has to come from vi.hoisted.
const { goto, page, navigating } = vi.hoisted(() => ({
  goto: vi.fn(() => Promise.resolve()),
  page: { url: new URL("http://app.test/runs/7?status=failed") },
  navigating: { to: null as { url: URL } | null },
}));
vi.mock("$app/navigation", () => ({ goto }));
vi.mock("$app/state", () => ({ page, navigating }));

import { replaceUrl } from "./url-state.ts";

describe("replaceUrl", () => {
  beforeEach(() => {
    vi.stubGlobal("window", { location: { href: "http://app.test/runs/7?status=failed" } });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    goto.mockClear();
    navigating.to = null;
  });

  it("does a shallow, replacing goto when the URL changes", () => {
    const url = new URL("http://app.test/runs/7?status=passed");
    replaceUrl(url);
    expect(goto).toHaveBeenCalledWith(url, { shallow: true, replace: true });
  });

  // An unconditional goto from a mount-time effect raced a back navigation
  // and left the release page unrendered (SvelteKit 3 migration).
  it("does nothing when the URL is unchanged", () => {
    replaceUrl(new URL("http://app.test/runs/7?status=failed"));
    expect(goto).not.toHaveBeenCalled();
  });

  it("does nothing while a navigation to another page is in flight", () => {
    navigating.to = { url: new URL("http://app.test/flaky") };
    replaceUrl(new URL("http://app.test/runs/7?status=passed"));
    expect(goto).not.toHaveBeenCalled();
  });

  // On back/forward, window.location is already the target page's URL while
  // the old page is still mounted and `navigating` may not be set yet.
  it("does nothing when the URL belongs to another page", () => {
    vi.stubGlobal("window", { location: { href: "http://app.test/releases/3" } });
    replaceUrl(new URL("http://app.test/releases/3?status=failed"));
    expect(goto).not.toHaveBeenCalled();
  });

  it("still writes while an earlier write on the same page settles", () => {
    navigating.to = { url: new URL("http://app.test/runs/7?q=a") };
    const url = new URL("http://app.test/runs/7?q=ab");
    replaceUrl(url);
    expect(goto).toHaveBeenCalledWith(url, { shallow: true, replace: true });
  });
});
