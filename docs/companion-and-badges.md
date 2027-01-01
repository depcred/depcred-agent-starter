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


---

# DepCred Live README SVG Badge Specification & Maintainer Guide (`/badge/*.svg`)

Open-source maintainers can embed a live, edge-cached (`< 0.3ms` render, `24h` CDN `HIT`, 100% exempt from burst rate limits via `github-camo`) **DepCred Credibility & De-Inflated Adoption Badge** in their `README.md` or PyPI `README.rst`.

---

## 1. Multi-Format Embed Templates (Replace `pydantic` with your PyPI package slug)

### Markdown (`README.md`)
```markdown
[![DepCred](https://depcred.com/badge/pydantic.svg)](https://depcred.com/pkg/pydantic?src=badge)
```

### reStructuredText (`README.rst` / Sphinx / PyPI Long Description)
```rst
.. image:: https://depcred.com/badge/pydantic.svg
   :target: https://depcred.com/pkg/pydantic?src=badge
   :alt: DepCred Dependency Credibility: pydantic
```

### HTML (`<p align="center">` Header Rows)
```html
<a href="https://depcred.com/pkg/pydantic?src=badge"><img src="https://depcred.com/badge/pydantic.svg" alt="DepCred: pydantic" height="20" /></a>
```

### AsciiDoc (`README.adoc`)
```asciidoc
image:https://depcred.com/badge/pydantic.svg[DepCred: pydantic,link=https://depcred.com/pkg/pydantic?src=badge]
```

---

## 2. Badge Verdict Semantics (V2 Objective Metrology)

| Badge Tier Label | Color | Statistical Criteria |
| :--- | :--- | :--- |
| `Verified Bedrock` | Forest Green (`#15803d`) | `DepCred Score >= 85`, `0` triggered redlines, active verified repository |
| `Mature Bedrock` | Forest Green (`#15803d`) | `G5` feature-complete baseline (`<= 3` deps, high downstream dependents, `0` overdue OSV) |
| `Production Ready` | Royal Blue (`#1d4ed8`) | `DepCred Score >= 70`, `0` triggered redlines |
| `Caution Review` | Amber (`#b45309`) | `DepCred Score 50–69.9` or hard-capped due to unlinked repo / archived / overdue OSV |
| `Divergence Watch` | Rose (`#be123c`) | High Star-to-Install divergence or multiple unaddressed survival redlines |
| `Sample <400` | Slate (`#475569`) | Stratified BigQuery download sample `< 400` hits (score withheld rather than guessed) |

---

## 3. Sample `VERIFIED_BEDROCK` Live Badges

