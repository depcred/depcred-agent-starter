import type { ManifestAuditReport, PackageAuditSnapshot } from "./types.ts";
/** Constitutional Axiom 1 & CB-20: zero hardcoded business package names inside `core_engine/`. */
export declare const BUILTIN_ALIAS_MAP: Readonly<Record<string, string>>;
/** Maximum manifest payload length (`65,536` characters) accepted by `parseDependencyManifest`. */
export declare const MAX_MANIFEST_CHARS: number;
/** Maximum manifest line count (`1,000` lines) scanned per invocation. */
export declare const MAX_MANIFEST_LINES: number;
/** Maximum distinct normalized package tokens (`300`) extracted from a single manifest. */
export declare const MAX_PARSED_PACKAGES: number;
/** Maximum length (`100` characters) of an individual package identifier token. */
export declare const MAX_PKG_TOKEN_LEN: number;
/** Minimum parsed package count (`25`) required to classify an input manifest as a pinned lockfile. */
export declare const LOCKFILE_MIN_PACKAGES: number;
/** Minimum ratio (`0.85`) of `==` pinned entries required to trigger lockfile footprint mode. */
export declare const LOCKFILE_PIN_RATIO_THRESHOLD: number;
/** Normalize a raw package or import token to PEP 503 lowercase hyphenated form with optional MDM alias lookup. */
export declare function normalizePkgToken(raw: string, customAliases?: Readonly<Record<string, string>>): string;
/** Split comma-separated `#reqs=` tokens while preserving commas nested inside PEP 508 `[extra1,extra2]` brackets. */
export declare function splitTopLevelCommas(raw: string): string[];
/** Parse `requirements.txt`, `pyproject.toml` (PEP 621 / PEP 735 / Poetry / `uv`), or `#reqs=` into PEP 503 IDs. */
export declare function parseDependencyManifest(text: string, customAliases?: Readonly<Record<string, string>>): string[];
/** Audit a dependency manifest against a snapshot catalog and suggest zero-redline replacements. */
export declare function auditDependencyManifest(manifestText: string, catalog: Readonly<Record<string, PackageAuditSnapshot>>, customAliases?: Readonly<Record<string, string>>): ManifestAuditReport;
