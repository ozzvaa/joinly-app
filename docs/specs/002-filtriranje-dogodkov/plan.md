# 002 – Filtriranje dogodkov (plan)

Specifikacija: [spec.md](spec.md)

## Tehnični pristop

Filtriranje se izvaja na **backendu** kot razširitev rute `GET /api/events`, enako kot iskanje (001): seznam je ostranjen po 12, zato filtriranje samo na frontendu ne bi bilo pravilno. Arhitektura ostane po ADR 0001 (REST API), dostop do baze po ADR 0005 (`pg`, parametrizirane poizvedbe). Ruta ostane javna (ADR 0006/0007, odločitvi O2). Nove odvisnosti, sprememba sheme ali nov ADR niso potrebni.

## Backend – `backend/src/routes/events.ts`

1. Nova izvožena funkcija `buildEventListFilter(query): { where: string; params: unknown[] } | { error: string }`, ki zbere vse pogoje seznama:
   - osnova: `e.status = 'published' AND e.starts_at > now()`;
   - `q` → obstoječi `e.title ILIKE $n ESCAPE '\'` (premik obstoječe logike, obnašanje nespremenjeno);
   - `categoryId` → preveri `UUID_REGEX`, sicer napaka „Neveljavna kategorija.“; pogoj `e.category_id = $n`;
   - `region` → obrezan neprazen niz; pogoj `e.region = $n`;
   - `difficulty` → preveri proti `DIFFICULTIES`, sicer „Neveljavna težavnost.“; pogoj `e.difficulty = $n`;
   - `from` / `to` → `new Date(...)`; neveljaven → „Neveljaven datum.“; `from > to` → „Datum od ne sme biti po datumu do.“; pogoja `e.starts_at >= $n` in `e.starts_at < $n` (parametra kot `Date`);
   - `freeOnly === "true"` → `e.capacity > (SELECT count(*) FROM participations p WHERE p.event_id = e.id AND p.status = 'registered')`.
   - Prazni ali manjkajoči parametri (in parametri, ki niso niz, npr. ponovljeni `?region=a&region=b`) se obravnavajo kot nenastavljeni, razen `categoryId`/`difficulty`/`from`/`to`, kjer neveljavna neprazna vrednost vrne napako (FZ-10).
2. `GET /` pokliče `buildEventListFilter(req.query)`; ob napaki vrne `400 { error }` brez poizvedbe v bazo; sicer uporabi isti `where` in `params` za `count(*)` in za seznam (pravilen `totalPages`, AC-9). `LIMIT`/`OFFSET` ostaneta zadnja parametra.
3. Oblika odgovora se ne spremeni.

## Frontend

### `frontend/src/types.ts`
- Dodaj `Category { id: string; name: string }` in `EventFilters { categoryId; region; difficulty; dateFrom; dateTo: string; freeOnly: boolean }` (datumi v obliki `YYYY-MM-DD` iz `<input type="date">`).
- `EventForm.tsx` namesto lokalnega vmesnika `Category` uvozi skupni tip.

### `frontend/src/utils/filters.ts` (nov) + `filters.test.ts`
- `EMPTY_FILTERS: EventFilters`.
- `hasActiveFilters(filters): boolean`.
- `validateFilters(filters): string | null` – vrne „Datum od ne sme biti po datumu do.“, če sta oba datuma nastavljena in `dateFrom > dateTo` (FZ-7).
- `dayStartIso(date: string, offsetDays = 0): string` – začetek lokalnega dne (`new Date(y, m - 1, d + offsetDays)`) kot ISO niz (P2).
- `filterParams(filters): [string, string][]` – vrne pare ključ/vrednost samo za nastavljene filtre: `categoryId`, `region`, `difficulty`, `from = dayStartIso(dateFrom)`, `to = dayStartIso(dateTo, 1)`, `freeOnly=true`.

### `frontend/src/utils/search.ts`
- `buildEventsPath(page, search, filters = EMPTY_FILTERS)` gradi poizvedbo iz `filterParams` z `encodeURIComponent` (presledki ostanejo `%20`, kot v 001). Obstoječi klici in testi ostanejo veljavni (`/api/events?page=N[&q=...]`).

### `frontend/src/components/EventFilters.tsx` (nov)
- Nadzorovana komponenta: props `categories`, `value` (osnutek), `error`, `onChange`, `onApply`, `onClear`.
- `<form className="filters">` z naslovom „Filtri“, poljem `<select>` za kategorijo/regijo/težavnost (prva možnost „Vse …“ z vrednostjo `""`), `<input type="date">` za datuma, potrditvenim poljem „Samo dogodki s prostimi mesti“, gumbom `type="submit"` „Uporabi filtre“ in gumbom „Počisti“ (AC-1).
- Napaka (`error`) se prikaže pod gumboma v obstoječem slogu napak obrazca.

