// Vercel Web Analytics sends the full page address by default, query string
// included. /share-target arrives with the shared listing's title, text and
// URL in its query, so without this the listing would reach Vercel — and the
// privacy page promises analytics only counts page views and referrers.
// No imports, so `node --test` can load it directly.

export function stripQuery<T extends { url: string }>(event: T): T {
  const url = new URL(event.url);
  url.search = "";
  url.hash = "";
  return { ...event, url: url.toString() };
}
