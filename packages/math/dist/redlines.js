/**
 * G5 6-condition Mature Bedrock Predicate, V2.1 7 supply-chain redlines, `p25` priors,
 * 5-tier hard governance ceiling, and pure-TS SHA-256 `DC-SEAL-V1` (1:1 with `survival_redlines.py`).
 * @module
 */
import { DEFAULT_ALPHA_ADOPT, STAR_COUNT_INCONSISTENT_PROVENANCE, recomputeWeightedDepcredScore, } from "./credibility.js";
import { clamp, formatFixed, roundFixed } from "./sieve.js";
/** Fallback 25th-percentile `M_triage` prior (`11.0`) for unlinked or issues-disabled packages. */
export const DEFAULT_P25_TRIAGE_PRIOR = 11.0;
/** Fallback 25th-percentile `M_bus` prior (`8.0`) for unlinked or vendor-binary packages. */
export const DEFAULT_P25_BUS_PRIOR = 8.0;
/** Minimum PyPI package age in days (`1,825` days = 5 years) required for G5 Mature Stable Bedrock Immunity. */
export const G5_MIN_PACKAGE_AGE_DAYS = 1825;
/** Canonical ordered list of all 7 DepCred supply-chain and maintenance risk check codes. */
export const ALL_REDLINE_CODES = [
    "STAR_INSTALL_DIVERGENCE",
    "BURST_WITHOUT_FOLLOWTHROUGH",
    "SINGLE_MAINTAINER_BUS_FACTOR",
    "DORMANT_WITH_BACKLOG",
    "GHOST_ISSUE_ACCUMULATION",
    "TRANSITIVE_BLOAT_RISK",
    "UNPATCHED_OSV_ADVISORY",
];
const SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
function rotr(x, n) {
    return (x >>> n) | (x << (32 - n));
}
/** Compute synchronous lowercase hexadecimal SHA-256 digest of UTF-8 string `input` with zero external dependencies. */
export function sha256HexSync(input) {
    const msg = new TextEncoder().encode(input);
    const bitLen = msg.length * 8;
    const padLen = (msg.length + 9 + 63) & ~63;
    const buf = new Uint8Array(padLen);
    buf.set(msg);
    buf[msg.length] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
    dv.setUint32(padLen - 4, bitLen >>> 0, false);
    let h0 = 0x6a09e667;
    let h1 = 0xbb67ae85;
    let h2 = 0x3c6ef372;
    let h3 = 0xa54ff53a;
    let h4 = 0x510e527f;
    let h5 = 0x9b05688c;
    let h6 = 0x1f83d9ab;
    let h7 = 0x5be0cd19;
    const w = new Uint32Array(64);
    for (let offset = 0; offset < padLen; offset += 64) {
        for (let i = 0; i < 16; i++) {
            w[i] = dv.getUint32(offset + i * 4, false);
        }
        for (let i = 16; i < 64; i++) {
            const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
            const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
            w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
        }
        let a = h0;
        let b = h1;
        let c = h2;
        let d = h3;
        let e = h4;
        let f = h5;
        let g = h6;
        let h = h7;
        for (let i = 0; i < 64; i++) {
            const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
            const ch = (e & f) ^ (~e & g);
            const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
            const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (S0 + maj) >>> 0;
            h = g;
            g = f;
            f = e;
            e = (d + temp1) >>> 0;
            d = c;
            c = b;
            b = a;
            a = (temp1 + temp2) >>> 0;
        }
        h0 = (h0 + a) >>> 0;
        h1 = (h1 + b) >>> 0;
        h2 = (h2 + c) >>> 0;
        h3 = (h3 + d) >>> 0;
        h4 = (h4 + e) >>> 0;
        h5 = (h5 + f) >>> 0;
        h6 = (h6 + g) >>> 0;
        h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7]
        .map((v) => v.toString(16).padStart(8, "0"))
        .join("");
}
/** Compute deterministic cross-runtime snapshot consistency seal (`DC-SEAL-V1:<16-hex>`). */
export function computeDcSealV1(pkgId, snapshotEpoch, depcredScore, starHypeInflationPct, organicDevSharePct, ghostIssueSharePct, redCount) {
    const scoreS = depcredScore !== null ? formatFixed(depcredScore, 1) : "NA";
    const inflS = starHypeInflationPct !== null ? formatFixed(starHypeInflationPct, 1) : "NA";
    const orgS = formatFixed(organicDevSharePct, 2);
    const ghostS = ghostIssueSharePct !== null ? formatFixed(ghostIssueSharePct, 1) : "NA";
    const canonical = `v1|${pkgId}|${snapshotEpoch}|` +
        `${scoreS}|${inflS}|` +
        `${orgS}|${ghostS}|${redCount}`;
    return `DC-SEAL-V1:${sha256HexSync(canonical).slice(0, 16)}`;
}
/** Resolve constitutional 5-tier `VerdictTier` after enforcing lifecycle, unlinked, and overdue OSV hard ceilings. */
export function resolveVerdictTier(depcredScore, redCodes, evaluatedCheckCount = 7, repoHost = "github", lifecycleStatus = "active", replacedBy = null) {
    if (depcredScore === null) {
        return "INSUFFICIENT_SAMPLE";
    }
    const redSet = new Set(redCodes);
    const redCount = redCodes.length;
    const hasHardCeiling = lifecycleStatus === "deprecated" ||
        lifecycleStatus === "archived" ||
        Boolean(replacedBy) ||
        redSet.has("UNPATCHED_OSV_ADVISORY") ||
        repoHost === "unlinked";
    if (hasHardCeiling) {
        return depcredScore >= 50.0 ? "CAUTION_REVIEW" : "HIGH_DIVERGENCE_RISK";
    }
    if (depcredScore >= 82.0 &&
        redCount === 0 &&
        evaluatedCheckCount >= 4 &&
        repoHost !== "vendor_binary") {
        return "VERIFIED_BEDROCK";
    }
    if (depcredScore >= 68.0 &&
        (redCount === 0 ||
            (redCount === 1 &&
                !redSet.has("UNPATCHED_OSV_ADVISORY") &&
                !redSet.has("STAR_INSTALL_DIVERGENCE")))) {
        return "PRODUCTION_READY";
    }
    if (depcredScore >= 50.0) {
        return "CAUTION_REVIEW";
    }
    return "HIGH_DIVERGENCE_RISK";
}
function evaluateR6DirectOnlyStatus(dependencyRole, directCnt) {
    if (dependencyRole === "top_level_framework_app") {
        if (directCnt >= 95)
            return "red";
        if (directCnt >= 35)
            return "amber";
        return "unmeasured";
    }
    if (dependencyRole === "cli_devtools") {
        if (directCnt >= 40)
            return "red";
        if (directCnt >= 25)
            return "amber";
        return "unmeasured";
    }
    if (directCnt >= 25)
        return "red";
    if (directCnt >= 15)
        return "amber";
    return "unmeasured";
}
/** Evaluate G5 Mature Bedrock Immunity, all 7 provenance-gated redlines, `DepCred Score`, and `DC-SEAL-V1`. */
export function evaluateSurvivalAndRedlines(inp, organicDevSharePct) {
    const funnelProv = inp.funnel_provenance ?? "measured";
    if (funnelProv !== "measured" || inp.adoption_subscore === null) {
        const unmeasuredItems = ALL_REDLINE_CODES.map((code) => ({
            code,
            status: "unmeasured",
            metric_value: "insufficient sample (<400 hits)",
            provenance: "insufficient_sample",
            exempted_by_g5: false,
        }));
        const sealNa = computeDcSealV1(inp.pkg_id, inp.snapshot_epoch, null, null, 0.0, null, 0);
        return {
            is_mature_stable_baseline: false,
            maintenance_mode_tag: "INSUFFICIENT_SAMPLE",
            maintenance_subscore: null,
            redline_penalty: 0.0,
            depcred_score: null,
            verdict_tier: "INSUFFICIENT_SAMPLE",
            red_count: 0,
            amber_count: 0,
            redlines: unmeasuredItems,
            dc_seal_v1: sealNa,
        };
    }
    const repoHost = inp.repo_host ?? "github";
    const lifecycleStatus = inp.lifecycle_status ?? "active";
    const replacedBy = inp.replaced_by ?? null;
    const dependencyRole = inp.dependency_role ?? "direct_sdk_library";
    const famOrganic = Math.max(0, Math.trunc(inp.family_organic_monthly_installs ?? 0));
    const pkgOrganic = inp.organic_monthly_installs !== undefined && inp.organic_monthly_installs !== null
        ? Math.max(0, Math.trunc(inp.organic_monthly_installs))
        : famOrganic;
    const starCountProv = inp.star_count_provenance ?? "measured";
    const starDivProv = inp.star_divergence_provenance ?? "measured";
    const burstProv = inp.burst_provenance ?? "measured";
    const liftProv = inp.lift_provenance ?? "measured";
    const stewProv = inp.stewardship_provenance ?? "measured";
    const relProv = inp.release_provenance ?? "measured";
    const openProv = inp.open_issues_provenance ?? "measured";
    const ghostProv = inp.ghost_issue_provenance ?? "measured";
    const directDepProv = inp.direct_dep_provenance ?? "measured";
    const transProv = inp.transitive_provenance ?? "measured";
    const osvProv = inp.osv_provenance ?? "measured";
    const dCnt = Math.max(0, Math.trunc(inp.direct_dep_count));
    const rawTransMeasured = transProv === "measured" && inp.transitive_dep_count !== null;
    const transMeasured = rawTransMeasured && !(dCnt > 0 && Math.trunc(inp.transitive_dep_count ?? 0) === 0);
    const ghostSampleOk = inp.ghost_matured_sample_size === undefined ||
        inp.ghost_matured_sample_size === null ||
        Math.trunc(inp.ghost_matured_sample_size) >= 15;
    const ghostMeasured = repoHost === "github" &&
        ghostProv === "measured" &&
        inp.ghost_issue_share_pct !== null &&
        ghostSampleOk;
    const stewMeasured = repoHost === "github" &&
        stewProv === "measured" &&
        inp.top_author_commit_share_12m !== null;
    const osvMeasured = osvProv === "measured";
    const effOrgBacked = inp.effective_org_backed !== undefined && inp.effective_org_backed !== null
        ? Boolean(inp.effective_org_backed)
        : inp.multi_pkg_org_verified !== undefined && inp.multi_pkg_org_verified !== null
            ? Boolean(inp.org_backed &&
                (inp.active_maintainers_12m >= 2 || Boolean(inp.multi_pkg_org_verified)))
            : Boolean(inp.org_backed);
    const totalOsvCnt = Math.max(0, Math.trunc(inp.unpatched_osv_count));
    const oldestAnyOsvDays = Math.max(0, Math.trunc(inp.oldest_unpatched_osv_days));
    const highOsvCnt = inp.high_critical_unpatched_osv_count !== undefined &&
        inp.high_critical_unpatched_osv_count !== null
        ? Math.max(0, Math.trunc(inp.high_critical_unpatched_osv_count))
        : totalOsvCnt;
    const oldestHighOsvDays = inp.oldest_high_critical_osv_days !== undefined &&
        inp.oldest_high_critical_osv_days !== null
        ? Math.max(0, Math.trunc(inp.oldest_high_critical_osv_days))
        : highOsvCnt > 0
            ? oldestAnyOsvDays
            : 0;
    let r7Status = "green";
    if (!osvMeasured) {
        r7Status = "unmeasured";
    }
    else if (highOsvCnt > 0 && oldestHighOsvDays > 60) {
        r7Status = "red";
    }
    else if (totalOsvCnt > 0) {
        r7Status = "amber";
    }
    const ageEligible = inp.package_age_days !== undefined && inp.package_age_days !== null
        ? Math.trunc(inp.package_age_days) >= G5_MIN_PACKAGE_AGE_DAYS
        : Boolean(inp.is_feature_complete_bedrock || lifecycleStatus === "mature_bedrock");
    const issuesControlled = inp.open_issues_count === null ||
        openProv !== "measured" ||
        Math.trunc(inp.open_issues_count) < 30 ||
        !ghostMeasured ||
        (inp.ghost_issue_share_pct ?? 0.0) <= 50.0;
    const isMatureStable = lifecycleStatus !== "deprecated" &&
        lifecycleStatus !== "archived" &&
        !replacedBy &&
        ageEligible &&
        transMeasured &&
        dCnt <= 2 &&
        Math.trunc(inp.transitive_dep_count ?? 0) <= 5 &&
        (inp.downstream_dependents_count >= 20 || pkgOrganic >= 10_000_000) &&
        osvMeasured &&
        r7Status !== "red" &&
        issuesControlled;
    const famMemberCnt = Math.trunc(inp.family_member_count ?? 1);
    const isActiveSharedMonorepo = famMemberCnt >= 5 &&
        inp.days_since_repo_push !== undefined &&
        inp.days_since_repo_push !== null &&
        Math.trunc(inp.days_since_repo_push) <= 90;
    const items = [];
    // 1. R1 STAR_INSTALL_DIVERGENCE
    if (repoHost === "unlinked") {
        items.push({
            code: "STAR_INSTALL_DIVERGENCE",
            status: "unmeasured",
            metric_value: "N/A (repo unlinked)",
            provenance: "repo_unlinked",
            exempted_by_g5: false,
        });
    }
    else if (repoHost === "vendor_binary") {
        items.push({
            code: "STAR_INSTALL_DIVERGENCE",
            status: "unmeasured",
            metric_value: "N/A (vendor binary)",
            provenance: "vendor_binary",
            exempted_by_g5: false,
        });
    }
    else if (repoHost !== "github") {
        items.push({
            code: "STAR_INSTALL_DIVERGENCE",
            status: "unmeasured",
            metric_value: "N/A (non-GitHub)",
            provenance: "non_github",
            exempted_by_g5: false,
        });
    }
    else if (starCountProv === STAR_COUNT_INCONSISTENT_PROVENANCE ||
        starDivProv === STAR_COUNT_INCONSISTENT_PROVENANCE) {
        items.push({
            code: "STAR_INSTALL_DIVERGENCE",
            status: "unmeasured",
            metric_value: "N/A (star count unverified)",
            provenance: STAR_COUNT_INCONSISTENT_PROVENANCE,
            exempted_by_g5: false,
        });
    }
    else if (starDivProv === "foreign_ecosystem_repo") {
        items.push({
            code: "STAR_INSTALL_DIVERGENCE",
            status: "green",
            metric_value: "foreign repo exempt",
            provenance: "foreign_ecosystem_repo",
            exempted_by_g5: false,
        });
    }
    else if (starDivProv === "exempt" && inp.star_hype_inflation_pct !== null) {
        const signP = inp.star_hype_inflation_pct > 0 ? "+" : "";
        items.push({
            code: "STAR_INSTALL_DIVERGENCE",
            status: "green",
            metric_value: `${signP}${formatFixed(inp.star_hype_inflation_pct, 1)}% (exempt)`,
            provenance: "exempt",
            exempted_by_g5: false,
        });
    }
    else if (inp.github_stars === null ||
        inp.star_hype_inflation_pct === null ||
        starDivProv !== "measured") {
        const effR1Prov = starDivProv !== "measured" && starDivProv !== "non_github" ? starDivProv : "unmeasured";
        items.push({
            code: "STAR_INSTALL_DIVERGENCE",
            status: "unmeasured",
            metric_value: "unmeasured",
            provenance: effR1Prov,
            exempted_by_g5: false,
        });
    }
    else {
        let r1Status = "green";
        if (inp.github_stars >= 3000 && inp.star_hype_inflation_pct > 68.0) {
            r1Status = "red";
        }
        else if (inp.github_stars >= 2000 && inp.star_hype_inflation_pct > 55.0) {
            r1Status = "amber";
        }
        const signP = inp.star_hype_inflation_pct > 0 ? "+" : "";
        items.push({
            code: "STAR_INSTALL_DIVERGENCE",
            status: r1Status,
            metric_value: `${signP}${formatFixed(inp.star_hype_inflation_pct, 1)}%`,
            provenance: "measured",
            exempted_by_g5: false,
        });
    }
    // 2. R2 BURST_WITHOUT_FOLLOWTHROUGH
    if (repoHost === "unlinked") {
        items.push({
            code: "BURST_WITHOUT_FOLLOWTHROUGH",
            status: "unmeasured",
            metric_value: "N/A (repo unlinked)",
            provenance: "repo_unlinked",
            exempted_by_g5: false,
        });
    }
    else if (repoHost === "vendor_binary") {
        items.push({
            code: "BURST_WITHOUT_FOLLOWTHROUGH",
            status: "unmeasured",
            metric_value: "N/A (vendor binary)",
            provenance: "vendor_binary",
            exempted_by_g5: false,
        });
    }
    else if (repoHost !== "github") {
        items.push({
            code: "BURST_WITHOUT_FOLLOWTHROUGH",
            status: "unmeasured",
            metric_value: "N/A (non-GitHub)",
            provenance: "non_github",
            exempted_by_g5: false,
        });
    }
    else if (starCountProv === STAR_COUNT_INCONSISTENT_PROVENANCE ||
        starDivProv === STAR_COUNT_INCONSISTENT_PROVENANCE) {
        items.push({
            code: "BURST_WITHOUT_FOLLOWTHROUGH",
            status: "unmeasured",
            metric_value: "N/A (star count unverified)",
            provenance: STAR_COUNT_INCONSISTENT_PROVENANCE,
            exempted_by_g5: false,
        });
    }
    else if (inp.github_stars === null || starCountProv !== "measured") {
        items.push({
            code: "BURST_WITHOUT_FOLLOWTHROUGH",
            status: "unmeasured",
            metric_value: "unmeasured",
            provenance: "unmeasured",
            exempted_by_g5: false,
        });
    }
    else if (starDivProv === "foreign_ecosystem_repo") {
        items.push({
            code: "BURST_WITHOUT_FOLLOWTHROUGH",
            status: "green",
            metric_value: "foreign repo exempt",
            provenance: "foreign_ecosystem_repo",
            exempted_by_g5: false,
        });
    }
    else if (starDivProv === "exempt") {
        items.push({
            code: "BURST_WITHOUT_FOLLOWTHROUGH",
            status: "green",
            metric_value: "plumbing exempt",
            provenance: "exempt",
            exempted_by_g5: false,
        });
    }
    else if (burstProv === "recent_burst_pending_followup") {
        items.push({
            code: "BURST_WITHOUT_FOLLOWTHROUGH",
            status: "unmeasured",
            metric_value: `7d=${formatFixed(inp.top_7d_star_burst_share * 100.0, 1)}% (pending 30d window)`,
            provenance: "recent_burst_pending_followup",
            exempted_by_g5: false,
        });
    }
    else if (burstProv === "low_star_volume") {
        items.push({
            code: "BURST_WITHOUT_FOLLOWTHROUGH",
            status: "green",
            metric_value: "no 90d burst",
            provenance: "low_star_volume",
            exempted_by_g5: false,
        });
    }
    else if (burstProv !== "measured" || liftProv !== "measured") {
        let effBp = burstProv !== "measured" ? burstProv : liftProv;
        if (effBp === "non_github")
            effBp = "unmeasured";
        items.push({
            code: "BURST_WITHOUT_FOLLOWTHROUGH",
            status: "unmeasured",
            metric_value: "unmeasured",
            provenance: effBp,
            exempted_by_g5: false,
        });
    }
    else {
        let r2Status = "green";
        if (inp.burst_without_followthrough) {
            r2Status =
                inp.top_7d_star_burst_share >= 0.45 && inp.post_burst_install_lift_ratio < 1.18
                    ? "red"
                    : "amber";
        }
        items.push({
            code: "BURST_WITHOUT_FOLLOWTHROUGH",
            status: r2Status,
            metric_value: `7d=${formatFixed(inp.top_7d_star_burst_share * 100.0, 1)}% / lift=${formatFixed(inp.post_burst_install_lift_ratio, 2)}x`,
            provenance: "measured",
            exempted_by_g5: false,
        });
    }
    // 3. R3 SINGLE_MAINTAINER_BUS_FACTOR
    if (repoHost === "unlinked") {
        items.push({
            code: "SINGLE_MAINTAINER_BUS_FACTOR",
            status: "unmeasured",
            metric_value: "N/A (repo unlinked)",
            provenance: "repo_unlinked",
            exempted_by_g5: false,
        });
    }
    else if (repoHost === "vendor_binary") {
        items.push({
            code: "SINGLE_MAINTAINER_BUS_FACTOR",
            status: "unmeasured",
            metric_value: "N/A (vendor binary)",
            provenance: "vendor_binary",
            exempted_by_g5: false,
        });
    }
    else if (repoHost !== "github") {
        items.push({
            code: "SINGLE_MAINTAINER_BUS_FACTOR",
            status: "unmeasured",
            metric_value: "N/A (non-GitHub)",
            provenance: "non_github",
            exempted_by_g5: false,
        });
    }
    else if (!stewMeasured || inp.top_author_commit_share_12m === null) {
        const effSp = stewProv !== "measured" && stewProv !== "non_github" ? stewProv : "unmeasured";
        items.push({
            code: "SINGLE_MAINTAINER_BUS_FACTOR",
            status: "unmeasured",
            metric_value: `unmeasured (${effSp})`,
            provenance: effSp,
            exempted_by_g5: false,
        });
    }
    else {
        const top1 = inp.top_author_commit_share_12m;
        let r3Status = "green";
        const g5R3Exempt = isMatureStable &&
            (inp.downstream_dependents_count >= 100 ||
                pkgOrganic >= 50_000_000 ||
                inp.active_maintainers_12m >= 3);
        if (g5R3Exempt) {
            r3Status = "green";
        }
        else if (top1 > 0.9 && !effOrgBacked && !isMatureStable) {
            r3Status = "red";
        }
        else if ((top1 > 0.9 && (effOrgBacked || isMatureStable)) ||
            (top1 > 0.82 && inp.active_maintainers_12m <= 2)) {
            r3Status = "amber";
        }
        items.push({
            code: "SINGLE_MAINTAINER_BUS_FACTOR",
            status: r3Status,
            metric_value: `top1=${formatFixed(top1 * 100.0, 1)}% / n=${inp.active_maintainers_12m}`,
            provenance: "measured",
            exempted_by_g5: isMatureStable && r3Status === "green" && top1 > 0.82,
        });
    }
    // 4. R4 DORMANT_WITH_BACKLOG
    const daysRel = Math.max(0, Math.trunc(inp.days_since_last_release));
    if (relProv !== "measured") {
        const effRp = relProv !== "non_github" ? relProv : "unmeasured";
        items.push({
            code: "DORMANT_WITH_BACKLOG",
            status: "unmeasured",
            metric_value: "unmeasured",
            provenance: effRp,
            exempted_by_g5: false,
        });
    }
    else if (lifecycleStatus === "archived") {
        const openLabel = inp.open_issues_count !== null && openProv === "measured"
            ? ` / ${inp.open_issues_count} open`
            : "";
        items.push({
            code: "DORMANT_WITH_BACKLOG",
            status: "red",
            metric_value: `${daysRel}d (archived${openLabel})`,
            provenance: "measured",
            exempted_by_g5: false,
        });
    }
    else if (lifecycleStatus === "deprecated" || Boolean(replacedBy)) {
        const r4DepStatus = Boolean(replacedBy) || daysRel > 180 ? "red" : "amber";
        const depSuffix = replacedBy ? `deprecated -> ${replacedBy}` : "deprecated";
        items.push({
            code: "DORMANT_WITH_BACKLOG",
            status: r4DepStatus,
            metric_value: `${daysRel}d (${depSuffix})`,
            provenance: "measured",
            exempted_by_g5: false,
        });
    }
    else if (isMatureStable) {
        const valStr = inp.open_issues_count !== null && openProv === "measured"
            ? `${daysRel}d / ${inp.open_issues_count} open`
            : `${daysRel}d (G5 bedrock)`;
        items.push({
            code: "DORMANT_WITH_BACKLOG",
            status: "green",
            metric_value: valStr,
            provenance: "measured",
            exempted_by_g5: daysRel > 150,
        });
    }
    else if (lifecycleStatus === "monorepo_migrated") {
        items.push({
            code: "DORMANT_WITH_BACKLOG",
            status: "green",
            metric_value: `${daysRel}d (monorepo active)`,
            provenance: "measured",
            exempted_by_g5: false,
        });
    }
    else if (openProv !== "measured" || inp.open_issues_count === null) {
        let trackerLbl;
        let effOp;
        if (openProv === "external_issue_tracker") {
            trackerLbl = "external tracker";
            effOp = "external_issue_tracker";
        }
        else if (openProv === "issues_disabled_no_tracker") {
            trackerLbl = "issues disabled";
            effOp = "issues_disabled_no_tracker";
        }
        else if (repoHost === "unlinked") {
            trackerLbl = "repo unlinked";
            effOp = "repo_unlinked";
        }
        else if (repoHost === "vendor_binary") {
            trackerLbl = "vendor binary";
            effOp = "vendor_binary";
        }
        else if (repoHost !== "github") {
            trackerLbl = "external host";
            effOp = "non_github";
        }
        else {
            trackerLbl = "issues unmeasured";
            effOp = openProv !== "measured" && openProv !== "non_github" ? openProv : "unmeasured";
        }
        items.push({
            code: "DORMANT_WITH_BACKLOG",
            status: daysRel <= 150 ? "green" : "unmeasured",
            metric_value: `${daysRel}d / ${trackerLbl}`,
            provenance: daysRel <= 150 ? "measured" : effOp,
            exempted_by_g5: false,
        });
    }
    else {
        const openCnt = Math.trunc(inp.open_issues_count);
        const activelyTriaged = stewMeasured &&
            inp.active_maintainers_12m >= 3 &&
            ghostMeasured &&
            (inp.ghost_issue_share_pct ?? 0.0) <= 25.0 &&
            daysRel <= 365;
        const monorepoR4Exempt = isActiveSharedMonorepo && (!ghostMeasured || (inp.ghost_issue_share_pct ?? 0.0) <= 45.0);
        let r4Status = "green";
        if (!activelyTriaged && !monorepoR4Exempt) {
            if (daysRel > 180 && openCnt >= 80) {
                r4Status = "red";
            }
            else if (daysRel > 150 && openCnt >= 40) {
                r4Status = "amber";
            }
        }
        items.push({
            code: "DORMANT_WITH_BACKLOG",
            status: r4Status,
            metric_value: `${daysRel}d / ${openCnt} open`,
            provenance: "measured",
            exempted_by_g5: false,
        });
    }
    // 5. R5 GHOST_ISSUE_ACCUMULATION
    const lowMaturedTotal = repoHost === "github" &&
        openProv === "measured" &&
        inp.total_matured_issues_count !== undefined &&
        inp.total_matured_issues_count !== null &&
        Math.trunc(inp.total_matured_issues_count) < 15;
    if (repoHost === "unlinked") {
        items.push({
            code: "GHOST_ISSUE_ACCUMULATION",
            status: "unmeasured",
            metric_value: "N/A (repo unlinked)",
            provenance: "repo_unlinked",
            exempted_by_g5: false,
        });
    }
    else if (repoHost === "vendor_binary") {
        items.push({
            code: "GHOST_ISSUE_ACCUMULATION",
            status: "unmeasured",
            metric_value: "N/A (vendor binary)",
            provenance: "vendor_binary",
            exempted_by_g5: false,
        });
    }
    else if (repoHost !== "github") {
        items.push({
            code: "GHOST_ISSUE_ACCUMULATION",
            status: "unmeasured",
            metric_value: "N/A (non-GitHub)",
            provenance: "non_github",
            exempted_by_g5: false,
        });
    }
    else if (lowMaturedTotal) {
        items.push({
            code: "GHOST_ISSUE_ACCUMULATION",
            status: "green",
            metric_value: `<15 matured (${Math.trunc(inp.total_matured_issues_count ?? 0)})`,
            provenance: "measured",
            exempted_by_g5: false,
        });
    }
    else if (!ghostMeasured || inp.ghost_issue_share_pct === null) {
        let effGp;
        if (openProv === "issues_disabled_no_tracker" ||
            ghostProv === "issues_disabled_no_tracker") {
            effGp = "issues_disabled_no_tracker";
        }
        else if (openProv === "external_issue_tracker" ||
            ghostProv === "external_issue_tracker") {
            effGp = "external_issue_tracker";
        }
        else if (!ghostSampleOk) {
            effGp = "insufficient_issue_sample";
        }
        else if (ghostProv !== "measured" && ghostProv !== "non_github") {
            effGp = ghostProv;
        }
        else {
            effGp = "unmeasured";
        }
        const labelGp = effGp === "external_issue_tracker"
            ? "external tracker"
            : effGp === "issues_disabled_no_tracker"
                ? "N/A (issues disabled)"
                : `N/A (${effGp})`;
        items.push({
            code: "GHOST_ISSUE_ACCUMULATION",
            status: "unmeasured",
            metric_value: labelGp,
            provenance: effGp,
            exempted_by_g5: false,
        });
    }
    else {
        const gv = inp.ghost_issue_share_pct;
        const maturedForGate = inp.total_matured_issues_count !== undefined && inp.total_matured_issues_count !== null
            ? Math.trunc(inp.total_matured_issues_count)
            : inp.open_issues_count !== null
                ? Math.trunc(inp.open_issues_count)
                : 20;
        let r5Status = "green";
        if (maturedForGate >= 15) {
            if (gv > 55.0) {
                r5Status = "red";
            }
            else if (gv > 45.0) {
                r5Status = "amber";
            }
        }
        items.push({
            code: "GHOST_ISSUE_ACCUMULATION",
            status: r5Status,
            metric_value: `${formatFixed(gv, 1)}%`,
            provenance: "measured",
            exempted_by_g5: false,
        });
    }
    // 6. R6 TRANSITIVE_BLOAT_RISK
    if (!transMeasured || inp.transitive_dep_count === null) {
        const directOnlyStatus = directDepProv === "measured"
            ? evaluateR6DirectOnlyStatus(dependencyRole, dCnt)
            : "unmeasured";
        if (directOnlyStatus === "red" || directOnlyStatus === "amber") {
            items.push({
                code: "TRANSITIVE_BLOAT_RISK",
                status: directOnlyStatus,
                metric_value: `direct=${dCnt} / trans=unmeasured`,
                provenance: "measured",
                exempted_by_g5: false,
            });
        }
        else {
            const effTp = transProv !== "measured" && transProv !== "non_github" ? transProv : "unmeasured";
            items.push({
                code: "TRANSITIVE_BLOAT_RISK",
                status: "unmeasured",
                metric_value: `direct=${dCnt} / trans=unmeasured`,
                provenance: effTp,
                exempted_by_g5: false,
            });
        }
    }
    else {
        const tCnt = Math.trunc(inp.transitive_dep_count);
        let r6Status = "green";
        if (dependencyRole === "top_level_framework_app") {
            if (tCnt >= 220 || dCnt >= 95)
                r6Status = "red";
            else if (tCnt >= 85 || dCnt >= 35)
                r6Status = "amber";
        }
        else if (dependencyRole === "cli_devtools") {
            if (tCnt >= 110 || dCnt >= 40)
                r6Status = "red";
            else if (tCnt >= 65 || dCnt >= 25)
                r6Status = "amber";
        }
        else {
            if (tCnt >= 65 || dCnt >= 25)
                r6Status = "red";
            else if (tCnt >= 40 || dCnt >= 15)
                r6Status = "amber";
        }
        items.push({
            code: "TRANSITIVE_BLOAT_RISK",
            status: r6Status,
            metric_value: `direct=${dCnt} / trans=${tCnt}`,
            provenance: "measured",
            exempted_by_g5: false,
        });
    }
    // 7. R7 UNPATCHED_OSV_ADVISORY
    if (!osvMeasured) {
        const effOsvP = osvProv !== "non_github" ? osvProv : "unmeasured";
        items.push({
            code: "UNPATCHED_OSV_ADVISORY",
            status: "unmeasured",
            metric_value: "unmeasured",
            provenance: effOsvP,
            exempted_by_g5: false,
        });
    }
    else {
        const r7DaysDisp = r7Status === "red" ? oldestHighOsvDays : oldestAnyOsvDays;
        items.push({
            code: "UNPATCHED_OSV_ADVISORY",
            status: r7Status,
            metric_value: totalOsvCnt > 0 ? `${totalOsvCnt} advisory (${r7DaysDisp}d)` : "0 unpatched",
            provenance: "measured",
            exempted_by_g5: false,
        });
    }
    for (const rl of items) {
        if ((rl.status === "red" || rl.status === "amber") && rl.provenance !== "measured") {
            throw new Error(`PROVENANCE_INVARIANT_VIOLATION on ${inp.pkg_id}: ${rl.code} triggered ${rl.status} with provenance=${rl.provenance}`);
        }
    }
    const isArchivedOrDeprecated = lifecycleStatus === "archived" || lifecycleStatus === "deprecated" || Boolean(replacedBy);
    const regularCadence = clamp(28.0 - Math.max(0, daysRel - 30) / 12.0, 4.0, 28.0);
    let cadencePoints;
    if (isArchivedOrDeprecated) {
        cadencePoints = 4.0;
    }
    else if (isMatureStable || lifecycleStatus === "monorepo_migrated") {
        cadencePoints = 26.0;
    }
    else if (isActiveSharedMonorepo) {
        cadencePoints = Math.max(26.0, regularCadence);
    }
    else {
        cadencePoints = regularCadence;
    }
    const isIssuesDisabledUntracked = openProv === "issues_disabled_no_tracker" || ghostProv === "issues_disabled_no_tracker";
    const p25Triage = clamp(inp.p25_triage_prior ?? DEFAULT_P25_TRIAGE_PRIOR, 2.0, 24.0);
    let triagePoints;
    if (repoHost === "unlinked" || repoHost === "vendor_binary" || isIssuesDisabledUntracked) {
        triagePoints = p25Triage;
    }
    else if (repoHost !== "github") {
        triagePoints = 18.0;
    }
    else if (lowMaturedTotal) {
        triagePoints = 24.0;
    }
    else if (ghostMeasured && inp.ghost_issue_share_pct !== null) {
        const maturedCnt = inp.total_matured_issues_count !== undefined && inp.total_matured_issues_count !== null
            ? Math.trunc(inp.total_matured_issues_count)
            : inp.open_issues_count !== null
                ? Math.trunc(inp.open_issues_count)
                : 20;
        triagePoints =
            maturedCnt < 15
                ? 24.0
                : clamp(26.0 * (1.0 - inp.ghost_issue_share_pct / 85.0), 2.0, 26.0);
    }
    else {
        triagePoints = 18.0;
    }
    const p25Bus = clamp(inp.p25_bus_prior ?? DEFAULT_P25_BUS_PRIOR, 2.0, 20.0);
    let busPoints;
    if (repoHost === "unlinked" || repoHost === "vendor_binary") {
        busPoints = p25Bus;
    }
    else if (stewMeasured && inp.top_author_commit_share_12m !== null) {
        const busBase = (1.0 - clamp((inp.top_author_commit_share_12m - 0.35) / 0.65, 0.0, 1.0)) * 16.0;
        const orgBonus = effOrgBacked ? 6.0 : isMatureStable ? 3.5 : 0.0;
        busPoints = clamp(busBase + orgBonus, 2.0, 22.0);
    }
    else {
        busPoints = effOrgBacked || isMatureStable ? 18.0 : 15.0;
    }
    if (isMatureStable &&
        (inp.downstream_dependents_count >= 100 || pkgOrganic >= 50_000_000)) {
        busPoints = Math.max(busPoints, 18.0);
    }
    let leanPoints;
    if (transMeasured && inp.transitive_dep_count !== null) {
        const transDiv = dependencyRole === "top_level_framework_app"
            ? 14.0
            : dependencyRole === "cli_devtools"
                ? 9.0
                : 6.0;
        leanPoints = clamp(14.0 - inp.transitive_dep_count / transDiv, 1.0, 14.0);
    }
    else {
        leanPoints = clamp(11.0 - dCnt / 4.0, 2.0, 10.0);
    }
    let secPoints;
    if (!osvMeasured) {
        secPoints = 8.0;
    }
    else if (totalOsvCnt === 0) {
        secPoints = 10.0;
    }
    else if (r7Status === "red") {
        secPoints = 0.0;
    }
    else {
        secPoints = Math.max(2.0, 6.0 - totalOsvCnt * 2.0);
    }
    const maintenanceSubscore = roundFixed(clamp(cadencePoints + triagePoints + busPoints + leanPoints + secPoints, 0.0, 100.0), 2);
    const redCodes = [];
    let amberCount = 0;
    let penaltySum = 0.0;
    for (const r of items) {
        if (r.status === "red") {
            redCodes.push(r.code);
            if (r.code === "UNPATCHED_OSV_ADVISORY" ||
                (r.code === "DORMANT_WITH_BACKLOG" && isArchivedOrDeprecated)) {
                penaltySum += 9.0;
            }
            else {
                penaltySum += 5.5;
            }
        }
        else if (r.status === "amber") {
            amberCount++;
            penaltySum += 2.0;
        }
    }
    const redCount = redCodes.length;
    const redlinePenalty = roundFixed(Math.min(32.0, penaltySum), 2);
    const depcredScore = recomputeWeightedDepcredScore(inp.adoption_subscore, maintenanceSubscore, redlinePenalty, DEFAULT_ALPHA_ADOPT);
    if (depcredScore === null) {
        throw new Error("Unexpected null depcredScore on measured funnel");
    }
    let maintenanceModeTag;
    if (isMatureStable) {
        maintenanceModeTag = "MATURE_STABLE_BASELINE";
    }
    else if (lifecycleStatus === "archived") {
        maintenanceModeTag = "ARCHIVED_REPOSITORY";
    }
    else if (lifecycleStatus === "deprecated" || Boolean(replacedBy)) {
        maintenanceModeTag = "DEPRECATED_PACKAGE";
    }
    else if (repoHost === "unlinked") {
        maintenanceModeTag = "REPO_UNLINKED";
    }
    else if (repoHost === "vendor_binary") {
        maintenanceModeTag = "VENDOR_BINARY_WHEEL";
    }
    else if (repoHost !== "github") {
        maintenanceModeTag = "NON_GITHUB_HOSTED";
    }
    else if (daysRel <= 45 && stewMeasured && inp.active_maintainers_12m >= 4) {
        maintenanceModeTag = "ACTIVE_MULTI_MAINTAINER";
    }
    else if (stewMeasured && (inp.top_author_commit_share_12m ?? 0.0) > 0.88) {
        maintenanceModeTag = "CONCENTRATED_STEWARDSHIP";
    }
    else if (daysRel > 180 && !isActiveSharedMonorepo) {
        maintenanceModeTag = "EXTENDED_RELEASE_LAG";
    }
    else {
        maintenanceModeTag = "STEADY_MAINTENANCE";
    }
    let evaluatedCheckCount = 0;
    for (const r of items) {
        if (r.status !== "unmeasured")
            evaluatedCheckCount++;
    }
    const verdictTier = resolveVerdictTier(depcredScore, redCodes, evaluatedCheckCount, repoHost, lifecycleStatus, replacedBy);
    const seal = computeDcSealV1(inp.pkg_id, inp.snapshot_epoch, depcredScore, inp.star_hype_inflation_pct, organicDevSharePct, ghostMeasured ? inp.ghost_issue_share_pct : null, redCount);
    return {
        is_mature_stable_baseline: isMatureStable,
        maintenance_mode_tag: maintenanceModeTag,
        maintenance_subscore: maintenanceSubscore,
        redline_penalty: redlinePenalty,
        depcred_score: depcredScore,
        verdict_tier: verdictTier,
        red_count: redCount,
        amber_count: amberCount,
        redlines: items,
        dc_seal_v1: seal,
    };
}
