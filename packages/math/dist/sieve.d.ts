/**
 * G1/G2/G3 download funnel sieve, `< 400` sample confidence gate, deterministic
 * half-away-from-zero rounding, FNV-1a bucket hashing, and 2026-08 PyPI step calibration.
 * @module
 */
import type { RawTelemetryWindow, SieveResult } from "./types.ts";
/** Minimum stratified 12-hour BigQuery download sample hits required to unlock funnel extrapolation and scoring. */
export declare const MIN_FUNNEL_SAMPLE_HITS: number;
/** Round `val` to `decimals` places using deterministic half-away-from-zero semantics and normalize `-0.0` to `0.0`. */
export declare function roundFixed(val: number, decimals?: number): number;
/** Format `val` to `decimals` fixed places after deterministic `roundFixed` normalization (`-0.0` rendered as `"0.0"`). */
export declare function formatFixed(val: number, decimals?: number): string;
/** Clamp `val` inclusively into the `[low, high]` interval. */
export declare function clamp(val: number, low: number, high: number): number;
/** Compute unsigned 32-bit FNV-1a hash of UTF-8 encoded `text`. */
export declare function fnv1a32(text: string): number;
/** Compute deterministic static `.jsonl` shard bucket index (`0 .. totalBuckets - 1`) for `key`. */
export declare function bucketIndexForKey(key: string, totalBuckets?: number): number;
/** Uncalibrated and G3 step-calibrated adoption growth slopes across PyPI's August 2026 logging change. */
export interface StepCalibrationOutput {
    /** Raw relative change `((post - pre) / pre)` clamped to `[-1.0, 2.0]`. */
    raw_uncalibrated_slope: number;
    /** Step-adjusted relative change after multiplying `pre` by the equal-weekday step factor. */
    calibrated_adoption_slope: number;
}
/** Calibrate pre/post non-CI install volume trend across PyPI's late-August 2026 metadata logging cutover (G3). */
export declare function applyPypiAug2026StepCalibration(preOrganic: number, postOrganic: number, crossesAug2026Boundary: boolean, categoryAug2026StepRatio: number): StepCalibrationOutput;
/** Evaluate G1/G2/G3 4-layer download de-inflation funnel, `< 400` sample gate, and calibrated 90-day adoption slope. */
export declare function evaluateTelemetrySieve(window: RawTelemetryWindow): SieveResult;
