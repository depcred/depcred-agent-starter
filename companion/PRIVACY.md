# DepCred Browser Companion — Privacy Policy

**Effective Date:** January 1, 2027  
**Canonical Web Policy:** https://depcred.com/privacy

## 1. Zero Personal Data Collection

The **DepCred Browser Companion** (Firefox Add-on, Microsoft Edge / Chromium Manifest V3 Extension, and Userscript) collects, stores, or transmits **zero personally identifiable information (PII)**:

- **Zero Cookies & Zero Credentials:** All requests to `https://depcred.com/api/companion/v1/*` execute with `credentials: "omit"` (or `anonymous: true` in Userscript managers). No cookies, session tokens, user IDs, or GitHub/PyPI account identifiers are ever read or transmitted.
- **Zero Browsing History Tracking:** The extension requests **zero** browser API permissions (`"permissions": []` — no `tabs`, `history`, `cookies`, `webNavigation`, or `<all_urls>`). Content scripts run exclusively on `https://pypi.org/project/*` and `https://github.com/*`.
- **Private GitHub Repository Zero-Leak Protection:** On `github.com`, a strict client-side guard inspects the page's repository visibility metadata (`octolytics-dimension-repository_public` and Private/Internal header badges) and aborts **locally in the browser with zero network calls** whenever a repository is private or internal.
- **100% Local Zero-Upload `#reqs=` Manifest Parsing:** When viewing `requirements.txt` or `pyproject.toml`, package names are extracted locally in browser memory and passed via client-only HTTP `#reqs=...` URL fragments, which are never sent over the network to any server under RFC 3986.

## 2. What Network Requests Occur

When you view a **public** PyPI project page (`pypi.org/project/<pkg>/`) or a **public** GitHub repository root (`github.com/<owner>/<repo>`), the companion sends a single read-only `GET` request to `https://depcred.com/api/companion/v1/...` containing only that public package slug or `owner/repo` identifier to display its pre-compiled public statistical audit card. Responses are cached in browser `sessionStorage` for 30 minutes to minimize network traffic.

## 3. Contact

For security or privacy inquiries, contact `security@depcred.com` or open an issue at https://github.com/depcred/depcred/issues.