### `frontend/src/pages/EventsPage.tsx`
- Nalaganje kategorij iz `apiUrl("/api/categories")` ob prvem prikazu.
- Stanja: `filterDraft` (vrednosti polj), `filterError`; uveljavljeni filtri postanejo del `ListQuery` (`{ search, filters, page }`).
- `applyFilters`: `validateFilters(filterDraft)` → ob napaki nastavi `filterError` in ne spremeni poizvedbe (AC-7); sicer `filters = filterDraft`, `page = 1` (AC-2, AC-9).
- `clearFilters`: `filterDraft = filters = EMPTY_FILTERS`, `page = 1`, počisti napako; `search` ostane (AC-5, O3).
- Iskanje (`applySearch`) ohrani uveljavljene filtre.
- Nalaganje seznama odvisno od `[page, search, filters]` prek `buildEventsPath(page, search, filters)`.
- Prazno stanje: „Ni zadetkov“, če je `search` neprazen ali `hasActiveFilters(filters)` (AC-8); sicer obstoječe sporočilo.
- Postavitev: iskalno polje čez celo širino, pod njim `.events-layout` z `<EventFilters>` levo in seznamom/ostranjevanjem desno.

### `frontend/src/index.css`
- `.events-layout` (mreža `260px 1fr`, pod 800 px en stolpec), `.filters` (bela kartica kot na wireframu, polja čez celo širino, gumba enako široka), `.checkbox` za vrstico s potrditvenim poljem.

## Testi

- **Backend** (`backend/tests/api.test.ts`, mock `pool.query`):
  - vsak filter posebej doda pravilen pogoj in parameter v obe poizvedbi (AC-3);
  - kombinacija `q` + vseh filtrov: vsi pogoji, pravilno oštevilčeni parametri, `LIMIT`/`OFFSET` na koncu (AC-2, AC-4, AC-9);
  - `freeOnly=true` doda pogoj prostih mest, `freeOnly=false` ga ne;
  - prazni parametri (`region=`) se ignorirajo;
  - neveljavni `categoryId`, `difficulty`, `from`/`to` in `from > to` → `400` s pravilnim sporočilom, `pool.query` ni poklican (AC-10);
  - obstoječi testi iskanja ostanejo zeleni (regresija US-07).
- **Frontend** (`frontend/src/utils/filters.test.ts`, razširitev `search.test.ts`): `hasActiveFilters`, `validateFilters`, `dayStartIso` (lokalna polnoč, naslednji dan za „do“), `buildEventsPath` s filtri (samo nastavljeni parametri, kodiranje, kombinacija z `q`).
  Komponentnih testov ni (frontend nima React Testing Library/jsdom; enako kot v 001).
- **Ročno preverjanje** v brskalniku s Playwright MCP na lokalni bazi: AC-1 – AC-9, kot gost in kot prijavljen uporabnik.

## Preslikava AC → izvedba

| AC | Izvedba | Preverjanje |
|---|---|---|
| AC-1 | `EventFilters.tsx`, `EventsPage` | ročno |
| AC-2 | `buildEventListFilter`, `applyFilters` | backend test, ročno |
| AC-3 | pogoji v `buildEventListFilter`, `dayStartIso` | backend test, frontend unit test, ročno |
| AC-4 | skupni `where` z `q` | backend test, frontend unit test, ročno |
| AC-5 | `clearFilters` | ročno |
| AC-6 | ločena `filterDraft` in uveljavljeni `filters` | ročno |
| AC-7 | `validateFilters` | frontend unit test, ročno |
| AC-8 | prazno stanje s `hasActiveFilters` | frontend unit test, ročno |
| AC-9 | skupni `where` za count + seznam, `page = 1` | backend test, ročno |
| AC-10 | validacija v `buildEventListFilter` | backend test |

## Tveganja

- Pogoj prostih mest uporablja podpoizvedbo na dogodek; za obseg projekta sprejemljivo.
- Datumski filter je odvisen od časovnega pasu brskalnika (P2); za uporabnike v Sloveniji ustreza pričakovanju.
- Regije in težavnosti so podvojene v frontendu (`constants.ts`) in backendu (`DIFFICULTIES`); obstoječe stanje, ne spreminja se.
