# `@depcred/math` — DepCred V2.1 De-Inflation & Supply-Chain Survival Math Kernel

[![JSR](https://jsr.io/badges/@depcred/math)](https://jsr.io/@depcred/math)
[![License: MIT](https://img.shields.io/badge/License-MIT-2563eb.svg)](./LICENSE)

Deterministic, **zero-dependency** TypeScript implementation of **[DepCred (`depcred.com`)](https://depcred.com)**'s V2.1 five-gate (`G1–G5`) dependency telemetry de-inflation engine, unique-family role-quantile Star divergence calculator, 7-signal supply-chain survival redline evaluator, `#reqs=` manifest parser (`requirements.txt`, `pyproject.toml`, PEP 735, Poetry, `uv`, pinned lockfiles), and `DC-SEAL-V1` SHA-256 snapshot seal.

- **1:1 Bitwise Isomorphic**: Verified across all `8,754` tracked Python & AI packages against DepCred's Python reference engine (`0` discrepancies).
- **Universal Runtime Compatibility**: Pure ECMAScript + Web standard `TextEncoder` — runs unchanged on **Deno**, **Node.js (`>=18`)**, **Bun**, **Cloudflare Workers**, and **Browsers**.
- **Strict `isolatedDeclarations: true`**: Instant zero-inference `.d.ts` generation with zero slow types.

## Installation

```bash
# JSR (Deno, Node, Bun, Cloudflare Workers)
npx jsr add @depcred/math

# npm
npm install @depcred/math
```

## Quickstart Example

```ts
import {
  auditDependencyManifest,
  evaluateStarCredibility,
  evaluateSurvivalAndRedlines,
  evaluateTelemetrySieve,
  parseDependencyManifest,
} from "@depcred/math";

// 1. G1/G2/G3 4-layer download funnel sieve & <400 sample gate
const sieve = evaluateTelemetrySieve({
  raw_30d_downloads: 2_400_000,
  mirror_hits_30d: 300_000,
  ci_hits_30d: 1_200_000,
  legacy_non_ci_hits_30d: 300_000,
  modern_organic_hits_30d: 600_000,
  uv_organic_hits_30d: 210_000,
  pre_window_organic_installs: 540_000,
  post_window_organic_installs: 600_000,
  crosses_aug2026_boundary: false,
  category_aug2026_step_ratio: 1.0,
  sample_total_hits: 9800,
});

// 2. G4 unique-family role-quantile Star divergence
const cred = evaluateStarCredibility({
  github_stars: 4500,
  organic_monthly_installs: sieve.organic_monthly_installs,
  non_mirror_organic_ratio: sieve.non_mirror_organic_ratio,
  calibrated_adoption_slope: sieve.calibrated_adoption_slope,
  category_baseline_installs_per_star: 85.0,
});

// 3. G5 6-condition Mature Bedrock Immunity, 7 redlines & DC-SEAL-V1
const survival = evaluateSurvivalAndRedlines(
  {
    pkg_id: "acme-http",
    snapshot_epoch: "2026-12-30",
    github_stars: 4500,
    star_hype_inflation_pct: cred.star_hype_inflation_pct,
    top_7d_star_burst_share: 0.08,
    post_burst_install_lift_ratio: 1.12,
    burst_without_followthrough: cred.burst_without_followthrough,
    is_feature_complete_bedrock: false,
    org_backed: true,
    effective_org_backed: true,
    top_author_commit_share_12m: 0.48,
    active_maintainers_12m: 6,
    days_since_last_release: 18,
    open_issues_count: 24,
    ghost_issue_share_pct: 12.5,
    ghost_matured_sample_size: 32,
    direct_dep_count: 3,
    transitive_dep_count: 7,
    downstream_dependents_count: 140,
    unpatched_osv_count: 0,
    oldest_unpatched_osv_days: 0,
    adoption_subscore: cred.adoption_subscore,
    organic_monthly_installs: sieve.organic_monthly_installs,
    package_age_days: 1400,
  },
  sieve.organic_dev_share_pct,
);

console.log(survival.depcred_score, survival.verdict_tier, survival.dc_seal_v1);

// 4. Parse PEP 621 / PEP 735 / Poetry / uv / requirements.txt manifests
const parsed = parseDependencyManifest(`
[project]
dependencies = ["acme-http[tls,http2]>=2.1; python_version >= '3.11'"]
`);
console.log(parsed); // ["acme-http"]
```

## License

MIT © [DepCred (`depcred.com`)](https://depcred.com)
