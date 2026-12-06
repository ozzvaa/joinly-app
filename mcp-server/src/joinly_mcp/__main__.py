"""Zagon MCP strežnika Joinly prek stdio: python -m joinly_mcp."""

from .client import JoinlyClient
from .config import load_settings
from .server import create_server


def main() -> None:
    server = create_server(JoinlyClient(load_settings()))
    server.run()


if __name__ == "__main__":
    main()
