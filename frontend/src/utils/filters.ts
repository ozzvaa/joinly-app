import type { EventFilters } from "../types";

export const EMPTY_FILTERS: EventFilters = {
  categoryId: "",
  region: "",
  difficulty: "",
  dateFrom: "",
  dateTo: "",
  freeOnly: false,
};

export function hasActiveFilters(filters: EventFilters): boolean {
  return Boolean(
    filters.categoryId || filters.region || filters.difficulty ||
    filters.dateFrom || filters.dateTo || filters.freeOnly
  );
}

export function validateFilters(filters: EventFilters): string | null {
  if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
    return "Datum od ne sme biti po datumu do.";
  }
  return null;
}

/** Start of the given local day (YYYY-MM-DD), shifted by offsetDays, as an ISO timestamp. */
export function dayStartIso(date: string, offsetDays = 0): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day + offsetDays).toISOString();
}

/** Query parameters for the applied filters; unset filters are omitted. */
export function filterParams(filters: EventFilters): [string, string][] {
  const params: [string, string][] = [];
  if (filters.categoryId) params.push(["categoryId", filters.categoryId]);
  if (filters.region) params.push(["region", filters.region]);
  if (filters.difficulty) params.push(["difficulty", filters.difficulty]);
  if (filters.dateFrom) params.push(["from", dayStartIso(filters.dateFrom)]);
  if (filters.dateTo) params.push(["to", dayStartIso(filters.dateTo, 1)]);
  if (filters.freeOnly) params.push(["freeOnly", "true"]);
  return params;
}
