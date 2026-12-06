"""Nastavitve strežnika iz okoljskih spremenljivk (in neobvezne datoteke mcp-server/.env)."""

from __future__ import annotations

import os
from collections.abc import Mapping
from dataclasses import dataclass, field
from pathlib import Path

DEFAULT_API_URL = "http://localhost:3000"
DEFAULT_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


@dataclass(frozen=True)
class Settings:
    api_url: str
    agent_email: str | None
    agent_password: str | None = field(repr=False)

    @property
    def has_credentials(self) -> bool:
        return bool(self.agent_email and self.agent_password)


def read_env_file(path: Path) -> dict[str, str]:
    """Prebere preprosto datoteko KEY=VALUE; komentarji (#) in prazne vrstice se preskočijo."""
    if not path.is_file():
        return {}
    values: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip().strip("\"'")
    return values


def load_settings(environ: Mapping[str, str] | None = None, env_file: Path | None = DEFAULT_ENV_FILE) -> Settings:
    """Okoljske spremenljivke imajo prednost pred vrednostmi iz datoteke .env."""
    values = read_env_file(env_file) if env_file else {}
    values.update({k: v for k, v in (os.environ if environ is None else environ).items() if v})
    return Settings(
        api_url=values.get("JOINLY_API_URL", DEFAULT_API_URL).rstrip("/"),
        agent_email=values.get("JOINLY_AGENT_EMAIL"),
        agent_password=values.get("JOINLY_AGENT_PASSWORD"),
    )
