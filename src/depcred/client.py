"""Zero-dependency stdlib client, local manifest parser, and stdio MCP bridge for DepCred."""
from __future__ import annotations

import json
import os
import re
import sys
from typing import Any, Dict, List, Mapping, Optional, Sequence, TextIO
import urllib.error
import urllib.parse
import urllib.request

__version__ = "1.0.0"

DEFAULT_ORIGIN = os.environ.get("DEPCRED_ORIGIN", "https://depcred.com").rstrip("/")
DEFAULT_MCP_URL = os.environ.get("DEPCRED_MCP_URL", f"{DEFAULT_ORIGIN}/mcp")

_PEP503_RE = re.compile(r"[-_.]+")
_REQ_NAME_RE = re.compile(r"^([A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?)")
_TOML_SECTION_RE = re.compile(r"^\s*\[([^\]]+)\]\s*$")
_TOML_KV_RE = re.compile(r"^\s*([A-Za-z0-9_.-]+)\s*=\s*(.+)$")
_IGNORED_KEYS = frozenset({"python"})


class DepCredError(RuntimeError):
    """Raised when an upstream DepCred API or MCP request fails."""


def normalize_pep503(raw: str) -> str:
    """Normalize a package identifier to lowercase PEP 503 hyphenated form."""
    return _PEP503_RE.sub("-", raw.strip().lower()).strip("-")


def _split_top_level_commas(raw: str) -> List[str]:
    parts: List[str] = []
    depth = 0
    start = 0
    for idx, ch in enumerate(raw):
        if ch == "[":
            depth += 1
        elif ch == "]" and depth > 0:
            depth -= 1
        elif ch == "," and depth == 0:
            parts.append(raw[start:idx])
            start = idx + 1
    parts.append(raw[start:])
    return parts


def _extract_pep508_pkg(spec: str) -> Optional[str]:
    part = spec.split("#", 1)[0].strip()
    if not part or part.startswith("-"):
        return None
    part = part.split(";", 1)[0].strip()
    if " @ " in part:
        part = part.split(" @ ", 1)[0].strip()
    part = part.split("[", 1)[0].strip()
    m = _REQ_NAME_RE.match(part)
    if not m or len(m.group(1)) > 100:
        return None
    norm = normalize_pep503(m.group(1))
    if not norm or norm in _IGNORED_KEYS:
        return None
    return norm


def _strip_toml_comment(line: str) -> str:
    in_quote = ""
    i = 0
    n = len(line)
    out: List[str] = []
    while i < n:
        ch = line[i]
        if in_quote:
            if in_quote in ('"', '"""') and ch == "\\" and i + 1 < n:
                out.append(ch + line[i + 1])
                i += 2
                continue
            if len(in_quote) == 3 and line[i : i + 3] == in_quote:
                out.append(in_quote)
                in_quote = ""
                i += 3
                continue
            if len(in_quote) == 1 and ch == in_quote:
                out.append(ch)
                in_quote = ""
                i += 1
                continue
            out.append(ch)
            i += 1
            continue
        tri = line[i : i + 3]
        if tri in ('"""', "'''"):
            in_quote = tri
            out.append(tri)
            i += 3
            continue
        if ch in ('"', "'"):
            in_quote = ch
            out.append(ch)
            i += 1
            continue
        if ch == "#":
            break
        out.append(ch)
        i += 1
    return "".join(out)


