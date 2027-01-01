// ==UserScript==
// @name         DepCred — PyPI & GitHub Dependency Audit
// @name:zh-CN   DepCred — PyPI 与 GitHub 开源依赖去水分体检与徽章助手
// @name:zh-TW   DepCred — PyPI 與 GitHub 開源依賴去水分體檢與徽章助手
// @namespace    https://depcred.com
// @version      2.1.0
// @description  3-second de-inflated PyPI & GitHub dependency adoption score, G5 bedrock immunity, 7 survival checks & live README SVG badges.
// @description:zh-CN 在 PyPI.org 与 GitHub 公开仓库页内嵌 3 秒非 CI 现代装机占比、星装偏离度、G5 成熟基石豁免、七项供应链排雷与一键复制 README 徽章。
// @description:zh-TW 在 PyPI.org 與 GitHub 公開倉庫頁內嵌 3 秒非 CI 現代裝機佔比、星裝偏離度、G5 成熟基石豁免、七項供應鏈排雷與一鍵複製 README 徽章。
// @author       DepCred (https://depcred.com)
// @license      MIT
// @homepageURL  https://depcred.com/?view=companion
// @supportURL   https://github.com/depcred/depcred/issues
// @icon         https://depcred.com/apple-touch-icon.png
// @match        https://pypi.org/project/*
// @match        https://github.com/*
// @connect      depcred.com
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @run-at       document-end
// ==/UserScript==

/**
 * DepCred Browser Companion — Shared Zero-Obfuscation Core (`companion_core.js`)
 *
 * Single-source, human-readable vanilla JavaScript shared 1:1 between:
 *   1. Tampermonkey / Violentmonkey / Greasy Fork Userscript (`depcred-companion.user.js`)
 *   2. Firefox AMO & Microsoft Edge / Chromium Manifest V3 Extension (`content.js`)
 *
 * Security & Compliance Invariants:
 *   - 100% unminified, zero third-party dependencies, zero remote code execution.
 *   - Zero `innerHTML` / `outerHTML` / `eval` — pure DOM construction inside Shadow DOM
 *     so Firefox AMO `addons-linter` passes with 0 errors and 0 warnings.
 *   - Zero cookies, zero PII, zero tracking, zero private GitHub repository queries:
 *     strictly skips private/internal GitHub repositories and non-repository paths
 *     before making any network request.
 *   - All metrics are objective statistical observations from public package registries
 *     and event logs, implying no subjective intent and constituting no warranty.
 */
