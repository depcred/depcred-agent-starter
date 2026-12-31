# V2.1 Five-Gate (`G1–G5`) Statistical Calibration Methodology

Full interactive specification and mapping correction portal: [https://depcred.com/methodology](https://depcred.com/methodology).

## Gate G1 & G1.5 — Mirror/Scanner Stripping & Single-Fingerprint Damping

Offline extraction samples `bigquery-public-data.pypi.file_downloads` across six 2-hour cross-week windows (`12h` covering all six `4h` UTC bands across weekdays and weekends) under a hard `10 GiB` `maximum_bytes_billed` circuit breaker.

- **Mirror & Script Stripping**: Removes `bandersnatch`, `devpi`, `nexus`, `artifactory`, `pep381client`, raw HTTP script fetchers, and excess Browser-UA probes.
- **Single-Fingerprint Cluster Damping (`G1.5`)**: Damps `> 96%` single `(installer, python_minor)` cluster spikes and applies an `8x` off-window conservation ceiling when scaling to 30-day totals.
- **Sample Confidence Gate (`N_12h >= 400`)**: Packages with `< 400` sampled 12-hour downloads (`597` of `8,754` packages) lock to `INSUFFICIENT_SAMPLE` (`depcred_score = null`) rather than extrapolating noisy ratios.

## Gate G2 — CI Automation Discounting & 10-Installer Modern Signal

Separates `details.ci == true` automated pipeline rebuilds from non-CI installations across 10 active developer toolchains (`uv`, `pip`, `poetry`, `pdm`, `hatch`, `pipx`, `conda`, `pipenv`, `rye`, `pixi`) on supported Python `3.11+` (with a `0.5` transition weight during Python `3.10`'s 180-day post-EOL window).

## Gate G3 — August 24, 2026 PyPI Step Calibration & Deseasonalized Slope

Calibrates pre-cutover download series across PyPI's late-August 2026 metadata-exclusion regime shift using equal-weekday 28-day Bayesian-shrunk step factors (`0.6201` to `0.7489` across the 8 tracks), continuous single-month CDN spike damping, and category-median deseasonalized 90-day relative growth `g_90`.

## Gate G4 — Unique-Family Role Quantiles & 30-Day Burst Follow-Through

Benchmarks `O_fam / Stars` within four structural dependency roles deduplicated by unique repository family:

| Structural Dependency Role | `p10` | `p25` | `p50` (Median) | `p75` | `p90` |
| :--- | ---: | ---: | ---: | ---: | ---: |
| `direct_sdk_library` | `68.25` | `268.90` | `1,027.78` | `3,841.44` | `13,800.92` |
| `transitive_plumbing` | `42.78` | `193.47` | `821.39` | `3,206.04` | `11,593.37` |
| `cli_devtools` | `22.83` | `99.32` | `438.61` | `1,786.04` | `6,645.57` |
| `top_level_framework_app` | `1.40` | `7.50` | `64.15` | `799.68` | `6,503.63` |

7-day Star bursts are evaluated only after a full 30-day observation window against 21-day G3-calibrated install lift and 30-day external PRs from accounts aged `>= 90` days.

## Gate G5 — Universal Six-Condition Mature Bedrock Immunity & Hard Caps

Packages satisfying six universal structural predicates (low dependency footprint, high downstream adoption, age `>= 3` years, zero unpatched High/Critical OSV advisories, low ghost-issue ratio, active lifecycle) activate `MATURE_STABLE_BASELINE` (`six`, `idna`, `certifi`, `typing-extensions`), enforced with zero hardcoded package-name overrides (`CB-20`). Unlinked, archived, deprecated, superseded (`replaced_by`), and overdue (`> 60d`) High/Critical OSV packages are hard-capped at `CAUTION_REVIEW`.
