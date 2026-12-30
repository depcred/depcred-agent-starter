/**
 * G1/G2/G3 download funnel sieve, `< 400` sample confidence gate, deterministic
 * half-away-from-zero rounding, FNV-1a bucket hashing, and 2026-08 PyPI step calibration.
 * @module
 */
import type { RawTelemetryWindow, SieveResult } from "./types.ts";

/** Minimum stratified 12-hour BigQuery download sample hits required to unlock funnel extrapolation and scoring. */
export const MIN_FUNNEL_SAMPLE_HITS: number = 400;

/** Round `val` to `decimals` places using deterministic half-away-from-zero semantics and normalize `-0.0` to `0.0`. */
export function roundFixed(val: number, decimals: number = 2): number {
  const factor = 10 ** decimals;
  const halfUlp = 0.5 / factor;
  if (Math.abs(val) < halfUlp) {
    return 0.0;
  }
  const res =
    val >= halfUlp
      ? Math.floor(val * factor + 0.5 + 1e-12) / factor
      : -Math.floor(-val * factor + 0.5 + 1e-12) / factor;
  return Object.is(res, -0) || res === 0 ? 0.0 : res;
}

/** Format `val` to `decimals` fixed places after deterministic `roundFixed` normalization (`-0.0` rendered as `"0.0"`). */
export function formatFixed(val: number, decimals: number = 1): string {
  const r = roundFixed(val, decimals);
  const clean = Object.is(r, -0) || r === 0 ? 0.0 : r;
  return clean.toFixed(decimals);
}

/** Clamp `val` inclusively into the `[low, high]` interval. */
export function clamp(val: number, low: number, high: number): number {
  if (val < low) return low;
  if (val > high) return high;
  return val;
}

/** Compute unsigned 32-bit FNV-1a hash of UTF-8 encoded `text`. */
export function fnv1a32(text: string): number {
  const bytes: Uint8Array = new TextEncoder().encode(text);
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i]!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Compute deterministic static `.jsonl` shard bucket index (`0 .. totalBuckets - 1`) for `key`. */
export function bucketIndexForKey(key: string, totalBuckets: number = 1000): number {
  return fnv1a32(key) % totalBuckets;
}

/** Uncalibrated and G3 step-calibrated adoption growth slopes across PyPI's August 2026 logging change. */
export interface StepCalibrationOutput {
  /** Raw relative change `((post - pre) / pre)` clamped to `[-1.0, 2.0]`. */
  raw_uncalibrated_slope: number;
  /** Step-adjusted relative change after multiplying `pre` by the equal-weekday step factor. */
  calibrated_adoption_slope: number;
}

/** Calibrate pre/post non-CI install volume trend across PyPI's late-August 2026 metadata logging cutover (G3). */
export function applyPypiAug2026StepCalibration(
  preOrganic: number,
  postOrganic: number,
  crossesAug2026Boundary: boolean,
  categoryAug2026StepRatio: number,
): StepCalibrationOutput {
  const safePre = Math.max(1, preOrganic);
  const safePost = Math.max(0, postOrganic);
  const rawSlope = clamp((safePost - safePre) / safePre, -1.0, 2.0);

  const stepRatio = crossesAug2026Boundary
    ? clamp(categoryAug2026StepRatio, 0.5, 1.05)
    : 1.0;
  const adjustedPre = Math.max(1.0, safePre * stepRatio);
  const calibratedSlope = clamp((safePost - adjustedPre) / adjustedPre, -1.0, 2.0);

  return {
    raw_uncalibrated_slope: roundFixed(rawSlope, 4),
    calibrated_adoption_slope: roundFixed(calibratedSlope, 4),
  };
}

/** Evaluate G1/G2/G3 4-layer download de-inflation funnel, `< 400` sample gate, and calibrated 90-day adoption slope. */
export function evaluateTelemetrySieve(window: RawTelemetryWindow): SieveResult {
  const mirror = Math.max(0, window.mirror_hits_30d);
  const ci = Math.max(0, window.ci_hits_30d);
  const legacy = Math.max(0, window.legacy_non_ci_hits_30d);
  const organic = Math.max(0, window.modern_organic_hits_30d);

  const componentSum = mirror + ci + legacy + organic;
  const sampleHits =
    window.sample_total_hits !== undefined && window.sample_total_hits !== null
      ? Math.max(0, Math.trunc(window.sample_total_hits))
      : Math.max(MIN_FUNNEL_SAMPLE_HITS, componentSum);
  const inFunnelProv = window.funnel_provenance ?? "measured";
  const isSufficient = sampleHits >= MIN_FUNNEL_SAMPLE_HITS && inFunnelProv === "measured";
  const effFunnelProv = isSufficient ? "measured" : "insufficient_sample";

  let mirrorPct = 0.0;
  let ciPct = 0.0;
  let organicPct = 0.0;
  let legacyPct = 0.0;
  let nonMirrorOrganicRatio = 0.0;
  let uvSharePct = 0.0;

  if (isSufficient) {
    if (componentSum > 0) {
      mirrorPct = roundFixed((mirror / componentSum) * 100.0, 2);
      ciPct = roundFixed((ci / componentSum) * 100.0, 2);
      organicPct = roundFixed((organic / componentSum) * 100.0, 2);
      legacyPct = roundFixed(Math.max(0.0, 100.0 - mirrorPct - ciPct - organicPct), 2);
      const nonMirrorTotal = Math.max(1, ci + legacy + organic);
      nonMirrorOrganicRatio = roundFixed(organic / nonMirrorTotal, 4);
      const uvHits = Math.min(organic, Math.max(0, window.uv_organic_hits_30d));
      uvSharePct = organic > 0 ? roundFixed((uvHits / Math.max(1, organic)) * 100.0, 2) : 0.0;
    } else {
      legacyPct = 100.0;
    }
  }

  const slopes = applyPypiAug2026StepCalibration(
    window.pre_window_organic_installs,
    window.post_window_organic_installs,
    window.crosses_aug2026_boundary,
    window.category_aug2026_step_ratio,
  );
  const rawSlope = isSufficient ? slopes.raw_uncalibrated_slope : 0.0;
  const inSlopeProv = window.slope_provenance ?? "measured";
  const effSlopeProv = isSufficient ? inSlopeProv : "insufficient_sample";

  let calSlope: number;
  if (!isSufficient || effSlopeProv !== "measured") {
    calSlope = 0.0;
  } else if (
    window.direct_post_cutover_slope !== undefined &&
    window.direct_post_cutover_slope !== null
  ) {
    calSlope = roundFixed(clamp(window.direct_post_cutover_slope, -1.0, 2.0), 4);
  } else {
    calSlope = slopes.calibrated_adoption_slope;
  }

  return {
    total_accounted_downloads: isSufficient ? componentSum : 0,
    sample_total_hits: sampleHits,
    is_sufficient_sample: isSufficient,
    funnel_provenance: effFunnelProv,
    slope_provenance: effSlopeProv,
    mirror_traffic_share_pct: mirrorPct,
    ci_automation_share_pct: ciPct,
    legacy_runtime_share_pct: legacyPct,
    organic_dev_share_pct: organicPct,
    non_mirror_organic_ratio: nonMirrorOrganicRatio,
    uv_share_of_organic_pct: uvSharePct,
    organic_monthly_installs: isSufficient ? organic : 0,
    raw_uncalibrated_slope: rawSlope,
    calibrated_adoption_slope: calSlope,
  };
}