| Package | GitHub Repository | Score | Non-CI Modern % | Live SVG Badge | Markdown Snippet |
| :--- | :--- | :---: | :---: | :--- | :--- |
| [`pydantic`](https://depcred.com/pkg/pydantic?src=badge) | `pydantic/pydantic` | **93.2** | 50.5% | [![DepCred](https://depcred.com/badge/pydantic.svg)](https://depcred.com/pkg/pydantic?src=badge) | `` [![DepCred](https://depcred.com/badge/pydantic.svg)](https://depcred.com/pkg/pydantic?src=badge) `` |
| [`pydantic-core`](https://depcred.com/pkg/pydantic-core?src=badge) | `pydantic/pydantic` | **93.6** | 50.4% | [![DepCred](https://depcred.com/badge/pydantic-core.svg)](https://depcred.com/pkg/pydantic-core?src=badge) | `` [![DepCred](https://depcred.com/badge/pydantic-core.svg)](https://depcred.com/pkg/pydantic-core?src=badge) `` |
| [`typing-inspection`](https://depcred.com/pkg/typing-inspection?src=badge) | `pydantic/typing-inspection` | **89.6** | 50.5% | [![DepCred](https://depcred.com/badge/typing-inspection.svg)](https://depcred.com/pkg/typing-inspection?src=badge) | `` [![DepCred](https://depcred.com/badge/typing-inspection.svg)](https://depcred.com/pkg/typing-inspection?src=badge) `` |
| [`annotated-types`](https://depcred.com/pkg/annotated-types?src=badge) | `annotated-types/annotated-types` | **92.7** | 49.8% | [![DepCred](https://depcred.com/badge/annotated-types.svg)](https://depcred.com/pkg/annotated-types?src=badge) | `` [![DepCred](https://depcred.com/badge/annotated-types.svg)](https://depcred.com/pkg/annotated-types?src=badge) `` |
| [`httpx`](https://depcred.com/pkg/httpx?src=badge) | `encode/httpx` | **89.5** | 48.8% | [![DepCred](https://depcred.com/badge/httpx.svg)](https://depcred.com/pkg/httpx?src=badge) | `` [![DepCred](https://depcred.com/badge/httpx.svg)](https://depcred.com/pkg/httpx?src=badge) `` |
| [`pytest`](https://depcred.com/pkg/pytest?src=badge) | `pytest-dev/pytest` | **88.7** | 42.8% | [![DepCred](https://depcred.com/badge/pytest.svg)](https://depcred.com/pkg/pytest?src=badge) | `` [![DepCred](https://depcred.com/badge/pytest.svg)](https://depcred.com/pkg/pytest?src=badge) `` |
| [`pandas`](https://depcred.com/pkg/pandas?src=badge) | `pandas-dev/pandas` | **94.5** | 48.7% | [![DepCred](https://depcred.com/badge/pandas.svg)](https://depcred.com/pkg/pandas?src=badge) | `` [![DepCred](https://depcred.com/badge/pandas.svg)](https://depcred.com/pkg/pandas?src=badge) `` |
| [`botocore`](https://depcred.com/pkg/botocore?src=badge) | `boto/botocore` | **88.1** | 38.9% | [![DepCred](https://depcred.com/badge/botocore.svg)](https://depcred.com/pkg/botocore?src=badge) | `` [![DepCred](https://depcred.com/badge/botocore.svg)](https://depcred.com/pkg/botocore?src=badge) `` |
| [`pydantic-settings`](https://depcred.com/pkg/pydantic-settings?src=badge) | `pydantic/pydantic-settings` | **99.2** | 50.2% | [![DepCred](https://depcred.com/badge/pydantic-settings.svg)](https://depcred.com/pkg/pydantic-settings?src=badge) | `` [![DepCred](https://depcred.com/badge/pydantic-settings.svg)](https://depcred.com/pkg/pydantic-settings?src=badge) `` |
| [`aiohttp`](https://depcred.com/pkg/aiohttp?src=badge) | `aio-libs/aiohttp` | **88.1** | 49.6% | [![DepCred](https://depcred.com/badge/aiohttp.svg)](https://depcred.com/pkg/aiohttp?src=badge) | `` [![DepCred](https://depcred.com/badge/aiohttp.svg)](https://depcred.com/pkg/aiohttp?src=badge) `` |
| [`yarl`](https://depcred.com/pkg/yarl?src=badge) | `aio-libs/yarl` | **88.9** | 49.4% | [![DepCred](https://depcred.com/badge/yarl.svg)](https://depcred.com/pkg/yarl?src=badge) | `` [![DepCred](https://depcred.com/badge/yarl.svg)](https://depcred.com/pkg/yarl?src=badge) `` |
| [`httpx2`](https://depcred.com/pkg/httpx2?src=badge) | `pydantic/httpx2` | **94.3** | 50.9% | [![DepCred](https://depcred.com/badge/httpx2.svg)](https://depcred.com/pkg/httpx2?src=badge) | `` [![DepCred](https://depcred.com/badge/httpx2.svg)](https://depcred.com/pkg/httpx2?src=badge) `` |
| [`httpcore2`](https://depcred.com/pkg/httpcore2?src=badge) | `pydantic/httpx2` | **94.6** | 50.9% | [![DepCred](https://depcred.com/badge/httpcore2.svg)](https://depcred.com/pkg/httpcore2?src=badge) | `` [![DepCred](https://depcred.com/badge/httpcore2.svg)](https://depcred.com/pkg/httpcore2?src=badge) `` |
| [`propcache`](https://depcred.com/pkg/propcache?src=badge) | `aio-libs/propcache` | **89.1** | 49.5% | [![DepCred](https://depcred.com/badge/propcache.svg)](https://depcred.com/pkg/propcache?src=badge) | `` [![DepCred](https://depcred.com/badge/propcache.svg)](https://depcred.com/pkg/propcache?src=badge) `` |
| [`annotated-doc`](https://depcred.com/pkg/annotated-doc?src=badge) | `fastapi/annotated-doc` | **93.1** | 45.1% | [![DepCred](https://depcred.com/badge/annotated-doc.svg)](https://depcred.com/pkg/annotated-doc?src=badge) | `` [![DepCred](https://depcred.com/badge/annotated-doc.svg)](https://depcred.com/pkg/annotated-doc?src=badge) `` |
| [`truststore`](https://depcred.com/pkg/truststore?src=badge) | `sethmlarson/truststore` | **87.6** | 50.9% | [![DepCred](https://depcred.com/badge/truststore.svg)](https://depcred.com/pkg/truststore?src=badge) | `` [![DepCred](https://depcred.com/badge/truststore.svg)](https://depcred.com/pkg/truststore?src=badge) `` |
| [`aiohappyeyeballs`](https://depcred.com/pkg/aiohappyeyeballs?src=badge) | `aio-libs/aiohappyeyeballs` | **89.1** | 50.1% | [![DepCred](https://depcred.com/badge/aiohappyeyeballs.svg)](https://depcred.com/pkg/aiohappyeyeballs?src=badge) | `` [![DepCred](https://depcred.com/badge/aiohappyeyeballs.svg)](https://depcred.com/pkg/aiohappyeyeballs?src=badge) `` |
| [`fastapi`](https://depcred.com/pkg/fastapi?src=badge) | `fastapi/fastapi` | **91.7** | 44.6% | [![DepCred](https://depcred.com/badge/fastapi.svg)](https://depcred.com/pkg/fastapi?src=badge) | `` [![DepCred](https://depcred.com/badge/fastapi.svg)](https://depcred.com/pkg/fastapi?src=badge) `` |
| [`sse-starlette`](https://depcred.com/pkg/sse-starlette?src=badge) | `sysid/sse-starlette` | **87.5** | 56.6% | [![DepCred](https://depcred.com/badge/sse-starlette.svg)](https://depcred.com/pkg/sse-starlette?src=badge) | `` [![DepCred](https://depcred.com/badge/sse-starlette.svg)](https://depcred.com/pkg/sse-starlette?src=badge) `` |
| [`jiter`](https://depcred.com/pkg/jiter?src=badge) | `pydantic/jiter` | **91.0** | 50.9% | [![DepCred](https://depcred.com/badge/jiter.svg)](https://depcred.com/pkg/jiter?src=badge) | `` [![DepCred](https://depcred.com/badge/jiter.svg)](https://depcred.com/pkg/jiter?src=badge) `` |
| [`mcp`](https://depcred.com/pkg/mcp?src=badge) | `modelcontextprotocol/python-sdk` | **90.8** | 56.7% | [![DepCred](https://depcred.com/badge/mcp.svg)](https://depcred.com/pkg/mcp?src=badge) | `` [![DepCred](https://depcred.com/badge/mcp.svg)](https://depcred.com/pkg/mcp?src=badge) `` |
| [`watchfiles`](https://depcred.com/pkg/watchfiles?src=badge) | `samuelcolvin/watchfiles` | **87.1** | 52.4% | [![DepCred](https://depcred.com/badge/watchfiles.svg)](https://depcred.com/pkg/watchfiles?src=badge) | `` [![DepCred](https://depcred.com/badge/watchfiles.svg)](https://depcred.com/pkg/watchfiles?src=badge) `` |
| [`openai`](https://depcred.com/pkg/openai?src=badge) | `openai/openai-python` | **89.3** | 54.6% | [![DepCred](https://depcred.com/badge/openai.svg)](https://depcred.com/pkg/openai?src=badge) | `` [![DepCred](https://depcred.com/badge/openai.svg)](https://depcred.com/pkg/openai?src=badge) `` |
| [`huggingface-hub`](https://depcred.com/pkg/huggingface-hub?src=badge) | `huggingface/huggingface_hub` | **89.5** | 59.6% | [![DepCred](https://depcred.com/badge/huggingface-hub.svg)](https://depcred.com/pkg/huggingface-hub?src=badge) | `` [![DepCred](https://depcred.com/badge/huggingface-hub.svg)](https://depcred.com/pkg/huggingface-hub?src=badge) `` |

---

## 4. Respectful Maintainer Opt-In Etiquette

1. **Zero Automated Mass-PR Spam**: DepCred never opens unsolicited automated badge pull requests against third-party repositories.
2. **Maintainer Self-Service**: Maintainers can copy their package's `Markdown`, `.rst`, or `HTML` snippet directly from `https://depcred.com/pkg/<package>`, `https://depcred.com/?view=companion`, or the **DepCred Browser Companion** on `PyPI.org` / `GitHub`.
