# Joinly – podatkovni model in pravila API-ja

Joinly je aplikacija za iskanje, organizacijo in prijavo na športne in rekreativne dogodke.
Orodja tega MCP strežnika kličejo obstoječi REST API (`/api/...`) kot ločen uporabnik – **račun agenta**.
Vse spremembe (novi dogodki, prijave) so zato zapisane na ta račun.

## Entitete

| Entiteta | Ključna polja | Opomba |
|---|---|---|
| `users` | `id`, `email`, `display_name`, `role`, `is_blocked` | vloge: `member`, `organizer`, `moderator` |
| `categories` | `id` (UUID), `name`, `description` | npr. Kolesarjenje, Pohodništvo, Tek – seznam z ID-ji: vir `joinly://categories` |
| `events` | `id`, `organizer_id`, `category_id`, `title`, `description`, `location_name`, `region`, `starts_at`, `ends_at`, `difficulty`, `capacity`, `status` | `status`: `published`, `cancelled`, `finished` |
| `participations` | `event_id`, `user_id`, `status`, `attended` | `status`: `registered`, `cancelled`; en zapis na par (dogodek, uporabnik) |
| `reviews`, `reports` | ocene in prijave vsebin | MCP orodja jih ne uporabljajo |

Relacije: uporabnik organizira več dogodkov; dogodek pripada eni kategoriji; uporabnik se prek `participations`
prijavi na več dogodkov.

## Zaloge vrednosti

- **Regije** (12 statističnih regij): Pomurska, Podravska, Koroška, Savinjska, Zasavska, Posavska,
  Jugovzhodna Slovenija, Osrednjeslovenska, Gorenjska, Primorsko-notranjska, Goriška, Obalno-kraška.
- **Težavnost**: `lahko`, `srednje`, `zahtevno`.
- **Prosta mesta** = `capacity` − število prijav s statusom `registered`.

## Pravila (preverja jih backend)

- Seznam dogodkov vsebuje samo **objavljene prihajajoče** dogodke, razvrščene po začetku, 12 na stran.
- Iskanje po naslovu upošteva vsaj 3 znake in ne loči velikih/malih črk; filtri se kombinirajo z AND.
- Datumska filtra se nanašata na **začetek** dogodka in vključujeta izbrani dan (čas Europe/Ljubljana).
- Ustvarjanje dogodka: vsa polja so obvezna, začetek mora biti v prihodnosti, konec po začetku,
  `capacity` ≥ 1. Ustvarjalec postane organizator dogodka.
- Prijava na dogodek ni mogoča, če je dogodek poln, že začet/neobjavljen, če je uporabnik organizator
  ali moderator, ali če je že prijavljen.
- Odjava je mogoča samo, če je uporabnik prijavljen.
- Napake API vrača kot `{ "error": "<sporočilo v slovenščini>" }`; orodja jih posredujejo nespremenjene.
