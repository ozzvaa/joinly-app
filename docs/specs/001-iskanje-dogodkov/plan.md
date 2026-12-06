# 001 – Iskanje dogodkov (plan)

Specifikacija: [spec.md](spec.md)

## Tehnični pristop

Iskanje se izvaja na **backendu** kot razširitev obstoječe rute `GET /api/events`, ker je seznam ostranjen (12 na stran) – filtriranje samo na frontendu bi iskalo le po trenutni strani. Arhitektura ostane po ADR 0001 (REST API), dostop do baze po ADR 0005 (`pg`, parametrizirane poizvedbe). Avtentikacija/avtorizacija se ne spreminja (ruta ostane javna – iskanje je dostopno tudi gostom, ADR 0006/0007). Nove odvisnosti, sprememba sheme ali nov ADR niso potrebni.

## Backend – `backend/src/routes/events.ts`

1. Pomožna funkcija `parseSearchQuery(raw: unknown): string | null`
   - vrne `null`, če `raw` ni niz ali je po `trim()` krajši od 3 znakov (FZ-3, AC-3);
   - sicer vrne obrezan niz.
2. Pomožna funkcija `escapeLikePattern(value: string): string`, ki ubeži `\`, `%` in `_` (FZ-7, AC-7).
3. V `GET /` zgradi skupni pogoj `WHERE`:
   - osnova: `e.status = 'published' AND e.starts_at > now()`;
   - če je iskanje aktivno: `AND e.title ILIKE $n ESCAPE '\'` s parametrom `%<ubežen niz>%` (CockroachDB podpira `ILIKE` → neobčutljivo na velike/male črke, FZ-4).
   - Isti pogoj in parametri se uporabijo v poizvedbi za `count(*)` in v poizvedbi za seznam, da `totalPages` ustreza zadetkom (AC-6). Števčna poizvedba dobi alias `e` (`FROM events e`).
   - `LIMIT`/`OFFSET` ostaneta parametra z ustrezno številko.
4. Oblika odgovora se ne spremeni (FZ-8).

## Frontend

### `frontend/src/utils/search.ts` (nov) + `search.test.ts`
- `MIN_SEARCH_LENGTH = 3`, `SEARCH_DEBOUNCE_MS = 300`
- `normalizeSearch(input: string): string` – vrne obrezan niz, če ima vsaj 3 znake, sicer `""` (ista logika kot backend, FZ-3).
- `buildEventsPath(page: number, search: string): string` – vrne `/api/events?page=N` oz. `/api/events?page=N&q=<encodeURIComponent>` (le pri neprazni iskalni vrednosti).

### `frontend/src/pages/EventsPage.tsx`
- Nova stanja: `searchInput` (vsebina polja) in `search` (uveljavljen iskalni niz).
- Nad seznamom (pod naslovom „Dogodki“) obrazec `<form role="search">` z `<input type="search" placeholder="Išči dogodke">` in gumbom „Išči“ (AC-1, FZ-1).
- Iskanje med tipkanjem (FZ-2): `useEffect` na `searchInput` nastavi `setTimeout` (`SEARCH_DEBOUNCE_MS = 300`), ki izvede `applySearch(normalizeSearch(searchInput))`; ob naslednjem pritisku tipke se časovnik počisti. `applySearch` nastavi `search` in `setPage(1)` samo, če se uveljavljeni niz spremeni (FZ-5) – tako dodajanje presledkov ali vnos pod 3 znake pri že praznem iskanju ne sproži nove zahteve.
- `onSubmit` (klik „Išči“ ali Enter): `preventDefault` in takojšen `applySearch(...)`.
- `useEffect` za nalaganje je odvisen od `[page, search]` in kliče `apiUrl(buildEventsPath(page, search))`. Uporablja `AbortController` (prekliče prejšnjo zahtevo ob novi), da hitrejši starejši odgovor ne prepiše novejšega (FZ-2).
- Prazno stanje: če `search` ni prazen → „Ni zadetkov“ (AC-4), sicer „Trenutno ni objavljenih dogodkov.“ (AC-5).
- Iskalno polje je vidno tudi med nalaganjem in pri praznem rezultatu, da lahko uporabnik spremeni iskanje.

### `frontend/src/index.css`
- Razred `.search-bar` (vrstica: input raztegnjen, gumb desno), skladno z obstoječim slogom `.form input` in `.btn`.

## Testi

- **Backend** (`backend/tests/api.test.ts`, mock `pool.query`):
  - `GET /api/events?q=Pohod` → v poizvedbah je `ILIKE`, parameter `%Pohod%`; vrnjen seznam in `totalPages` iz mock rezultatov (AC-2, AC-6).
  - `q` z manj kot 3 znaki (`po`, `"  ab  "`) → poizvedbe brez `ILIKE` in brez iskalnega parametra (AC-3).
  - `q=50%_off` → parameter `%50\%\_off%` (AC-7).
  - Brez `q` → obstoječe obnašanje (regresija US-03).
- **Frontend** (`frontend/src/utils/search.test.ts`): `normalizeSearch` (prag 3 znakov, trim) in `buildEventsPath` (kodiranje, izpust `q`).
  Komponentnih testov ni, ker frontend nima React Testing Library/jsdom; dodajanje bi pomenilo nove odvisnosti in spremembo konfiguracije (izven obsega brez potrditve).
- **Ročno preverjanje** v brskalniku: AC-1 – AC-5, posebej osvežitev med tipkanjem brez klika in iskanje kot gost (neprijavljen).

## Preslikava AC → izvedba

| AC | Izvedba | Preverjanje |
|---|---|---|
| AC-1 | obrazec v `EventsPage` | ročno |
| AC-2 | `ILIKE` v backendu, `buildEventsPath` | backend test, frontend unit test, ročno |
| AC-3 | `parseSearchQuery`, `normalizeSearch` | backend test, frontend unit test |
| AC-4 | prazno stanje v `EventsPage` | ročno |
| AC-5 | prazno stanje v `EventsPage` | ročno |
| AC-6 | skupni `WHERE` za count + seznam | backend test |
| AC-7 | parametrizirana poizvedba, `escapeLikePattern` | backend test |

## Tveganja

- `ILIKE '%…%'` ne uporablja indeksa → pri velikem številu dogodkov počasneje; za obseg projekta sprejemljivo, indeks bi zahteval spremembo sheme (izven obsega).
- Iskanje med tipkanjem pošlje več zahtev; debounce (300 ms) in preklic prejšnje zahteve to omejita.
- Primerjava velikih/malih črk za šumnike (č, š, ž) je odvisna od `ILIKE` v CockroachDB (Unicode-aware lower-case); preveri se ročno.
