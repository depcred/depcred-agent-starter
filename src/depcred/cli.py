"""Command-line interface (`depcred`) for 3-second package audits, CI gates, and stdio MCP bridging."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys
from typing import Optional, Sequence

from .client import (
    DEFAULT_MCP_URL,
    DEFAULT_ORIGIN,
    DepCredClient,
    DepCredError,
    __version__,
    build_sandbox_url,
    parse_manifest,
    run_stdio_mcp_bridge,
)


def _cmd_check(args: argparse.Namespace) -> int:
    client = DepCredClient(origin=args.origin)
    doc = client.get_package(args.package)
    if args.json:
        sys.stdout.write(json.dumps(doc, indent=2, ensure_ascii=False) + "\n")
    if not doc.get("found"):
        if not args.json:
            sys.stdout.write(f"Package '{args.package}' is not tracked in the current 8,750+ snapshot.\n")
        return 1

    score = doc.get("depcred_score")
    tier = doc.get("verdict_tier", "UNKNOWN")
    infl = doc.get("star_hype_inflation_pct")
    funnel = doc.get("funnel") or {}
    reds = [r["code"] for r in (doc.get("redlines") or []) if r.get("status") == "red"]
    ambers = [r["code"] for r in (doc.get("redlines") or []) if r.get("status") == "amber"]

    if not args.json:
        score_s = f"{score:.1f}/100" if isinstance(score, (int, float)) else "INSUFFICIENT_SAMPLE (<400 hits)"
        infl_s = f"{infl:+.1f}%" if isinstance(infl, (int, float)) else f"N/A ({doc.get('star_pattern_tag', 'exempt')})"
        org_s = (
            f"{funnel.get('organic_dev_share_pct', 0.0):.2f}% ({int(funnel.get('modern_organic_hits_30d', 0)):,}/mo)"
            if isinstance(score, (int, float))
            else "Sample < 400"
        )
        sys.stdout.write(
            "\n".join(
                [
                    f"Package:            {doc['pkg_id']} (repo: {doc.get('github_repo', 'N/A')})",
                    f"DepCred Score:      {score_s} · {tier}",
                    f"Verdict:            {(doc.get('verdict_headline') or {}).get('en', '')}",
                    f"Non-CI Modern %:    {org_s}",
                    f"Star Divergence:    {infl_s}",
                    f"G5 Mature Bedrock:  {bool(doc.get('is_mature_stable_baseline'))}",
                    f"Red Signals ({len(reds)}):    {', '.join(reds) if reds else 'None'}",
                    f"Amber Signals ({len(ambers)}):  {', '.join(ambers) if ambers else 'None'}",
                    f"Snapshot Seal:      {doc.get('dc_seal_v1', 'N/A')} ({doc.get('snapshot_epoch', '')})",
                    f"Verification URL:   {args.origin.rstrip('/')}/pkg/{doc['pkg_id']}",
                ]
            )
            + "\n"
        )

    if args.fail_on_redline and reds:
        return 3
    if args.fail_under is not None:
        if score is None or float(score) < float(args.fail_under):
            return 4
    return 0


def _cmd_search(args: argparse.Namespace) -> int:
    client = DepCredClient(origin=args.origin)
    res = client.search(args.query)
    if args.json:
        sys.stdout.write(json.dumps(res, indent=2, ensure_ascii=False) + "\n")
        return 0
    matches = list(res.get("matches") or [])
    exact = res.get("exact")
    if exact and not any(m.get("pkg_id") == exact.get("pkg_id") for m in matches):
        matches.insert(0, exact)
    if not matches:
        sys.stdout.write(f"No tracked packages matched '{args.query}'.\n")
        return 1
    for m in matches[:10]:
        sc = m.get("depcred_score")
        sc_s = f"{sc:.1f}/100" if isinstance(sc, (int, float)) else "sample-gated"
        pid = str(m.get("pkg_id", ""))
        tier = str(m.get("verdict_tier", ""))
        sys.stdout.write(f"{pid:<26} {sc_s:<16} {tier:<22} {args.origin.rstrip('/')}/pkg/{pid}\n")
    return 0


def _cmd_compare(args: argparse.Namespace) -> int:
    client = DepCredClient(origin=args.origin)
    res = client.compare_alternatives(args.package, compact=True)
    if args.json:
        sys.stdout.write(json.dumps(res, indent=2, ensure_ascii=False) + "\n")
        return 0
    if res.get("found") is False:
        sys.stdout.write(f"Package '{args.package}' not found.\n")
        return 1
    sys.stdout.write(
        f"Target: {res.get('target')} · Functional Group: {res.get('functional_group') or 'ungrouped'}\n"
    )
    peers = res.get("peers") or []
    if not peers:
        sys.stdout.write("No healthy same-functional-group peers registered.\n")
        return 0
    for p in peers:
        sc = f"{p['score']}/100" if p.get("score") is not None else "N/A"
        sys.stdout.write(f"  - {p['pkg']:<24} {sc:<12} org={p.get('org_pct')}%  trans={p.get('trans_deps')}  {p.get('url')}\n")
    return 0


def _cmd_org(args: argparse.Namespace) -> int:
    client = DepCredClient(origin=args.origin)
    res = client.get_org(args.org_slug)
    if args.json:
        sys.stdout.write(json.dumps(res, indent=2, ensure_ascii=False) + "\n")
        return 0 if res.get("found") else 1
    if not res.get("found"):
        sys.stdout.write(f"Organization '{args.org_slug}' not found.\n")
        return 1
    org = res["org"]
    avg = org.get("average_depcred_score")
    avg_s = f"{avg:.1f}/100" if isinstance(avg, (int, float)) else "N/A"
    sys.stdout.write(
        f"Organization: {org['github_owner']} ({org['package_count']} packages, {org.get('scored_package_count', 0)} scored)\n"
        f"Average Score: {avg_s} · Monthly Non-CI Modern Installs: {int(org.get('total_organic_monthly_installs', 0)):,}\n"
    )
    return 0


def _cmd_audit(args: argparse.Namespace) -> int:
    p = Path(args.manifest)
    manifest_text = p.read_text(encoding="utf-8") if p.is_file() else args.manifest
    if args.offline:
        pkgs = parse_manifest(manifest_text)
        url = build_sandbox_url(pkgs, origin=args.origin, source="cli-offline")
        if args.json:
            sys.stdout.write(
                json.dumps({"mode": "offline_zero_upload", "parsed_count": len(pkgs), "packages": pkgs, "sandbox_url": url}, indent=2)
                + "\n"
            )
        else:
            sys.stdout.write(f"Parsed {len(pkgs)} packages locally (100% zero server upload):\n{url}\n")
        return 0

    client = DepCredClient(origin=args.origin)
    rep = client.audit_manifest(manifest_text)
    if args.json:
        sys.stdout.write(json.dumps(rep, indent=2, ensure_ascii=False) + "\n")
    else:
        risky = rep.get("risky") or []
        swap = rep.get("top_swap")
        sys.stdout.write(
            "\n".join(
                [
                    f"Parsed / Matched:   {rep.get('parsed')} parsed · {rep.get('matched')} matched (epoch {rep.get('as_of')})",
                    f"Average Score:      {rep.get('avg_score')}/100" if rep.get("avg_score") is not None else "Average Score:      N/A",
                    f"Flagged for Review: {', '.join(risky) if risky else 'None'}",
                    f"Top Healthy Swap:   {swap['from_pkg']} -> {swap['suggested_pkg']} ({swap['suggested_score']}/100)"
                    if isinstance(swap, dict)
                    else "Top Healthy Swap:   None",
                    f"Interactive URL:    {rep.get('sandbox_url')}",
                ]
            )
            + "\n"
        )
    if args.fail_on_risky and (rep.get("risky") or []):
        return 5
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="depcred",
        description="DepCred CLI — De-inflated Python/AI dependency adoption, survival checks & stdio MCP bridge.",
    )
    parser.add_argument("--version", "-v", action="version", version=__version__)
    parser.add_argument("--origin", default=DEFAULT_ORIGIN, help="DepCred base origin (default: https://depcred.com)")
    sub = parser.add_subparsers(dest="subcommand")

    p_chk = sub.add_parser("check", help="Inspect 3-second credibility scorecard for a package, repo, or import")
    p_chk.add_argument("package")
    p_chk.add_argument("--json", action="store_true")
    p_chk.add_argument("--fail-under", type=float, default=None, help="Exit code 4 if DepCred Score < threshold")
    p_chk.add_argument("--fail-on-redline", action="store_true", help="Exit code 3 if any red signal is triggered")

    p_srch = sub.add_parser("search", help="Search 8,750+ packages by PEP 503 name, owner/repo, or import module")
    p_srch.add_argument("query")
    p_srch.add_argument("--json", action="store_true")

    p_cmp = sub.add_parser("compare", help="Compare package against zero-redline peers in the same functional group")
    p_cmp.add_argument("package")
    p_cmp.add_argument("--json", action="store_true")

    p_org = sub.add_parser("org", help="Inspect organization stewardship summary")
    p_org.add_argument("org_slug")
    p_org.add_argument("--json", action="store_true")

    p_aud = sub.add_parser("audit", help="Audit requirements.txt or pyproject.toml (supports --offline zero-upload)")
    p_aud.add_argument("manifest", help="Path to requirements.txt / pyproject.toml or comma-separated packages")
    p_aud.add_argument("--offline", action="store_true", help="Parse locally with zero HTTP requests and emit #reqs= URL")
    p_aud.add_argument("--json", action="store_true")
    p_aud.add_argument("--fail-on-risky", action="store_true", help="Exit code 5 if any package is flagged for review")

    p_mcp = sub.add_parser("mcp", help="Run stdio JSON-RPC 2.0 MCP server bridging to https://depcred.com/mcp")
    p_mcp.add_argument("--mcp-url", default=DEFAULT_MCP_URL)

    return parser


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    if not args.subcommand:
        parser.print_help()
        return 0
    try:
        if args.subcommand == "check":
            return _cmd_check(args)
        if args.subcommand == "search":
            return _cmd_search(args)
        if args.subcommand == "compare":
            return _cmd_compare(args)
        if args.subcommand == "org":
            return _cmd_org(args)
        if args.subcommand == "audit":
            return _cmd_audit(args)
        if args.subcommand == "mcp":
            return run_stdio_mcp_bridge(mcp_url=args.mcp_url)
    except DepCredError as exc:
        sys.stderr.write(f"depcred error: {exc}\n")
        return 2
    return 0
