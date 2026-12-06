import type { EventFilters } from "../types";
import { EMPTY_FILTERS, filterParams } from "./filters";

export const MIN_SEARCH_LENGTH = 3;
export const SEARCH_DEBOUNCE_MS = 300;

export function normalizeSearch(input: string): string {
  const value = input.trim();
  return value.length >= MIN_SEARCH_LENGTH ? value : "";
}

export function buildEventsPath(page: number, search: string, filters: EventFilters = EMPTY_FILTERS): string {
  const params: [string, string][] = [["page", String(page)]];
  if (search) params.push(["q", search]);
  params.push(...filterParams(filters));
  const query = params.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&");
  return `/api/events?${query}`;
}
