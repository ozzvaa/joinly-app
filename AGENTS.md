# AGENTS.md

Navodila za AI agente, ki delajo v repozitoriju **Joinly** (spletna aplikacija za iskanje, organizacijo in prijavo na dogodke).
Sklad: React + TypeScript + Vite (frontend), Node.js + Express 5 + TypeScript (backend), CockroachDB prek `pg`, JWT v httpOnly piškotku, Vitest, ESLint. Node.js 22 (kot v CI).

## Ukazi

Frontend in backend sta ločena npm projekta – ukaze poganjaj v ustrezni mapi.

| Namen | Backend (`cd backend`) | Frontend (`cd frontend`) |
|---|---|---|
| Namestitev | `npm ci` (oz. `npm install`) | `npm ci` (oz. `npm install`) |
| Razvojni zagon | `npm run dev` → http://localhost:3000 | `npm run dev` → http://localhost:5173 |
| Lint | `npm run lint` | `npm run lint` |
| Testi | `npm test` | `npm test` |
| Testi s pokritostjo | `npm run test:coverage` | `npm run test:coverage` |
| Build | `npm run build` (tsc → `dist/`) | `npm run build` (tsc -b + vite build) |

Lokalna baza in okolje (iz korena repozitorija):

```bash
cp .env.example .env        # samo prvič
docker compose up -d        # CockroachDB na :26257, admin UI na :8081
docker compose down -v      # ponastavitev baze (izbriše podatke)
```

Vite v razvoju preusmeri `/api` na `http://localhost:3000`. Backend bere `.env` iz korena repozitorija.
Testi ne potrebujejo baze (backend v testih mocka `pool` iz `src/db`).

E2E-testi (`cd e2e`, Playwright): `npm ci`, prvič `npx playwright install chromium`, nato `npm test`. Aplikacija mora teči na http://localhost:5173 (`docker compose up -d`); testi pišejo v lokalno bazo.

MCP strežnik (`cd mcp-server`, Python ≥ 3.11, podrobnosti v `mcp-server/README.md`):

| Namen | Ukaz (Windows: `.venv/Scripts/…`, Linux/macOS: `.venv/bin/…`) |
|---|---|
| Namestitev | `python -m venv .venv` in `.venv/Scripts/pip install -e ".[dev]"` |
| Lint | `.venv/Scripts/python -m ruff check .` in `.venv/Scripts/python -m ruff format --check .` |
| Testi | `.venv/Scripts/python -m pytest` (ne potrebujejo backenda ali baze) |

## Struktura projekta

```
backend/
  src/app.ts            Express aplikacija, registracija rut pod /api/*
  src/index.ts          zagon strežnika
  src/db.ts             pg Pool (DATABASE_URL)
  src/middleware/auth.ts  readUser / requireAuth (JWT iz piškotka)
  src/routes/           auth, categories, events, participations, users
  src/types/            razširitve tipov (express.d.ts)
  tests/                Vitest + supertest testi API-ja
frontend/
  src/pages/            strani (ena komponenta na stran, *Page.tsx)
  src/components/       ponovno uporabne komponente
  src/context/          AuthContext
  src/utils/            api.ts (apiUrl), format.ts + testi
  src/types.ts          skupni TS tipi za podatke iz API-ja
  src/constants.ts      konstante (npr. regije, težavnosti)
e2e/
  tests/                Playwright testi glavnih uporabniških tokov (*.spec.ts) + helpers.ts
mcp-server/             MCP strežnik v Pythonu (uradni SDK mcp), kliče REST API kot račun agenta
  run.mjs               zaganjalnik za .mcp.json (Node; najde .venv)
  src/joinly_mcp/       server.py (orodja, viri), client.py (HTTP + prijava), config.py (okolje)
  tests/                pytest (MCP klient v procesu, httpx.MockTransport)
db/                     SQL shema (001_schema.sql) in seed (002_seed.sql)
docs/                   projektna dokumentacija, ADR-ji, wireframi
.github/workflows/      CI/CD (lint, test, build, deploy na Vercel)
vercel.json             konfiguracija produkcijske namestitve
```

## Dokumentacija – kdaj jo prebrati

- `docs/05-uporabniske-zgodbe.md` – uporabniške zgodbe (US-xx) z acceptance kriteriji.
  **Preberi pred implementacijo ali spreminjanjem funkcionalnosti**; obnašanje in sporočila naj se ujemajo s kriteriji.
