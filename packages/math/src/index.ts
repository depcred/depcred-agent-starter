/**
 * Deterministic G1–G5 dependency de-inflation, role-quantile Star divergence,
 * 7-signal supply-chain survival engine, `#reqs=` manifest parser, and `DC-SEAL-V1`
 * SHA-256 fingerprint library (1:1 bitwise isomorphic with DepCred's Python kernel).
 *
 * Zero runtime dependencies. Compatible with Deno, Node.js, Bun, Cloudflare Workers, and Browsers.
 *
 * @example
 * ```ts
 * import { evaluateTelemetrySieve, parseDependencyManifest } from "@depcred/math";
 *
 * const sieve = evaluateTelemetrySieve({
 *   raw_30d_downloads: 1_200_000,
 *   mirror_hits_30d: 150_000,
 *   ci_hits_30d: 600_000,
 *   legacy_non_ci_hits_30d: 150_000,
 *   modern_organic_hits_30d: 300_000,
 *   uv_organic_hits_30d: 90_000,
 *   pre_window_organic_installs: 280_000,
 *   post_window_organic_installs: 300_000,
 *   crosses_aug2026_boundary: false,
 *   category_aug2026_step_ratio: 1.0,
 * });
 * const pkgs = parseDependencyManifest("acme-http>=2.0\ncore-codec[fast]==1.4.0");
 * console.log(sieve.organic_dev_share_pct, pkgs);
 * ```
 *
 * @module
 */
export {
  BAYESIAN_PRIOR_STARS,
  DEFAULT_ALPHA_ADOPT,
  DEFAULT_P25_CONV_PRIOR,
  SCALE_DAMPING_ORIGIN,
  STAR_COUNT_INCONSISTENT_PROVENANCE,
  computeRoleQuantileDivergencePct,
  defaultRoleQuantilesFromMedian,
  evaluateStarCredibility,
  recomputeWeightedDepcredScore,
} from "./credibility.ts";
export {
  ALL_REDLINE_CODES,
  DEFAULT_P25_BUS_PRIOR,
  DEFAULT_P25_TRIAGE_PRIOR,
  G5_MIN_PACKAGE_AGE_DAYS,
  computeDcSealV1,
  evaluateSurvivalAndRedlines,
  resolveVerdictTier,
  sha256HexSync,
} from "./redlines.ts";
export {
  BUILTIN_ALIAS_MAP,
  LOCKFILE_MIN_PACKAGES,
  LOCKFILE_PIN_RATIO_THRESHOLD,
  MAX_MANIFEST_CHARS,
  MAX_MANIFEST_LINES,
  MAX_PARSED_PACKAGES,
  MAX_PKG_TOKEN_LEN,
  auditDependencyManifest,
  normalizePkgToken,
  parseDependencyManifest,
  splitTopLevelCommas,
} from "./reqs_sandbox.ts";
export {
  MIN_FUNNEL_SAMPLE_HITS,
  applyPypiAug2026StepCalibration,
  bucketIndexForKey,
  clamp,
  evaluateTelemetrySieve,
  fnv1a32,
  formatFixed,
  roundFixed,
} from "./sieve.ts";
export type { StepCalibrationOutput } from "./sieve.ts";
export type {
  CredibilityInput,
  CredibilityMetrics,
  DependencyRole,
  FieldProvenance,
  LifecycleStatus,
  MaintenanceModeTag,
  ManifestAuditReport,
  PackageAuditSnapshot,
  RawTelemetryWindow,
  RedlineCode,
  RedlineItem,
  RedlineStatus,
  ReplacementSuggestion,
  RoleQuantileBaseline,
  SieveResult,
  StarPatternTag,
  SurvivalAssessment,
  SurvivalInput,
  VerdictTier,
} from "./types.ts";
