# 002 – Filtriranje dogodkov (specifikacija)

**Uporabniška zgodba:** US-08 – Filtriranje dogodkov (`docs/05-uporabniske-zgodbe.md`)
**Povezana funkcionalnost:** Iskanje in filtriranje dogodkov (MVP, `docs/02-funkcionalnosti-in-obseg.md`)
**Odvisnost:** 001 – Iskanje dogodkov (US-07), ki je že izvedeno.

## Problem

Seznam dogodkov (US-03) lahko uporabnik trenutno zoži samo z iskanjem po naslovu (US-07). Ne more izbrati, da ga zanimajo npr. samo lahki pohodi na Gorenjskem naslednji teden, ki imajo še prosta mesta, zato mora pregledovati dogodke, ki mu ne ustrezajo.

## Uporabniki in želeni izid

- **Uporabnik:** član (vloga v zgodbi). Ker je seznam dogodkov javen (US-03) in je tudi iskanje na voljo gostom (001/O1), so filtri na voljo tudi gostom (O2).
- **Izid:** uporabnik v stolpcu „Filtri“ nastavi poljubno kombinacijo filtrov, klikne „Uporabi filtre“ in vidi samo dogodke, ki ustrezajo vsem izbranim filtrom. Z gumbom „Počisti“ se vrne na nefiltriran seznam.

## Funkcionalne zahteve

- **FZ-1** Na strani „Dogodki“ je levo od seznama (na ozkih zaslonih nad njim) stolpec „Filtri“, kot na wireframu `docs/wireframes/01-seznam-dogodkov.png`, z naslednjimi polji:
  - **Kategorija** – spustni seznam kategorij iz `GET /api/categories`, privzeto „Vse kategorije“;
  - **Regija** – spustni seznam 12 statističnih regij (`REGIONS`), privzeto „Vse regije“;
  - **Težavnost** – Lahko / Srednje / Zahtevno, privzeto „Vse težavnosti“;
  - **Datum od** in **Datum do** – izbirnika datuma (brez ure), privzeto prazna;
  - potrditveno polje **„Samo dogodki s prostimi mesti“**, privzeto neoznačeno;
  - gumba **„Uporabi filtre“** in **„Počisti“**.
- **FZ-2** Sprememba polja sama po sebi ne spremeni seznama. Filtri se uveljavijo ob kliku na „Uporabi filtre“ (O1). Ob uveljavitvi se seznam začne na 1. strani.
- **FZ-3** Seznam prikaže samo dogodke, ki hkrati ustrezajo **vsem** uveljavljenim filtrom in morebitnemu iskanju po naslovu (US-07). Filter, ki ni nastavljen, ne omejuje seznama.
- **FZ-4** Pomen filtrov:
  - kategorija: dogodek pripada izbrani kategoriji;
  - regija: regija dogodka je enaka izbrani;
  - težavnost: težavnost dogodka je enaka izbrani;
  - datum od: dogodek se začne na izbrani dan ali pozneje (od 00:00 po lokalnem času uporabnika);
  - datum do: dogodek se začne na izbrani dan ali prej (do konca dneva po lokalnem času uporabnika);
  - samo prosta mesta: število prijavljenih (status `registered`) je manjše od največjega števila udeležencev.
- **FZ-5** Filtri delujejo nad istim naborom kot seznam (objavljeni, prihajajoči dogodki), ohranijo razvrstitev po datumu začetka in ostranjevanje po 12; število strani se izračuna iz števila zadetkov.
- **FZ-6** „Počisti“ ponastavi vsa polja filtrov na privzete vrednosti, odstrani uveljavljene filtre in prikaže seznam brez filtrov. Iskalni niz (US-07) ostane nespremenjen (O3).
- **FZ-7** Če je „Datum od“ po „Datum do“, se filtri ne uveljavijo in pod gumboma se prikaže sporočilo „Datum od ne sme biti po datumu do.“.
- **FZ-8** Če pri aktivnem iskanju ali uveljavljenih filtrih ni zadetkov, se prikaže obvestilo „Ni zadetkov“. Brez iskanja, brez filtrov in brez dogodkov ostane „Trenutno ni objavljenih dogodkov.“.
- **FZ-9** API: `GET /api/events` sprejme neobvezne parametre `categoryId`, `region`, `difficulty`, `from`, `to` in `freeOnly=true`. Odgovor ostane v obliki `{ events, page, totalPages }`. Vrednosti se v SQL prenesejo samo kot parametri poizvedbe.
- **FZ-10** API ob neveljavni vrednosti filtra vrne `400` z `{ error }`:
  - `categoryId`, ki ni UUID → „Neveljavna kategorija.“;
  - `difficulty` izven `lahko`/`srednje`/`zahtevno` → „Neveljavna težavnost.“;
  - `from` ali `to`, ki ni veljaven datum/čas → „Neveljaven datum.“;
  - `from` po `to` → „Datum od ne sme biti po datumu do.“.
  Prazen parameter (`region=`) pomeni, da filter ni nastavljen.