- `docs/adr/` – arhitekturne odločitve (ADR 0001–0009).
  **Preberi pred spremembami arhitekture, odvisnosti, avtentikacije/avtorizacije ali dostopa do baze.**
  Nova pomembna odločitev → nov ADR po `docs/adr/adr-template.md` (naslednja številka).
- `docs/03-podatkovni-model.md` – podatkovni model; preberi pred delom s SQL poizvedbami ali shemo.
- `docs/04-arhitektura-in-tehnoloski-sklad.md` – arhitektura in tehnologije.
- `docs/02-funkcionalnosti-in-obseg.md` – kaj je (in kaj ni) v obsegu projekta.
- `docs/06-wireframes.md` + `docs/wireframes/` – izgled strani; preberi pri delu na UI.

## Konvencije kodiranja

Splošno:
- TypeScript povsod, brez `any`, kjer se mu je mogoče izogniti.
- Dvojni narekovaji, podpičja, zamik 2 presledka (sledi obstoječi kodi).
- Uporabniku vidna besedila in sporočila o napakah so **v slovenščini** (npr. `"Izpolnite vsa polja."`).
  Imena spremenljivk, funkcij in testov so v angleščini.
- Ne dodajaj novih odvisnosti brez razloga; večje dodatke utemelji (po potrebi ADR).

Backend:
- Vsaka ruta je svoj `Router` v `src/routes/<vir>.ts` (ime vira v množini, male črke), registriran v `app.ts` pod `/api/<vir>`.
- SQL samo s parametriziranimi poizvedbami (`pool.query("... WHERE id = $1", [id])`) – nikoli z lepljenjem nizov.
- Stolpci v bazi so `snake_case`, JSON v odgovorih API-ja je `camelCase`.
- Napake vračaj kot `res.status(4xx).json({ error: "..." })`.
- Zaščitene rute uporabljajo `requireAuth`; preverjanje lastništva/vlog po ADR 0007.

Frontend:
- Komponente in strani: funkcijske komponente, `export default function ImeKomponente()`, datoteke v `PascalCase.tsx`; strani se končajo s `Page`.
- Klici API-ja vedno prek `apiUrl()` iz `src/utils/api.ts`.
- Tipi za podatke iz API-ja v `src/types.ts` (`import type { ... }`).
- Pomožne funkcije v `camelCase` v `src/utils/`.

Testi:
- Backend: `backend/tests/*.test.ts`, supertest proti `app`, baza mockana z `vi.mock("../src/db", ...)`.
- Frontend: testi ob datoteki (`*.test.ts` poleg modula).
- Ob novi ali spremenjeni logiki dodaj oz. posodobi teste.

## Obvezno pred oddajo spremembe

Preden spremembo predaš (commit, PR ali zaključek naloge), **za vsak projekt, ki si ga spremenil**, poženi:

```bash
npm run lint
npm test
```

(po potrebi še `npm run build` za preverjanje tipov). Vse mora biti uspešno – enako preverja CI.
Za spremembe v `mcp-server/` poženi `ruff check`, `ruff format --check` in `pytest` (ukazi zgoraj); CI jih ne poganja.
Če kaj pade, napako odpravi; če je ne moreš, to jasno sporoči uporabniku z izpisom napake. Nikoli ne izklapljaj lint pravil ali preskakuj testov, da bi prišel skozi.

## Senzorji in varnostne omejitve (Claude Code)

Konfiguracija je v `.claude/settings.json` (commitana, velja za vse v ekipi).

**Hook po urejanju kode** – `.claude/hooks/lint-changed-file.mjs` se sproži po vsakem `Edit`/`Write`:
- za `.ts/.tsx/.js/.jsx/.mjs/.cjs` datoteke v `backend/` ali `frontend/` zažene `eslint --fix` s konfiguracijo tega projekta;
- preostale napake vrne agentu (izhodna koda 2), da jih popravi, preden nadaljuje;
- ne nadomešča ukazov iz razdelka „Obvezno pred oddajo spremembe“ – hook preveri samo eno datoteko, `npm run lint` in `npm test` je še vedno treba zagnati.

**Prepovedano agentu** (`permissions.deny`; pravilo prepoved vedno prevlada nad dovoljenjem):

