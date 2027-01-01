import type { PageFilter } from "./types.js";
export function filterPages(
  location: Location,
  pageOf: (path: string) => string | undefined,
  canSend: () => boolean,
): PageFilter {
  return (event) => {
    if (!canSend() || event.type !== "pageview") return null;
    try {
      const url = new URL(event.url, location.origin);
      if (url.origin !== location.origin) return null;
      const page = pageOf(url.pathname);
      return page ? { type: "pageview", url: location.origin + page } : null;
    } catch {
      return null;
    }
  };
}
