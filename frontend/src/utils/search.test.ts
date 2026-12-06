import { describe, expect, it } from "vitest";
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
});
