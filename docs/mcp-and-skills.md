# Keyless Streamable HTTP MCP & Agent Skills Integration

DepCred provides a **100% keyless, read-only Streamable HTTP MCP endpoint** at `POST https://depcred.com/mcp` (`com.depcred/mcp`).

## 1. Direct Remote HTTP MCP Configuration (Recommended)

```json
{
  "mcpServers": {
    "depcred": {
      "type": "http",
      "url": "https://depcred.com/mcp"
    }
  }
}
```

## 2. Five Context-Compressed MCP Tools (`< 120 Tokens`)

1. `search_packages`: Resolve PEP 503 package name, GitHub `owner/repo`, or wheel-verified Python `import` module (`bs4`, `PIL`, `yaml`, `fitz`, `sklearn`).
2. `get_package_credibility`: Fetch `DepCred Score (0-100)`, 4-layer download funnel, role-quantile `Star Divergence %`, `Ghost Issue Share %`, `provenance`, and 7 supply-chain survival redlines.
3. `compare_alternatives`: Compare against zero-redline peers in the exact same fine-grained `functional_group`.
4. `get_category_leaderboard`: Inspect family-deduplicated production leaders across 8 ecosystem tracks.
5. `audit_requirements_lite`: Pre-check a project `requirements.txt` or `pyproject.toml` and generate a zero-upload `https://depcred.com/#reqs=...&src=mcp` sandbox link.

## 3. Agent Skills (`skills.sh`), Claude Code, Gemini CLI & OCI Container

```bash
# Vercel skills.sh / Agent Skills RFC 0.2.0
npx skills add depcred/depcred-agent-starter

# Zero-dependency Python stdio MCP bridge via uvx
uvx depcred mcp

# Multi-arch daemonless OCI container (linux/amd64, linux/arm64)
docker run -i --rm ghcr.io/depcred/mcp:1.0.0
```
