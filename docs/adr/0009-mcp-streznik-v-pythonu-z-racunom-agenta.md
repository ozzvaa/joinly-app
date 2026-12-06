---
status: sprejeto
datum: 06-12-2026
---

# MCP strežnik v Pythonu z ločenim računom agenta

## Kontekst in problem

Kodirni agent naj aplikacijo Joinly ne le razvija, ampak jo tudi uporablja (išče in filtrira dogodke, ustvarja dogodke, se prijavlja nanje). Za to potrebujemo MCP strežnik v mapi `mcp-server/`, zgrajen z uradnim SDK, ki kliče obstoječi REST API backenda. Odločiti se moramo, v katerem jeziku ga napišemo, kako se prijavi v backend in kako ga agent zažene.

## Obravnavane možnosti

* Python (uradni SDK `mcp`) prek stdio, prijava z ločenim računom agenta prek obstoječega `POST /api/auth/login`, zagon iz `pip` + `venv` prek zaganjalnika `run.mjs`
* Python prek stdio, nov API ključ v backendu (posebna glava in middleware)
* TypeScript (uradni SDK `@modelcontextprotocol/sdk`) v istem skladu kot backend
* Python, zagon z `uv` (`uv run`) namesto `pip` + `venv`
* MCP strežnik nameščen na Vercel (HTTP transport) namesto lokalnega zagona

## Odločitev

Izbrana možnost: Python s stdio in ločenim računom agenta, zagon iz `pip` + `venv` prek `run.mjs`. Python je zahteva naloge, uradni SDK `mcp` (2.x, razred `MCPServer`) pa iz tipov argumentov sam zgradi JSON shemo in validacijo (pydantic), zato orodja dobijo jasne sheme brez dodatne kode. TypeScript bi se ujemal s preostalim skladom, vendar ni bil izbran zaradi zahteve naloge.

Ločen račun agenta uporablja obstoječo avtentikacijo (ADR 0006) in avtorizacijo (ADR 0007): backend se ne spremeni, agent ima enake pravice in omejitve kot vsak član, vse njegove spremembe pa so vidne pod njegovim imenom. API ključ bi zahteval nov mehanizem avtentikacije, novo skrivnost v okolju backenda in dodatno preverjanje vlog, kar za en sam odjemalec ni upravičeno. Poverilnice strežnik bere iz okoljskih spremenljivk ali iz `mcp-server/.env`, ki ni v gitu.

`uv` bi poenostavil namestitev, vendar je dodatno orodje, ki ga ekipa nima nameščenega. Ker je pot do Pythona v `venv` različna na Windows (`.venv/Scripts`) in Linux/macOS (`.venv/bin`), `.mcp.json` kliče `node mcp-server/run.mjs`, ki poišče pravi interpreter, zato je konfiguracija enaka za vse. Zaganjalnik je v Node.js in ne v Pythonu, ker je Node v repozitoriju že obvezen, ukaz `python` pa ni zanesljiv: na Windows je pogosto alias v `WindowsApps`, ki ga Node (in s tem Claude Code) ne more zagnati (`spawn python ENOENT`), na macOS/Linux pa obstaja včasih samo `python3`. Lokalni stdio zagon zadošča za uporabo s kodirnim agentom; strežnik lahko kljub temu kliče produkcijski backend z nastavitvijo `JOINLY_API_URL`. Namestitev na Vercel bi zahtevala HTTP transport in zaščito samega MCP strežnika, kar presega trenutne potrebe.

### Posledice

* Dobro, ker se backend, avtentikacija in shema baze ne spremenijo; MCP strežnik je le še en odjemalec REST API-ja.
* Dobro, ker agent ne more obiti pravil backenda (npr. prijava na poln dogodek), saj gre vsaka akcija skozi isti API in isto avtorizacijo.
* Dobro, ker se validacija argumentov izvede v strežniku že pred klicem API-ja, napake backenda pa agent dobi nespremenjene v slovenščini.
* Dobro, ker testi strežnika ne potrebujejo backenda niti baze (MCP klient v procesu, `httpx.MockTransport`).
* Slabo, ker repozitorij dobi drugi jezik in drugi sistem odvisnosti (`pyproject.toml`, `venv`), ki ga je treba vzdrževati ločeno od npm projektov.
* Slabo, ker je treba račun agenta ustvariti ročno v vsakem okolju (lokalno in produkcija) in njegovo geslo hraniti zunaj repozitorija.
* Slabo, ker CI teh testov za zdaj ne poganja; preverjanje (`pytest`, `ruff`) je lokalno.
* Slabo, ker zagon strežnika poleg Pythona potrebuje še Node.js (zaganjalnik `run.mjs`), čeprav je ta v repozitoriju že obvezen.
