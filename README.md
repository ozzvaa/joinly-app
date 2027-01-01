# Joinly app

[![CI/CD](https://github.com/ozzvaa/joinly-app/actions/workflows/ci-cd.yml/badge.svg?branch=main)](https://github.com/ozzvaa/joinly-app/actions/workflows/ci-cd.yml)

Joinly je spletna aplikacija za iskanje, organizacijo in prijavo na športne in druge dogodke. Uporabniki lahko pregledujejo dogodke, se nanje prijavijo, jih ocenijo ali pa ustvarijo svoje.

## Nameščena aplikacija

Aplikacija je dostopna na [joinly-app-tau.vercel.app](https://joinly-app-tau.vercel.app/).

## CI/CD cevovod

GitHub Actions ob pull requestu proti veji `main` in ob pushu na `main` zažene jobe `lint`, `test` in `build`. Job `deploy` se izvede samo ob pushu na `main`, če so vsi trije jobi uspešni. Vercelova izhodna datoteka se prenese kot artefakt iz joba `build` in objavi brez ponovne gradnje.

Job `e2e` se izvede samo ob pull requestu proti `main`. Z Docker Compose zažene aplikacijo s prazno bazo in izvede Playwright teste iz mape `e2e/`. Če kateri od testov pade, pade tudi job, videoposnetki neuspelih testov pa se naložijo kot artefakt `e2e-videos`. Jobi `lint`, `test` in `e2e` svoj izpis ob pull requestu dodajo kot komentar k PR, `e2e` ob padcu tudi povezavo do posnetkov.

## Uporabljene tehnologije

- **Frontend:** React, TypeScript, Vite
- **Backend:** Node.js, Express, TypeScript
- **Podatkovna baza:** CockroachDB
- **Avtentikacija:** JWT
- **Razvoj:** Docker, Docker Compose

## Dokumentacija

- Zasnova rešitve ([povezava](docs/01-zasnova-resitve.md))
- Funkcionalnosti in obseg ([povezava](docs/02-funkcionalnosti-in-obseg.md))
- Podatkovni model ([povezava](docs/03-podatkovni-model.md))
- Arhitektura in tehnologije ([povezava](docs/04-arhitektura-in-tehnoloski-sklad.md))
- Uporabniške zgodbe ([povezava](docs/05-uporabniske-zgodbe.md))
- Wireframes ([povezava](docs/06-wireframes.md))
- Arhitekturne odločitve ([povezava](docs/adr/))

## Struktura projekta

- **frontend/** – spletna aplikacija
- **backend/** – strežniški del aplikacije
- **e2e/** – E2E-testi (Playwright)
- **db/** – schema podatkovne baze
- **docs/** – dokumentacija projekta

## Lokalni zagon

### Kaj potrebujemo pred zagonom
- Node.js
- Docker Desktop
- Git

### 1. Kloniranje repozitorija

```bash
git clone https://github.com/janmilosic/joinly-app.git
cd joinly-app
```

### 2. Nastavitve okolja

```bash
cp .env.example .env
```

Backend vedno prebere `.env`. Če je nastavljen `NODE_ENV` (v procesu ali v `.env`), pred tem prebere še
`.env.<NODE_ENV>`, katerega vrednosti imajo prednost. Tako lahko `.env` kaže na oddaljeno bazo,
`.env.development` pa na lokalno bazo v dockerju:

```bash
# .env.development
DATABASE_URL=postgresql://root@localhost:26257/joinly?sslmode=disable
```

```powershell
# PowerShell
$env:NODE_ENV="development"; npm run dev
```

```bash
# bash
NODE_ENV=development npm run dev
```

### Zagon vsega v dockerju (baza + backend + frontend)

```bash
docker compose up -d
```

- frontend: http://localhost:5173
- backend: http://localhost:3000
- CockroachDB admin UI: http://localhost:8081

Backend v dockerju teče z `NODE_ENV=development` in uporablja bazo iz dockerja. Koda je priklopljena kot volume,
zato se spremembe samodejno naložijo. Če želiš ročni zagon (koraki 4 in 5), zaženi samo bazo: `docker compose up -d db`.

### 3. Zagon podatkovne baze

```bash
docker compose up -d db
```

### 4. Zagon backenda
```bash

cd backend
npm install
npm run dev
```
Backend je dostopen na http://localhost:3000

### 5. Zagon frontenda

```bash
cd frontend
npm install
npm run dev
```
Aplikacija je dostopna na http://localhost:5173


### E2E-testi

Aplikacija mora teči (`docker compose up -d`). Testi v lokalno bazo dodajo testne uporabnike in dogodke.

```bash
cd e2e
npm install
npx playwright install chromium   # samo prvič
npm test
```

### Ponastavitev podatkovne baze

```bash
docker compose down -v
docker compose up -d
```

## Agentno programiranje

### Izbrano orodje: Claude Code

Za agentno programiranje uporabljamo [Claude Code](https://docs.claude.com/en/docs/claude-code/overview). Agent pri delu upošteva pravila iz `AGENTS.md`. `CLAUDE.md` samo uvozi `AGENTS.md`, zato pravila ostanejo na enem mestu.

**Namestitev in zagon:**

```bash
npm install -g @anthropic-ai/claude-code   # enkratna namestitev (potrebuje Node.js)
cd joinly-app                              # koren repozitorija
claude                                     # zagon agenta v terminalu
```

Claude Code lahko uporabljamo tudi prek razširitve za VS Code ali JetBrains. Ob prvem zagonu v repozitoriju:

1. se prijavimo s svojim Claude računom;
2. potrdimo projektni MCP strežnik `playwright` iz `.mcp.json` (stanje preverimo z `claude mcp list`).

**Primeri uporabe:**

- `/feature-development US-07`: razvoj funkcionalnosti po uporabniški zgodbi (specifikacija → plan → naloge → implementacija → preverjanje → PR);
- `/adr-syntax`: pisanje novega ADR-ja;
- „Z Playwright preveri iskanje na strani Dogodki“: preverjanje UI v brskalniku. Aplikacija mora teči (`docker compose up -d`).

### Datoteke za agenta

| Datoteka / mapa | Namen |
|---|---|
| `AGENTS.md` | Glavna navodila za agente: ukazi, struktura projekta, konvencije, obvezni koraki pred oddajo (`npm run lint`, `npm test`) in datoteke, ki jih agent ne sme spreminjati brez potrditve. |
| `CLAUDE.md` | Vstopna točka za Claude Code, ki uvozi `AGENTS.md`. |
| `.claude/settings.json` | Projektne nastavitve Claude Code: prepovedi (`.env` in skrivnosti, zasebni ključi, nevarni ukazi, kot sta `rm -rf` in `git push --force`) ter hook po urejanju. |
| `.claude/hooks/lint-changed-file.mjs` | Hook, ki po vsakem `Edit`/`Write` na spremenjeni datoteki zažene `eslint --fix` in agentu vrne preostale napake. |
| `.claude/skills/feature-development/` | Skill za razvoj funkcionalnosti od uporabniške zgodbe do PR-ja. |
| `.claude/skills/adr-syntax/` | Skill za pisanje ADR-jev po predlogi `docs/adr/adr-template.md`. |
| `.mcp.json` | MCP strežnik `playwright` za upravljanje brskalnika (preverjanje UI na http://localhost:5173). |
| `.codex/config.toml` | Konfiguracija za Codex (MCP strežnik Neon). |
| `.agents/skills/`, `skills-lock.json` | Zunanji skilli (npr. `neon`) in njihove zaklenjene različice. |
| `docs/specs/<nnn>-<ime>/` | Izdelki agenta pri razvoju funkcionalnosti: `spec.md`, `plan.md` in `tasks.md`. |

Datoteka `.claude/settings.local.json` je osebna, zato je ne commitamo. Mapa `.playwright-mcp/` je v `.gitignore`, saj Playwright vanjo shranjuje začasne posnetke in dnevnike.

## Avtor

Jan Milošič in Matevž Ozvatič
