# DepCred Agent Starter (`depcred-agent-starter`)

[![DepCred Verified](https://depcred.com/badge/pydantic.svg)](https://depcred.com/?src=github-starter)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-com.depcred%2Fmcp-0f172a)](https://registry.modelcontextprotocol.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-2563eb.svg)](./LICENSE)

> *"GitHub counts Stars. PyPI counts raw CDN hits. DepCred measures de-inflated adoption and maintainer survival."*

Official **8-in-1 open-source integration kit** for **[DepCred (`depcred.com`)](https://depcred.com)** — keyless Streamable HTTP MCP connectors, local `stdio` bridges, Agent Skills, pure-stdlib Python SDK/CLI (`depcred`), and the zero-dependency V2.1 TypeScript math kernel (`@depcred/math`).

<!-- Official MCP Registry PyPI & Repository Ownership Marker -->
mcp-name: com.depcred/mcp

---

## 1. Zero-Install Remote MCP (`POST https://depcred.com/mcp`)

DepCred's edge MCP server is **100% keyless and read-only** (`< 10ms` edge response, `< 120 Token` compact payloads across **8,750+ Python & AI packages**).

### Claude Code
```bash
claude mcp add --transport http depcred https://depcred.com/mcp
# Or install the full plugin + skill bundle:
claude plugin marketplace add depcred/depcred-agent-starter
```

### Cursor / Windsurf / VS Code (`.mcp.json` / `.cursor/mcp.json`)
```json
{
  "mcpServers": {
    "depcred": {
      "url": "https://depcred.com/mcp"
    }
  }
}
```

### OpenAI Codex CLI (`~/.codex/config.toml`)
```toml
[mcp_servers.depcred]
url = "https://depcred.com/mcp"
```

### Gemini CLI Extension
```bash
gemini extensions install https://github.com/depcred/depcred-agent-starter
```

### Agent Skills (`skills.sh` / Cursor / Claude / Antigravity)
```bash
npx skills add depcred/depcred-agent-starter
```

---

## 2. Local `stdio` MCP Bridges (npm / `uvx` / Docker OCI)

For MCP hosts that only support `stdio` subprocesses, use any of the three zero-dependency bridges:

```bash
# Node.js >= 18 (npm: depcred-mcp)
npx -y depcred-mcp

# Python >= 3.10 (PyPI: depcred, 100% pure stdlib)
uvx depcred mcp

# Daemonless Multi-Arch OCI Container (GHCR / Docker Hub)
docker run -i --rm ghcr.io/depcred/mcp:latest
```

---

## 3. Python SDK & CI Gate CLI (`pip install depcred`)

Zero third-party dependencies (`urllib.request` stdlib only, Python `3.10+`):

```bash
# Terminal 3-second package audit scorecard
depcred check fastapi
depcred check six

# Enforce a credibility floor or zero-redline gate in CI pipelines
depcred check litellm --fail-under 75 --fail-on-redline

# Zero-upload local manifest parse -> opens/prints private #reqs= browser sandbox URL
depcred audit pyproject.toml --offline

# Remote compact manifest audit with healthy same-functional-group replacement hints
depcred audit requirements.txt --fail-on-risky
```

```python
import depcred

pkg = depcred.get_package("bs4")  # Resolves import alias -> beautifulsoup4
print(pkg["pkg_id"], pkg["depcred_score"], pkg["verdict_tier"], pkg["dc_seal_v1"])

# Generate a 100% zero-upload local sandbox URL from a private pyproject.toml
url = depcred.build_sandbox_url(open("pyproject.toml", encoding="utf-8").read())
print(url)
```

---

## 4. Pure TypeScript De-Inflation Kernel (`@depcred/math` on JSR & npm)

1:1 bitwise isomorphic with DepCred's Python scoring engine (`CB-02` verified across 8,754 packages, `isolatedDeclarations: true`, zero dependencies — runs in Deno, Node.js, Bun, Cloudflare Workers, and Browsers):

```bash
# JSR
npx jsr add @depcred/math

# npm
npm install @depcred/math
```

```ts
import {
  evaluateTelemetrySieve,
  parseDependencyManifest,
  resolveVerdictTier,
} from "@depcred/math";

const ids = parseDependencyManifest(`
[project]
dependencies = ["fastapi>=0.115", "pydantic[email]>=2.10", "six>=1.16"]
`);
console.log(ids); // ["fastapi", "pydantic", "six"]
```

---

## 5. Repository Layout

| Path | Ecosystem Target | Description |
| :--- | :--- | :--- |
| [`server.json`](./server.json) | Official MCP Registry | `com.depcred/mcp` verified domain specification |
| [`skills/depcred/SKILL.md`](./skills/depcred/SKILL.md) | `skills.sh` & Agent Skills RFC `0.2.0` | Coding-agent dependency selection protocol |
| [`bin/depcred-mcp.mjs`](./bin/depcred-mcp.mjs) | npm `depcred-mcp` | Zero-dep Node `stdio` MCP bridge & CLI |
| [`src/depcred/`](./src/depcred/) | PyPI `depcred` | Pure-stdlib Python SDK, CLI & `stdio` MCP bridge |
| [`packages/math/`](./packages/math/) | JSR & npm `@depcred/math` | V2.1 G1–G5 TypeScript math & `#reqs=` parser |
| [`packages/dsh-depcred/`](./packages/dsh-depcred/) | npm `dsh-depcred` | Terminal audit shell & MCP host config generator |
| [`.claude-plugin/`](./.claude-plugin/) | Claude Code Marketplace | One-command Claude Code plugin + MCP registration |
| [`gemini-extension.json`](./gemini-extension.json) | Gemini CLI Extensions | Gemini CLI MCP + `SKILL.md` context extension |
| [`Dockerfile`](./Dockerfile) | GHCR & Docker Hub | Multi-arch (`amd64`/`arm64`) non-root `stdio` OCI image |
| [`companion/`](./companion/) | Greasy Fork · Firefox AMO · Edge MV3 | Zero-obfuscation `PyPI.org` & `GitHub` browser companion (`.user.js` & MV3) + multi-format README `/badge/*.svg` showcase |

## 6. Browser Companion (`PyPI.org` & `GitHub`) & Live README SVG Badges (`G4`)

- **1-Click Userscript (`Tampermonkey` / `Violentmonkey` / `Greasy Fork`)**:
  - First-party edge URL: [`https://depcred.com/companion/depcred-companion.user.js`](https://depcred.com/companion/depcred-companion.user.js)
  - Raw GitHub Auto-Sync URL: [`https://raw.githubusercontent.com/depcred/depcred-agent-starter/main/companion/depcred-companion.user.js`](https://raw.githubusercontent.com/depcred/depcred-agent-starter/main/companion/depcred-companion.user.js)
- **Firefox Add-ons (`AMO`) & Microsoft Edge / Chromium Manifest V3 `.zip` Releases**:
  - Download from [GitHub Releases (`companion-v2.1.0`)](https://github.com/depcred/depcred-agent-starter/releases/latest) or open [`https://depcred.com/?view=companion`](https://depcred.com/?view=companion)
- **Multi-Format Live README Badges (`Markdown` · `reStructuredText .rst` · `HTML`)**:
  ```markdown
  [![DepCred](https://depcred.com/badge/pydantic.svg)](https://depcred.com/pkg/pydantic?src=badge)
  ```
  ```rst
  .. image:: https://depcred.com/badge/pydantic.svg
     :target: https://depcred.com/pkg/pydantic?src=badge
     :alt: DepCred Dependency Credibility: pydantic
  ```

## License

MIT © [DepCred (`depcred.com`)](https://depcred.com)
