"""Orodja in viri MCP strežnika Joinly."""

from __future__ import annotations

from datetime import date, datetime, time, timedelta
from pathlib import Path
from typing import Annotated, Any, Literal, get_args
from uuid import UUID
from zoneinfo import ZoneInfo

from mcp.server.mcpserver import MCPServer
from mcp.server.mcpserver.exceptions import ResourceError, ToolError
from mcp.types import ToolAnnotations
from pydantic import AwareDatetime, Field

from .client import ApiError, JoinlyClient

TIMEZONE = ZoneInfo("Europe/Ljubljana")

Region = Literal[
    "Pomurska",
    "Podravska",
    "Koroška",
    "Savinjska",
    "Zasavska",
    "Posavska",
    "Jugovzhodna Slovenija",
    "Osrednjeslovenska",
    "Gorenjska",
    "Primorsko-notranjska",
    "Goriška",
    "Obalno-kraška",
]
Difficulty = Literal["lahko", "srednje", "zahtevno"]
REGIONS: tuple[str, ...] = get_args(Region)
DIFFICULTIES: tuple[str, ...] = get_args(Difficulty)

EventId = Annotated[UUID, Field(description="ID dogodka (UUID), npr. iz rezultata orodja list_events.")]

READ_ONLY = ToolAnnotations(readOnlyHint=True, openWorldHint=False)
WRITE = ToolAnnotations(readOnlyHint=False, destructiveHint=False, openWorldHint=False)

INSTRUCTIONS = """\
Strežnik omogoča uporabo aplikacije Joinly (dogodki, kategorije, prijave) prek njenega REST API-ja,
prijavljen kot ločen račun agenta. Pred ustvarjanjem dogodka ali filtriranjem po kategoriji preberi
vir joinly://categories (ID-ji kategorij); pravila in zaloge vrednosti so v viru joinly://data-model.
Pisalna orodja (create_event, register_for_event, cancel_registration) spreminjajo podatke v aplikaciji."""


def day_bounds(date_from: date | None, date_to: date | None) -> dict[str, str]:
    """Pretvori vključujoča dneva v meje [začetek dne 'od', začetek dne po 'do') po času Europe/Ljubljana."""
    params: dict[str, str] = {}
    if date_from:
        params["from"] = datetime.combine(date_from, time.min, TIMEZONE).isoformat()
    if date_to:
        params["to"] = datetime.combine(date_to + timedelta(days=1), time.min, TIMEZONE).isoformat()
    return params


