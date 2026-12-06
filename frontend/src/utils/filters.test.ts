import { describe, expect, it } from "vitest";
import { dayStartIso, EMPTY_FILTERS, filterParams, hasActiveFilters, validateFilters } from "./filters";

describe("hasActiveFilters", () => {
  it("is false for the default filters", () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
  });

  it.each([
    { categoryId: "c1" }, { region: "Gorenjska" }, { difficulty: "lahko" },
    { dateFrom: "2035-01-01" }, { dateTo: "2035-01-01" }, { freeOnly: true },
  ])("is true when %j is set", (override) => {
    expect(hasActiveFilters({ ...EMPTY_FILTERS, ...override })).toBe(true);
  });
});

describe("validateFilters", () => {
  it("accepts an empty or ordered date range", () => {
    expect(validateFilters(EMPTY_FILTERS)).toBeNull();
    expect(validateFilters({ ...EMPTY_FILTERS, dateFrom: "2035-01-01" })).toBeNull();
    expect(validateFilters({ ...EMPTY_FILTERS, dateFrom: "2035-01-01", dateTo: "2035-01-01" })).toBeNull();
    expect(validateFilters({ ...EMPTY_FILTERS, dateFrom: "2035-01-01", dateTo: "2035-02-01" })).toBeNull();
  });

  it("rejects a start date after the end date", () => {
    expect(validateFilters({ ...EMPTY_FILTERS, dateFrom: "2035-01-10", dateTo: "2035-01-09" }))
      .toBe("Datum od ne sme biti po datumu do.");
  });
});

describe("dayStartIso", () => {
  it("returns local midnight of the given day", () => {
    expect(dayStartIso("2035-03-15")).toBe(new Date(2035, 2, 15).toISOString());
  });

  it("shifts by whole days across month boundaries", () => {
    expect(dayStartIso("2035-01-31", 1)).toBe(new Date(2035, 1, 1).toISOString());
  });
});

describe("filterParams", () => {
  it("omits unset filters", () => {
    expect(filterParams(EMPTY_FILTERS)).toEqual([]);
  });

  it("maps every set filter to its API parameter, with an inclusive end date", () => {
    expect(filterParams({
      categoryId: "c1", region: "Gorenjska", difficulty: "lahko",
      dateFrom: "2035-01-01", dateTo: "2035-01-07", freeOnly: true,
    })).toEqual([
      ["categoryId", "c1"],
      ["region", "Gorenjska"],
      ["difficulty", "lahko"],
      ["from", new Date(2035, 0, 1).toISOString()],
      ["to", new Date(2035, 0, 8).toISOString()],
      ["freeOnly", "true"],
    ]);
  });
});
