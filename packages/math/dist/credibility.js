/**
 * G4 Star burst cross-verification, `O_pkg` vs `O_fam` separation, unique-family role
 * quantile divergence, and continuous `C^0` scale damping (1:1 with `star_credibility.py`).
 * @module
 */
import { clamp, roundFixed } from "./sieve.js";
/** Constitutional default weight (`alpha_0 = 0.55`) assigned to `S_adopt` vs `0.45` for `S_maint`. */
export const DEFAULT_ALPHA_ADOPT = 0.55;
/** Bayesian Star shrinkage prior (`500` pseudo-Stars at role median `p50`) stabilizing low-Star ratios. */
export const BAYESIAN_PRIOR_STARS = 500.0;
/** Fallback 25th-percentile `V_conv` conversion subscore prior (`16.0`) for unlinked repositories. */
export const DEFAULT_P25_CONV_PRIOR = 16.0;
/** Monthly family non-CI modern install threshold (`200,000`) above which `C^0` positive divergence damping activates. */
export const SCALE_DAMPING_ORIGIN = 200_000.0;
/** Provenance sentinel marking repositories with structurally inverted upstream Star/Fork counters. */
export const STAR_COUNT_INCONSISTENT_PROVENANCE = "star_count_inconsistent";
/** Synthesize a fallback `RoleQuantileBaseline` (`p10..p90`) from a category median installs-per-Star ratio. */
export function defaultRoleQuantilesFromMedian(medianRatio) {
    const m = Math.max(1.0, medianRatio);
    return {
        p10: roundFixed(Math.max(0.5, m * 0.06), 2),
        p25: roundFixed(Math.max(1.0, m * 0.25), 2),
        p50: roundFixed(m, 2),
        p75: roundFixed(m * 4.5, 2),
        p90: roundFixed(m * 25.0, 2),
    };
}
/** Compute Bayesian-shrunk, role-quantile Star-to-Install divergence (`[-88, +95]%`) with `C^0` high-volume damping. */
export function computeRoleQuantileDivergencePct(stars, effectiveOrganicInstalls, quantiles, burstAdjustment = 0.0) {
    const p50 = Math.max(1.0, quantiles.p50);
    const p25 = Math.max(0.2, Math.min(p50 * 0.92, quantiles.p25));
    const p10 = Math.max(0.05, Math.min(p25 * 0.85, quantiles.p10));
    const p75 = Math.max(p50 * 1.08, quantiles.p75);
    const p90 = Math.max(p75 * 1.15, quantiles.p90);
    const shrunkRatio = (effectiveOrganicInstalls + BAYESIAN_PRIOR_STARS * p50) /
        (Math.max(0.0, stars) + BAYESIAN_PRIOR_STARS);
    const lr = Math.log(Math.max(1e-6, shrunkRatio)) - burstAdjustment;
    const l10 = Math.log(p10);
    const l25 = Math.log(p25);
    const l50 = Math.log(p50);
    const l75 = Math.log(p75);
    const l90 = Math.log(p90);
    let base;
    if (lr >= l50) {
        if (lr <= l75) {
            base = (-25.0 * (lr - l50)) / Math.max(0.1, l75 - l50);
        }
        else if (lr <= l90) {
            base = -25.0 - (30.0 * (lr - l75)) / Math.max(0.1, l90 - l75);
        }
        else {
            base = -55.0 - 33.0 * Math.tanh((lr - l90) / Math.max(0.3, l90 - l75));
        }
    }
    else {
        if (lr >= l25) {
            base = (25.0 * (l50 - lr)) / Math.max(0.1, l50 - l25);
        }
        else if (lr >= l10) {
            base = 25.0 + (27.0 * (l25 - lr)) / Math.max(0.1, l25 - l10);
        }
        else {
            base = 52.0 + 43.0 * Math.tanh((l10 - lr) / Math.max(0.3, l25 - l10));
        }
    }
    if (base > 0.0 && effectiveOrganicInstalls > SCALE_DAMPING_ORIGIN) {
        const scaleDamp = clamp(1.0 - 0.35 * Math.log10(effectiveOrganicInstalls / SCALE_DAMPING_ORIGIN), 0.35, 1.0);
        base = base * scaleDamp;
    }
    return roundFixed(clamp(base, -88.0, 95.0), 1);
}
/** Evaluate G4 Star burst follow-through, role-quantile Star divergence, and adoption subscore (`S_adopt`). */
export function evaluateStarCredibility(inp) {
    const pkgOrganic = Math.max(0, Math.trunc(inp.organic_monthly_installs));
    const famOrganic = Math.max(pkgOrganic, inp.family_organic_monthly_installs !== undefined &&
        inp.family_organic_monthly_installs !== null
        ? Math.trunc(inp.family_organic_monthly_installs)
        : pkgOrganic);
    const funnelProv = inp.funnel_provenance ?? "measured";
    if (funnelProv !== "measured") {
        return {
            expected_organic_installs: null,
            installs_per_star: null,
            family_organic_monthly_installs: 0,
            star_hype_inflation_pct: null,
            star_divergence_provenance: "insufficient_sample",
            star_pattern_tag: "INSUFFICIENT_SAMPLE",
            is_verified_viral_surge: false,
            burst_without_followthrough: false,
            adoption_subscore: null,
        };
    }
    const slopeProv = inp.slope_provenance ?? "measured";
    // Constitution §6.2 & CB-08: V_vol strictly uses single-package O_pkg (`pkgOrganic`), never `famOrganic`!
    const volNorm = clamp((Math.log10(Math.max(1.0, pkgOrganic)) - 3.5) / 4.0, 0.0, 1.0);
    const volPoints = volNorm * 28.0;
    const orgPoints = clamp(inp.non_mirror_organic_ratio / 0.32, 0.0, 1.0) * 17.0;
    const trendPoints = slopeProv === "measured"
        ? clamp(11.0 + 14.0 * inp.calibrated_adoption_slope, 3.0, 17.0)
        : 11.0;
    const repoHost = inp.repo_host ?? "github";
    const p25Conv = clamp(inp.p25_conv_prior ?? DEFAULT_P25_CONV_PRIOR, 0.0, 30.0);
    if (repoHost === "unlinked") {
        const adoptionSubscore = roundFixed(clamp(volPoints + orgPoints + p25Conv + trendPoints, 0.0, 100.0), 2);
        return {
            expected_organic_installs: null,
            installs_per_star: null,
            family_organic_monthly_installs: famOrganic,
            star_hype_inflation_pct: null,
            star_divergence_provenance: "repo_unlinked",
            star_pattern_tag: "REPO_UNLINKED",
            is_verified_viral_surge: false,
            burst_without_followthrough: false,
            adoption_subscore: adoptionSubscore,
        };
    }
    if (repoHost === "vendor_binary") {
        const convPoints = 26.0;
        const adoptionSubscore = roundFixed(clamp(volPoints + orgPoints + convPoints + trendPoints, 0.0, 100.0), 2);
        return {
            expected_organic_installs: null,
            installs_per_star: null,
            family_organic_monthly_installs: famOrganic,
            star_hype_inflation_pct: null,
            star_divergence_provenance: "vendor_binary",
            star_pattern_tag: "VENDOR_BINARY_WHEEL",
            is_verified_viral_surge: false,
            burst_without_followthrough: false,
            adoption_subscore: adoptionSubscore,
        };
    }
    if (repoHost !== "github") {
        const convPoints = 26.0;
        const adoptionSubscore = roundFixed(clamp(volPoints + orgPoints + convPoints + trendPoints, 0.0, 100.0), 2);
        return {
            expected_organic_installs: null,
            installs_per_star: null,
            family_organic_monthly_installs: famOrganic,
            star_hype_inflation_pct: null,
            star_divergence_provenance: "non_github",
            star_pattern_tag: "NON_GITHUB_HOSTED",
            is_verified_viral_surge: false,
            burst_without_followthrough: false,
            adoption_subscore: adoptionSubscore,
        };
    }
    const starCountProv = inp.star_count_provenance ?? "measured";
    if (starCountProv === STAR_COUNT_INCONSISTENT_PROVENANCE) {
        const convPoints = 26.0;
        const adoptionSubscore = roundFixed(clamp(volPoints + orgPoints + convPoints + trendPoints, 0.0, 100.0), 2);
        return {
            expected_organic_installs: null,
            installs_per_star: null,
            family_organic_monthly_installs: famOrganic,
            star_hype_inflation_pct: null,
            star_divergence_provenance: STAR_COUNT_INCONSISTENT_PROVENANCE,
            star_pattern_tag: "STAR_COUNT_UNVERIFIED",
            is_verified_viral_surge: false,
            burst_without_followthrough: false,
            adoption_subscore: adoptionSubscore,
        };
    }
    if (inp.github_stars === null || starCountProv !== "measured") {
        const adoptionSubscore = roundFixed(clamp(volPoints + orgPoints + p25Conv + trendPoints, 0.0, 100.0), 2);
        return {
            expected_organic_installs: null,
            installs_per_star: null,
            family_organic_monthly_installs: famOrganic,
            star_hype_inflation_pct: null,
            star_divergence_provenance: "unmeasured",
            star_pattern_tag: "STAR_COUNT_UNVERIFIED",
            is_verified_viral_surge: false,
            burst_without_followthrough: false,
            adoption_subscore: adoptionSubscore,
        };
    }
    const stars = Math.max(0, inp.github_stars);
    const qBase = inp.role_quantiles ??
        defaultRoleQuantilesFromMedian(inp.category_baseline_installs_per_star);
    const burstProv = inp.burst_provenance ?? "measured";
    const liftProv = inp.lift_provenance ?? "measured";
    const isForeignRepo = Boolean(inp.is_foreign_ecosystem_repo);
    const isDeprecatedExempt = (inp.lifecycle_status ?? "active") === "deprecated" || Boolean(inp.replaced_by);
    const isExempt = Boolean(inp.star_divergence_exempt || isForeignRepo || isDeprecatedExempt);
    const burstMeasured = burstProv === "measured" && liftProv === "measured";
    const burstShare = burstMeasured ? clamp(inp.top_7d_star_burst_share ?? 0.0, 0.0, 1.0) : 0.0;
    const liftRatio = inp.post_burst_install_lift_ratio ?? 1.0;
    const prCount = inp.post_burst_independent_pr_count ?? 0;
    const depCount = inp.downstream_dependents_count ?? 0;
    const hasBurst = burstMeasured && burstShare >= 0.35 && !isExempt;
    const hasFollowthrough = (liftRatio >= 1.25 && (prCount >= 8 || depCount >= 10)) ||
        (liftRatio >= 1.15 && prCount >= 50);
    const isViralSurge = hasBurst && hasFollowthrough;
    const burstUnbacked = hasBurst && !hasFollowthrough;
    const burstAdjustment = burstUnbacked ? (burstShare - 0.25) * 0.65 : 0.0;
    const inflationPct = computeRoleQuantileDivergencePct(stars, famOrganic, qBase, burstAdjustment);
    if (isForeignRepo) {
        const patternTag = inflationPct <= -25.0 ? "UNDERHYPED_BEDROCK" : "STAR_DIVERGENCE_EXEMPT";
        const convPoints = clamp(30.0 + 0.1 * Math.max(0.0, -inflationPct), 26.0, 38.0);
        const adoptionSubscore = roundFixed(clamp(volPoints + orgPoints + convPoints + trendPoints, 0.0, 100.0), 2);
        return {
            expected_organic_installs: null,
            installs_per_star: null,
            family_organic_monthly_installs: famOrganic,
            star_hype_inflation_pct: null,
            star_divergence_provenance: "foreign_ecosystem_repo",
            star_pattern_tag: patternTag,
            is_verified_viral_surge: false,
            burst_without_followthrough: false,
            adoption_subscore: adoptionSubscore,
        };
    }
    let divProv;
    let patternTag;
    let convPoints;
    if (isExempt) {
        divProv = "exempt";
        patternTag = inflationPct <= -25.0 ? "UNDERHYPED_BEDROCK" : "STAR_DIVERGENCE_EXEMPT";
        convPoints = clamp(30.0 + 0.1 * Math.max(0.0, -inflationPct), 26.0, 38.0);
    }
    else {
        divProv = "measured";
        if (isViralSurge && inflationPct <= 35.0) {
            patternTag = "ORGANIC_VIRAL_SURGE";
        }
        else if (inflationPct > 55.0 || burstUnbacked) {
            patternTag = "STAR_TO_INSTALL_DIVERGENCE";
        }
        else if (inflationPct <= -25.0) {
            patternTag = "UNDERHYPED_BEDROCK";
        }
        else {
            patternTag = "BALANCED_ORGANIC_GROWTH";
        }
        convPoints = clamp(30.0 - 0.36 * Math.max(0.0, inflationPct) + 0.1 * Math.max(0.0, -inflationPct), 0.0, 38.0);
    }
    const adoptionSubscore = roundFixed(clamp(volPoints + orgPoints + convPoints + trendPoints, 0.0, 100.0), 2);
    const installsPerStar = roundFixed(famOrganic / Math.max(1.0, stars), 2);
    const expectedOrganic = roundFixed(stars * Math.max(1.0, qBase.p50), 0);
    return {
        expected_organic_installs: expectedOrganic,
        installs_per_star: installsPerStar,
        family_organic_monthly_installs: famOrganic,
        star_hype_inflation_pct: inflationPct,
        star_divergence_provenance: divProv,
        star_pattern_tag: patternTag,
        is_verified_viral_surge: isViralSurge,
        burst_without_followthrough: burstUnbacked,
        adoption_subscore: adoptionSubscore,
    };
}
/** Recompute composite `DepCred Score` (`0–100`) for a custom adoption vs. maintenance weight `alphaAdopt` in `[0.2, 0.8]`. */
export function recomputeWeightedDepcredScore(adoptionSubscore, maintenanceSubscore, redlinePenalty, alphaAdopt = DEFAULT_ALPHA_ADOPT) {
    if (adoptionSubscore === null || maintenanceSubscore === null) {
        return null;
    }
    const alpha = clamp(alphaAdopt, 0.2, 0.8);
    const raw = alpha * adoptionSubscore + (1.0 - alpha) * maintenanceSubscore - Math.max(0.0, redlinePenalty);
    return roundFixed(clamp(raw, 0.0, 100.0), 1);
}
