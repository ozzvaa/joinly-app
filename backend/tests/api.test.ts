import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("../src/db", () => ({ pool: { query } }));

import app from "../src/app";

process.env.JWT_SECRET = "test-secret";

// Testna skrivnost, ne prava poverilnica.
// nosemgrep: javascript.jsonwebtoken.security.jwt-hardcode.hardcoded-jwt-secret
const token = jwt.sign({ id: "user-1", role: "user" }, process.env.JWT_SECRET);

describe("POST /api/auth/register validation", () => {
  beforeEach(() => query.mockReset());

  it("rejects missing registration fields", async () => {
    const response = await request(app).post("/api/auth/register").send({});
    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Izpolnite vsa polja.");
    expect(query).not.toHaveBeenCalled();
  });

  it("rejects an invalid email", async () => {
    const response = await request(app).post("/api/auth/register").send({
      displayName: "Ana", email: "not-an-email", password: "password1", passwordConfirm: "password1",
    });
    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Epoštni naslov ni veljaven.");
  });

  it("rejects a password shorter than eight characters", async () => {
    const response = await request(app).post("/api/auth/register").send({
      displayName: "Ana", email: "ana@example.com", password: "short", passwordConfirm: "short",
    });
    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Geslo mora imeti vsaj 8 znakov.");
  });

  it("rejects passwords that do not match", async () => {
    const response = await request(app).post("/api/auth/register").send({
      displayName: "Ana", email: "ana@example.com", password: "password1", passwordConfirm: "password2",
    });
    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Gesli se ne ujemata.");
  });

  it("returns unauthorized for an unknown login", async () => {
    query.mockResolvedValueOnce({ rows: [] });
    const response = await request(app).post("/api/auth/login").send({
      email: "unknown@example.com", password: "password1",
    });
    expect(response.status).toBe(401);
  });
});

describe("Event API validation", () => {
  it("returns 404 for an invalid event UUID", async () => {
    const response = await request(app).get("/api/events/not-a-uuid");
    expect(response.status).toBe(404);
    expect(response.body.error).toBe("Dogodek ne obstaja.");
    expect(query).not.toHaveBeenCalled();
  });

  it("rejects creation when event fields are missing", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Cookie", `token=${token}`)
      .send({});
    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Izpolnite vsa polja.");
    expect(query).not.toHaveBeenCalled();
  });

  it("requires authentication to create an event", async () => {
    const response = await request(app).post("/api/events").send({});
    expect(response.status).toBe(401);
  });

  it("rejects an event that starts in the past", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Cookie", `token=${token}`)
      .send(validEvent({ startsAt: "2020-01-01T10:00:00.000Z", endsAt: "2020-01-01T11:00:00.000Z" }));
    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Začetek dogodka ne sme biti v preteklosti.");
  });

  it("rejects an event whose end is before its start", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Cookie", `token=${token}`)
      .send(validEvent({ startsAt: "2035-01-01T12:00:00.000Z", endsAt: "2035-01-01T11:00:00.000Z" }));
    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Konec dogodka mora biti po začetku.");
  });

  it("rejects a capacity below one", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Cookie", `token=${token}`)
      .send(validEvent({ capacity: -1 }));
    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Število udeležencev mora biti vsaj 1.");
  });

  it("rejects an unsupported event difficulty", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Cookie", `token=${token}`)
      .send(validEvent({ difficulty: "nemogoče" }));
    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Neveljavna težavnost.");
  });
});

describe("GET /api/events search", () => {
  beforeEach(() => query.mockReset());

  function mockEventList(total: number, rows: Record<string, unknown>[] = []) {
    query.mockResolvedValueOnce({ rows: [{ total }] });
    query.mockResolvedValueOnce({ rows });
  }

  const eventRow = {
    id: "event-1", title: "Jutranji pohod na Šmarno goro", location_name: "Šmarna gora",
    region: "Osrednjeslovenska", starts_at: "2035-01-01T08:00:00.000Z", difficulty: "lahko",
    capacity: 10, category_name: "Pohodništvo", participant_count: 2,
  };

  it("filters events by title case-insensitively and paginates the matches", async () => {
    mockEventList(13, [eventRow]);

    const response = await request(app).get("/api/events?q=POHOD&page=2");

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].title).toBe("Jutranji pohod na Šmarno goro");
    expect(response.body.page).toBe(2);
    expect(response.body.totalPages).toBe(2);

    const [countSql, countParams] = query.mock.calls[0];
    expect(countSql).toContain("e.title ILIKE $1");
    expect(countParams).toEqual(["%POHOD%"]);

    const [listSql, listParams] = query.mock.calls[1];
    expect(listSql).toContain("e.title ILIKE $1");
    expect(listSql).toContain("ORDER BY e.starts_at ASC");
    expect(listSql).toContain("LIMIT $2 OFFSET $3");
    expect(listParams).toEqual(["%POHOD%", 12, 12]);
  });

  it("trims the search query before matching", async () => {
    mockEventList(0);

    await request(app).get("/api/events").query({ q: "  pohod  " });

    expect(query.mock.calls[0][1]).toEqual(["%pohod%"]);
  });

  it.each(["po", "  ab  ", ""])("ignores a search query shorter than three characters (%j)", async (q) => {
    mockEventList(0);

    const response = await request(app).get("/api/events").query({ q });

    expect(response.status).toBe(200);
    const [countSql, countParams] = query.mock.calls[0];
    expect(countSql).not.toContain("ILIKE");
    expect(countParams).toEqual([]);
    const [listSql, listParams] = query.mock.calls[1];
    expect(listSql).not.toContain("ILIKE");
    expect(listParams).toEqual([12, 0]);
  });

  it("escapes LIKE wildcards so they match literally", async () => {
    mockEventList(0);

    await request(app).get("/api/events").query({ q: "50%_off\\" });

    expect(query.mock.calls[0][1]).toEqual(["%50\\%\\_off\\\\%"]);
    expect(query.mock.calls[0][0]).toContain("ESCAPE '\\'");
  });

  it("returns an empty list when nothing matches", async () => {
    mockEventList(0);

    const response = await request(app).get("/api/events?q=neobstojec");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ events: [], page: 1, totalPages: 1 });
  });

  it("lists all events without a search query", async () => {
    mockEventList(1, [eventRow]);

    const response = await request(app).get("/api/events");

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);
    expect(query.mock.calls[0][0]).not.toContain("ILIKE");
    expect(query.mock.calls[1][1]).toEqual([12, 0]);
  });
});

