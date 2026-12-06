import { describe, expect, it } from "vitest";
import { EMPTY_FILTERS } from "./filters";
import { buildEventsPath, normalizeSearch } from "./search";

describe("normalizeSearch", () => {
  it("keeps a query with at least three characters", () => {
    expect(normalizeSearch("Poh")).toBe("Poh");
  });

  it("trims surrounding whitespace", () => {
    expect(normalizeSearch("  pohod  ")).toBe("pohod");
  });

  it("ignores a query shorter than three characters", () => {
    expect(normalizeSearch("po")).toBe("");
    expect(normalizeSearch("  ab  ")).toBe("");
    expect(normalizeSearch("")).toBe("");
  });
});

describe("buildEventsPath", () => {
  it("omits the search parameter when there is no search", () => {
    expect(buildEventsPath(1, "")).toBe("/api/events?page=1");
  });

  it("adds an encoded search parameter", () => {
    expect(buildEventsPath(2, "tek & kolo")).toBe("/api/events?page=2&q=tek%20%26%20kolo");
  });

  it("encodes non-ASCII characters", () => {
    expect(buildEventsPath(1, "Šmarna")).toBe("/api/events?page=1&q=%C5%A0marna");
  });

  it("adds only the set filters after the search parameter", () => {
    const filters = { ...EMPTY_FILTERS, region: "Jugovzhodna Slovenija", difficulty: "lahko", freeOnly: true };
    expect(buildEventsPath(1, "pohod", filters)).toBe(
      "/api/events?page=1&q=pohod&region=Jugovzhodna%20Slovenija&difficulty=lahko&freeOnly=true"
    );
  });

  it("sends encoded day boundaries for the date filters", () => {
    const filters = { ...EMPTY_FILTERS, dateFrom: "2035-01-01", dateTo: "2035-01-01" };
    const from = encodeURIComponent(new Date(2035, 0, 1).toISOString());
    const to = encodeURIComponent(new Date(2035, 0, 2).toISOString());
    expect(buildEventsPath(1, "", filters)).toBe(`/api/events?page=1&from=${from}&to=${to}`);
  });
});