def create_server(client: JoinlyClient) -> MCPServer:
    server = MCPServer(name="joinly", title="Joinly", version="0.1.0", instructions=INSTRUCTIONS)

    async def call(method: str, path: str, **kwargs: Any) -> Any:
        try:
            return await client.request(method, path, **kwargs)
        except ApiError as exc:
            raise ToolError(exc.message) from exc

    @server.tool(title="Seznam dogodkov", annotations=READ_ONLY)
    async def list_events(
        query: Annotated[
            str | None,
            Field(max_length=200, description="Iskanje po naslovu (vsaj 3 znaki, ne loči velikih/malih črk)."),
        ] = None,
        category_id: Annotated[
            UUID | None, Field(description="ID kategorije iz vira joinly://categories ali list_categories.")
        ] = None,
        region: Annotated[Region | None, Field(description="Statistična regija dogodka.")] = None,
        difficulty: Annotated[Difficulty | None, Field(description="Težavnost dogodka.")] = None,
        date_from: Annotated[
            date | None, Field(description="Dogodek se začne na ta dan ali pozneje (YYYY-MM-DD).")
        ] = None,
        date_to: Annotated[date | None, Field(description="Dogodek se začne na ta dan ali prej (YYYY-MM-DD).")] = None,
        free_only: Annotated[bool, Field(description="Samo dogodki s prostimi mesti.")] = False,
        page: Annotated[int, Field(ge=1, le=1000, description="Stran rezultatov (12 dogodkov na stran).")] = 1,
    ) -> dict[str, Any]:
        """Poišče objavljene prihajajoče dogodke v Joinly, razvrščene po začetku (12 na stran).

        Vsi filtri so neobvezni in se kombinirajo (dogodek mora ustrezati vsem). Vrne events
        (id, title, categoryName, region, locationName, startsAt, difficulty, capacity, participantCount),
        page in totalPages.
        """
        if query is not None and len(query.strip()) < 3:
            raise ToolError("Iskalni niz mora imeti vsaj 3 znake.")
        if date_from and date_to and date_from > date_to:
            raise ToolError("Datum od ne sme biti po datumu do.")
        params: dict[str, Any] = {"page": page}
        if query:
            params["q"] = query.strip()
        if category_id:
            params["categoryId"] = str(category_id)
        if region:
            params["region"] = region
        if difficulty:
            params["difficulty"] = difficulty
        params.update(day_bounds(date_from, date_to))
        if free_only:
            params["freeOnly"] = "true"
        return await call("GET", "/api/events", params=params)

    @server.tool(title="Podrobnosti dogodka", annotations=READ_ONLY)
    async def get_event(event_id: EventId) -> dict[str, Any]:
        """Vrne podrobnosti dogodka: opis, organizator, začetek in konec, kapaciteta, število prijavljenih,
        ali je račun agenta organizator (isOrganizer) in ali je že prijavljen (isRegistered)."""
        return await call("GET", f"/api/events/{event_id}")

    @server.tool(title="Kategorije dogodkov", annotations=READ_ONLY)
    async def list_categories() -> list[dict[str, Any]]:
        """Vrne vse kategorije dogodkov (id, name). ID potrebuješ za create_event in filter list_events."""
        return await call("GET", "/api/categories")

    @server.tool(title="Profil računa agenta", annotations=READ_ONLY)
    async def get_my_profile() -> dict[str, Any]:
        """Vrne profil računa agenta: prihajajoče prijave (upcoming), pretekle udeležbe (history)
        in dogodke, ki jih je organiziral (organized)."""
        return await call("GET", "/api/users/me")

    @server.tool(title="Ustvari dogodek", annotations=WRITE)
    async def create_event(
        title: Annotated[str, Field(min_length=3, max_length=200, description="Naslov dogodka.")],
        description: Annotated[str, Field(min_length=1, max_length=5000, description="Opis dogodka.")],
        category_id: Annotated[UUID, Field(description="ID kategorije iz vira joinly://categories.")],
        location_name: Annotated[str, Field(min_length=1, max_length=200, description="Kraj ali lokacija.")],
        region: Annotated[Region, Field(description="Statistična regija.")],
        starts_at: Annotated[
            AwareDatetime,
            Field(description="Začetek v ISO 8601 s časovnim pasom, npr. 2027-01-15T09:00:00+01:00."),
        ],
        ends_at: Annotated[AwareDatetime, Field(description="Konec v ISO 8601 s časovnim pasom; po začetku.")],
        difficulty: Annotated[Difficulty, Field(description="Težavnost dogodka.")],
        capacity: Annotated[int, Field(ge=1, le=10000, description="Največje število udeležencev.")],
    ) -> dict[str, Any]:
        """Ustvari in objavi nov dogodek; organizator postane račun agenta. Vrne id novega dogodka."""
        if ends_at <= starts_at:
            raise ToolError("Konec dogodka mora biti po začetku.")
        result = await call(
            "POST",
            "/api/events",
            json={
                "title": title.strip(),
                "description": description.strip(),
                "categoryId": str(category_id),
                "locationName": location_name.strip(),
                "region": region,
                "startsAt": starts_at.isoformat(),
                "endsAt": ends_at.isoformat(),
                "difficulty": difficulty,
                "capacity": capacity,
            },
        )
        return {"id": result["id"], "message": "Dogodek ustvarjen."}

    @server.tool(title="Prijava na dogodek", annotations=WRITE)
    async def register_for_event(event_id: EventId) -> dict[str, Any]:
        """Prijavi račun agenta na dogodek. Ne uspe, če je dogodek poln, se je že začel,
        je agent organizator ali je že prijavljen."""
        return await call("POST", f"/api/events/{event_id}/participation")

    @server.tool(
        title="Odjava od dogodka",
        annotations=ToolAnnotations(readOnlyHint=False, destructiveHint=True, idempotentHint=True),
    )
    async def cancel_registration(event_id: EventId) -> dict[str, Any]:
        """Odjavi račun agenta od dogodka, na katerega je prijavljen (mesto se sprosti)."""
        return await call("DELETE", f"/api/events/{event_id}/participation")

    @server.resource(
        "joinly://data-model",
        name="data-model",
        title="Podatkovni model in pravila Joinly",
        description="Entitete, relacije, zaloge vrednosti (regije, težavnosti, statusi) in pravila API-ja.",
        mime_type="text/markdown",
    )
    def data_model() -> str:
        return Path(__file__).with_name("data_model.md").read_text(encoding="utf-8")

    @server.resource(
        "joinly://categories",
        name="categories",
        title="Kategorije dogodkov",
        description="Trenutni seznam kategorij z ID-ji (iz GET /api/categories).",
        mime_type="application/json",
    )
    async def categories() -> list[dict[str, Any]]:
        try:
            return await client.request("GET", "/api/categories")
        except ApiError as exc:
            raise ResourceError(exc.message) from exc

    return server
