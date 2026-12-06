# Joinly MCP strežnik

MCP strežnik, prek katerega kodirni agent (npr. Claude Code) **uporablja** aplikacijo Joinly: išče in filtrira dogodke,
bere podrobnosti in profil, ustvarja dogodke ter se prijavlja/odjavlja. Strežnik je napisan v Pythonu z uradnim
SDK [`mcp`](https://pypi.org/project/mcp/) (2.x, `MCPServer`), teče lokalno prek **stdio** in kliče obstoječi REST
API backenda (`/api/...`). Prijavi se z **ločenim uporabniškim računom agenta** prek obstoječe prijave
(`POST /api/auth/login`). Odločitev in alternative: [ADR 0009](../docs/adr/0009-mcp-streznik-v-pythonu-z-racunom-agenta.md).

```
Claude Code ──stdio──▶ node run.mjs ─▶ .venv python -m joinly_mcp ──HTTP + piškotek "token"──▶ backend /api ──▶ CockroachDB
```

## Namestitev

Potrebujete Python ≥ 3.11 in zagnan backend (lokalno `docker compose up -d` v korenu repozitorija).

```bash
cd mcp-server
python -m venv .venv
.venv/Scripts/pip install -e ".[dev]"      # Windows
.venv/bin/pip install -e ".[dev]"          # Linux/macOS
```

### Račun agenta in poverilnice

1. Ustvarite ločen račun agenta z obstoječo registracijo (v aplikaciji ali z ukazom spodaj). Uporabite novo, močno geslo.

   ```bash
   curl -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" \
     -d '{"displayName":"Joinly agent","email":"agent@joinly.local","password":"<geslo>","passwordConfirm":"<geslo>"}'
   ```

2. Kopirajte `.env.example` v `mcp-server/.env` in vpišite poverilnice (datoteka je v `.gitignore`):

   | Spremenljivka | Pomen | Privzeto |
   |---|---|---|
   | `JOINLY_API_URL` | naslov backenda (lokalno ali produkcijski URL) | `http://localhost:3000` |
   | `JOINLY_AGENT_EMAIL` | e-pošta računa agenta | – |
   | `JOINLY_AGENT_PASSWORD` | geslo računa agenta | – |

   Namesto datoteke lahko nastavite okoljske spremenljivke; te imajo prednost pred `.env`.
   Poverilnic nikoli ne zapisujte v `.mcp.json` ali drugam v repozitorij.

## Zagon

Claude Code strežnik zažene sam iz [`.mcp.json`](../.mcp.json) v korenu repozitorija:

```json
"joinly": { "command": "node", "args": ["mcp-server/run.mjs"] }
```

`run.mjs` (Node.js, ki je v repozitoriju že obvezen) poišče Python v `mcp-server/.venv` (`Scripts/` na Windows, `bin/` na
Linux/macOS) in zažene `python -m joinly_mcp`, zato je konfiguracija enaka na vseh sistemih. Ukaz `python` v `.mcp.json`
ni zanesljiv: na Windows je pogosto alias v `WindowsApps`, ki ga Node (in s tem Claude Code) ne zažene (`spawn python
ENOENT`), na macOS/Linux pa obstaja včasih samo `python3`. Ob prvem zagonu
`claude` v repozitoriju potrdite strežnik `joinly`; stanje preverite z `claude mcp list` ali `/mcp`.

Ročni zagon (npr. za MCP Inspector): `.venv/Scripts/python -m joinly_mcp` oziroma
`npx @modelcontextprotocol/inspector node run.mjs`.

## Orodja

Vsa orodja imajo opis, JSON shemo argumentov (iz tipov) in validacijo **pred** klicem backenda: regije in težavnosti
so omejene na dovoljene vrednosti, ID-ji morajo biti UUID, datumi `YYYY-MM-DD`, časi ISO 8601 s časovnim pasom,
dolžine besedil in `capacity ≥ 1` so omejene. Napake backenda (`{ "error": ... }`) agent dobi nespremenjene.

| Orodje | Vrsta | Argumenti | API |
|---|---|---|---|
| `list_events` | branje | `query?` (≥ 3 znaki), `category_id?`, `region?`, `difficulty?`, `date_from?`, `date_to?`, `free_only?`, `page?` | `GET /api/events` |
| `get_event` | branje | `event_id` | `GET /api/events/:id` |
| `list_categories` | branje | – | `GET /api/categories` |
| `get_my_profile` | branje | – | `GET /api/users/me` |
| `create_event` | pisanje | `title`, `description`, `category_id`, `location_name`, `region`, `starts_at`, `ends_at`, `difficulty`, `capacity` | `POST /api/events` |
| `register_for_event` | pisanje | `event_id` | `POST /api/events/:id/participation` |
| `cancel_registration` | pisanje | `event_id` | `DELETE /api/events/:id/participation` |

`list_events` uporablja iskanje (US-07) in filtre (US-08); `date_from`/`date_to` vključujeta izbrani dan po času
Europe/Ljubljana. Bralna orodja imajo oznako `readOnlyHint`, `cancel_registration` pa `destructiveHint`.

## Viri

| URI | Vsebina |
|---|---|
| `joinly://data-model` | podatkovni model (entitete, relacije, statusi), zaloge vrednosti (regije, težavnosti) in pravila API-ja – kontekst za pravilno uporabo orodij |
| `joinly://categories` | trenutni seznam kategorij z ID-ji iz `GET /api/categories` (potrebni za `create_event` in filter) |

## Primer uporabe z agentom

Naloga za Claude Code (v korenu repozitorija, backend teče):

> Z MCP strežnikom joinly poišči lahke dogodke na Gorenjskem v naslednjem mesecu, ki imajo še prosta mesta.
> Če ni nobenega, ustvari pohod na Krvavec čez dva tedna ob 9:00 (3 ure, 10 mest) in mi pokaži podrobnosti.

Pričakovan potek (več klicev orodij):

1. `resources/read joinly://categories` → ID kategorije „Pohodništvo“
2. `list_events(region="Gorenjska", difficulty="lahko", free_only=true, date_from=…, date_to=…)` → `events: []`
3. `create_event(title="Pohod na Krvavec", category_id=…, region="Gorenjska", starts_at="…T09:00:00+01:00", …)` → `id`
4. `get_event(event_id=…)` → podrobnosti z `isOrganizer: true`

Druga naloga: *„Prijavi me na prvi prihajajoči dogodek v Pomurski in nato pokaži moje prihajajoče prijave.“* →
`list_events(region="Pomurska")` → `register_for_event(event_id=…)` → `get_my_profile()`.

## Razvoj in testi

```bash
cd mcp-server
.venv/Scripts/python -m pytest          # testi (Linux/macOS: .venv/bin/python)
.venv/Scripts/python -m ruff check .    # lint
.venv/Scripts/python -m ruff format .   # oblikovanje
```

Testi ne potrebujejo backenda ali baze: pravi MCP klient (`mcp.Client`) se poveže na strežnik v procesu, backend pa
nadomesti `httpx.MockTransport`. Pokrivajo sheme in oznake orodij, preslikavo filtrov v parametre API-ja (tudi
poletni čas), validacijo, posredovanje napak backenda, ponovno prijavo ob izteku žetona, manjkajoče poverilnice,
vire in branje nastavitev.

Struktura:

```
mcp-server/
  run.mjs                   zaganjalnik za .mcp.json (Node; najde .venv)
  pyproject.toml            odvisnosti: mcp, httpx, tzdata; dev: pytest, ruff
  .env.example              predloga poverilnic (pravi .env ni v gitu)
  src/joinly_mcp/
    __main__.py             vstopna točka (stdio)
    config.py               branje okolja in .env
    client.py               HTTP klient: prijava agenta, piškotek, ponovna prijava ob 401, napake API-ja
    server.py               orodja in viri
    data_model.md           vsebina vira joinly://data-model
  tests/test_server.py
```

---

## Primer uporabe:


.env
Z MCP strežnikom joinly poišči lahke dogodke na Gorenjskem s prostimi mesti v naslednjem mesecu; če ni nobenega, ustvari pohod na Krvavec čez dva tedna ob 9:00 in mi pokaži podrobnosti
Joinly [list_events]
OUT
{"events":[],"page":1,"totalPages":1}
Joinly [list_categories]
OUT
{"result":[{"id":"d9f15af5-86fc-4ea9-aeb2-0fc007d646df","name":"Kolesarjenje"},{"id":"4576d15a-86e6-45c3-b13a-dde66606d8be","name":"Pohodništvo"},{"id":"9b4a8484-50fd-4c1d-aed1-c81e3d7fdcf1","name":"Skupinska vadba"},{"id":"e17aca98-9c68-4193-a6d5-ae1fc2291f2b","name":"Tek"}]}
Grep "JOINLY_API_URL" (in mcp-server/src/joinly_mcp/config.py)
5 lines of output
Grep "DEFAULT_API_URL =" (in mcp-server/src/joinly_mcp/config.py)
1 line of output
PowerShell Check whether the local backend is running
IN
try { (Invoke-WebRequest -Uri http://localhost:3000/api/categories -TimeoutSec 3 -UseBasicParsing).StatusCode } catch { "not reachable: $($_.Exception.Message)" }

OUT
200
No easy events in Gorenjska from 6 Dec to 6 Jan, and the local backend is running, so I'm creating the Krvavec hike.

Joinly [create_event]Pohod na Krvavec
OUT
{"id":"211d88b1-819e-43f3-87cb-72ee8f69e7db","message":"Dogodek ustvarjen."}
Joinly [get_event]
OUT
{"id":"211d88b1-819e-43f3-87cb-72ee8f69e7db","title":"Pohod na Krvavec","categoryId":"4576d15a-86e6-45c3-b13a-dde66606d8be","categoryName":"Pohodništvo","startsAt":"2026-12-20T08:00:00.000Z","endsAt":"2026-12-20T13:00:00.000Z","locationName":"Krvavec, Cerklje na Gorenjskem","region":"Gorenjska","description":"Lahek zimski pohod na Krvavec. Zbor ob 9:00 pri spodnji postaji kabinske žičnice Krvavec (Cerklje na Gorenjskem), od koder se peš povzpnemo proti Domu na Krvavcu. Priporočena je zimska pohodniška oprema (pohodni čevlji, topla oblačila, po potrebi derezice) ter topel čaj in malica.","difficulty":"lahko","organizerName":"agentjoinly","capacity":20,"participantCount":0,"isOrganizer":true,"isRegistered":false}
Na Gorenjskem v naslednjem mesecu ni bilo nobenega lahkega dogodka s prostimi mesti. Iskal sem od 6. 12. 2026 do 6. 1. 2027, zato sem ustvaril nov pohod.

Pohod na Krvavec (ID 211d88b1-819e-43f3-87cb-72ee8f69e7db)

Polje	Vrednost
Kategorija	Pohodništvo
Začetek	nedelja, 20. 12. 2026 ob 9:00
Konec	20. 12. 2026 ob 14:00
Lokacija	Krvavec, Cerklje na Gorenjskem
Regija	Gorenjska
Težavnost	lahko
Kapaciteta	20 (prijavljenih 0)
Organizator	agentjoinly (račun agenta)
Opis	Lahek zimski pohod na Krvavec. Zbor ob 9:00 pri spodnji postaji kabinske žičnice, nato peš proti Domu na Krvavcu. Priporočena je zimska oprema (pohodni čevlji, topla oblačila, po potrebi derezice), topel čaj in malica.
Nekatere podrobnosti niste določili, zato sem jih izbral sam: konec ob 14:00, kapaciteto 20, težavnost »lahko«, da ustreza iskanju, in opis. Če želite drugačne vrednosti, jih spremenite v aplikaciji. MCP strežnik nima orodja za urejanje dogodkov.

Dogodek je verjetno v lokalni bazi, ne na produkciji. Privzeti naslov strežnika je http://localhost:3000 in lokalni backend teče. Datoteke mcp-server/.env nisem prebral, ker je zaščitena, zato ne morem potrditi, ali JOINLY_API_URL ta naslov spremeni.

