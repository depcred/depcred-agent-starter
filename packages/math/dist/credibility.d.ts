import type { CredibilityInput, CredibilityMetrics, RoleQuantileBaseline } from "./types.ts";
/** Constitutional default weight (`alpha_0 = 0.55`) assigned to `S_adopt` vs `0.45` for `S_maint`. */
export declare const DEFAULT_ALPHA_ADOPT: number;
/** Bayesian Star shrinkage prior (`500` pseudo-Stars at role median `p50`) stabilizing low-Star ratios. */
export declare const BAYESIAN_PRIOR_STARS: number;
/** Fallback 25th-percentile `V_conv` conversion subscore prior (`16.0`) for unlinked repositories. */
export declare const DEFAULT_P25_CONV_PRIOR: number;
/** Monthly family non-CI modern install threshold (`200,000`) above which `C^0` positive divergence damping activates. */
export declare const SCALE_DAMPING_ORIGIN: number;
/** Provenance sentinel marking repositories with structurally inverted upstream Star/Fork counters. */
export declare const STAR_COUNT_INCONSISTENT_PROVENANCE: string;
/** Synthesize a fallback `RoleQuantileBaseline` (`p10..p90`) from a category median installs-per-Star ratio. */
export declare function defaultRoleQuantilesFromMedian(medianRatio: number): RoleQuantileBaseline;
/** Compute Bayesian-shrunk, role-quantile Star-to-Install divergence (`[-88, +95]%`) with `C^0` high-volume damping. */
export declare function computeRoleQuantileDivergencePct(stars: number, effectiveOrganicInstalls: number, quantiles: RoleQuantileBaseline, burstAdjustment?: number): number;
/** Evaluate G4 Star burst follow-through, role-quantile Star divergence, and adoption subscore (`S_adopt`). */
export declare function evaluateStarCredibility(inp: CredibilityInput): CredibilityMetrics;
/** Recompute composite `DepCred Score` (`0–100`) for a custom adoption vs. maintenance weight `alphaAdopt` in `[0.2, 0.8]`. */
export declare function recomputeWeightedDepcredScore(adoptionSubscore: number | null, maintenanceSubscore: number | null, redlinePenalty: number, alphaAdopt?: number): number | null;
