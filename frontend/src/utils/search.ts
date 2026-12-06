export const MIN_SEARCH_LENGTH = 3;
export const SEARCH_DEBOUNCE_MS = 300;

export function normalizeSearch(input: string): string {
  const value = input.trim();
  return value.length >= MIN_SEARCH_LENGTH ? value : "";
}

export function buildEventsPath(page: number, search: string): string {
  const path = `/api/events?page=${page}`;
  return search ? `${path}&q=${encodeURIComponent(search)}` : path;
}
