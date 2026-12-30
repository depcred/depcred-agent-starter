"""Unit tests for the zero-dependency `depcred` Python SDK, CLI, and stdio MCP bridge."""
from __future__ import annotations

import io
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))

import depcred  # noqa: E402
from depcred.cli import main as cli_main  # noqa: E402
from depcred.client import parse_manifest, run_stdio_mcp_bridge  # noqa: E402


class PythonSdkAndCliTests(unittest.TestCase):
    def test_parse_manifest_pep621_pep735_poetry_uv(self) -> None:
        toml_text = '''
[project]
name = "demo"
dependencies = [
  "FastAPI[standard]>=0.115; python_version >= '3.11'",
  'pydantic_ai[logfire,mcp]>=0.1; sys_platform != "win32"',
]
[dependency-groups]
dev = [{include-group = "lint"}, "pytest>=8.3"]
[tool.uv]
dev-dependencies = ["ruff>=0.9"]
[tool.poetry.dependencies]
python = "^3.12"
httpx = {version = "^0.28", extras = ["http2"]}
'''
        self.assertEqual(
            parse_manifest(toml_text),
            ["fastapi", "pydantic-ai", "pytest", "ruff", "httpx"],
        )

    def test_offline_cli_audit_zero_network(self) -> None:
        buf = io.StringIO()
        with patch("sys.stdout", buf):
            code = cli_main(["audit", "fastapi>=0.115,pydantic[email]>=2.10,six", "--offline", "--json"])
        self.assertEqual(code, 0)
        out = json.loads(buf.getvalue())
        self.assertEqual(out["packages"], ["fastapi", "pydantic", "six"])
        self.assertIn("/#reqs=fastapi,pydantic,six&src=cli-offline", out["sandbox_url"])

    def test_stdio_mcp_bridge_handles_rpc_and_notifications(self) -> None:
        fake_in = io.StringIO(
            json.dumps({"jsonrpc": "2.0", "method": "notifications/initialized"}) + "\n"
            + json.dumps({"jsonrpc": "2.0", "id": 7, "method": "ping"}) + "\n"
            + "{malformed_json\n"
        )
        fake_out = io.StringIO()

        def _mock_post(self_obj, payload):  # noqa: ANN001
            if payload.get("method") == "notifications/initialized":
                return None
            return {"jsonrpc": "2.0", "id": payload.get("id"), "result": {}}

        with patch("depcred.client.DepCredClient.post_mcp_raw", new=_mock_post):
            rc = run_stdio_mcp_bridge(stdin=fake_in, stdout=fake_out)
        self.assertEqual(rc, 0)
        lines = [json.loads(x) for x in fake_out.getvalue().splitlines() if x.strip()]
        self.assertEqual(len(lines), 2)
        self.assertEqual(lines[0]["id"], 7)
        self.assertEqual(lines[1]["error"]["code"], -32700)


if __name__ == "__main__":
    unittest.main()
