# 001 – Iskanje dogodkov (specifikacija)

**Uporabniška zgodba:** US-07 – Iskanje dogodkov (`docs/05-uporabniske-zgodbe.md`)
**Povezana funkcionalnost:** Iskanje in filtriranje dogodkov (MVP, `docs/02-funkcionalnosti-in-obseg.md`)

## Problem

Seznam dogodkov (US-03) prikazuje vse objavljene prihajajoče dogodke po straneh po 12. Ko je dogodkov veliko, mora uporabnik listati po straneh, da najde točno določen dogodek. Iskanja po naslovu trenutno ni.

## Uporabniki in želeni izid

- **Uporabnik:** član in gost – iskanje je na voljo vsem obiskovalcem, ker je seznam dogodkov javen (US-03). Potrjeno z uporabnikom.
- **Izid:** uporabnik v iskalno polje nad seznamom vpiše del naslova in dobi seznam samo tistih dogodkov, katerih naslov vsebuje vpisano besedilo, ne glede na velike/male črke.

## Funkcionalne zahteve

- **FZ-1** Na strani „Dogodki“ je nad seznamom dogodkov iskalno polje (placeholder „Išči dogodke“) in gumb „Išči“, kot na wireframu `docs/wireframes/01-seznam-dogodkov.png`.
- **FZ-2** Iskanje se sproži samodejno med tipkanjem, 300 ms po zadnjem pritisku tipke (debounce). Klik na „Išči“ ali Enter sproži iskanje takoj. Prikazan je vedno rezultat zadnjega vnosa (odgovori starejših poizvedb se zavržejo).
- **FZ-3** Iskanje se upošteva samo, če ima iskalni niz (brez presledkov na začetku in koncu) vsaj 3 znake. Krajši niz se ne upošteva in prikaže se celoten seznam dogodkov.
- **FZ-4** Iskanje primerja iskalni niz z naslovom dogodka kot podniz (naslov *vsebuje* niz) in ne razlikuje med velikimi in malimi črkami.
- **FZ-5** Iskanje deluje nad istim naborom dogodkov kot seznam (objavljeni, prihajajoči), ohrani razvrstitev po datumu in ostranjevanje po 12. Nova iskalna poizvedba vedno začne na 1. strani.
- **FZ-6** Če iskanje nima zadetkov, se namesto seznama prikaže obvestilo „Ni zadetkov“.
- **FZ-7** Znaki `%` in `_` v iskalnem nizu se obravnavajo dobesedno (ne kot nadomestni znaki SQL).
- **FZ-8** API: `GET /api/events` sprejme neobvezen parameter `q`. Odgovor ostane v obstoječi obliki `{ events, page, totalPages }`.

## Acceptance kriteriji

- **AC-1** (US-07/1) Na strani „Dogodki“ je nad seznamom dogodkov iskalno polje z gumbom „Išči“.
- **AC-2** (US-07/2) Ob vnosu vsaj 3 znakov se seznam med tipkanjem (brez klika) osveži in prikaže samo dogodke, katerih naslov vsebuje vnos; npr. vnos `POHOD`, `pohod` ali `Pohod` najde dogodek z naslovom „Jutranji pohod na Šmarno goro“.
- **AC-3** (US-07/2) Pri vnosu manj kot 3 znakov (npr. `po`) se iskanje ne izvede in prikazan je celoten seznam dogodkov; API pri `q` krajšem od 3 znakov vrne enak rezultat kot brez `q`.
- **AC-4** (US-07/3) Če noben dogodek ne ustreza iskanju, je prikazano obvestilo „Ni zadetkov“.
- **AC-5** Brez iskanja in brez dogodkov je še vedno prikazano obvestilo „Trenutno ni objavljenih dogodkov.“ (US-03 ostane nespremenjena).
- **AC-6** Zadetki so razvrščeni po datumu, največ 12 na stran, število strani se izračuna iz števila zadetkov.
- **AC-7** Iskalni niz se v SQL prenese samo kot parameter poizvedbe (brez lepljenja nizov); `%` in `_` se iščeta dobesedno.

## Izven obsega

- Filtriranje po kategoriji, regiji, težavnosti, datumu in prostih mestih (US-08).
- Iskanje po opisu, lokaciji ali drugih poljih.
- Predlogi (autocomplete), shranjevanje iskanja v URL.
- Spremembe sheme baze (npr. indeksi za iskanje).

## Predpostavke

- **P1** Pri vnosu, krajšem od 3 znakov, se ne prikaže posebno opozorilo – samo celoten seznam (kriterij ne predpisuje sporočila).
- **P2** Ko uporabnik iskalno polje izprazni (ali skrajša pod 3 znake), se prikaže celoten seznam.

## Odločitve

- **O1** Iskanje je na voljo tudi neprijavljenim uporabnikom (gostom). (potrdil uporabnik)
- **O2** Iskanje se sproži že med tipkanjem. (potrdil uporabnik)