describe("GET /api/events filters", () => {
  beforeEach(() => query.mockReset());

  const categoryId = "11111111-1111-4111-8111-111111111111";
  const freeSpotsCondition = "e.capacity > (SELECT count(*) FROM participations p";

  function mockEventList(total = 0) {
    query.mockResolvedValueOnce({ rows: [{ total }] });
    query.mockResolvedValueOnce({ rows: [] });
  }

  it.each([
    [{ categoryId }, "e.category_id = $1", categoryId],
    [{ region: "Gorenjska" }, "e.region = $1", "Gorenjska"],
    [{ difficulty: "zahtevno" }, "e.difficulty = $1", "zahtevno"],
    [{ from: "2035-01-01T00:00:00.000Z" }, "e.starts_at >= $1", new Date("2035-01-01T00:00:00.000Z")],
    [{ to: "2035-01-02T00:00:00.000Z" }, "e.starts_at < $1", new Date("2035-01-02T00:00:00.000Z")],
  ])("applies the %j filter to both queries", async (params, condition, value) => {
    mockEventList();

    const response = await request(app).get("/api/events").query(params);

    expect(response.status).toBe(200);
    const [countSql, countParams] = query.mock.calls[0];
    expect(countSql).toContain(condition);
    expect(countParams).toEqual([value]);
    const [listSql, listParams] = query.mock.calls[1];
    expect(listSql).toContain(condition);
    expect(listParams).toEqual([value, 12, 0]);
  });

  it("combines the search query with all filters and paginates the matches", async () => {
    mockEventList(25);

    const response = await request(app).get("/api/events").query({
      q: "pohod", categoryId, region: "Gorenjska", difficulty: "lahko",
      from: "2035-01-01T00:00:00.000Z", to: "2035-01-08T00:00:00.000Z", freeOnly: "true", page: "3",
    });

    expect(response.status).toBe(200);
    expect(response.body.totalPages).toBe(3);
    const [countSql, countParams] = query.mock.calls[0];
    const [listSql, listParams] = query.mock.calls[1];
    for (const sql of [countSql, listSql]) {
      expect(sql).toContain("e.status = 'published' AND e.starts_at > now()");
      expect(sql).toContain("e.title ILIKE $1");
      expect(sql).toContain("e.category_id = $2");
      expect(sql).toContain("e.region = $3");
      expect(sql).toContain("e.difficulty = $4");
      expect(sql).toContain("e.starts_at >= $5");
      expect(sql).toContain("e.starts_at < $6");
      expect(sql).toContain(freeSpotsCondition);
    }
    const filterParams = [
      "%pohod%", categoryId, "Gorenjska", "lahko",
      new Date("2035-01-01T00:00:00.000Z"), new Date("2035-01-08T00:00:00.000Z"),
    ];
    expect(countParams).toEqual(filterParams);
    expect(listSql).toContain("ORDER BY e.starts_at ASC");
    expect(listSql).toContain("LIMIT $7 OFFSET $8");
    expect(listParams).toEqual([...filterParams, 12, 24]);
  });

  it("only restricts to events with free spots when freeOnly is true", async () => {
    mockEventList();
    await request(app).get("/api/events?freeOnly=true");
    expect(query.mock.calls[0][0]).toContain(freeSpotsCondition);
    expect(query.mock.calls[0][0]).toContain("p.status = 'registered'");

    query.mockReset();
    mockEventList();
    await request(app).get("/api/events?freeOnly=false");
    expect(query.mock.calls[0][0]).not.toContain(freeSpotsCondition);
  });

  it("ignores empty filter parameters", async () => {
    mockEventList();

    const response = await request(app).get("/api/events?categoryId=&region=%20&difficulty=&from=&to=");

    expect(response.status).toBe(200);
    expect(query.mock.calls[0][1]).toEqual([]);
    expect(query.mock.calls[1][1]).toEqual([12, 0]);
  });

  it.each([
    [{ categoryId: "not-a-uuid" }, "Neveljavna kategorija."],
    [{ difficulty: "ekstremno" }, "Neveljavna težavnost."],
    [{ from: "ni-datum" }, "Neveljaven datum."],
    [{ to: "2035-13-45" }, "Neveljaven datum."],
    [{ from: "2035-01-10T00:00:00.000Z", to: "2035-01-01T00:00:00.000Z" }, "Datum od ne sme biti po datumu do."],
  ])("rejects invalid filter %j without querying the database", async (params, error) => {
    const response = await request(app).get("/api/events").query(params);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error });
    expect(query).not.toHaveBeenCalled();
  });
});

function validEvent(overrides: Record<string, unknown> = {}) {
  return {
    title: "Pohod", description: "Kratek pohod", categoryId: "category-1",
    locationName: "Ljubljana", region: "Osrednjeslovenska",
    startsAt: "2035-01-01T10:00:00.000Z", endsAt: "2035-01-01T12:00:00.000Z",
    difficulty: "lahko", capacity: 10, ...overrides,
  };
}
