/**
 * Shared TypeScript types and data contracts for `@depcred/math` (`isolatedDeclarations: true`).
 * @module
 */
/** Field-level measurement provenance state guarding all V2.1 scoring and red/amber signals. */
export type FieldProvenance = "measured" | "insufficient_sample" | "unmeasured" | "external_issue_tracker" | "issues_disabled_no_tracker" | "insufficient_issue_sample" | "high_velocity_truncated" | "repo_unlinked" | "vendor_binary" | "foreign_ecosystem_repo" | "non_github" | "exempt" | "low_star_volume" | "recent_burst_pending_followup" | "low_install_baseline" | "measured_zero_commits" | "bot_only_commits" | "insufficient_volume" | "unmeasured_age" | "star_count_inconsistent";
/** Objective statistical classification of a repository's Star-to-Install adoption pattern. */
export type StarPatternTag = "ORGANIC_VIRAL_SURGE" | "STAR_TO_INSTALL_DIVERGENCE" | "UNDERHYPED_BEDROCK" | "BALANCED_ORGANIC_GROWTH" | "STAR_DIVERGENCE_EXEMPT" | "REPO_UNLINKED" | "VENDOR_BINARY_WHEEL" | "NON_GITHUB_HOSTED" | "STAR_COUNT_UNVERIFIED" | "INSUFFICIENT_SAMPLE";
/** Traffic-light status for each of the 7 supply-chain risk checks (`red`/`amber` require `measured` provenance). */
export type RedlineStatus = "green" | "amber" | "red" | "unmeasured";
/** Identifier for each of DepCred's 7 objective supply-chain and maintenance checks. */
export type RedlineCode = "STAR_INSTALL_DIVERGENCE" | "BURST_WITHOUT_FOLLOWTHROUGH" | "SINGLE_MAINTAINER_BUS_FACTOR" | "DORMANT_WITH_BACKLOG" | "GHOST_ISSUE_ACCUMULATION" | "TRANSITIVE_BLOAT_RISK" | "UNPATCHED_OSV_ADVISORY";
/** Descriptive tag summarizing maintainer activity, G5 bedrock immunity, or hosting status. */
export type MaintenanceModeTag = "MATURE_STABLE_BASELINE" | "ACTIVE_MULTI_MAINTAINER" | "CONCENTRATED_STEWARDSHIP" | "EXTENDED_RELEASE_LAG" | "STEADY_MAINTENANCE" | "ARCHIVED_REPOSITORY" | "DEPRECATED_PACKAGE" | "REPO_UNLINKED" | "VENDOR_BINARY_WHEEL" | "NON_GITHUB_HOSTED" | "INSUFFICIENT_SAMPLE";
/** Five-tier constitutional verdict tier capped by hard governance ceilings. */
export type VerdictTier = "VERIFIED_BEDROCK" | "PRODUCTION_READY" | "CAUTION_REVIEW" | "HIGH_DIVERGENCE_RISK" | "INSUFFICIENT_SAMPLE";
/** Structural role of a package within the dependency graph used for peer quantile normalization. */
export type DependencyRole = "top_level_framework_app" | "direct_sdk_library" | "cli_devtools" | "transitive_plumbing";
/** Upstream package and repository lifecycle state. */
export type LifecycleStatus = "active" | "mature_bedrock" | "monorepo_migrated" | "archived" | "deprecated";
/** Unique-family installs-per-Star empirical quantiles (`p10..p90`) for a given `DependencyRole`. */
export interface RoleQuantileBaseline {
    /** 10th percentile installs-per-Star ratio. */
    p10: number;
    /** 25th percentile installs-per-Star ratio. */
    p25: number;
    /** 50th percentile (median) installs-per-Star ratio. */
    p50: number;
    /** 75th percentile installs-per-Star ratio. */
    p75: number;
    /** 90th percentile installs-per-Star ratio. */
    p90: number;
}
/** Input telemetry window for G1/G2/G3 download funnel de-inflation and step calibration. */
export interface RawTelemetryWindow {
    /** Anchored 30-day total raw CDN downloads. */
    raw_30d_downloads: number;
    /** 30-day downloads attributed to mirror syncers and scripted HTTP fetchers (G1). */
    mirror_hits_30d: number;
    /** 30-day downloads flagged as explicit CI container automation (`details.ci == true`, G2). */
    ci_hits_30d: number;
    /** 30-day non-CI downloads from legacy Python runtimes or unclassified installers. */
    legacy_non_ci_hits_30d: number;
    /** 30-day non-CI downloads from 10 modern installers on supported Python `3.11+` (and `3.10` EOL transition). */
    modern_organic_hits_30d: number;
    /** Subset of `modern_organic_hits_30d` installed via `uv`. */
    uv_organic_hits_30d: number;
    /** Prior comparison window non-CI modern installs before trend calculation. */
    pre_window_organic_installs: number;
    /** Current comparison window non-CI modern installs for trend calculation. */
    post_window_organic_installs: number;
    /** Whether the comparison spans PyPI's late-August 2026 metadata logging cutover. */
    crosses_aug2026_boundary: boolean;
    /** Empirical equal-weekday step ratio for calibrating across the August 2026 cutover (G3). */
    category_aug2026_step_ratio: number;
    /** Total stratified 12-hour BigQuery sample hits (`< 400` triggers `INSUFFICIENT_SAMPLE`). */
    sample_total_hits?: number | null;
    /** Provenance label for the 4-layer download funnel. */
    funnel_provenance?: string;
    /** Optional pre-computed deseasonalized 90-day relative adoption slope. */
    direct_post_cutover_slope?: number | null;
    /** Provenance label for the 90-day adoption slope. */
    slope_provenance?: string;
}
/** De-inflated 4-layer download funnel shares and calibrated adoption slope emitted by `evaluateTelemetrySieve`. */
export interface SieveResult {
    /** Sum of accounted 30-day downloads (`0` when sample-gated). */
    total_accounted_downloads: number;
    /** Stratified 12-hour sample hit count used for the `>= 400` confidence gate. */
    sample_total_hits: number;
    /** True when `sample_total_hits >= 400` and `funnel_provenance === "measured"`. */
    is_sufficient_sample: boolean;
    /** Effective funnel provenance (`"measured"` or `"insufficient_sample"`). */
    funnel_provenance: string;
    /** Effective trend slope provenance. */
    slope_provenance: string;
    /** Percentage of raw traffic attributed to mirrors and scripted fetchers (`0–100`). */
    mirror_traffic_share_pct: number;
    /** Percentage of raw traffic attributed to explicit CI pipelines (`0–100`). */
    ci_automation_share_pct: number;
    /** Percentage of raw traffic attributed to older runtimes or other non-CI clients (`0–100`). */
    legacy_runtime_share_pct: number;
    /** Percentage of raw traffic representing non-CI modern toolchain installs (`0–100`). */
    organic_dev_share_pct: number;
    /** Share of non-mirror traffic coming from non-CI modern toolchains (`0–1`). */
    non_mirror_organic_ratio: number;
    /** Percentage of non-CI modern installs performed via `uv` (`0–100`). */
    uv_share_of_organic_pct: number;
    /** Estimated 30-day non-CI modern toolchain installs (`O_pkg`). */
    organic_monthly_installs: number;
    /** Uncalibrated adoption growth slope prior to G3 step adjustment. */
    raw_uncalibrated_slope: number;
    /** G3 step-calibrated and deseasonalized 90-day adoption slope (`[-1.0, 2.0]`). */
    calibrated_adoption_slope: number;
}
/** Input parameters for G4 Star-to-Install divergence and adoption subscore evaluation. */
export interface CredibilityInput {
    /** Current GitHub stargazer count, or `null` when unlinked or non-GitHub hosted. */
    github_stars: number | null;
    /** Single-package 30-day non-CI modern installs (`O_pkg`, used strictly for `V_vol`). */
    organic_monthly_installs: number;
    /** Ratio of non-CI modern installs among all non-mirror downloads (`0–1`). */
    non_mirror_organic_ratio: number;
    /** Calibrated 90-day adoption trend slope. */
    calibrated_adoption_slope: number;
    /** Fallback median installs-per-Star ratio for the package's category. */
    category_baseline_installs_per_star: number;
    /** Peak 7-day Star burst share within the 180-day observation window (`0–1`). */
    top_7d_star_burst_share?: number;
    /** 21-day post-burst non-CI install lift ratio relative to pre-burst baseline. */
    post_burst_install_lift_ratio?: number;
    /** 30-day post-burst external PR author count (accounts aged `>= 90` days). */
    post_burst_independent_pr_count?: number;
    /** Number of downstream dependent packages. */
    downstream_dependents_count?: number;
    /** Monorepo family aggregated 30-day non-CI modern installs (`O_fam`, used only for Star ratio). */
    family_organic_monthly_installs?: number | null;
    /** Empirical installs-per-Star quantiles for the package's `DependencyRole`. */
    role_quantiles?: RoleQuantileBaseline | null;
    /** Repository host identifier (`"github"`, `"unlinked"`, `"vendor_binary"`, `"gitlab"`, etc.). */
    repo_host?: string;
    /** Whether the package is structurally exempt from Star divergence scoring. */
    star_divergence_exempt?: boolean;
    /** Whether the upstream GitHub repository primarily targets a non-Python ecosystem. */
    is_foreign_ecosystem_repo?: boolean;
    /** Package lifecycle state (`"active"`, `"deprecated"`, `"archived"`, etc.). */
    lifecycle_status?: string;
    /** Canonical replacement package ID if superseded. */
    replaced_by?: string | null;
    /** Dynamic 25th-percentile conversion subscore prior for unlinked packages. */
    p25_conv_prior?: number;
    /** Provenance state of the download funnel. */
    funnel_provenance?: string;
    /** Provenance state of the 90-day adoption slope. */
    slope_provenance?: string;
    /** Provenance state of the 7-day Star burst metric. */
    burst_provenance?: string;
    /** Provenance state of the 21-day post-burst install lift metric. */
    lift_provenance?: string;
    /** Provenance state of the repository Star counter. */
    star_count_provenance?: string;
}
/** Computed G4 Star divergence signals and adoption subscore (`S_adopt`). */
export interface CredibilityMetrics {
    /** Expected monthly non-CI modern installs at role median (`stars * p50`), or `null`. */
    expected_organic_installs: number | null;
    /** Family monthly non-CI modern installs per GitHub Star, or `null`. */
    installs_per_star: number | null;
    /** Effective monorepo family monthly non-CI modern installs (`O_fam`). */
    family_organic_monthly_installs: number;
    /** Role-quantile Star-to-Install divergence percentage (`[-88, +95]`, negative = underhyped bedrock). */
    star_hype_inflation_pct: number | null;
    /** Provenance state of `star_hype_inflation_pct`. */
    star_divergence_provenance: string;
    /** Classification tag describing the Star-to-Install relationship. */
    star_pattern_tag: StarPatternTag;
    /** True when a concentrated Star burst is corroborated by real install lift and community PRs. */
    is_verified_viral_surge: boolean;
    /** True when a concentrated Star burst lacks subsequent install lift and independent PRs. */
    burst_without_followthrough: boolean;
    /** Adoption subscore `S_adopt` (`0–100`), or `null` when sample-gated. */
    adoption_subscore: number | null;
}
/** Input telemetry and governance metadata for G5 bedrock immunity, 7 redlines, and `DepCred Score`. */
export interface SurvivalInput {
    /** PEP 503 normalized PyPI package identifier. */
    pkg_id: string;
    /** ISO date (`YYYY-MM-DD`) of the telemetry snapshot epoch. */
    snapshot_epoch: string;
    /** Current GitHub stargazer count, or `null`. */
    github_stars: number | null;
    /** Computed Star-to-Install divergence percentage, or `null`. */
    star_hype_inflation_pct: number | null;
    /** Peak 7-day Star burst share (`0–1`). */
    top_7d_star_burst_share: number;
    /** Post-burst 21-day non-CI install lift ratio. */
    post_burst_install_lift_ratio: number;
    /** Whether G4 detected an uncorroborated Star burst. */
    burst_without_followthrough: boolean;
    /** Legacy flag indicating feature-complete bedrock status when `package_age_days` is omitted. */
    is_feature_complete_bedrock: boolean;
    /** Whether the repository is owned by a GitHub Organization account. */
    org_backed: boolean;
    /** Share of commits in the last 12 months authored by the single top contributor (`0–1`). */
    top_author_commit_share_12m: number | null;
    /** Distinct human commit authors over the last 12 months. */
    active_maintainers_12m: number;
    /** Days elapsed between the latest PyPI release and `snapshot_epoch`. */
    days_since_last_release: number;
    /** Count of open pure Issues (excluding Pull Requests), or `null`. */
    open_issues_count: number | null;
    /** Percentage of matured Issues (`>= 30d` old) with zero non-author human maintainer response (`0–100`). */
    ghost_issue_share_pct: number | null;
    /** Direct runtime dependency count on modern Linux Python `3.11+`. */
    direct_dep_count: number;
    /** Full transitive runtime dependency count from `deps.dev`, or `null` when unmeasured. */
    transitive_dep_count: number | null;
    /** Known downstream reverse dependent package count. */
    downstream_dependents_count: number;
    /** Count of unpatched OSV security advisories affecting the latest version. */
    unpatched_osv_count: number;
    /** Age in days of the oldest unpatched OSV advisory. */
    oldest_unpatched_osv_days: number;
    /** Adoption subscore `S_adopt` (`0–100`), or `null` when sample-gated. */
    adoption_subscore: number | null;
    /** Single-package 30-day non-CI modern installs (`O_pkg`). */
    organic_monthly_installs?: number | null;
    /** Monorepo family 30-day non-CI modern installs (`O_fam`). */
    family_organic_monthly_installs?: number;
    /** Days since the package's initial PyPI release (`>= 1825` required for G5 age predicate). */
    package_age_days?: number | null;
    /** Pre-verified organization stewardship flag (`org_backed` + multi-maintainer or multi-repo org). */
    effective_org_backed?: boolean | null;
    /** Whether the GitHub organization maintains multiple distinct verified repositories. */
    multi_pkg_org_verified?: boolean | null;
    /** Number of tracked PyPI packages sharing the same `repo_family_id`. */
    family_member_count?: number;
    /** Days elapsed since the latest commit push to the upstream repository. */
    days_since_repo_push?: number | null;
    /** Total matured pure Issues (`>= 30d`) evaluated in the repository. */
    total_matured_issues_count?: number | null;
    /** Sample size of matured Issues inspected for R5 (`>= 15` required to trigger R5 red/amber). */
    ghost_matured_sample_size?: number | null;
    /** Count of unpatched High or Critical severity OSV advisories. */
    high_critical_unpatched_osv_count?: number | null;
    /** Age in days of the oldest unpatched High or Critical OSV advisory (`> 60d` triggers R7 red). */
    oldest_high_critical_osv_days?: number | null;
    /** Official replacement package ID if deprecated or renamed. */
    replaced_by?: string | null;
    /** Dynamic 25th-percentile `M_triage` prior for unlinked or issues-disabled packages. */
    p25_triage_prior?: number;
    /** Dynamic 25th-percentile `M_bus` prior for unlinked or vendor-binary packages. */
    p25_bus_prior?: number;
    /** Package lifecycle status (`"active"`, `"deprecated"`, `"archived"`, etc.). */
    lifecycle_status?: string;
    /** Package structural role (`"top_level_framework_app"`, `"direct_sdk_library"`, etc.). */
    dependency_role?: string;
    /** Upstream repository host (`"github"`, `"unlinked"`, `"vendor_binary"`, etc.). */
    repo_host?: string;
    /** Provenance of download funnel metrics. */
    funnel_provenance?: string;
    /** Provenance of repository Star counter. */
    star_count_provenance?: string;
    /** Provenance of Star-to-Install divergence. */
    star_divergence_provenance?: string;
    /** Provenance of 7-day Star burst share. */
    burst_provenance?: string;
    /** Provenance of 21-day post-burst install lift. */
    lift_provenance?: string;
    /** Provenance of 12-month commit authorship distribution. */
    stewardship_provenance?: string;
    /** Provenance of PyPI release cadence. */
    release_provenance?: string;
    /** Provenance of open Issue count. */
    open_issues_provenance?: string;
    /** Provenance of matured Issue response triage rate. */
    ghost_issue_provenance?: string;
    /** Provenance of direct dependency count. */
    direct_dep_provenance?: string;
    /** Provenance of transitive dependency graph resolution. */
    transitive_provenance?: string;
    /** Provenance of OSV vulnerability query. */
    osv_provenance?: string;
}
/** Single supply-chain check outcome among DepCred's 7 objective risk signals. */
export interface RedlineItem {
    /** Machine-readable check identifier (`R1..R7`). */
    code: RedlineCode;
    /** Check status (`"green"`, `"amber"`, `"red"`, or `"unmeasured"`). */
    status: RedlineStatus;
    /** Human-readable objective metric summary backing the status. */
    metric_value: string;
    /** Field provenance state for auditability. */
    provenance: string;
    /** Whether dormancy was exempted by G5 Mature Stable Bedrock Immunity. */
    exempted_by_g5: boolean;
}
/** Full maintenance survival assessment, final `DepCred Score`, 5-tier verdict, and `DC-SEAL-V1`. */
export interface SurvivalAssessment {
    /** Whether the package satisfies all 6 universal conditions for G5 Mature Stable Bedrock Immunity. */
    is_mature_stable_baseline: boolean;
    /** Summary maintenance stewardship tag. */
    maintenance_mode_tag: MaintenanceModeTag;
    /** Maintenance survival subscore `S_maint` (`0–100`), or `null` when sample-gated. */
    maintenance_subscore: number | null;
    /** Deducted red/amber penalty points `P_redline` (`0–32`). */
    redline_penalty: number;
    /** Final composite `DepCred Score` (`0–100` at default `alpha = 0.55`), or `null` when sample-gated. */
    depcred_score: number | null;
    /** Constitutional 5-tier verdict after applying hard governance ceilings. */
    verdict_tier: VerdictTier;
    /** Number of triggered `red` signals (`0–7`). */
    red_count: number;
    /** Number of triggered `amber` signals (`0–7`). */
    amber_count: number;
    /** Ordered array of all 7 supply-chain signal evaluations. */
    redlines: RedlineItem[];
    /** Deterministic cross-runtime snapshot consistency fingerprint (`DC-SEAL-V1:<16-hex>`). */
    dc_seal_v1: string;
}
/** Compact per-package catalog record consumed by client/edge `#reqs=` manifest auditing. */
export interface PackageAuditSnapshot {
    /** PEP 503 normalized package identifier. */
    pkg_id: string;
    /** Primary ecosystem category slug. */
    category_slug: string;
    /** Primary fine-grained functional equivalence group slug, or `null`. */
    functional_group?: string | null;
    /** Ordered list of all functional equivalence groups this package belongs to. */
    functional_groups?: readonly string[];
    /** Lifecycle status (`"active"`, `"deprecated"`, `"archived"`, etc.). */
    lifecycle_status?: string;
    /** Official successor package ID if superseded, or `null`. */
    replaced_by?: string | null;
    /** True when the package is a pure import alias shim (e.g. `sklearn` -> `scikit-learn`). */
    is_pure_alias_shim?: boolean;
    /** Composite `DepCred Score` (`0–100`), or `null` when `< 400` sample hits. */
    depcred_score: number | null;
    /** Role-quantile Star divergence percentage, or `null`. */
    star_hype_inflation_pct: number | null;
    /** Non-CI modern toolchain share percentage (`0–100`). */
    organic_dev_share_pct: number;
    /** Transitive runtime dependency count, or `null` when unmeasured. */
    transitive_dep_count: number | null;
    /** Constitutional 5-tier verdict. */
    verdict_tier: VerdictTier;
    /** Triggered redline check codes for this package. */
    red_codes: string[];
}
/** Healthy same-`functional_group` or official `replaced_by` alternative suggested during `#reqs=` audit. */
export interface ReplacementSuggestion {
    /** Risk-flagged package identifier in the user's manifest. */
    from_pkg: string;
    /** Current `DepCred Score` of `from_pkg`, or `null` if sample-gated. */
    from_score: number | null;
    /** Suggested zero-redline healthy replacement package identifier. */
    suggested_pkg: string;
    /** `DepCred Score` of `suggested_pkg` (`>= 68.0` for official successors, `>= 75.0` for peers). */
    suggested_score: number;
    /** Functional equivalence group or category scope authorizing the swap. */
    category_slug: string;
    /** Positive score improvement (`suggested_score - from_score`), or `null` when `from_score` is `null`. */
    score_delta: number | null;
}
/** Output summary of auditing a `requirements.txt`, `pyproject.toml`, or `#reqs=` dependency list. */
export interface ManifestAuditReport {
    /** Total unique normalized dependency package identifiers parsed from input. */
    parsed_count: number;
    /** Count of parsed packages matched against the DepCred snapshot catalog. */
    matched_count: number;
    /** Parsed package identifiers not currently tracked in the 8,750+ catalog. */
    untracked_packages: string[];
    /** Matched catalog packages gated by `< 400` sample hits (`depcred_score === null`). */
    unscored_packages: string[];
    /** Mean `DepCred Score` across scored matched packages (`null` when none are scored). */
    average_depcred_score: number | null;
    /** Minimum `DepCred Score` across scored matched packages (`null` when none are scored). */
    lowest_depcred_score: number | null;
    /** Estimated dependency footprint (exact pinned count in lockfile mode, else `1 + transitive` sum). */
    estimated_transitive_footprint: number;
    /** Matched packages with `score < 68`, `red_codes.length > 0`, `deprecated`, `archived`, or `replaced_by`. */
    high_risk_packages: string[];
    /** Dual-priority healthy replacement suggestions (`replaced_by` first, then same `functional_group`). */
    replacements: ReplacementSuggestion[];
    /** Zero-upload bookmarkable `#reqs=pkg1,pkg2,...` hash fragment. */
    share_hash: string;
    /** True when `>= 25` packages are parsed and `>= 85%` carry `==` exact version pins. */
    is_lockfile: boolean;
}
