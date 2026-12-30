/**
 * Pure client/edge `#reqs=` dependency manifest parser (`requirements.txt`, `pyproject.toml`,
 * PEP 735, Poetry, `uv`, lockfiles) and dual-priority healthy replacement engine (1:1 with `reqs_sandbox.py`).
 * @module
 */
import { roundFixed } from "./sieve.js";
const PEP503_RE = /[-_.]+/g;
const REQ_NAME_RE = /^([A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?)/;
const TOML_SECTION_RE = /^\s*\[([^\]]+)\]\s*$/;
const TOML_KV_RE = /^\s*([A-Za-z0-9_.-]+)\s*=\s*(.+)$/;
const TOML_DEP_ARRAY_KEY_RE = /^\s*(?:dev-|override-|constraint-)?dependencies\s*=\s*\[/m;
/** Constitutional Axiom 1 & CB-20: zero hardcoded business package names inside `core_engine/`. */
export const BUILTIN_ALIAS_MAP = {};
const IGNORED_MANIFEST_KEYS = new Set([
    "python",
    "__proto__",
    "constructor",
    "prototype",
    "tostring",
    "valueof",
    "hasownproperty",
]);
/** Maximum manifest payload length (`65,536` characters) accepted by `parseDependencyManifest`. */
export const MAX_MANIFEST_CHARS = 65_536;
/** Maximum manifest line count (`1,000` lines) scanned per invocation. */
export const MAX_MANIFEST_LINES = 1_000;
/** Maximum distinct normalized package tokens (`300`) extracted from a single manifest. */
export const MAX_PARSED_PACKAGES = 300;
/** Maximum length (`100` characters) of an individual package identifier token. */
export const MAX_PKG_TOKEN_LEN = 100;
/** Minimum parsed package count (`25`) required to classify an input manifest as a pinned lockfile. */
export const LOCKFILE_MIN_PACKAGES = 25;
/** Minimum ratio (`0.85`) of `==` pinned entries required to trigger lockfile footprint mode. */
export const LOCKFILE_PIN_RATIO_THRESHOLD = 0.85;
/** Normalize a raw package or import token to PEP 503 lowercase hyphenated form with optional MDM alias lookup. */
export function normalizePkgToken(raw, customAliases) {
    const lowered = raw.trim().toLowerCase();
    const cleaned = lowered.replace(PEP503_RE, "-").replace(/^-+|-+$/g, "");
    if (IGNORED_MANIFEST_KEYS.has(cleaned) || IGNORED_MANIFEST_KEYS.has(lowered)) {
        return cleaned;
    }
    if (customAliases && Object.hasOwn(customAliases, cleaned)) {
        return customAliases[cleaned];
    }
    if (customAliases && Object.hasOwn(customAliases, lowered)) {
        return customAliases[lowered];
    }
    return cleaned;
}
/** Split comma-separated `#reqs=` tokens while preserving commas nested inside PEP 508 `[extra1,extra2]` brackets. */
export function splitTopLevelCommas(raw) {
    const parts = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < raw.length; i++) {
        const ch = raw[i];
        if (ch === "[")
            depth++;
        else if (ch === "]" && depth > 0)
            depth--;
        else if (ch === "," && depth === 0) {
            parts.push(raw.slice(start, i));
            start = i + 1;
        }
    }
    parts.push(raw.slice(start));
    return parts;
}
function extractPkgAndPinFromPep508(spec, customAliases) {
    let part = (spec.split("#", 1)[0] ?? "").trim();
    if (!part || part.startsWith("-"))
        return { pkg: null, pinned: false };
    part = (part.split(";", 1)[0] ?? "").trim();
    const isPinned = part.includes("==");
    const atIdx = part.indexOf(" @ ");
    if (atIdx !== -1) {
        part = part.slice(0, atIdx).trim();
    }
    part = (part.split("[", 1)[0] ?? "").trim();
    const m = REQ_NAME_RE.exec(part);
    if (!m || !m[1] || m[1].length > MAX_PKG_TOKEN_LEN)
        return { pkg: null, pinned: false };
    const norm = normalizePkgToken(m[1], customAliases);
    if (!norm || norm.length > MAX_PKG_TOKEN_LEN || IGNORED_MANIFEST_KEYS.has(norm)) {
        return { pkg: null, pinned: false };
    }
    return { pkg: norm, pinned: isPinned };
}
function stripTomlComment(line) {
    let inQuote = "";
    let i = 0;
    const n = line.length;
    let out = "";
    while (i < n) {
        const ch = line[i];
        if (inQuote) {
            if ((inQuote === '"' || inQuote === '"""') && ch === "\\" && i + 1 < n) {
                out += ch + line[i + 1];
                i += 2;
                continue;
            }
            if (inQuote.length === 3 && line.slice(i, i + 3) === inQuote) {
                out += inQuote;
                inQuote = "";
                i += 3;
                continue;
            }
            if (inQuote.length === 1 && ch === inQuote) {
                out += ch;
                inQuote = "";
                i += 1;
                continue;
            }
            out += ch;
            i += 1;
            continue;
        }
        const tri = line.slice(i, i + 3);
        if (tri === '"""' || tri === "'''") {
            inQuote = tri;
            out += tri;
            i += 3;
            continue;
        }
        if (ch === '"' || ch === "'") {
            inQuote = ch;
            out += ch;
            i += 1;
            continue;
        }
        if (ch === "#") {
            break;
        }
        out += ch;
        i += 1;
    }
    return out;
}
function stripQuotedLiterals(line) {
    let inQuote = "";
    let i = 0;
    const n = line.length;
    let out = "";
    while (i < n) {
        const ch = line[i];
        if (inQuote) {
            if ((inQuote === '"' || inQuote === '"""') && ch === "\\" && i + 1 < n) {
                i += 2;
                continue;
            }
            if (inQuote.length === 3 && line.slice(i, i + 3) === inQuote) {
                out += '""';
                inQuote = "";
                i += 3;
                continue;
            }
            if (inQuote.length === 1 && ch === inQuote) {
                out += '""';
                inQuote = "";
                i += 1;
                continue;
            }
            i += 1;
            continue;
        }
        const tri = line.slice(i, i + 3);
        if (tri === '"""' || tri === "'''") {
            inQuote = tri;
            i += 3;
            continue;
        }
        if (ch === '"' || ch === "'") {
            inQuote = ch;
            i += 1;
            continue;
        }
        out += ch;
        i += 1;
    }
    return out;
}
function scanTomlArrayChunk(chunk, braceDepth) {
    const extracted = [];
    let i = 0;
    const n = chunk.length;
    let depth = braceDepth;
    let closed = false;
    while (i < n) {
        const ch = chunk[i];
        const tri = chunk.slice(i, i + 3);
        if (tri === '"""' || tri === "'''") {
            const allowEsc = tri === '"""';
            i += 3;
            let buf = "";
            while (i < n) {
                if (allowEsc && chunk[i] === "\\" && i + 1 < n) {
                    buf += chunk[i + 1];
                    i += 2;
                    continue;
                }
                if (chunk.slice(i, i + 3) === tri) {
                    i += 3;
                    break;
                }
                buf += chunk[i];
                i += 1;
            }
            if (depth === 0)
                extracted.push(buf);
            continue;
        }
        if (ch === '"' || ch === "'") {
            const delimCh = ch;
            const allowEsc = delimCh === '"';
            i += 1;
            let bufS = "";
            while (i < n) {
                if (allowEsc && chunk[i] === "\\" && i + 1 < n) {
                    bufS += chunk[i + 1];
                    i += 2;
                    continue;
                }
                if (chunk[i] === delimCh) {
                    i += 1;
                    break;
                }
                bufS += chunk[i];
                i += 1;
            }
            if (depth === 0)
                extracted.push(bufS);
            continue;
        }
        if (ch === "#")
            break;
        if (ch === "{")
            depth += 1;
        else if (ch === "}") {
            if (depth > 0)
                depth -= 1;
        }
        else if (ch === "]" && depth === 0) {
            closed = true;
            break;
        }
        i += 1;
    }
    return { extracted, depth, closed };
}
function countStructuralDelta(unquoted) {
    let delta = 0;
    for (let i = 0; i < unquoted.length; i++) {
        const ch = unquoted[i];
        if (ch === "{" || ch === "[")
            delta += 1;
        else if (ch === "}" || ch === "]")
            delta -= 1;
    }
    return delta;
}
function parseManifestWithStats(text, customAliases) {
    if (!text)
        return { pkgIds: [], isLockfile: false };
    const bounded = text.slice(0, MAX_MANIFEST_CHARS).trim();
    if (!bounded)
        return { pkgIds: [], isLockfile: false };
    let raw = bounded;
    if (raw.startsWith("#reqs=")) {
        raw = raw.slice("#reqs=".length);
    }
    else if (raw.startsWith("reqs=")) {
        raw = raw.slice("reqs=".length);
    }
    const isToml = raw.includes("[project") ||
        raw.includes("[tool.poetry") ||
        raw.includes("[dependency-groups") ||
        raw.includes("[tool.uv") ||
        raw.includes("[tool.pdm") ||
        raw.includes("[tool.hatch") ||
        TOML_DEP_ARRAY_KEY_RE.test(raw);
    if (!isToml && !raw.includes("\n") && raw.includes("&")) {
        raw = raw.split("&", 1)[0] ?? "";
    }
    const results = [];
    const seenSet = new Set();
    let validSpecEntries = 0;
    let pinnedSpecEntries = 0;
    const addSpec = (specStr) => {
        const { pkg, pinned } = extractPkgAndPinFromPep508(specStr, customAliases);
        if (pkg) {
            validSpecEntries += 1;
            if (pinned)
                pinnedSpecEntries += 1;
            if (!seenSet.has(pkg) && results.length < MAX_PARSED_PACKAGES) {
                seenSet.add(pkg);
                results.push(pkg);
            }
        }
    };
    const addKeyAndRhs = (keyRaw, rhsRaw) => {
        if (keyRaw.length > MAX_PKG_TOKEN_LEN)
            return;
        const normKey = normalizePkgToken(keyRaw, customAliases);
        if (!normKey || normKey.length > MAX_PKG_TOKEN_LEN || IGNORED_MANIFEST_KEYS.has(normKey)) {
            return;
        }
        validSpecEntries += 1;
        if (rhsRaw.includes("=="))
            pinnedSpecEntries += 1;
        if (!seenSet.has(normKey) && results.length < MAX_PARSED_PACKAGES) {
            seenSet.add(normKey);
            results.push(normKey);
        }
    };
    if (!isToml && !raw.includes("\n") && raw.includes(",")) {
        for (const tok of splitTopLevelCommas(raw)) {
            addSpec(tok);
            if (results.length >= MAX_PARSED_PACKAGES)
                break;
        }
        const isLock = results.length >= LOCKFILE_MIN_PACKAGES &&
            validSpecEntries > 0 &&
            pinnedSpecEntries / validSpecEntries >= LOCKFILE_PIN_RATIO_THRESHOLD;
        return { pkgIds: results, isLockfile: isLock };
    }
    const lines = raw.split(/\r?\n/).slice(0, MAX_MANIFEST_LINES);
    if (isToml) {
        let currentSection = "";
        let inArray = false;
        let arrayBraceDepth = 0;
        let tableValueDepth = 0;
        for (const rawLine of lines) {
            if (results.length >= MAX_PARSED_PACKAGES)
                break;
            const line = stripTomlComment(rawLine).trim();
            if (!line)
                continue;
            if (inArray) {
                const scanned = scanTomlArrayChunk(line, arrayBraceDepth);
                arrayBraceDepth = scanned.depth;
                for (const sItem of scanned.extracted) {
                    addSpec(sItem);
                }
                if (scanned.closed) {
                    inArray = false;
                    arrayBraceDepth = 0;
                }
                continue;
            }
            if (tableValueDepth > 0) {
                const unquotedCont = stripQuotedLiterals(line);
                tableValueDepth = Math.max(0, tableValueDepth + countStructuralDelta(unquotedCont));
                continue;
            }
            const secMatch = TOML_SECTION_RE.exec(line);
            if (secMatch) {
                currentSection = (secMatch[1] ?? "").trim().toLowerCase();
                tableValueDepth = 0;
                continue;
            }
            const kvMatch = TOML_KV_RE.exec(line);
            if (kvMatch) {
                const keyName = (kvMatch[1] ?? "").trim();
                const keyLow = keyName.toLowerCase();
                const rhs = (kvMatch[2] ?? "").trim();
                const rhsUnquoted = stripQuotedLiterals(rhs);
                const isArrayDepDecl = (currentSection === "project" && keyLow === "dependencies") ||
                    currentSection === "project.optional-dependencies" ||
                    currentSection === "dependency-groups" ||
                    (currentSection === "tool.uv" &&
                        (keyLow === "dev-dependencies" ||
                            keyLow === "override-dependencies" ||
                            keyLow === "constraint-dependencies")) ||
                    (currentSection === "" &&
                        (keyLow === "dependencies" ||
                            keyLow === "dev-dependencies" ||
                            keyLow === "override-dependencies" ||
                            keyLow === "constraint-dependencies"));
                if (isArrayDepDecl) {
                    const openIdx = rhs.indexOf("[");
                    if (openIdx !== -1 && rhsUnquoted.includes("[")) {
                        const afterBracket = rhs.slice(openIdx + 1);
                        const scanned = scanTomlArrayChunk(afterBracket, 0);
                        for (const sItem of scanned.extracted) {
                            addSpec(sItem);
                        }
                        if (!scanned.closed) {
                            inArray = true;
                            arrayBraceDepth = scanned.depth;
                        }
                    }
                    else {
                        tableValueDepth = Math.max(0, countStructuralDelta(rhsUnquoted));
                    }
                    continue;
                }
                const isPoetryDepSection = currentSection === "tool.poetry.dependencies" ||
                    currentSection === "tool.poetry.dev-dependencies" ||
                    (currentSection.startsWith("tool.poetry.") &&
                        (currentSection.endsWith(".dependencies") ||
                            currentSection.endsWith(".dev-dependencies")));
                if (isPoetryDepSection) {
                    addKeyAndRhs(keyName, rhs);
                    tableValueDepth = Math.max(0, countStructuralDelta(rhsUnquoted));
                    continue;
                }
                tableValueDepth = Math.max(0, countStructuralDelta(rhsUnquoted));
            }
        }
        const isLock = results.length >= LOCKFILE_MIN_PACKAGES &&
            validSpecEntries > 0 &&
            pinnedSpecEntries / validSpecEntries >= LOCKFILE_PIN_RATIO_THRESHOLD;
        return { pkgIds: results, isLockfile: isLock };
    }
    const mergedLines = [];
    let buf = "";
    for (const rawLine of lines) {
        const stripped = (rawLine.split("#", 1)[0] ?? "").replace(/\s+$/, "");
        if (stripped.endsWith("\\")) {
            buf += stripped.slice(0, -1) + " ";
        }
        else {
            mergedLines.push(buf + stripped);
            buf = "";
        }
    }
    if (buf)
        mergedLines.push(buf);
    for (const entry of mergedLines) {
        if (results.length >= MAX_PARSED_PACKAGES)
            break;
        const trimmed = entry.trim();
        if (!trimmed || trimmed.startsWith("-"))
            continue;
        addSpec(trimmed);
    }
    const isLock = results.length >= LOCKFILE_MIN_PACKAGES &&
        validSpecEntries > 0 &&
        pinnedSpecEntries / validSpecEntries >= LOCKFILE_PIN_RATIO_THRESHOLD;
    return { pkgIds: results, isLockfile: isLock };
}
/** Parse `requirements.txt`, `pyproject.toml` (PEP 621 / PEP 735 / Poetry / `uv`), or `#reqs=` into PEP 503 IDs. */
export function parseDependencyManifest(text, customAliases) {
    return parseManifestWithStats(text, customAliases).pkgIds;
}
function resolvedGroups(snap) {
    if (snap.functional_groups && snap.functional_groups.length > 0) {
        const out = [];
        for (const g of snap.functional_groups) {
            const trimmed = g.trim();
            if (trimmed)
                out.push(trimmed);
        }
        return out;
    }
    const fg = (snap.functional_group ?? "").trim();
    return fg ? [fg] : [];
}
function compareBestPeer(a, b) {
    const sa = a.depcred_score ?? -1;
    const sb = b.depcred_score ?? -1;
    if (sa !== sb) {
        return sa - sb;
    }
    const ta = a.transitive_dep_count !== null ? a.transitive_dep_count : 999_999;
    const tb = b.transitive_dep_count !== null ? b.transitive_dep_count : 999_999;
    if (ta !== tb) {
        return tb - ta;
    }
    return a.pkg_id > b.pkg_id ? 1 : a.pkg_id < b.pkg_id ? -1 : 0;
}
const cachedBestByGroup = new WeakMap();
function getBestByGroupForCatalog(catalog) {
    const hit = cachedBestByGroup.get(catalog);
    if (hit)
        return hit;
    const bestByGroup = new Map();
    for (const item of Object.values(catalog)) {
        const ls = item.lifecycle_status ?? "active";
        if (item.depcred_score === null ||
            item.red_codes.length > 0 ||
            ls === "deprecated" ||
            ls === "archived" ||
            Boolean(item.replaced_by)) {
            continue;
        }
        for (const fg of resolvedGroups(item)) {
            const cur = bestByGroup.get(fg);
            if (cur === undefined || compareBestPeer(item, cur) > 0) {
                bestByGroup.set(fg, item);
            }
        }
    }
    cachedBestByGroup.set(catalog, bestByGroup);
    return bestByGroup;
}
/** Audit a dependency manifest against a snapshot catalog and suggest zero-redline replacements. */
export function auditDependencyManifest(manifestText, catalog, customAliases) {
    let safeAliases;
    if (customAliases) {
        safeAliases = {};
        for (const [rawK, targetV] of Object.entries(customAliases)) {
            const normK = rawK.trim().toLowerCase().replace(PEP503_RE, "-").replace(/^-+|-+$/g, "");
            const existing = Object.hasOwn(catalog, normK)
                ? catalog[normK]
                : Object.hasOwn(catalog, rawK)
                    ? catalog[rawK]
                    : undefined;
            if (existing !== undefined && !existing.is_pure_alias_shim) {
                continue;
            }
            safeAliases[rawK] = targetV;
        }
    }
    const { pkgIds, isLockfile } = parseManifestWithStats(manifestText, safeAliases);
    const matched = [];
    const untracked = [];
    const unscored = [];
    for (const pid of pkgIds) {
        const snap = Object.hasOwn(catalog, pid) ? catalog[pid] : undefined;
        if (snap !== undefined) {
            matched.push(snap);
            if (snap.depcred_score === null) {
                unscored.push(pid);
            }
        }
        else {
            untracked.push(pid);
        }
    }
    let bestByGroup = null;
    let avgScore = null;
    let minScore = null;
    const scoredMatched = matched.filter((m) => m.depcred_score !== null);
    if (scoredMatched.length > 0) {
        let sum = 0.0;
        let lowest = scoredMatched[0].depcred_score;
        for (const m of scoredMatched) {
            const sc = m.depcred_score;
            sum += sc;
            if (sc < lowest)
                lowest = sc;
        }
        avgScore = roundFixed(sum / scoredMatched.length, 1);
        minScore = roundFixed(lowest, 1);
    }
    let estTransitive = 0;
    if (isLockfile) {
        estTransitive = pkgIds.length;
    }
    else {
        for (const m of matched) {
            estTransitive += 1 + Math.max(0, m.transitive_dep_count ?? 0);
        }
    }
    const highRisk = [];
    const replacements = [];
    for (const m of matched) {
        const mLs = m.lifecycle_status ?? "active";
        const isDepOrArch = mLs === "deprecated" || mLs === "archived" || Boolean(m.replaced_by);
        if (m.depcred_score === null && !isDepOrArch) {
            continue;
        }
        const isRisky = isDepOrArch ||
            m.red_codes.length > 0 ||
            (m.depcred_score !== null && m.depcred_score < 68.0);
        if (!isRisky) {
            continue;
        }
        highRisk.push(m.pkg_id);
        // Priority 1: Official `replaced_by` direct successor
        if (m.replaced_by && Object.hasOwn(catalog, m.replaced_by)) {
            const succ = catalog[m.replaced_by];
            const succLs = succ.lifecycle_status ?? "active";
            if (succ.pkg_id !== m.pkg_id &&
                succ.depcred_score !== null &&
                succ.depcred_score >= 68.0 &&
                succ.red_codes.length === 0 &&
                succLs !== "deprecated" &&
                succLs !== "archived" &&
                !succ.replaced_by) {
                const mGroups = resolvedGroups(m);
                const sGroups = resolvedGroups(succ);
                const swapScope = mGroups[0] ?? sGroups[0] ?? succ.category_slug;
                const delta = m.depcred_score !== null ? roundFixed(succ.depcred_score - m.depcred_score, 1) : null;
                replacements.push({
                    from_pkg: m.pkg_id,
                    from_score: m.depcred_score,
                    suggested_pkg: succ.pkg_id,
                    suggested_score: succ.depcred_score,
                    category_slug: swapScope,
                    score_delta: delta,
                });
                continue;
            }
        }
        // Priority 2: Highest-scoring healthy peer across `m`'s `functional_groups`
        const mGroups = resolvedGroups(m);
        if (mGroups.length > 0) {
            if (!bestByGroup) {
                bestByGroup = getBestByGroupForCatalog(catalog);
            }
            const minRequired = Math.max(75.0, m.depcred_score !== null ? m.depcred_score + 10.0 : 75.0);
            let bestPeer;
            let bestFg = "";
            for (const fg of mGroups) {
                const cand = bestByGroup.get(fg);
                if (cand !== undefined &&
                    cand.depcred_score !== null &&
                    cand.pkg_id !== m.pkg_id &&
                    cand.depcred_score >= minRequired) {
                    if (bestPeer === undefined || compareBestPeer(cand, bestPeer) > 0) {
                        bestPeer = cand;
                        bestFg = fg;
                    }
                }
            }
            if (bestPeer !== undefined && bestPeer.depcred_score !== null) {
                const deltaP = m.depcred_score !== null ? roundFixed(bestPeer.depcred_score - m.depcred_score, 1) : null;
                replacements.push({
                    from_pkg: m.pkg_id,
                    from_score: m.depcred_score,
                    suggested_pkg: bestPeer.pkg_id,
                    suggested_score: bestPeer.depcred_score,
                    category_slug: bestFg,
                    score_delta: deltaP,
                });
            }
        }
    }
    const shareHash = pkgIds.length > 0 ? `#reqs=${pkgIds.join(",")}` : "#reqs=";
    return {
        parsed_count: pkgIds.length,
        matched_count: matched.length,
        untracked_packages: untracked,
        unscored_packages: unscored,
        average_depcred_score: avgScore,
        lowest_depcred_score: minScore,
        estimated_transitive_footprint: estTransitive,
        high_risk_packages: highRisk,
        replacements,
        share_hash: shareHash,
        is_lockfile: isLockfile,
    };
}
