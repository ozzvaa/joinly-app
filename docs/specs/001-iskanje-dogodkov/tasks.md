# 001 – Iskanje dogodkov (naloge)

Specifikacija: [spec.md](spec.md) · Plan: [plan.md](plan.md)

## Backend

- [x] T1 V `backend/src/routes/events.ts` dodaj `parseSearchQuery` (trim, prag 3 znakov) in `escapeLikePattern` (`\`, `%`, `_`). — AC-3, AC-7
- [x] T2 V `GET /api/events` zgradi skupni pogoj `WHERE` z neobveznim `e.title ILIKE $n ESCAPE '\'` in ga uporabi v count in seznamski poizvedbi; prilagodi številke parametrov za `LIMIT`/`OFFSET`. — AC-2, AC-6, AC-7
- [x] T3 Testi v `backend/tests/api.test.ts`: iskanje z zadetki (parameter `%Pohod%`, `ILIKE` v SQL, `totalPages`), `q` < 3 znake se ignorira, ubežanje `%`/`_`, regresija brez `q`. — AC-2, AC-3, AC-6, AC-7

## Frontend

- [x] T4 Ustvari `frontend/src/utils/search.ts` (`MIN_SEARCH_LENGTH`, `SEARCH_DEBOUNCE_MS`, `normalizeSearch`, `buildEventsPath`). — AC-2, AC-3
- [x] T5 Ustvari `frontend/src/utils/search.test.ts` z unit testi za obe funkciji. — AC-2, AC-3
- [x] T6 V `EventsPage.tsx` dodaj iskalni obrazec (polje „Išči dogodke“ + gumb „Išči“), stanji `searchInput`/`search`, iskanje med tipkanjem z debounce 300 ms (Enter/gumb takoj), ponastavitev na 1. stran, klic API-ja prek `apiUrl(buildEventsPath(...))` z `AbortController`. — AC-1, AC-2, AC-3
- [x] T7 V `EventsPage.tsx` loči prazni stanji: „Ni zadetkov“ pri aktivnem iskanju, sicer „Trenutno ni objavljenih dogodkov.“. — AC-4, AC-5
- [x] T8 Dodaj sloge `.search-bar` v `frontend/src/index.css`. — AC-1

## Preverjanje

- [x] T9 `backend`: `npm run lint`, `npm test`, `npm run build`.
- [x] T10 `frontend`: `npm run lint`, `npm test`, `npm run build`.
- [ ] T11 Ročno preverjanje AC-1 – AC-5 v brskalniku (lokalna baza z vsaj enim dogodkom), kot gost in kot prijavljen uporabnik, z iskanjem med tipkanjem.
  - Delno: API je preverjen proti lokalni CockroachDB (velike/male črke, šumniki, prag 3 znakov, `%`/`_`, „brez zadetkov“). Preverjanje UI v brskalniku je še odprto.