def _scan_toml_array_chunk(chunk: str, brace_depth: int) -> tuple[List[str], int, bool]:
    extracted: List[str] = []
    i = 0
    n = len(chunk)
    depth = brace_depth
    closed = False
    while i < n:
        ch = chunk[i]
        tri = chunk[i : i + 3]
        if tri in ('"""', "'''"):
            allow_esc = tri == '"""'
            i += 3
            buf: List[str] = []
            while i < n:
                if allow_esc and chunk[i] == "\\" and i + 1 < n:
                    buf.append(chunk[i + 1])
                    i += 2
                    continue
                if chunk[i : i + 3] == tri:
                    i += 3
                    break
                buf.append(chunk[i])
                i += 1
            if depth == 0:
                extracted.append("".join(buf))
            continue
        if ch in ('"', "'"):
            delim = ch
            allow_esc = delim == '"'
            i += 1
            buf_s: List[str] = []
            while i < n:
                if allow_esc and chunk[i] == "\\" and i + 1 < n:
                    buf_s.append(chunk[i + 1])
                    i += 2
                    continue
                if chunk[i] == delim:
                    i += 1
                    break
                buf_s.append(chunk[i])
                i += 1
            if depth == 0:
                extracted.append("".join(buf_s))
            continue
        if ch == "#":
            break
        if ch == "{":
            depth += 1
        elif ch == "}" and depth > 0:
            depth -= 1
        elif ch == "]" and depth == 0:
            closed = True
            break
        i += 1
    return extracted, depth, closed


def parse_manifest(text: str) -> List[str]:
    """Parse `requirements.txt`, `pyproject.toml` (PEP 621 / PEP 735 / Poetry / `uv`), or `#reqs=` locally."""
    if not text:
        return []
    raw = text[:65536].strip()
    if not raw:
        return []
    if raw.startswith("#reqs="):
        raw = raw[len("#reqs=") :]
    elif raw.startswith("reqs="):
        raw = raw[len("reqs=") :]

    is_toml = any(
        tok in raw
        for tok in ("[project", "[tool.poetry", "[dependency-groups", "[tool.uv", "[tool.pdm", "[tool.hatch")
    ) or bool(re.search(r"^\s*(?:dev-|override-|constraint-)?dependencies\s*=\s*\[", raw, re.MULTILINE))

    if not is_toml and "\n" not in raw and "&" in raw:
        raw = raw.split("&", 1)[0]

    results: List[str] = []
    seen: set[str] = set()

    def _push(pkg: Optional[str]) -> None:
        if pkg and pkg not in seen and len(results) < 300:
            seen.add(pkg)
            results.append(pkg)

    if not is_toml and "\n" not in raw and "," in raw:
        for tok in _split_top_level_commas(raw):
            _push(_extract_pep508_pkg(tok))
        return results

    lines = raw.splitlines()[:1000]
    if is_toml:
        section = ""
        in_array = False
        brace_depth = 0
        for raw_line in lines:
            if len(results) >= 300:
                break
            line = _strip_toml_comment(raw_line).strip()
            if not line:
                continue
            if in_array:
                items, brace_depth, closed = _scan_toml_array_chunk(line, brace_depth)
                for it in items:
                    _push(_extract_pep508_pkg(it))
                if closed:
                    in_array = False
                    brace_depth = 0
                continue
            sec_m = _TOML_SECTION_RE.match(line)
            if sec_m:
                section = sec_m.group(1).strip().lower()
                continue
            kv_m = _TOML_KV_RE.match(line)
            if kv_m:
                key_name = kv_m.group(1).strip()
                key_low = key_name.lower()
                rhs = kv_m.group(2).strip()
                is_arr_decl = (
                    (section == "project" and key_low == "dependencies")
                    or section in ("project.optional-dependencies", "dependency-groups")
                    or (section == "tool.uv" and key_low in ("dev-dependencies", "override-dependencies", "constraint-dependencies"))
                    or (section == "" and key_low in ("dependencies", "dev-dependencies", "override-dependencies", "constraint-dependencies"))
                )
                if is_arr_decl and "[" in rhs:
                    after = rhs[rhs.index("[") + 1 :]
                    items, depth, closed = _scan_toml_array_chunk(after, 0)
                    for it in items:
                        _push(_extract_pep508_pkg(it))
                    if not closed:
                        in_array = True
                        brace_depth = depth
                    continue
                is_poetry = section in ("tool.poetry.dependencies", "tool.poetry.dev-dependencies") or (
                    section.startswith("tool.poetry.") and section.endswith((".dependencies", ".dev-dependencies"))
                )
                if is_poetry:
                    norm_k = normalize_pep503(key_name)
                    if norm_k and norm_k not in _IGNORED_KEYS:
                        _push(norm_k)
        return results

    merged: List[str] = []
    buf = ""
    for raw_line in lines:
        stripped = raw_line.split("#", 1)[0].rstrip()
        if stripped.endswith("\\"):
            buf += stripped[:-1] + " "
        else:
            merged.append(buf + stripped)
            buf = ""
    if buf:
        merged.append(buf)
    for entry in merged:
        trimmed = entry.strip()
        if trimmed and not trimmed.startswith("-"):
            _push(_extract_pep508_pkg(trimmed))
    return results


