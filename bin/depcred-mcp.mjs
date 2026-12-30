#!/usr/bin/env node
/**
 * `depcred-mcp` — Zero-dependency Node.js (>=18) stdio-to-Streamable-HTTP MCP bridge & CLI
 * for DepCred (`https://depcred.com/mcp`).
 */
import process from "node:process";
import readline from "node:readline";
import fs from "node:fs";

const PKG_VERSION = "1.0.0";
const DEFAULT_ENDPOINT = process.env.DEPCRED_MCP_URL || "https://depcred.com/mcp";
const DEFAULT_ORIGIN = (process.env.DEPCRED_ORIGIN || "https://depcred.com").replace(/\/+$/, "");

const HELP_TEXT = `depcred-mcp v${PKG_VERSION} — Keyless Dependency Credibility MCP Bridge & CLI

Usage:
  depcred-mcp                     Start stdio JSON-RPC 2.0 MCP bridge to ${DEFAULT_ENDPOINT}
  depcred-mcp check <package>     Fetch 3-second credibility scorecard for a package/repo/import
  depcred-mcp search <query>      Search 8,750+ Python & AI packages by name, repo, or import alias
  depcred-mcp audit <file>        Run compact dependency audit & print #reqs= sandbox URL
  depcred-mcp --version | -v      Print version and exit immediately
  depcred-mcp --help | -h         Show this help message
`;

async function postMcpRpc(payload, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(DEFAULT_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": `depcred-mcp/${PKG_VERSION} (node/${process.versions.node})`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (res.status === 202 || res.status === 204) {
      return null;
    }
    const text = await res.text();
    if (!text.trim()) return null;
    return JSON.parse(text);
  } finally {
    clearTimeout(timer);
  }
}

async function callMcpTool(name, args) {
  const rpcRes = await postMcpRpc({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  });
  if (rpcRes?.error) {
    throw new Error(rpcRes.error.message || JSON.stringify(rpcRes.error));
  }
  const txt = rpcRes?.result?.content?.[0]?.text;
  return txt ? JSON.parse(txt) : rpcRes;
}

async function runCliMode(argv) {
  const cmd = argv[0];
  const target = argv[1];
  const asJson = argv.includes("--json");

  if (cmd === "check") {
    if (!target) {
      process.stderr.write("Error: missing <package>. Example: depcred-mcp check pydantic\n");
      return 2;
    }
    const data = await callMcpTool("get_package_credibility", { package: target, compact: true });
    if (asJson) {
      process.stdout.write(JSON.stringify(data, null, 2) + "\n");
      return data.found === false ? 1 : 0;
    }
    if (data.found === false) {
      process.stdout.write(`Untracked in current 8,750+ snapshot: ${target}\n${data.citation_note || ""}\n`);
      return 1;
    }
    const scoreStr = data.score !== null && data.score !== undefined ? `${data.score}/100` : "INSUFFICIENT_SAMPLE (<400 hits)";
    const inflStr = data.infl_pct !== null && data.infl_pct !== undefined ? `${data.infl_pct > 0 ? "+" : ""}${data.infl_pct}%` : "N/A";
    const orgStr = data.org_pct !== null && data.org_pct !== undefined ? `${data.org_pct}%` : "N/A";
    process.stdout.write(
      [
        `Package:            ${data.pkg}`,
        `DepCred Score:      ${scoreStr} (${data.tier})`,
        `Star Divergence:    ${inflStr}`,
        `Non-CI Modern %:    ${orgStr}`,
        `G5 Mature Bedrock:  ${Boolean(data.mature_g5)}`,
        `Triggered Redlines: ${(data.reds || []).length ? data.reds.join(", ") : "None (0)"}`,
        `Snapshot Seal:      ${data.seal || "N/A"}`,
        `Verify Primary:     ${data.url || `${DEFAULT_ORIGIN}/pkg/${data.pkg}`}`,
      ].join("\n") + "\n",
    );
    return 0;
  }

  if (cmd === "search") {
    if (!target) {
      process.stderr.write("Error: missing <query>. Example: depcred-mcp search bs4\n");
      return 2;
    }
    const data = await callMcpTool("search_packages", { query: target, compact: true });
    if (asJson) {
      process.stdout.write(JSON.stringify(data, null, 2) + "\n");
      return 0;
    }
    const matches = data.matches || [];
    if (matches.length === 0) {
      process.stdout.write(`No catalog matches for '${target}'.\n`);
      return 1;
    }
    for (const m of matches) {
      const sc = m.score !== null ? `${m.score}/100` : "sample-gated";
      process.stdout.write(`${m.pkg.padEnd(24)} ${sc.padEnd(14)} ${String(m.tier).padEnd(22)} ${m.url}\n`);
    }
    return 0;
  }

  if (cmd === "audit") {
    if (!target) {
      process.stderr.write("Error: missing <file>. Example: depcred-mcp audit requirements.txt\n");
      return 2;
    }
    const text = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : target;
    const data = await callMcpTool("audit_requirements_lite", { manifest_text: text });
    if (asJson) {
      process.stdout.write(JSON.stringify(data, null, 2) + "\n");
      return 0;
    }
    process.stdout.write(
      [
        `Parsed / Matched:   ${data.parsed} parsed · ${data.matched} matched (as of ${data.as_of})`,
        `Average Score:      ${data.avg_score !== null ? `${data.avg_score}/100` : "N/A"}`,
        `Review Flagged:     ${(data.risky || []).length ? data.risky.join(", ") : "None"}`,
        `Sandbox URL:        ${data.sandbox_url}`,
      ].join("\n") + "\n",
    );
    return 0;
  }

  process.stderr.write(`Unknown command '${cmd}'. Run 'depcred-mcp --help' for usage.\n`);
  return 2;
}

async function runStdioBridge() {
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
    terminal: false,
  });

  for await (const rawLine of rl) {
    const line = rawLine.trim();
    if (!line) continue;

    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: "Invalid JSON received on stdio" },
        }) + "\n",
      );
      continue;
    }

    const isNotification =
      !Array.isArray(msg) &&
      typeof msg === "object" &&
      msg !== null &&
      !Object.prototype.hasOwnProperty.call(msg, "id");

    try {
      const reply = await postMcpRpc(msg);
      if (!isNotification && reply !== null && reply !== undefined) {
        process.stdout.write(JSON.stringify(reply) + "\n");
      }
    } catch (err) {
      if (!isNotification) {
        const reqId = typeof msg?.id === "string" || typeof msg?.id === "number" ? msg.id : null;
        process.stdout.write(
          JSON.stringify({
            jsonrpc: "2.0",
            id: reqId,
            error: {
              code: -32603,
              message: `Upstream DepCred MCP request failed: ${err instanceof Error ? err.message : String(err)}`,
            },
          }) + "\n",
        );
      }
    }
  }
}

const args = process.argv.slice(2);
if (args.includes("--version") || args.includes("-v")) {
  process.stdout.write(`${PKG_VERSION}\n`);
  process.exit(0);
}
if (args.includes("--help") || args.includes("-h")) {
  process.stdout.write(HELP_TEXT);
  process.exit(0);
}
if (args.length > 0 && !args[0].startsWith("-")) {
  runCliMode(args)
    .then((code) => process.exit(code))
    .catch((err) => {
      process.stderr.write(`Error: ${err instanceof Error ? err.message : String(err)}\n`);
      process.exit(1);
    });
} else {
  runStdioBridge().catch((err) => {
    process.stderr.write(`Fatal stdio bridge error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  });
}
