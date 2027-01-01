# DepCred Browser Companion (`PyPI.org` & `GitHub`)

[![DepCred](https://depcred.com/badge/pydantic.svg)](https://depcred.com/pkg/pydantic?src=badge)

Single-source, **100% unminified and zero-obfuscation** browser companion for **[DepCred (`depcred.com`)](https://depcred.com)** — surfacing 3-second de-inflated Python & AI dependency adoption telemetry, `G5` mature bedrock immunity, 7 supply-chain survival checks, and 1-click multi-format README badge snippets directly on `PyPI.org` and public `GitHub` repositories.

---

## Features

1. **`PyPI.org` Project Page Inline Audit Card (`https://pypi.org/project/*`)**
   - Displays `DepCred Score (0–100)`, `Non-CI Modern Share %` (`uv`/`pip`/`poetry`/`pdm` on Python `3.11+`), role-quantile `Star Divergence %`, `90d Ghost Issue Share %`, and `7 Supply-Chain Checks` inside an isolated Shadow DOM card (zero CSS collision, automatic light/dark adaptation, `EN` / `简体中文` / `繁體中文`).
2. **`GitHub.com` Public Repository Card (`https://github.com/{owner}/{repo}`)**
   - Resolves strictly against DepCred's 3-tier MDM registry (`8,754` Python & AI packages). Non-Python repositories render **zero** UI clutter and **zero** console errors.
   - **Private Repository Zero-Leak Guard**: Client-side DOM check skips private/internal GitHub repositories and non-repository routes before any network request is made.
3. **`GitHub` Manifest Zero-Upload `#reqs=` Sandbox Launcher (`requirements*.txt` / `pyproject.toml`)**
   - Locally parses visible dependency names in browser memory and opens `https://depcred.com/#reqs=...` (URL `#` hash fragment never leaves the browser).
4. **1-Click Multi-Format README SVG Badge Studio (`Markdown` · `reStructuredText .rst` · `HTML`)**
   - Maintainers can copy live Shields-style `/badge/{slug}.svg` snippets directly from their PyPI/GitHub page or the extension toolbar popup.

---

## Single-Source Dual-Target Build (`python3 -m pipeline.build_g4_companion`)

```bash
# Deterministically compile Greasy Fork .user.js, Firefox AMO MV3 .zip, Edge/Chrome MV3 .zip,
# store icons/screenshots, and the Top-100 Verified Bedrock README Badge Showcase:
python3 -m pipeline.build_g4_companion
```

| Target Channel | Output Artifact | Architecture & Store Compliance |
| :--- | :--- | :--- |
| **Greasy Fork (`DR 81`) / Tampermonkey / Violentmonkey** | `companion/dist/greasyfork/depcred-companion.user.js` & `https://depcred.com/companion/depcred-companion.user.js` | 100% unminified single-file Userscript; omits external `@updateURL` per Greasy Fork webhook sync policy |
| **Firefox Add-ons (`AMO`, `DR 94`)** | `companion/dist/depcred-companion-firefox-mv3-v2.1.0.zip` | Manifest V3 (`companion@depcred.com`, `data_collection_permissions: ["none"]`, zero `innerHTML`, `"permissions": []`) |
| **Microsoft Edge Add-ons (`DR 96`) & Chrome MV3** | `companion/dist/depcred-companion-edge-chromium-mv3-v2.1.0.zip` | Manifest V3 (`service_worker`, `"permissions": []`, `host_permissions: ["https://depcred.com/*"]`) |

## Privacy & Non-Warranty Notice

See [`PRIVACY.md`](./PRIVACY.md). All metrics are objective statistical observations from public package registries and event logs, implying no subjective intent and constituting no warranty.
