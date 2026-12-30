#!/usr/bin/env node
/**
 * `dsh-depcred` — Dependency Credibility Audit Shell & One-Command Host Config Helper.
 */
import fs from "node:fs";
import process from "node:process";

const VERSION = "1.0.0";
const ORIGIN = (process.env.DEPCRED_ORIGIN || "https://depcred.com").replace(/\/+$/, "");
const MCP_URL = `${ORIGIN}/mcp`;

const PEP503_RE = /[-_.]+/g;
const REQ_NAME_RE = /^([A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?)/;

function parseSimpleManifest(text) {
  const out = [];
  const seen = new Set();
  for (const rawLine of text.split(/\r?\n/)) {
    const clean = rawLine.split("#", 1)[0].trim();
    if (!clean || clean.startsWith("-") || clean.startsWith("[")) continue;
    const candidates = clean.includes('"') || clean.includes("'")
      ? Array.from(clean.matchAll(/["']([^"']+)["']/g), (m) => m[1])
      : [clean];
    for (const c of candidates) {
      const head = c.split(";", 1)[0].split("@", 1)[0].split("[", 1)[0].trim();
      const m = REQ_NAME_RE.exec(head);
      if (m && m[1]) {
        const norm = m[1].toLowerCase().replace(PEP503_RE, "-").replace(/^-+|-+$/g, "");
        if (norm && norm !== "python" && !seen.has(norm)) {
          seen.add(norm);
          out.push(norm);
        }
      }
    }
  }
  return out;
}

function printHostConfig(host) {
  const target = (host || "cursor").toLowerCase();
  if (target === "codex") {
    process.stdout.write(`[mcp_servers.depcred]\nurl = "${MCP_URL}"\n`);
    return 0;
  }
  if (target === "claude") {
    process.stdout.write(`claude mcp add --transport http depcred ${MCP_URL}\n`);
    return 0;
  }
  process.stdout.write(
    JSON.stringify({ mcpServers: { depcred: { url: MCP_URL } } }, null, 2) + "\n",
  );
  return 0;
}

async function inspectPackage(slug) {
  const res = await fetch(`${ORIGIN}/api/pkg/${encodeURIComponent(slug)}`, {
    headers: { "Accept": "application/json", "User-Agent": `dsh-depcred/${VERSION}` },
  });
  if (res.status === 404) {
    process.stdout.write(`Package '${slug}' is not tracked in the current 8,750+ snapshot.\n`);
    return 1;
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${ORIGIN}`);
  }
  const body = await res.json();
  const p = body.pkg;
  const sc = p.depcred_score !== null ? `${p.depcred_score.toFixed(1)}/100` : "INSUFFICIENT_SAMPLE";
  const infl = p.star_hype_inflation_pct !== null
    ? `${p.star_hype_inflation_pct > 0 ? "+" : ""}${p.star_hype_inflation_pct.toFixed(1)}%`
    : "N/A";
  process.stdout.write(
    [
      `=== DepCred Audit: ${p.pkg_id} ===`,
      `Score / Tier:     ${sc} · ${p.verdict_tier}`,
      `Verdict:          ${p.verdict_headline?.en || ""}`,
      `Non-CI Modern %:  ${p.depcred_score !== null ? `${p.funnel.organic_dev_share_pct.toFixed(2)}% (${p.funnel.modern_organic_hits_30d.toLocaleString("en-US")}/mo)` : "Sample < 400"}`,
      `Star Divergence:  ${infl} (${p.star_pattern_tag})`,
      `Snapshot Seal:    ${p.dc_seal_v1} (${p.snapshot_epoch})`,
      `Report URL:       ${ORIGIN}/pkg/${p.pkg_id}`,
    ].join("\n") + "\n",
  );
  return 0;
}

const args = process.argv.slice(2);
if (args.includes("--version") || args.includes("-v")) {
  process.stdout.write(`${VERSION}\n`);
  process.exit(0);
}
if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
  process.stdout.write(
    `dsh-depcred v${VERSION} — Terminal Dependency Credibility Shell\n\n` +
      `Usage:\n` +
      `  dsh-depcred <pkg_or_import>             Fetch live 3-second package audit scorecard\n` +
      `  dsh-depcred <requirements.txt>          Build zero-upload #reqs= local sandbox URL\n` +
      `  dsh-depcred mcp-config [cursor|claude|codex]  Print ready-to-paste MCP configuration\n`,
  );
  process.exit(0);
}

if (args[0] === "mcp-config") {
  process.exit(printHostConfig(args[1]));
}

if (fs.existsSync(args[0]) && fs.statSync(args[0]).isFile()) {
  const pkgs = parseSimpleManifest(fs.readFileSync(args[0], "utf8"));
  process.stdout.write(`Parsed ${pkgs.length} packages (zero server upload):\n`);
  process.stdout.write(`${ORIGIN}/#reqs=${pkgs.join(",")}&src=dsh\n`);
  process.exit(0);
}

inspectPackage(args[0])
  .then((code) => process.exit(code))
  .catch((err) => {
    process.stderr.write(`Error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  });
