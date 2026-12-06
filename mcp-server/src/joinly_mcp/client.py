"""HTTP klient za obstoječi API backenda Joinly, prijavljen z ločenim računom agenta."""

from __future__ import annotations

from typing import Any

import httpx

from .config import Settings

AUTH_COOKIE = "token"


class ApiError(Exception):
    """Napaka, ki jo vrne backend (ali neuspela prijava agenta)."""

    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status
        self.message = message


def _error_message(response: httpx.Response) -> str:
    try:
        body = response.json()
    except ValueError:
        body = None
    if isinstance(body, dict) and isinstance(body.get("error"), str):
        return body["error"]
    return f"Backend je vrnil napako HTTP {response.status_code}."


class JoinlyClient:
    """Pred prvo zahtevo se prijavi prek POST /api/auth/login; ob izteku žetona (401) se prijavi znova."""

    def __init__(self, settings: Settings, transport: httpx.AsyncBaseTransport | None = None):
        self._settings = settings
        self._http = httpx.AsyncClient(base_url=settings.api_url, transport=transport, timeout=15.0)
        self._token: str | None = None

    async def aclose(self) -> None:
        await self._http.aclose()

    async def login(self) -> None:
        if not self._settings.has_credentials:
            raise ApiError(
                0,
                "Manjkajo poverilnice računa agenta: nastavite JOINLY_AGENT_EMAIL in JOINLY_AGENT_PASSWORD.",
            )
        try:
            response = await self._http.post(
                "/api/auth/login",
                json={"email": self._settings.agent_email, "password": self._settings.agent_password},
            )
        except httpx.HTTPError as exc:
            raise ApiError(0, f"Backend na {self._settings.api_url} ni dosegljiv ({exc}).") from exc
        if response.is_error:
            raise ApiError(response.status_code, f"Prijava računa agenta ni uspela: {_error_message(response)}")
        token = response.cookies.get(AUTH_COOKIE)
        if not token:
            raise ApiError(response.status_code, "Prijava računa agenta ni vrnila piškotka s žetonom.")
        self._token = token

    async def request(
        self,
        method: str,
        path: str,
        *,
        params: dict[str, Any] | None = None,
        json: dict[str, Any] | None = None,
    ) -> Any:
        if self._token is None:
            await self.login()
        response = await self._send(method, path, params, json)
        if response.status_code == 401:
            await self.login()
            response = await self._send(method, path, params, json)
        if response.is_error:
            raise ApiError(response.status_code, _error_message(response))
        return response.json()

    async def _send(
        self, method: str, path: str, params: dict[str, Any] | None, json: dict[str, Any] | None
    ) -> httpx.Response:
        try:
            return await self._http.request(
                method, path, params=params, json=json, headers={"Cookie": f"{AUTH_COOKIE}={self._token}"}
            )
        except httpx.HTTPError as exc:
            raise ApiError(0, f"Backend na {self._settings.api_url} ni dosegljiv ({exc}).") from exc
