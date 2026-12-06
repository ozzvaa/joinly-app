# 002 – Filtriranje dogodkov (naloge)

Specifikacija: [spec.md](spec.md) · Plan: [plan.md](plan.md)

## Backend

- [x] T1 V `backend/src/routes/events.ts` dodaj `buildEventListFilter` (osnovni pogoj, `q`, `categoryId`, `region`, `difficulty`, `from`, `to`, `freeOnly`) z validacijo in sporočili iz FZ-10. — AC-2, AC-3, AC-4, AC-10
- [x] T2 `GET /api/events` preklopi na `buildEventListFilter`: ob napaki `400 { error }` brez poizvedbe, sicer isti `where`/`params` za count in seznam. — AC-9, AC-10
- [x] T3 Testi v `backend/tests/api.test.ts`: posamezni filtri, kombinacija z `q`, `freeOnly`, prazni parametri, neveljavne vrednosti (`400`, brez poizvedbe); obstoječi testi iskanja ostanejo zeleni. — AC-2, AC-3, AC-4, AC-9, AC-10

## Frontend

- [x] T4 V `frontend/src/types.ts` dodaj `Category` in `EventFilters`; `EventForm.tsx` uporabi skupni `Category`. — AC-1
- [x] T5 Ustvari `frontend/src/utils/filters.ts` (`EMPTY_FILTERS`, `hasActiveFilters`, `validateFilters`, `dayStartIso`, `filterParams`) in razširi `buildEventsPath` v `search.ts` z neobveznimi filtri. — AC-3, AC-4, AC-7, AC-8
- [x] T6 Testi `frontend/src/utils/filters.test.ts` in razširitev `search.test.ts`. — AC-3, AC-4, AC-7, AC-8
- [x] T7 Ustvari komponento `frontend/src/components/EventFilters.tsx` (polja, „Uporabi filtre“, „Počisti“, prikaz napake). — AC-1
- [x] T8 V `EventsPage.tsx` naloži kategorije, dodaj osnutek in uveljavljene filtre, `applyFilters` (validacija, 1. stran), `clearFilters` (ohrani iskanje), filtre v `buildEventsPath`, prazno stanje „Ni zadetkov“ pri aktivnih filtrih, postavitev s stolpcem filtrov. — AC-1, AC-2, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9
- [x] T9 Sloge `.events-layout`, `.filters`, `.checkbox` dodaj v `frontend/src/index.css`. — AC-1

## Preverjanje

- [x] T10 `backend`: `npm run lint`, `npm test`, `npm run build`.
- [x] T11 `frontend`: `npm run lint`, `npm test`, `npm run build`.
- [ ] T12 Ročno preverjanje AC-1 – AC-9 v brskalniku (Playwright MCP, lokalna baza), kot gost in kot prijavljen uporabnik.
  - Delno (odprto samo preverjanje kot prijavljen uporabnik):
  - API preverjen proti lokalni CockroachDB: vsak filter posebej, kombinacije z `q`, neveljavne vrednosti (`400`).
  - UI preverjen s Playwright MCP kot gost: AC-1, AC-2, AC-3 (vključujoč datum), AC-4, AC-5 (iskanje ostane), AC-6, AC-7, AC-8.
  - Ni preverjeno ročno: izločanje polnega dogodka (v lokalni bazi ni polnega dogodka; pokrito z backend testom in izvedbo SQL proti bazi) in prikaz kot prijavljen uporabnik (ista komponenta, filtri niso odvisni od prijave).
