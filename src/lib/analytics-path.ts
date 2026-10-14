/** Only this host may send hits to GA4. */
export const GA_COLLECTION_HOSTNAME = "www.globalechoesireland.ie";

export function isGaCollectionHostname(hostname: string): boolean {
  return hostname === GA_COLLECTION_HOSTNAME;
}

/** Page path for analytics. Query strings and fragments stay in the address bar. */
export function analyticsPathname(pathname: string): string {
  const withoutHash = pathname.split("#")[0] ?? "";
  const withoutSearch = withoutHash.split("?")[0] ?? "";
  if (!withoutSearch || withoutSearch === "/") return "/";
  return withoutSearch.startsWith("/") ? withoutSearch : `/${withoutSearch}`;
}

/**
 * GA4 reads campaign parameters from page_location.
 * page_path stays pathname-only so fbclid and hashes do not create extra pages.
 */
export function googlePageFields(input: { origin: string; pathname: string; search: string }): {
  page_path: string;
  page_location: string;
} {
  const page_path = analyticsPathname(input.pathname);
  const search = input.search
    ? input.search.startsWith("?")
      ? input.search
      : `?${input.search}`
    : "";
  return {
    page_path,
    page_location: `${input.origin}${page_path}${search}`,
  };
}