## Acceptance kriteriji

- **AC-1** (US-08/1) Na strani „Dogodki“ so filtri za kategorijo, regijo, težavnost, datum od, datum do in „Samo dogodki s prostimi mesti“ ter gumba „Uporabi filtre“ in „Počisti“; filtri so vidni tudi gostu.
- **AC-2** (US-08/2) Po kliku „Uporabi filtre“ seznam prikaže samo dogodke, ki ustrezajo vsem izbranim filtrom; npr. kategorija „Pohodništvo“ + regija „Gorenjska“ ne prikaže pohodov v drugih regijah niti drugih dogodkov na Gorenjskem.
- **AC-3** (US-08/2) Vsak filter posamezno omeji seznam po pomenu iz FZ-4; „Datum od“ in „Datum do“ vključujeta izbrani dan, „Samo prosta mesta“ izloči polne dogodke.
- **AC-4** (US-08/2) Filtri se kombinirajo z iskanjem po naslovu (US-07): prikazani so samo dogodki, ki ustrezajo iskanju in filtrom.
- **AC-5** (US-08/3) Klik „Počisti“ ponastavi vsa polja filtrov na privzete vrednosti in prikaže vse dogodke (ob aktivnem iskanju vse zadetke iskanja).
- **AC-6** Spreminjanje polj brez klika „Uporabi filtre“ ne spremeni seznama.
- **AC-7** Pri „Datum od“ po „Datum do“ se prikaže „Datum od ne sme biti po datumu do.“ in seznam se ne spremeni.
- **AC-8** Brez zadetkov pri uveljavljenih filtrih je prikazano „Ni zadetkov“.
- **AC-9** Zadetki so razvrščeni po datumu začetka, največ 12 na stran, število strani ustreza številu zadetkov; uveljavitev ali čiščenje filtrov vrne na 1. stran.
- **AC-10** API zavrne neveljavne vrednosti filtrov z `400` in sporočili iz FZ-10 ter ne izvede poizvedbe; veljavne vrednosti gredo v SQL samo kot parametri.

## Izven obsega

- Hkratna izbira več kategorij, regij ali težavnosti.
- Filtriranje po uri, lokaciji (kraju), razdalji ali zemljevidu.
- Shranjevanje filtrov v URL ali med obiski.
- Spremembe sheme baze (npr. indeksi).
- Spremembe kartice dogodka (prikaz prostih mest ostane, kot je).

## Predpostavke

- **P1** Datumski filtri se nanašajo na **začetek** dogodka (`starts_at`), ne na konec.
- **P2** Dneve „od/do“ meri lokalni čas uporabnikovega brskalnika; frontend ju pretvori v trenutka (začetek dne „od“, začetek dne po „do“), backend primerja `starts_at >= from` in `starts_at < to`.
- **P3** Regija se v API ne preverja proti seznamu regij: neznana regija preprosto nima zadetkov (regija se tudi pri ustvarjanju dogodka ne preverja proti seznamu).
- **P4** Ob nalaganju strani filtri niso nastavljeni.

## Odločitve

- **O1** Filtri se uveljavijo z gumbom „Uporabi filtre“, kot na wireframu. (potrdil uporabnik)
- **O2** Filter „Samo dogodki s prostimi mesti“ je na voljo tudi gostom, čeprav ti števila mest ne vidijo. (potrdil uporabnik)
- **O3** „Počisti“ ponastavi samo filtre, iskalni niz ostane. (potrdil uporabnik)