| Kategorija | Pravila |
|---|---|
| Skrivnosti (branje in pisanje) | `.env`, `.env.local`, `.env.development`, `.env.production`, `.env.test`, `.env.*.local`, `.neon` (dovoljen je samo `.env.example`) |
| Zasebni ključi | `*.pem`, `*.key`, `id_rsa*`, `id_ed25519*`, `~/.ssh/**` |
| Nevarni ukazi (Bash in PowerShell) | `rm -rf` / `rm -fr` / `Remove-Item -Recurse`, `git push --force` / `-f` (tudi `--force-with-lease`), `git reset --hard`, `git clean -f` |

Omejitve:
- Pravila za datoteke veljajo za orodja Claude Code (Read/Edit/Write in preusmeritve v lupini) ter za `cat` posameznih `.env` datotek; drugih načinov branja v lupini (npr. `node -e`) ne pokrijejo v celoti. Zato pravilo „Nikoli ne izpisuj skrivnosti“ spodaj ostaja obvezno.
- Prepovedi so v projektnih nastavitvah; posameznik jih lahko zaostri v `.claude/settings.local.json` (ni v gitu), omili pa jih ne more, ker prepoved prevlada.

## MCP strežniki

| Orodje | Datoteka | Strežnik | Namen |
|---|---|---|---|
| Claude Code | `.mcp.json` | `playwright` (`@playwright/mcp`, lokalno prek `npx`) | upravljanje brskalnika: ročno preverjanje UI in acceptance kriterijev na http://localhost:5173 |
| Claude Code | `.mcp.json` | `joinly` (`node mcp-server/run.mjs`, lokalno prek stdio) | uporaba aplikacije prek API-ja kot račun agenta: iskanje/filtriranje dogodkov, profil, ustvarjanje dogodkov, prijava/odjava |
| Codex | `.codex/config.toml` | `Neon` (HTTP, OAuth) | dostop do Neon baze |

- Playwright ne potrebuje tokenov ali gesel; teče z `--isolated` (začasni profil brskalnika, brez piškotkov uporabnika). Potrebuje Node.js in nameščen Chrome.
- Ob prvem zagonu Claude Code v repozitoriju strežnik odobri (`claude mcp list` pokaže stanje; ob zagonu `claude` potrdi „playwright“).
- Uporaba: zaženi aplikacijo (`docker compose up -d`), nato agentu naroči npr. „Z Playwright MCP preveri iskanje na strani Dogodki“.
- `joinly` potrebuje nameščen `mcp-server/.venv` in poverilnice računa agenta (`JOINLY_AGENT_EMAIL`, `JOINLY_AGENT_PASSWORD`, neobvezno `JOINLY_API_URL`) v okolju ali v `mcp-server/.env` (ni v gitu; agent je ne bere). Pisalna orodja spreminjajo podatke v bazi, na katero kaže `JOINLY_API_URL` – pred uporabo na produkciji vprašaj uporabnika.
- Tokenov in gesel nikoli ne zapisuj v `.mcp.json` ali `.codex/config.toml`; za strežnike, ki jih potrebujejo, uporabi OAuth ali okoljske spremenljivke (`"env": { "TOKEN": "${TOKEN}" }`).

## Ne spreminjaj brez izrecne potrditve uporabnika

- `db/` – SQL shema in seed (migracije baze). Spremembe sheme vplivajo na obstoječe podatke in produkcijo.
- `.github/workflows/` – CI/CD cevovod in deploy.
- Konfiguracije okolja: `.env`, `.env.example`, `docker-compose.yml`, `vercel.json`.
- `.codex/`, `.agents/`, `.claude/`, `.mcp.json`, `skills-lock.json` – konfiguracija agentov in orodij.
- `package.json` odvisnosti in `package-lock.json` (dodajanje/posodabljanje paketov).
- Konfiguracije orodij: `tsconfig*.json`, `eslint.config.*`, `vite.config.ts`, `vitest.config.mts`.
- Obstoječi ADR-ji v `docs/adr/` (sprejete odločitve se ne prepisujejo; dodaj nov ADR).

Nikoli ne izpisuj in ne commitaj skrivnosti iz `.env` (npr. `JWT_SECRET`, `DATABASE_URL`).
Ne commitaj in ne pushaj brez prošnje uporabnika; ne delaj na veji `main` neposredno.