(function initDepCredCompanionScope(globalScope) {
  "use strict";

  var API_ORIGIN = "https://depcred.com";
  var CACHE_PREFIX = "depcred_companion_v21:";
  var CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes per browser tab session
  var HOST_CONTAINER_ID = "depcred-companion-root";
  var MANIFEST_BAR_ID = "depcred-companion-manifest-bar";

  var GITHUB_RESERVED_OWNERS = new Set([
    "about",
    "account",
    "advisories",
    "apps",
    "collections",
    "codespaces",
    "contact",
    "copilot",
    "customer-stories",
    "dashboard",
    "enterprise",
    "enterprises",
    "events",
    "explore",
    "features",
    "gist",
    "integrations",
    "issues",
    "join",
    "login",
    "logout",
    "marketplace",
    "new",
    "notifications",
    "orgs",
    "organizations",
    "pricing",
    "pulls",
    "readme",
    "search",
    "security",
    "sessions",
    "settings",
    "signup",
    "site",
    "sponsors",
    "stars",
    "team",
    "topics",
    "trending",
    "users",
    "watching"
  ]);

  var GITHUB_SKIP_REPO_SUBPATHS = new Set([
    "actions",
    "advisories",
    "branches",
    "commit",
    "commits",
    "community",
    "compare",
    "contributors",
    "deployments",
    "discussions",
    "environments",
    "find",
    "forks",
    "graphs",
    "issues",
    "labels",
    "milestones",
    "network",
    "packages",
    "projects",
    "pull",
    "pulls",
    "pulse",
    "releases",
    "search",
    "security",
    "settings",
    "stargazers",
    "tags",
    "watchers",
    "wiki"
  ]);

  var STRINGS = {
    en: {
      subtitle: "De-Inflated Adoption & Survival",
      scoreNa: "Sample <400",
      organicShare: "Non-CI Modern",
      starDivergence: "Star Divergence",
      ghostIssues: "Ghost Issues (90d)",
      redlineCheck: "7 Supply-Chain Checks",
      cleanChecks: "0 Red · 0 Amber",
      redAmberFmt: function (r, a) {
        return r + " Red · " + a + " Amber";
      },
      g5Immunity: "G5 Mature Bedrock",
      nonGithub: "Non-GitHub Host",
      unmeasured: "Unmeasured",
      fullReport: "Full 3s Audit ↗",
      copyBadge: "Copy Badge",
      copied: "Copied ✓",
      healthyPeer: "Same-role healthy peer:",
      monorepoNote: function (n) {
        return "Monorepo (" + n + " packages)";
      },
      manifestPrompt: function (n) {
        return "Audit " + n + " dependencies in Zero-Upload #reqs= Sandbox ↗";
      },
      manifestTag: "100% browser-local (# hash), zero server upload",
      tiers: {
        VERIFIED_BEDROCK: "Verified Bedrock",
        MATURE_BEDROCK: "Mature Bedrock (G5)",
        PRODUCTION_READY: "Production Ready",
        CAUTION_REVIEW: "Caution Review",
        HIGH_DIVERGENCE_RISK: "Divergence Watch",
        INSUFFICIENT_SAMPLE: "Sample <400"
      }
    },
    "zh-CN": {
      subtitle: "开源依赖流量去水分与维护存续审计",
      scoreNa: "样本 <400",
      organicShare: "非 CI 现代装机",
      starDivergence: "星装偏离度",
      ghostIssues: "90d 静默 Issue",
      redlineCheck: "七项供应链排雷",
      cleanChecks: "0 红灯 · 0 黄灯",
      redAmberFmt: function (r, a) {
        return r + " 红灯 · " + a + " 黄灯";
      },
      g5Immunity: "G5 成熟基石豁免",
      nonGithub: "非 GitHub 托管",
      unmeasured: "未实测",
      fullReport: "完整 3 秒体检单 ↗",
      copyBadge: "复制徽章",
      copied: "已复制 ✓",
      healthyPeer: "同功能零红灯参考：",
      monorepoNote: function (n) {
        return "同仓家族 (" + n + " 包)";
      },
      manifestPrompt: function (n) {
        return "在 #reqs= 零上传本地沙盒体检这 " + n + " 个依赖 ↗";
      },
      manifestTag: "100% 浏览器本地 # 锚点解析，零服务端上传",
      tiers: {
        VERIFIED_BEDROCK: "生产验证基石",
        MATURE_BEDROCK: "成熟稳定基石 (G5)",
        PRODUCTION_READY: "生产就绪",
        CAUTION_REVIEW: "留心复核",
        HIGH_DIVERGENCE_RISK: "背离观察",
        INSUFFICIENT_SAMPLE: "样本 <400"
      }
    },
    "zh-TW": {
      subtitle: "開源依賴流量去水分與維護存續審計",
      scoreNa: "樣本 <400",
      organicShare: "非 CI 現代裝機",
      starDivergence: "星裝偏離度",
      ghostIssues: "90d 靜默 Issue",
      redlineCheck: "七項供應鏈排雷",
      cleanChecks: "0 紅燈 · 0 黃燈",
      redAmberFmt: function (r, a) {
        return r + " 紅燈 · " + a + " 黃燈";
      },
      g5Immunity: "G5 成熟基石豁免",
      nonGithub: "非 GitHub 託管",
      unmeasured: "未實測",
      fullReport: "完整 3 秒體檢單 ↗",
      copyBadge: "複製徽章",
      copied: "已複製 ✓",
      healthyPeer: "同功能零紅燈參考：",
      monorepoNote: function (n) {
        return "同倉家族 (" + n + " 套件)";
      },
      manifestPrompt: function (n) {
        return "在 #reqs= 零上傳本地沙盒體檢這 " + n + " 個依賴 ↗";
      },
      manifestTag: "100% 瀏覽器本地 # 錨點解析，零伺服器上傳",
      tiers: {
        VERIFIED_BEDROCK: "生產驗證基石",
        MATURE_BEDROCK: "成熟穩定基石 (G5)",
        PRODUCTION_READY: "生產就緒",
        CAUTION_REVIEW: "留心覆核",
        HIGH_DIVERGENCE_RISK: "背離觀察",
        INSUFFICIENT_SAMPLE: "樣本 <400"
      }
    }
  };

  var SHADOW_CSS = [
    ":host { all: initial; display: block; margin: 0 0 14px 0; font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', sans-serif; }",
    ".dc-card {",
    "  --bg: #ffffff; --bg-sub: #f8fafc; --fg: #0f172a; --fg-muted: #64748b;",
    "  --line: #e2e8f0; --brand: #0369a1; --good: #15803d; --warn: #b45309; --bad: #be123c;",
    "  --tint-good: rgba(21,128,61,0.09); --tint-warn: rgba(180,83,9,0.10); --tint-bad: rgba(190,18,60,0.09);",
    "  background: var(--bg); color: var(--fg); border: 1px solid var(--line); border-radius: 12px;",
    "  padding: 12px 14px; font-size: 12.5px; line-height: 1.45; box-sizing: border-box;",
    "}",
    ".dc-card.is-dark {",
    "  --bg: #0f172a; --bg-sub: #1e293b; --fg: #f8fafc; --fg-muted: #94a3b8;",
    "  --line: #334155; --brand: #38bdf8; --good: #4ade80; --warn: #fbbf24; --bad: #fb7185;",
    "  --tint-good: rgba(74,222,128,0.12); --tint-warn: rgba(251,191,36,0.12); --tint-bad: rgba(251,113,133,0.12);",
    "}",
    ".dc-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 8px; border-bottom: 1px solid var(--line); }",
    ".dc-brand { display: inline-flex; align-items: center; gap: 7px; text-decoration: none; color: var(--fg); font-weight: 700; font-size: 13px; }",
    ".dc-brand:hover { color: var(--brand); }",
    ".dc-brand-sub { font-weight: 400; font-size: 11px; color: var(--fg-muted); }",
    ".dc-pill { display: inline-flex; align-items: center; padding: 2px 7px; border-radius: 6px; font-size: 11px; font-weight: 600; white-space: nowrap; }",
    ".dc-pill.good { background: var(--tint-good); color: var(--good); }",
    ".dc-pill.warn { background: var(--tint-warn); color: var(--warn); }",
    ".dc-pill.bad { background: var(--tint-bad); color: var(--bad); }",
    ".dc-pill.neutral { background: var(--bg-sub); color: var(--fg-muted); }",
    ".dc-score-row { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding: 9px 0 6px 0; }",
    ".dc-score { font-size: 24px; font-weight: 750; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }",
    ".dc-score.good { color: var(--good); }",
    ".dc-score.warn { color: var(--warn); }",
    ".dc-score.bad { color: var(--bad); }",
    ".dc-score.neutral { color: var(--fg-muted); font-size: 17px; }",
    ".dc-score-max { font-size: 12px; font-weight: 500; color: var(--fg-muted); margin-left: 2px; }",
    ".dc-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11px; color: var(--fg-muted); }",
    ".dc-headline { margin: 0 0 9px 0; color: var(--fg-muted); font-size: 12px; line-height: 1.45; }",
    ".dc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 8px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }",
    ".dc-cell { background: var(--bg-sub); border-radius: 6px; padding: 6px 8px; }",
    ".dc-cell-label { display: block; font-size: 10.5px; color: var(--fg-muted); margin-bottom: 2px; }",
    ".dc-cell-val { font-size: 12.5px; font-weight: 650; font-variant-numeric: tabular-nums; color: var(--fg); }",
    ".dc-cell-val.good { color: var(--good); }",
    ".dc-cell-val.warn { color: var(--warn); }",
    ".dc-cell-val.bad { color: var(--bad); }",
    ".dc-cell-sub { font-size: 10.5px; color: var(--fg-muted); margin-left: 4px; font-weight: 400; }",
    ".dc-peer { margin-top: 7px; font-size: 11.5px; color: var(--fg-muted); display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }",
    ".dc-peer a { color: var(--brand); text-decoration: none; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 600; }",
    ".dc-peer a:hover { text-decoration: underline; }",
    ".dc-actions { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: 9px; flex-wrap: wrap; }",
    ".dc-fmt-group { display: inline-flex; align-items: center; gap: 3px; }",
    ".dc-fmt-btn { border: 1px solid var(--line); background: var(--bg-sub); color: var(--fg-muted); border-radius: 6px; padding: 3px 6px; font-size: 10.5px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; cursor: pointer; }",
    ".dc-fmt-btn.active { border-color: var(--brand); color: var(--brand); font-weight: 600; }",
    ".dc-btn { display: inline-flex; align-items: center; gap: 4px; border: 1px solid var(--line); background: var(--bg-sub); color: var(--fg); border-radius: 6px; padding: 4px 8px; font-size: 11.5px; font-weight: 600; cursor: pointer; text-decoration: none; }",
    ".dc-btn:hover { border-color: var(--brand); color: var(--brand); }",
    ".dc-link-primary { color: var(--brand); text-decoration: none; font-size: 11.5px; font-weight: 600; white-space: nowrap; }",
    ".dc-link-primary:hover { text-decoration: underline; }",
    ".dc-manifest-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 8px 12px; }",
    ".dc-manifest-note { font-size: 11px; color: var(--fg-muted); }"
  ].join("\n");

  function detectPreferredLang() {
    var nav = (globalScope.navigator && globalScope.navigator.language) || "en";
    var low = String(nav).toLowerCase();
    if (low.indexOf("zh-tw") === 0 || low.indexOf("zh-hk") === 0 || low.indexOf("zh-hant") === 0) {
      return "zh-TW";
    }
    if (low.indexOf("zh") === 0) {
      return "zh-CN";
    }
    return "en";
  }

  function detectHostDarkMode(doc) {
    try {
      var root = doc.documentElement;
      if (root) {
        var colorMode = root.getAttribute("data-color-mode");
        var darkTheme = root.getAttribute("data-dark-theme");
        if (colorMode === "dark") return true;
        if (colorMode === "light") return false;
        if (colorMode === "auto" && darkTheme) {
          return Boolean(
            globalScope.matchMedia &&
              globalScope.matchMedia("(prefers-color-scheme: dark)").matches
          );
        }
        var dataTheme = root.getAttribute("data-theme");
        if (dataTheme === "dark") return true;
        if (dataTheme === "light") return false;
      }
      return Boolean(
        globalScope.matchMedia &&
          globalScope.matchMedia("(prefers-color-scheme: dark)").matches
      );
    } catch (_err) {
      return false;
    }
  }

  function normalizePep503(raw) {
    return String(raw || "")
      .trim()
      .toLowerCase()
      .replace(/[-_.]+/g, "-");
  }

  function formatCompactNumber(n) {
    if (typeof n !== "number" || !isFinite(n)) return "—";
    if (n >= 1e9) return (n / 1e9).toFixed(1) + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
    return String(Math.round(n));
  }

  function formatSignedPct(val) {
    if (typeof val !== "number" || !isFinite(val)) return "—";
    var sign = val > 0 ? "+" : "";
    return sign + val.toFixed(1) + "%";
  }

  function parsePypiProjectSlug(pathname) {
    var m = /^\/project\/([A-Za-z0-9][A-Za-z0-9._-]{0,98})\/?(?:[^/]+\/?)?$/.exec(pathname || "");
    if (!m || !m[1]) return null;
    return normalizePep503(m[1]);
  }

  function isPrivateOrInternalGithubRepo(doc) {
    if (!doc) return false;
    var pubMeta = doc.querySelector('meta[name="octolytics-dimension-repository_public"]');
    if (pubMeta) {
      var val = String(pubMeta.getAttribute("content") || "").trim().toLowerCase();
      if (val === "false") return true;
    }
    var header =
      doc.getElementById("repository-container-header") ||
      doc.querySelector('[data-testid="repository-container-header"]');
    if (header) {
      var labels = header.querySelectorAll(".Label, .Label--secondary, span");
      for (var i = 0; i < labels.length; i++) {
        var txt = String(labels[i].textContent || "").trim().toLowerCase();
        if (
          txt === "private" ||
          txt === "internal" ||
          txt === "private template" ||
          txt === "internal template" ||
          txt === " private archive" ||
          txt === "private archive"
        ) {
          return true;
        }
      }
      if (header.querySelector("svg.octicon-lock")) {
        return true;
      }
    }
    return false;
  }

  function parseGithubRoute(pathname, doc) {
    var clean = String(pathname || "").replace(/^\/+|\/+$/g, "");
    if (!clean) return null;
    var parts = clean.split("/");
    if (parts.length < 2) return null;

    var owner = parts[0].toLowerCase();
    var repo = parts[1].toLowerCase().replace(/\.git$/, "");
    if (!owner || !repo || GITHUB_RESERVED_OWNERS.has(owner)) {
      return null;
    }
    if (!/^[a-z0-9][a-z0-9._-]{0,98}$/.test(owner) || !/^[a-z0-9][a-z0-9._-]{0,98}$/.test(repo)) {
      return null;
    }
    if (parts.length >= 3 && GITHUB_SKIP_REPO_SUBPATHS.has(parts[2].toLowerCase())) {
      return null;
    }
    if (isPrivateOrInternalGithubRepo(doc)) {
      return null;
    }

    var manifestKind = null;
    if (parts.length >= 5 && parts[2].toLowerCase() === "blob") {
      var fileTail = parts.slice(4).join("/").toLowerCase();
      var baseName = parts[parts.length - 1].toLowerCase();
      if (/^requirements[^/]*\.(?:txt|in)$/.test(baseName) || fileTail.indexOf("requirements/") >= 0 && /\.(?:txt|in)$/.test(baseName)) {
        manifestKind = "requirements";
      } else if (baseName === "pyproject.toml") {
        manifestKind = "pyproject";
      }
    } else if (parts.length > 2 && parts[2].toLowerCase() !== "tree") {
      return null;
    }

    return {
      owner: owner,
      repo: repo,
      repoKey: owner + "/" + repo,
      manifestKind: manifestKind
    };
  }

  function parseManifestPackagesLocal(rawText, kind) {
    var text = String(rawText || "");
    if (!text.trim()) return [];
    var seen = new Set();
    var results = [];

    function pushPkg(rawName) {
      var norm = normalizePep503(rawName);
      if (
        !norm ||
        norm === "python" ||
        norm.length > 90 ||
        !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(norm)
      ) {
        return;
      }
      if (!seen.has(norm) && results.length < 60) {
        seen.add(norm);
        results.push(norm);
      }
    }

    var lines = text.split(/\r?\n/);
    if (kind === "pyproject") {
      var arrayDepth = 0;
      var activeSection = "";
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i].replace(/#.*$/, "").trim();
        if (!line) continue;
        if (arrayDepth === 0 && /^\[.*\]$/.test(line)) {
          activeSection = line.slice(1, -1).trim().toLowerCase();
          continue;
        }
        var isPoetryTable =
          activeSection === "tool.poetry.dependencies" ||
          /^tool\.poetry\.group\.[^.]+\.dependencies$/.test(activeSection);
        var isArraySection =
          activeSection === "project" ||
          activeSection === "project.optional-dependencies" ||
          activeSection === "dependency-groups" ||
          activeSection === "tool.uv";

        var startsArrayHere = false;
        if (arrayDepth === 0) {
          if (
            /^(?:dependencies|dev-dependencies)\s*=\s*\[/.test(line) ||
            ((activeSection === "project.optional-dependencies" || activeSection === "dependency-groups") &&
              /^[A-Za-z0-9._-]+\s*=\s*\[/.test(line))
          ) {
            startsArrayHere = true;
          }
        }

        if (arrayDepth > 0 || startsArrayHere) {
          if (isArraySection || startsArrayHere) {
            var scanPart = startsArrayHere ? line.slice(line.indexOf("[")) : line;
            var inQuote = "";
            for (var c = 0; c < scanPart.length; c++) {
              var ch = scanPart[c];
              if (inQuote) {
                if (ch === inQuote && scanPart[c - 1] !== "\\") inQuote = "";
              } else if (ch === '"' || ch === "'") {
                inQuote = ch;
              } else if (ch === "[") {
                arrayDepth += 1;
              } else if (ch === "]") {
                arrayDepth -= 1;
              }
            }
            var quoted = scanPart.match(/["']([A-Za-z0-9][A-Za-z0-9._-]*)(?:\[[^\]]*\])?/g);
            if (quoted) {
              for (var q = 0; q < quoted.length; q++) {
                var cleaned = quoted[q].slice(1).split("[")[0];
                pushPkg(cleaned);
              }
            }
            if (arrayDepth <= 0) {
              arrayDepth = 0;
            }
          }
          continue;
        }

        if (isPoetryTable) {
          var kv = /^([A-Za-z0-9][A-Za-z0-9._-]*)\s*=/.exec(line);
          if (kv && kv[1]) {
            pushPkg(kv[1]);
          }
        }
      }
      return results;
    }

    for (var j = 0; j < lines.length; j++) {
      var reqLine = lines[j].replace(/#.*$/, "").trim();
      if (!reqLine || reqLine[0] === "-" || reqLine.indexOf("://") >= 0) continue;
      var m = /^([A-Za-z0-9][A-Za-z0-9._-]*)(?:\[[^\]]*\])?/.exec(reqLine);
      if (m && m[1]) {
        pushPkg(m[1]);
      }
    }
    return results;
  }

  function extractVisibleGithubBlobText(doc) {
    var ta = doc.getElementById("read-only-cursor-text-area");
    if (ta && typeof ta.value === "string" && ta.value.trim()) {
      return ta.value;
    }
    var codeLines = doc.querySelectorAll(".react-code-text, td.blob-code-inner");
    if (!codeLines || codeLines.length === 0) return "";
    var out = [];
    for (var i = 0; i < codeLines.length; i++) {
      out.push(codeLines[i].textContent || "");
    }
    return out.join("\n");
  }

  function createEl(doc, tag, className, text) {
    var node = doc.createElement(tag);
    if (className) node.className = className;
    if (typeof text === "string") node.textContent = text;
    return node;
  }

  function buildBrandMarkSvg(doc) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = doc.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 64 64");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");
    svg.setAttribute("aria-hidden", "true");

    var bg = doc.createElementNS(ns, "rect");
    bg.setAttribute("width", "64");
    bg.setAttribute("height", "64");
    bg.setAttribute("rx", "14");
    bg.setAttribute("fill", "#0B1120");
    svg.appendChild(bg);

    var bar = doc.createElementNS(ns, "rect");
    bar.setAttribute("x", "14");
    bar.setAttribute("y", "14");
    bar.setAttribute("width", "6.8");
    bar.setAttribute("height", "36");
    bar.setAttribute("rx", "3.4");
    bar.setAttribute("fill", "#F8FAFC");
    svg.appendChild(bar);

    var arc = doc.createElementNS(ns, "path");
    arc.setAttribute("d", "M26.8 17.4 H31.6 C41.2 17.4 48.1 23.7 48.1 32 C48.1 40.3 41.2 46.6 31.6 46.6 H26.8");
    arc.setAttribute("fill", "none");
    arc.setAttribute("stroke", "#38BDF8");
    arc.setAttribute("stroke-width", "6.8");
    arc.setAttribute("stroke-linecap", "round");
    svg.appendChild(arc);

    var tick = doc.createElementNS(ns, "path");
    tick.setAttribute("d", "M26.4 32.3 L30.6 36.6 L39.2 27.4");
    tick.setAttribute("fill", "none");
    tick.setAttribute("stroke", "#22C55E");
    tick.setAttribute("stroke-width", "5.2");
    tick.setAttribute("stroke-linecap", "round");
    tick.setAttribute("stroke-linejoin", "round");
    svg.appendChild(tick);

    return svg;
  }

  function resolveScoreTone(pkg) {
    if (pkg.depcred_score === null || pkg.verdict_tier === "INSUFFICIENT_SAMPLE") {
      return "neutral";
    }
    if (pkg.red_count > 0 || pkg.verdict_tier === "HIGH_DIVERGENCE_RISK") {
      return pkg.verdict_tier === "HIGH_DIVERGENCE_RISK" ? "bad" : "warn";
    }
    if (pkg.depcred_score >= 80) return "good";
    if (pkg.depcred_score >= 60) return "warn";
    return "bad";
  }

  function resolveDivergenceTone(infl) {
    if (typeof infl !== "number" || !isFinite(infl)) return "";
    if (infl <= 15) return "good";
    if (infl <= 45) return "warn";
    return "bad";
  }

  function buildBadgeSnippets(pkg) {
    var badges = pkg.badges || {};
    var svgUrl = (pkg.urls && pkg.urls.badge_svg_url) || (API_ORIGIN + "/badge/" + pkg.pkg_id + ".svg");
    var targetUrl = (pkg.urls && pkg.urls.badge_target_url) || (API_ORIGIN + "/pkg/" + pkg.pkg_id + "?src=badge");
    return {
      md: badges.markdown || ("[![DepCred](" + svgUrl + ")](" + targetUrl + ")"),
      rst:
        badges.rst ||
        (".. image:: " + svgUrl + "\n   :target: " + targetUrl + "\n   :alt: DepCred: " + pkg.pkg_id),
      html:
        badges.html ||
        ('<a href="' + targetUrl + '"><img src="' + svgUrl + '" alt="DepCred: ' + pkg.pkg_id + '" height="20" /></a>')
    };
  }

  function copyTextToClipboard(text, onDone) {
    if (globalScope.navigator && globalScope.navigator.clipboard && globalScope.navigator.clipboard.writeText) {
      globalScope.navigator.clipboard.writeText(text).then(onDone, function () {
        fallbackCopy(text, onDone);
      });
      return;
    }
    fallbackCopy(text, onDone);
  }

  function fallbackCopy(text, onDone) {
    try {
      var doc = globalScope.document;
      var ta = doc.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "readonly");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      doc.body.appendChild(ta);
      ta.select();
      doc.execCommand("copy");
      doc.body.removeChild(ta);
      onDone();
    } catch (_err) {
      /* ignore clipboard block */
    }
  }

  function renderAuditCardIntoShadow(doc, shadowRoot, pkg, lang) {
    while (shadowRoot.firstChild) {
      shadowRoot.removeChild(shadowRoot.firstChild);
    }

    var S = STRINGS[lang] || STRINGS.en;
    var isDark = detectHostDarkMode(doc);

    var styleEl = createEl(doc, "style", null, SHADOW_CSS);
    shadowRoot.appendChild(styleEl);

    var card = createEl(doc, "section", isDark ? "dc-card is-dark" : "dc-card");
    card.setAttribute("aria-label", "DepCred Dependency Credibility Audit");

    var reportUrl = (pkg.urls && pkg.urls.report_url) || (API_ORIGIN + "/pkg/" + pkg.pkg_id + "?src=companion");

    // 1. Top bar: Brand + Verdict Pill
    var top = createEl(doc, "div", "dc-top");
    var brandLink = createEl(doc, "a", "dc-brand");
    brandLink.href = reportUrl;
    brandLink.target = "_blank";
    brandLink.rel = "noopener noreferrer";
    brandLink.appendChild(buildBrandMarkSvg(doc));
    var brandTitleWrap = createEl(doc, "span");
    brandTitleWrap.appendChild(createEl(doc, "span", null, "DepCred "));
    brandTitleWrap.appendChild(createEl(doc, "span", "dc-brand-sub", "· " + pkg.pkg_id));
    brandLink.appendChild(brandTitleWrap);
    top.appendChild(brandLink);

    var tone = resolveScoreTone(pkg);
    var tierKey =
      pkg.is_mature_stable_baseline && pkg.verdict_tier === "VERIFIED_BEDROCK"
        ? "MATURE_BEDROCK"
        : pkg.verdict_tier;
    var pill = createEl(doc, "span", "dc-pill " + tone, S.tiers[tierKey] || pkg.verdict_tier);
    top.appendChild(pill);
    card.appendChild(top);

    // 2. Score row + Seal / Monorepo tag
    var scoreRow = createEl(doc, "div", "dc-score-row");
    var scoreVal = createEl(doc, "div", "dc-score " + tone);
    if (pkg.depcred_score === null || pkg.verdict_tier === "INSUFFICIENT_SAMPLE") {
      scoreVal.textContent = S.scoreNa;
    } else {
      var cleanScore = Math.abs(pkg.depcred_score) < 0.05 ? 0 : pkg.depcred_score;
      scoreVal.textContent = cleanScore.toFixed(1);
      scoreVal.appendChild(createEl(doc, "span", "dc-score-max", "/ 100"));
    }
    scoreRow.appendChild(scoreVal);

    var metaRight =
      pkg.family_member_count && pkg.family_member_count > 1
        ? S.monorepoNote(pkg.family_member_count)
        : String(pkg.dc_seal_v1 || "").slice(0, 19);
    scoreRow.appendChild(createEl(doc, "span", "dc-mono", metaRight));
    card.appendChild(scoreRow);

    // 3. One-sentence objective statistical summary
    var headlineObj = pkg.verdict_headline || {};
    var headlineTxt = headlineObj[lang] || headlineObj.en || S.subtitle;
    card.appendChild(createEl(doc, "p", "dc-headline", headlineTxt));

    // 4. Four-cell De-Inflation & Survival Grid
    var grid = createEl(doc, "div", "dc-grid");
    var funnel = pkg.funnel || {};
    var gh = pkg.github_metrics || {};

    // Cell A: Non-CI Modern Share
    var cellOrg = createEl(doc, "div", "dc-cell");
    cellOrg.appendChild(createEl(doc, "span", "dc-cell-label", S.organicShare));
    var orgVal = createEl(doc, "span", "dc-cell-val");
    if (pkg.sample_gated || pkg.depcred_score === null) {
      orgVal.textContent = "—";
    } else {
      orgVal.textContent = Number(funnel.organic_dev_share_pct || 0).toFixed(1) + "%";
      orgVal.appendChild(
        createEl(doc, "span", "dc-cell-sub", "(" + formatCompactNumber(funnel.modern_organic_hits_30d) + "/30d)")
      );
    }
    cellOrg.appendChild(orgVal);
    grid.appendChild(cellOrg);

    // Cell B: Star Divergence
    var cellDiv = createEl(doc, "div", "dc-cell");
    cellDiv.appendChild(createEl(doc, "span", "dc-cell-label", S.starDivergence));
    if (pkg.is_mature_stable_baseline && pkg.star_hype_inflation_pct === null) {
      cellDiv.appendChild(createEl(doc, "span", "dc-cell-val good", S.g5Immunity));
    } else if (typeof pkg.star_hype_inflation_pct === "number") {
      var divTone = resolveDivergenceTone(pkg.star_hype_inflation_pct);
      cellDiv.appendChild(
        createEl(
          doc,
          "span",
          "dc-cell-val" + (divTone ? " " + divTone : ""),
          formatSignedPct(pkg.star_hype_inflation_pct)
        )
      );
    } else {
      var hostNote = pkg.repo_host && pkg.repo_host !== "github" ? S.nonGithub : S.unmeasured;
      cellDiv.appendChild(createEl(doc, "span", "dc-cell-val", hostNote));
    }
    grid.appendChild(cellDiv);

    // Cell C: 90d Ghost Issues
    var cellGhost = createEl(doc, "div", "dc-cell");
    cellGhost.appendChild(createEl(doc, "span", "dc-cell-label", S.ghostIssues));
    if (typeof gh.ghost_issue_share_pct === "number") {
      var gPct = gh.ghost_issue_share_pct;
      var gTone = gPct > 45 ? "bad" : gPct > 25 ? "warn" : "";
      cellGhost.appendChild(
        createEl(doc, "span", "dc-cell-val" + (gTone ? " " + gTone : ""), gPct.toFixed(1) + "%")
      );
    } else {
      cellGhost.appendChild(createEl(doc, "span", "dc-cell-val", "—"));
    }
    grid.appendChild(cellGhost);

    // Cell D: 7 Supply-Chain Redlines
    var cellRed = createEl(doc, "div", "dc-cell");
    cellRed.appendChild(createEl(doc, "span", "dc-cell-label", S.redlineCheck));
    var rCount = Number(pkg.red_count || 0);
    var aCount = Number(pkg.amber_count || 0);
    var checkTone = rCount > 0 ? "bad" : aCount > 0 ? "warn" : "good";
    var checkText = rCount === 0 && aCount === 0 ? S.cleanChecks : S.redAmberFmt(rCount, aCount);
    cellRed.appendChild(createEl(doc, "span", "dc-cell-val " + checkTone, checkText));
    grid.appendChild(cellRed);

    card.appendChild(grid);

    // 5. Optional healthy same-functional-group peer suggestion when redlined or deprecated
    if (pkg.top_healthy_peer && pkg.top_healthy_peer.pkg_id) {
      var peerRow = createEl(doc, "div", "dc-peer");
      peerRow.appendChild(createEl(doc, "span", null, S.healthyPeer));
      var peerLink = createEl(
        doc,
        "a",
        null,
        pkg.top_healthy_peer.pkg_id +
          (typeof pkg.top_healthy_peer.depcred_score === "number"
            ? " (" + pkg.top_healthy_peer.depcred_score.toFixed(1) + ")"
            : "")
      );
      peerLink.href = API_ORIGIN + "/pkg/" + pkg.top_healthy_peer.pkg_id + "?src=companion";
      peerLink.target = "_blank";
      peerLink.rel = "noopener noreferrer";
      peerRow.appendChild(peerLink);
      card.appendChild(peerRow);
    }

    // 6. Action bar: MD / RST / HTML README Badge Copy + Full Report Link
    var snippets = buildBadgeSnippets(pkg);
    var selectedFmt = "md";

    var actions = createEl(doc, "div", "dc-actions");
    var leftGroup = createEl(doc, "div", "dc-fmt-group");

    var fmtButtons = {};
    ["md", "rst", "html"].forEach(function (fmtKey) {
      var b = createEl(doc, "button", fmtKey === selectedFmt ? "dc-fmt-btn active" : "dc-fmt-btn", fmtKey.toUpperCase());
      b.type = "button";
      b.addEventListener("click", function () {
        selectedFmt = fmtKey;
        Object.keys(fmtButtons).forEach(function (k) {
          fmtButtons[k].className = k === selectedFmt ? "dc-fmt-btn active" : "dc-fmt-btn";
        });
      });
      fmtButtons[fmtKey] = b;
      leftGroup.appendChild(b);
    });

    var copyBtn = createEl(doc, "button", "dc-btn", S.copyBadge);
    copyBtn.type = "button";
    copyBtn.addEventListener("click", function () {
      var payload = snippets[selectedFmt] || snippets.md;
      copyTextToClipboard(payload, function () {
        copyBtn.textContent = S.copied;
        globalScope.setTimeout(function () {
          copyBtn.textContent = S.copyBadge;
        }, 1600);
      });
    });
    leftGroup.appendChild(copyBtn);
    actions.appendChild(leftGroup);

    var reportAnchor = createEl(doc, "a", "dc-link-primary", S.fullReport);
    reportAnchor.href = reportUrl;
    reportAnchor.target = "_blank";
    reportAnchor.rel = "noopener noreferrer";
    actions.appendChild(reportAnchor);

    card.appendChild(actions);
    shadowRoot.appendChild(card);
  }

  function renderManifestSandboxBar(doc, pkgIds, lang) {
    var existing = doc.getElementById(MANIFEST_BAR_ID);
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    if (!pkgIds || pkgIds.length === 0) return;

    var anchorTarget =
      doc.querySelector('[data-testid="blob-size"]')?.closest("div")?.parentElement ||
      doc.querySelector(".react-blob-header-edit-and-raw-actions")?.parentElement ||
      doc.querySelector(".Box-header") ||
      doc.querySelector("#repos-sticky-header");
    if (!anchorTarget || !anchorTarget.parentNode) return;

    var host = doc.createElement("div");
    host.id = MANIFEST_BAR_ID;
    var shadow = host.attachShadow({ mode: "open" });

    var S = STRINGS[lang] || STRINGS.en;
    var isDark = detectHostDarkMode(doc);
    shadow.appendChild(createEl(doc, "style", null, SHADOW_CSS));

    var box = createEl(
      doc,
      "div",
      (isDark ? "dc-card is-dark " : "dc-card ") + "dc-manifest-bar"
    );
    var left = createEl(doc, "div", "dc-brand");
    left.appendChild(buildBrandMarkSvg(doc));
    left.appendChild(createEl(doc, "span", "dc-manifest-note", S.manifestTag));
    box.appendChild(left);

    var btn = createEl(doc, "a", "dc-btn", S.manifestPrompt(pkgIds.length));
    btn.href = API_ORIGIN + "/#reqs=" + encodeURIComponent(pkgIds.join(",")) + "&src=companion";
    btn.target = "_blank";
    btn.rel = "noopener noreferrer";
    box.appendChild(btn);

    shadow.appendChild(box);
    anchorTarget.parentNode.insertBefore(host, anchorTarget);
  }

  function readSessionCache(cacheKey) {
    try {
      var raw = globalScope.sessionStorage && globalScope.sessionStorage.getItem(CACHE_PREFIX + cacheKey);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.ts !== "number" || Date.now() - parsed.ts > CACHE_TTL_MS) {
        return null;
      }
      return parsed.data;
    } catch (_err) {
      return null;
    }
  }

  function writeSessionCache(cacheKey, data) {
    try {
      if (globalScope.sessionStorage) {
        globalScope.sessionStorage.setItem(
          CACHE_PREFIX + cacheKey,
          JSON.stringify({ ts: Date.now(), data: data })
        );
      }
    } catch (_err) {
      /* ignore quota limits */
    }
  }

  function findMountTarget(doc, siteKind) {
    if (siteKind === "pypi") {
      var pypiSidebar = doc.querySelector(".package-description__sidebar, .sidebar");
      if (pypiSidebar) return { parent: pypiSidebar, before: pypiSidebar.firstChild };
      var pypiMain = doc.querySelector("main .vertical-tabs__panel, main");
      if (pypiMain) return { parent: pypiMain, before: pypiMain.firstChild };
      return null;
    }

    var ghAboutCell = doc.querySelector(".Layout-sidebar .BorderGrid-row");
    if (ghAboutCell && ghAboutCell.parentNode) {
      return { parent: ghAboutCell.parentNode, before: ghAboutCell };
    }
    var ghSidebar = doc.querySelector(".Layout-sidebar");
    if (ghSidebar) {
      return { parent: ghSidebar, before: ghSidebar.firstChild };
    }
    return null;
  }

  function removeMountedWidgets(doc) {
    var oldCard = doc.getElementById(HOST_CONTAINER_ID);
    if (oldCard && oldCard.parentNode) oldCard.parentNode.removeChild(oldCard);
    var oldBar = doc.getElementById(MANIFEST_BAR_ID);
    if (oldBar && oldBar.parentNode) oldBar.parentNode.removeChild(oldBar);
  }

  function startCompanionController(transportFetchJson) {
    var doc = globalScope.document;
    if (!doc) return;
    var activeRouteKey = "";
    var activeSeq = 0;

    function evaluateCurrentPage(force) {
      var loc = globalScope.location;
      if (!loc) return;
      var host = String(loc.hostname || "").toLowerCase();
      var pathname = String(loc.pathname || "");
      var routeKey = host + pathname;

      if (!force && routeKey === activeRouteKey && doc.getElementById(HOST_CONTAINER_ID)) {
        return;
      }
      activeRouteKey = routeKey;
      activeSeq += 1;
      var seq = activeSeq;
      var lang = detectPreferredLang();

      if (host === "pypi.org") {
        var pypiSlug = parsePypiProjectSlug(pathname);
        if (!pypiSlug) {
          removeMountedWidgets(doc);
          return;
        }
        loadAndMount("pypi", "pypi/" + encodeURIComponent(pypiSlug), seq, lang);
        return;
      }

      if (host === "github.com") {
        var ghRoute = parseGithubRoute(pathname, doc);
        if (!ghRoute) {
          removeMountedWidgets(doc);
          return;
        }
        if (ghRoute.manifestKind) {
          globalScope.setTimeout(function () {
            if (seq !== activeSeq) return;
            var blobTxt = extractVisibleGithubBlobText(doc);
            var parsedIds = parseManifestPackagesLocal(blobTxt, ghRoute.manifestKind);
            renderManifestSandboxBar(doc, parsedIds, lang);
          }, 250);
        } else {
          var staleBar = doc.getElementById(MANIFEST_BAR_ID);
          if (staleBar && staleBar.parentNode) staleBar.parentNode.removeChild(staleBar);
        }
        loadAndMount(
          "github",
          "repo/" + encodeURIComponent(ghRoute.owner) + "/" + encodeURIComponent(ghRoute.repo),
          seq,
          lang
        );
      }
    }

    function loadAndMount(siteKind, endpointSuffix, seq, lang) {
      var cached = readSessionCache(endpointSuffix);
      if (cached) {
        applyPayload(siteKind, cached, seq, lang);
        return;
      }
      var apiUrl = API_ORIGIN + "/api/companion/v1/" + endpointSuffix + "?src=companion";
      transportFetchJson(apiUrl)
        .then(function (payload) {
          if (payload && typeof payload.tracked === "boolean") {
            writeSessionCache(endpointSuffix, payload);
          }
          applyPayload(siteKind, payload, seq, lang);
        })
        .catch(function () {
          if (seq === activeSeq) removeMountedWidgets(doc);
        });
    }

    function applyPayload(siteKind, payload, seq, lang) {
      if (seq !== activeSeq) return;
      var oldCard = doc.getElementById(HOST_CONTAINER_ID);
      if (!payload || !payload.tracked || !payload.pkg) {
        if (oldCard && oldCard.parentNode) oldCard.parentNode.removeChild(oldCard);
        return;
      }
      var mount = findMountTarget(doc, siteKind);
      if (!mount || !mount.parent) return;

      var hostEl = oldCard;
      var shadow;
      if (!hostEl) {
        hostEl = doc.createElement("div");
        hostEl.id = HOST_CONTAINER_ID;
        shadow = hostEl.attachShadow({ mode: "open" });
        mount.parent.insertBefore(hostEl, mount.before || null);
      } else {
        shadow = hostEl.shadowRoot;
        if (hostEl.parentNode !== mount.parent) {
          mount.parent.insertBefore(hostEl, mount.before || null);
        }
      }
      if (shadow) {
        renderAuditCardIntoShadow(doc, shadow, payload.pkg, lang);
      }
    }

    evaluateCurrentPage(true);

    ["turbo:load", "pjax:end", "soft-nav:end", "popstate"].forEach(function (evtName) {
      globalScope.addEventListener(evtName, function () {
        globalScope.setTimeout(function () {
          evaluateCurrentPage(true);
        }, 60);
      });
    });

    var lastHref = String(globalScope.location ? globalScope.location.href : "");
    var observer = new globalScope.MutationObserver(function () {
      var nowHref = String(globalScope.location ? globalScope.location.href : "");
      if (nowHref !== lastHref) {
        lastHref = nowHref;
        evaluateCurrentPage(true);
      }
    });
    if (doc.documentElement) {
      observer.observe(doc.documentElement, { childList: true, subtree: true });
    }
  }

  globalScope.DepCredCompanionCore = {
    API_ORIGIN: API_ORIGIN,
    parsePypiProjectSlug: parsePypiProjectSlug,
    isPrivateOrInternalGithubRepo: isPrivateOrInternalGithubRepo,
    parseGithubRoute: parseGithubRoute,
    parseManifestPackagesLocal: parseManifestPackagesLocal,
    buildBadgeSnippets: buildBadgeSnippets,
    renderAuditCardIntoShadow: renderAuditCardIntoShadow,
    startCompanionController: startCompanionController
  };
})(typeof globalThis !== "undefined" ? globalThis : window);

