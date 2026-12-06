"""Testi MCP strežnika: pravi MCP klient v procesu, backend nadomeščen z httpx.MockTransport."""

from __future__ import annotations

import json
from collections.abc import Callable
from pathlib import Path
from typing import Any

import httpx
import pytest
from mcp import Client

from joinly_mcp.client import JoinlyClient
from joinly_mcp.config import Settings, load_settings
from joinly_mcp.server import create_server

pytestmark = pytest.mark.anyio

EVENT_ID = "4a597aad-642d-4515-8acc-87c90920a68b"
CATEGORY_ID = "4576d15a-86e6-45c3-b13a-dde66606d8be"
SETTINGS = Settings(api_url="http://joinly.test", agent_email="agent@joinly.test", agent_password="skrivnost123")

Handler = Callable[[httpx.Request], httpx.Response]


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


class FakeBackend:
    """Beleži zahteve; prijava vrne piškotek, ostale poti obravnavajo podani handlerji."""

    def __init__(self, routes: dict[tuple[str, str], Handler] | None = None):
        self.routes = routes or {}
        self.requests: list[httpx.Request] = []
        self.logins = 0

    def __call__(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        if request.url.path == "/api/auth/login":
            self.logins += 1
            body = json.loads(request.content)
            if body["password"] != SETTINGS.agent_password:
                return httpx.Response(401, json={"error": "Napačen epoštni naslov ali geslo"})
            return httpx.Response(
                200, json={"id": "agent"}, headers={"set-cookie": f"token=jwt-{self.logins}; Path=/; HttpOnly"}
            )
        handler = self.routes.get((request.method, request.url.path))
        if handler is None:
            return httpx.Response(404, json={"error": "Ni najdeno."})
        return handler(request)

    def api_requests(self) -> list[httpx.Request]:
        return [r for r in self.requests if r.url.path != "/api/auth/login"]


def make_client(backend: FakeBackend, settings: Settings = SETTINGS) -> Client:
    joinly = JoinlyClient(settings, transport=httpx.MockTransport(backend))
    return Client(create_server(joinly))


def ok(payload: Any, status: int = 200) -> Handler:
    return lambda _request: httpx.Response(status, json=payload)


def result_json(result: Any) -> Any:
    return json.loads(result.content[0].text)


EVENTS_PAGE = {"events": [{"id": EVENT_ID, "title": "Pohod"}], "page": 1, "totalPages": 1}


async def test_lists_tools_with_read_and_write_annotations() -> None:
    async with make_client(FakeBackend()) as client:
        tools = {tool.name: tool for tool in (await client.list_tools()).tools}

    assert set(tools) == {
        "list_events",
        "get_event",
        "list_categories",
        "get_my_profile",
        "create_event",
        "register_for_event",
        "cancel_registration",
    }
    for name in ("list_events", "get_event", "list_categories", "get_my_profile"):
        assert tools[name].annotations.read_only_hint is True
    for name in ("create_event", "register_for_event", "cancel_registration"):
        assert tools[name].annotations.read_only_hint is False
    assert all(tool.description for tool in tools.values())
    region_schema = tools["create_event"].input_schema["properties"]["region"]
    assert "Gorenjska" in region_schema["enum"]


async def test_list_events_logs_in_and_maps_filters_to_api_parameters() -> None:
    backend = FakeBackend({("GET", "/api/events"): ok(EVENTS_PAGE)})
    async with make_client(backend) as client:
        result = await client.call_tool(
            "list_events",
            {
                "query": " pohod ",
                "category_id": CATEGORY_ID,
                "region": "Gorenjska",
                "difficulty": "lahko",
                "date_from": "2027-01-10",
                "date_to": "2027-01-10",
                "free_only": True,
                "page": 2,
            },
        )

    assert not result.is_error
    assert result_json(result) == EVENTS_PAGE
    assert backend.logins == 1
    [request] = backend.api_requests()
    assert request.headers["cookie"] == "token=jwt-1"
    assert dict(request.url.params) == {
        "page": "2",
        "q": "pohod",
        "categoryId": CATEGORY_ID,
        "region": "Gorenjska",
        "difficulty": "lahko",
        "from": "2027-01-10T00:00:00+01:00",
        "to": "2027-01-11T00:00:00+01:00",
        "freeOnly": "true",
    }


async def test_list_events_without_filters_sends_only_the_page() -> None:
    backend = FakeBackend({("GET", "/api/events"): ok(EVENTS_PAGE)})
    async with make_client(backend) as client:
        await client.call_tool("list_events", {})

    assert dict(backend.api_requests()[0].url.params) == {"page": "1"}


async def test_date_bounds_follow_daylight_saving_time() -> None:
    backend = FakeBackend({("GET", "/api/events"): ok(EVENTS_PAGE)})
    async with make_client(backend) as client:
        await client.call_tool("list_events", {"date_from": "2027-07-01", "date_to": "2027-07-31"})

    params = backend.api_requests()[0].url.params
    assert params["from"] == "2027-07-01T00:00:00+02:00"
    assert params["to"] == "2027-08-01T00:00:00+02:00"


@pytest.mark.parametrize(
    ("arguments", "message"),
    [
        ({"region": "Mars"}, "region"),
        ({"difficulty": "ekstremno"}, "difficulty"),
        ({"category_id": "ni-uuid"}, "category_id"),
        ({"page": 0}, "page"),
        ({"date_from": "10. 1. 2027"}, "date_from"),
        ({"query": "po"}, "Iskalni niz mora imeti vsaj 3 znake."),
        ({"date_from": "2027-02-01", "date_to": "2027-01-01"}, "Datum od ne sme biti po datumu do."),
    ],
)
async def test_list_events_rejects_invalid_arguments_without_calling_backend(
    arguments: dict[str, Any], message: str
) -> None:
    backend = FakeBackend()
    async with make_client(backend) as client:
        result = await client.call_tool("list_events", arguments)

    assert result.is_error
    assert message in result.content[0].text
    assert backend.api_requests() == []


VALID_EVENT = {
    "title": "Jutranji pohod",
    "description": "Lahek pohod na Šmarno goro.",
    "category_id": CATEGORY_ID,
    "location_name": "Šmarna gora",
    "region": "Osrednjeslovenska",
    "starts_at": "2027-01-15T09:00:00+01:00",
    "ends_at": "2027-01-15T12:00:00+01:00",
    "difficulty": "lahko",
    "capacity": 10,
}


async def test_create_event_posts_camel_case_body() -> None:
    backend = FakeBackend({("POST", "/api/events"): ok({"id": EVENT_ID}, 201)})
    async with make_client(backend) as client:
        result = await client.call_tool("create_event", VALID_EVENT)

    assert not result.is_error
    assert result_json(result) == {"id": EVENT_ID, "message": "Dogodek ustvarjen."}
    assert json.loads(backend.api_requests()[0].content) == {
        "title": "Jutranji pohod",
        "description": "Lahek pohod na Šmarno goro.",
        "categoryId": CATEGORY_ID,
        "locationName": "Šmarna gora",
        "region": "Osrednjeslovenska",
        "startsAt": "2027-01-15T09:00:00+01:00",
        "endsAt": "2027-01-15T12:00:00+01:00",
        "difficulty": "lahko",
        "capacity": 10,
    }


@pytest.mark.parametrize(
    ("override", "message"),
    [
        ({"capacity": 0}, "capacity"),
        ({"region": "Atlantida"}, "region"),
        ({"starts_at": "2027-01-15T09:00:00"}, "starts_at"),
        ({"ends_at": "2027-01-15T08:00:00+01:00"}, "Konec dogodka mora biti po začetku."),
        ({"title": ""}, "title"),
    ],
)
async def test_create_event_validates_input(override: dict[str, Any], message: str) -> None:
    backend = FakeBackend()
    async with make_client(backend) as client:
        result = await client.call_tool("create_event", {**VALID_EVENT, **override})

    assert result.is_error
    assert message in result.content[0].text
    assert backend.api_requests() == []


async def test_backend_errors_are_returned_to_the_agent() -> None:
    backend = FakeBackend(
        {
            ("POST", f"/api/events/{EVENT_ID}/participation"): ok({"error": "Dogodek je poln."}, 409),
        }
    )
    async with make_client(backend) as client:
        result = await client.call_tool("register_for_event", {"event_id": EVENT_ID})

    assert result.is_error
    assert "Dogodek je poln." in result.content[0].text


async def test_register_and_cancel_call_participation_endpoint() -> None:
    path = f"/api/events/{EVENT_ID}/participation"
    backend = FakeBackend(
        {
            ("POST", path): ok({"message": "Prijava uspešna."}, 201),
            ("DELETE", path): ok({"message": "Odjava uspešna."}),
        }
    )
    async with make_client(backend) as client:
        registered = await client.call_tool("register_for_event", {"event_id": EVENT_ID})
        cancelled = await client.call_tool("cancel_registration", {"event_id": EVENT_ID})

    assert result_json(registered) == {"message": "Prijava uspešna."}
    assert result_json(cancelled) == {"message": "Odjava uspešna."}
    assert [(r.method, r.url.path) for r in backend.api_requests()] == [("POST", path), ("DELETE", path)]
    assert backend.logins == 1


async def test_logs_in_again_when_the_token_expires() -> None:
    responses = iter([httpx.Response(401, json={"error": "Za to se morate prijaviti."}), httpx.Response(200, json={})])
    backend = FakeBackend({("GET", "/api/users/me"): lambda _r: next(responses)})
    async with make_client(backend) as client:
        result = await client.call_tool("get_my_profile", {})

    assert not result.is_error
    assert backend.logins == 2
    assert [r.headers["cookie"] for r in backend.api_requests()] == ["token=jwt-1", "token=jwt-2"]


async def test_reports_missing_credentials_and_failed_login() -> None:
    async with make_client(FakeBackend(), Settings("http://joinly.test", None, None)) as client:
        missing = await client.call_tool("list_categories", {})
    wrong = Settings("http://joinly.test", "agent@joinly.test", "napacno-geslo")
    async with make_client(FakeBackend(), wrong) as client:
        failed = await client.call_tool("list_categories", {})

    assert missing.is_error and "JOINLY_AGENT_EMAIL" in missing.content[0].text
    assert failed.is_error and "Prijava računa agenta ni uspela" in failed.content[0].text


async def test_resources_describe_data_model_and_list_categories() -> None:
    categories = [{"id": CATEGORY_ID, "name": "Pohodništvo"}]
    backend = FakeBackend({("GET", "/api/categories"): ok(categories)})
    async with make_client(backend) as client:
        uris = {str(r.uri) for r in (await client.list_resources()).resources}
        model = await client.read_resource("joinly://data-model")
        live = await client.read_resource("joinly://categories")

    assert uris == {"joinly://data-model", "joinly://categories"}
    assert "participations" in model.contents[0].text
    assert "Gorenjska" in model.contents[0].text
    assert json.loads(live.contents[0].text) == categories


def test_settings_prefer_environment_over_env_file(tmp_path: Path) -> None:
    env_file = tmp_path / ".env"
    env_file.write_text(
        "# komentar\nJOINLY_API_URL=http://file:3000/\nJOINLY_AGENT_EMAIL=file@joinly.test\n"
        'JOINLY_AGENT_PASSWORD="iz-datoteke"\n',
        encoding="utf-8",
    )

    settings = load_settings({"JOINLY_AGENT_EMAIL": "env@joinly.test"}, env_file)

    assert settings.api_url == "http://file:3000"
    assert settings.agent_email == "env@joinly.test"
    assert settings.agent_password == "iz-datoteke"
    assert "iz-datoteke" not in repr(settings)


def test_settings_default_to_local_backend(tmp_path: Path) -> None:
    settings = load_settings({}, tmp_path / "ne-obstaja.env")

    assert settings.api_url == "http://localhost:3000"
    assert not settings.has_credentials