def build_sandbox_url(
    manifest_or_packages: str | Sequence[str],
    origin: str = DEFAULT_ORIGIN,
    source: str = "py-sdk",
) -> str:
    """Build a 100% zero-upload `#reqs=` browser sandbox URL without sending private dependencies over HTTP."""
    if isinstance(manifest_or_packages, str):
        pkgs = parse_manifest(manifest_or_packages)
    else:
        pkgs = [normalize_pep503(p) for p in manifest_or_packages if normalize_pep503(p)]
    base = origin.rstrip("/")
    joined = ",".join(pkgs[:100])
    suffix = f"&src={urllib.parse.quote(source)}" if source else ""
    return f"{base}/#reqs={joined}{suffix}"


class DepCredClient:
    """Keyless read-only HTTP & MCP client for DepCred (`https://depcred.com`)."""

    def __init__(
        self,
        origin: str = DEFAULT_ORIGIN,
        mcp_url: Optional[str] = None,
        timeout: float = 15.0,
    ) -> None:
        self.origin = origin.rstrip("/")
        self.mcp_url = mcp_url or f"{self.origin}/mcp"
        self.timeout = timeout
        self._ua = f"depcred-python/{__version__}"

    def _get_json(self, path: str) -> Dict[str, Any]:
        url = f"{self.origin}{path}"
        req = urllib.request.Request(
            url,
            headers={"Accept": "application/json", "User-Agent": self._ua},
            method="GET",
        )
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            body = exc.read().decode("utf-8", errors="replace")
            if exc.code == 404:
                try:
                    return json.loads(body)
                except ValueError:
                    return {"found": False, "status": 404}
            raise DepCredError(f"HTTP {exc.code} from {url}: {body[:300]}") from exc
        except urllib.error.URLError as exc:
            raise DepCredError(f"Network error contacting {url}: {exc}") from exc

    def post_mcp_raw(self, rpc_payload: Any) -> Any:
        """Send a raw JSON-RPC 2.0 request or batch to `POST /mcp`."""
        data = json.dumps(rpc_payload).encode("utf-8")
        req = urllib.request.Request(
            self.mcp_url,
            data=data,
            headers={
                "Content-Type": "application/json",
                "Accept": "application/json",
                "User-Agent": self._ua,
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                if resp.status in (202, 204):
                    return None
                raw_text = resp.read().decode("utf-8")
                return json.loads(raw_text) if raw_text.strip() else None
        except urllib.error.HTTPError as exc:
            body = exc.read().decode("utf-8", errors="replace")
            raise DepCredError(f"MCP HTTP {exc.code} from {self.mcp_url}: {body[:300]}") from exc
        except urllib.error.URLError as exc:
            raise DepCredError(f"MCP network error contacting {self.mcp_url}: {exc}") from exc

    def mcp_call(self, tool_name: str, arguments: Mapping[str, Any]) -> Dict[str, Any]:
        """Call one of DepCred's 5 keyless MCP tools and parse the compact JSON response."""
        rpc_res = self.post_mcp_raw(
            {
                "jsonrpc": "2.0",
                "id": 1,
                "method": "tools/call",
                "params": {"name": tool_name, "arguments": dict(arguments)},
            }
        )
        if not isinstance(rpc_res, dict):
            raise DepCredError(f"Unexpected MCP response: {rpc_res!r}")
        if "error" in rpc_res:
            raise DepCredError(str(rpc_res["error"]))
        content = rpc_res.get("result", {}).get("content") or []
        if content and isinstance(content[0], dict) and "text" in content[0]:
            return json.loads(str(content[0]["text"]))
        return rpc_res

    def get_package(self, package: str) -> Dict[str, Any]:
        """Fetch full G1–G5 provenance-tagged audit record for a package, repo, or import alias."""
        slug = urllib.parse.quote(package.strip(), safe="")
        res = self._get_json(f"/api/pkg/{slug}")
        if not res.get("found"):
            return {"found": False, "queried": package}
        pkg_doc = dict(res["pkg"])
        pkg_doc["found"] = True
        pkg_doc["redirected_from"] = res.get("redirected_from")
        return pkg_doc

    def search(self, query: str) -> Dict[str, Any]:
        """Search 8,750+ packages by PEP 503 name, GitHub `owner/repo`, or Python `import` alias."""
        q = urllib.parse.quote(query.strip(), safe="")
        return self._get_json(f"/api/search?q={q}")

    def get_org(self, org_slug: str) -> Dict[str, Any]:
        """Fetch aggregated package stewardship card for a GitHub organization."""
        slug = urllib.parse.quote(org_slug.strip().lower(), safe="")
        return self._get_json(f"/api/org/{slug}")

    def compare_alternatives(self, package: str, compact: bool = True) -> Dict[str, Any]:
        """Compare `package` against zero-redline peers in the same `functional_group`."""
        return self.mcp_call("compare_alternatives", {"package": package, "compact": compact})

    def audit_manifest(self, manifest_text: str) -> Dict[str, Any]:
        """Run remote compact manifest audit via `audit_requirements_lite`."""
        return self.mcp_call("audit_requirements_lite", {"manifest_text": manifest_text})


def get_package(package: str, origin: str = DEFAULT_ORIGIN) -> Dict[str, Any]:
    """Convenience wrapper around `DepCredClient(origin).get_package(package)`."""
    return DepCredClient(origin=origin).get_package(package)


def search(query: str, origin: str = DEFAULT_ORIGIN) -> Dict[str, Any]:
    """Convenience wrapper around `DepCredClient(origin).search(query)`."""
    return DepCredClient(origin=origin).search(query)


def get_org(org_slug: str, origin: str = DEFAULT_ORIGIN) -> Dict[str, Any]:
    """Convenience wrapper around `DepCredClient(origin).get_org(org_slug)`."""
    return DepCredClient(origin=origin).get_org(org_slug)


def compare_alternatives(package: str, compact: bool = True, origin: str = DEFAULT_ORIGIN) -> Dict[str, Any]:
    """Convenience wrapper around `DepCredClient(origin).compare_alternatives(package)`."""
    return DepCredClient(origin=origin).compare_alternatives(package, compact=compact)


def audit_manifest(manifest_text: str, origin: str = DEFAULT_ORIGIN) -> Dict[str, Any]:
    """Convenience wrapper around `DepCredClient(origin).audit_manifest(manifest_text)`."""
    return DepCredClient(origin=origin).audit_manifest(manifest_text)


def run_stdio_mcp_bridge(
    mcp_url: str = DEFAULT_MCP_URL,
    stdin: TextIO = sys.stdin,
    stdout: TextIO = sys.stdout,
) -> int:
    """Bridge newline-delimited JSON-RPC 2.0 MCP traffic on `stdio` to Streamable HTTP `POST /mcp`."""
    client = DepCredClient(mcp_url=mcp_url)
    for raw_line in stdin:
        line = raw_line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except ValueError:
            stdout.write(
                json.dumps(
                    {
                        "jsonrpc": "2.0",
                        "id": None,
                        "error": {"code": -32700, "message": "Invalid JSON on stdio"},
                    }
                )
                + "\n"
            )
            stdout.flush()
            continue

        is_notification = isinstance(msg, dict) and "id" not in msg
        try:
            reply = client.post_mcp_raw(msg)
            if not is_notification and reply is not None:
                stdout.write(json.dumps(reply) + "\n")
                stdout.flush()
        except Exception as exc:  # noqa: BLE001
            if not is_notification:
                req_id = msg.get("id") if isinstance(msg, dict) else None
                stdout.write(
                    json.dumps(
                        {
                            "jsonrpc": "2.0",
                            "id": req_id,
                            "error": {"code": -32603, "message": str(exc)},
                        }
                    )
                    + "\n"
                )
                stdout.flush()
    return 0
