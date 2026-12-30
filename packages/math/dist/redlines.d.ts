import type { RedlineCode, SurvivalAssessment, SurvivalInput, VerdictTier } from "./types.ts";
/** Fallback 25th-percentile `M_triage` prior (`11.0`) for unlinked or issues-disabled packages. */
export declare const DEFAULT_P25_TRIAGE_PRIOR: number;
/** Fallback 25th-percentile `M_bus` prior (`8.0`) for unlinked or vendor-binary packages. */
export declare const DEFAULT_P25_BUS_PRIOR: number;
/** Minimum PyPI package age in days (`1,825` days = 5 years) required for G5 Mature Stable Bedrock Immunity. */
export declare const G5_MIN_PACKAGE_AGE_DAYS: number;
/** Canonical ordered list of all 7 DepCred supply-chain and maintenance risk check codes. */
export declare const ALL_REDLINE_CODES: readonly RedlineCode[];
/** Compute synchronous lowercase hexadecimal SHA-256 digest of UTF-8 string `input` with zero external dependencies. */
export declare function sha256HexSync(input: string): string;
/** Compute deterministic cross-runtime snapshot consistency seal (`DC-SEAL-V1:<16-hex>`). */
export declare function computeDcSealV1(pkgId: string, snapshotEpoch: string, depcredScore: number | null, starHypeInflationPct: number | null, organicDevSharePct: number, ghostIssueSharePct: number | null, redCount: number): string;
/** Resolve constitutional 5-tier `VerdictTier` after enforcing lifecycle, unlinked, and overdue OSV hard ceilings. */
export declare function resolveVerdictTier(depcredScore: number | null, redCodes: readonly string[], evaluatedCheckCount?: number, repoHost?: string, lifecycleStatus?: string, replacedBy?: string | null): VerdictTier;
/** Evaluate G5 Mature Bedrock Immunity, all 7 provenance-gated redlines, `DepCred Score`, and `DC-SEAL-V1`. */
export declare function evaluateSurvivalAndRedlines(inp: SurvivalInput, organicDevSharePct: number): SurvivalAssessment;