(function bootDepCredUserscript() {
  "use strict";

  var core = typeof DepCredCompanionCore !== "undefined" ? DepCredCompanionCore : null;
  if (!core || typeof core.startCompanionController !== "function") {
    return;
  }

  function gmRequestJson(url) {
    var gmFn =
      typeof GM_xmlhttpRequest === "function"
        ? GM_xmlhttpRequest
        : typeof GM !== "undefined" && GM && typeof GM.xmlHttpRequest === "function"
          ? GM.xmlHttpRequest.bind(GM)
          : null;

    if (!gmFn) {
      return fetch(url, {
        method: "GET",
        credentials: "omit",
        headers: { Accept: "application/json" }
      }).then(function (resp) {
        if (!resp.ok) throw new Error("http_" + resp.status);
        return resp.json();
      });
    }

    return new Promise(function (resolve, reject) {
      gmFn({
        method: "GET",
        url: url,
        anonymous: true,
        timeout: 12000,
        headers: {
          Accept: "application/json"
        },
        onload: function (res) {
          if (res.status >= 200 && res.status < 300) {
            try {
              resolve(JSON.parse(res.responseText));
            } catch (err) {
              reject(err);
            }
          } else {
            reject(new Error("http_" + res.status));
          }
        },
        onerror: function () {
          reject(new Error("gm_network_error"));
        },
        ontimeout: function () {
          reject(new Error("gm_timeout"));
        }
      });
    });
  }

  core.startCompanionController(gmRequestJson);
})();
