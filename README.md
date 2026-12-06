# Joinly app

[![CI/CD](https://github.com/ozzvaa/joinly-app/actions/workflows/ci-cd.yml/badge.svg?branch=main)](https://github.com/ozzvaa/joinly-app/actions/workflows/ci-cd.yml)

Joinly je spletna aplikacija za iskanje, organizacijo in prijavo na športne in druge dogodke. Uporabniki lahko pregledujejo dogodke, se nanje prijavijo, jih ocenijo ali pa ustvarijo svoje.

## Nameščena aplikacija

Aplikacija je dostopna na [joinly-app-tau.vercel.app](https://joinly-app-tau.vercel.app/).

## CI/CD cevovod

GitHub Actions ob pull requestu proti veji `main` in ob pushu na `main` zažene jobe `lint`, `test` in `build`. Job `deploy` se izvede samo ob pushu na `main`, če so vsi trije jobi uspešni. Vercelova izhodna datoteka se prenese kot artefakt iz joba `build` in objavi brez ponovne gradnje.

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


### Ponastavitev podatkovne baze

```bash
docker compose down -v
docker compose up -d
```

## Avtor

Jan Milošič in Matevž Ozvatič
