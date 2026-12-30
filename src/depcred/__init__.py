"""DepCred Python SDK — zero-dependency client, manifest parser, and stdio MCP bridge."""
from __future__ import annotations

from .client import (
    DEFAULT_MCP_URL,
    DEFAULT_ORIGIN,
    DepCredClient,
    DepCredError,
    audit_manifest,
    build_sandbox_url,
    compare_alternatives,
    get_org,
    get_package,
    parse_manifest,
    run_stdio_mcp_bridge,
    search,
)

__version__ = "1.0.0"

__all__ = [
    "__version__",
    "DEFAULT_MCP_URL",
    "DEFAULT_ORIGIN",
    "DepCredClient",
    "DepCredError",
    "audit_manifest",
    "build_sandbox_url",
    "compare_alternatives",
    "get_org",
    "get_package",
    "parse_manifest",
    "run_stdio_mcp_bridge",
    "search",
]
