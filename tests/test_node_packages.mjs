import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

test("depcred-mcp --version exits fast with semantic version", () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, "bin/depcred-mcp.mjs"), "--version"], {
    encoding: "utf8",
  }).trim();
  assert.equal(out, "1.0.0");
});

test("dsh-depcred mcp-config outputs valid Cursor/Claude/Codex snippets", () => {
  const jsonOut = execFileSync(
    process.execPath,
    [path.join(ROOT, "packages/dsh-depcred/bin/dsh-depcred.mjs"), "mcp-config", "cursor"],
    { encoding: "utf8" },
  );
  const parsed = JSON.parse(jsonOut);
  assert.equal(parsed.mcpServers.depcred.url, "https://depcred.com/mcp");
});

test("@depcred/math compiled ESM dist executes G1-G5 math & PEP 508 parser", async () => {
  const mathMod = await import(path.join(ROOT, "packages/math/dist/index.js"));
  const sieve = mathMod.evaluateTelemetrySieve({
    raw_30d_downloads: 1_000_000,
    mirror_hits_30d: 100_000,
    ci_hits_30d: 500_000,
    legacy_non_ci_hits_30d: 100_000,
    modern_organic_hits_30d: 300_000,
    uv_organic_hits_30d: 120_000,
    pre_window_organic_installs: 250_000,
    post_window_organic_installs: 300_000,
    crosses_aug2026_boundary: false,
    category_aug2026_step_ratio: 1.0,
    sample_total_hits: 4000,
  });
  assert.equal(sieve.organic_dev_share_pct, 30);
  assert.equal(sieve.uv_share_of_organic_pct, 40);

  const pkgs = mathMod.parseDependencyManifest(
    '[project]\ndependencies = ["acme-sdk[http2,tls]>=1.2; python_version >= \'3.11\'"]',
  );
  assert.deepEqual(pkgs, ["acme-sdk"]);
});
