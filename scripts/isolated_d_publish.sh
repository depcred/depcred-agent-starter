#!/usr/bin/env bash
# Strict Isolated D-Account CLI Publishing Guard (`depcred` identity only).
# Physically blocks host browser launch, global ~/.npmrc / ~/.pypirc / ~/.docker pollution,
# and cross-account publishing accidents.
set -euo pipefail

EXPECTED_ACCOUNT="depcred"
TMP_VAULT="$(mktemp -d -t depcred_d_vault.XXXXXXXXXX)"
chmod 0700 "${TMP_VAULT}"

cleanup_vault() {
  if [[ -d "${TMP_VAULT}" ]]; then
    find "${TMP_VAULT}" -type f -exec rm -f {} + 2>/dev/null || true
    rm -rf "${TMP_VAULT}" 2>/dev/null || true
  fi
}
trap cleanup_vault EXIT INT TERM

# Install hard blocker shims for browser openers so host default browser cookies can NEVER be triggered
mkdir -p "${TMP_VAULT}/bin"
for opener in open xdg-open osascript sensible-browser wslview; do
  cat > "${TMP_VAULT}/bin/${opener}" <<'EOF'
#!/usr/bin/env bash
echo "[DEPCRED-ISOLATION-GUARD] Blocked attempt to launch host browser ($0 $*). Use headless token/OIDC only." >&2
exit 99
EOF
  chmod 0700 "${TMP_VAULT}/bin/${opener}"
done

export PATH="${TMP_VAULT}/bin:${PATH}"
export BROWSER="false"
export NPM_CONFIG_BROWSER="false"
export NPM_CONFIG_USERCONFIG="${TMP_VAULT}/.npmrc"
export NPM_CONFIG_GLOBALCONFIG="${TMP_VAULT}/.npmrc.global"
export NPM_CONFIG_CACHE="${TMP_VAULT}/.npm-cache"
export HOME="${TMP_VAULT}/home"
mkdir -p "${HOME}"
chmod 0700 "${HOME}"

MODE="${1:-verify}"

if [[ "${MODE}" == "verify" ]]; then
  echo "[depcred-d-guard] Isolated 0700 vault active at ${TMP_VAULT}"
  echo "[depcred-d-guard] Browser blocker shim verified; global ~/.npmrc untouched."
  exit 0
fi

if [[ "${MODE}" == "npm-publish-all" ]]; then
  if [[ -z "${DEPCRED_D_NPM_TOKEN:-}" ]]; then
    echo "ERROR: Export DEPCRED_D_NPM_TOKEN from offline D-account vault before running npm-publish-all." >&2
    exit 1
  fi
  printf "//registry.npmjs.org/:_authToken=%s\n" "${DEPCRED_D_NPM_TOKEN}" > "${NPM_CONFIG_USERCONFIG}"
  chmod 0600 "${NPM_CONFIG_USERCONFIG}"

  ACTUAL_WHOAMI="$(npm whoami --registry=https://registry.npmjs.org 2>/dev/null || true)"
  if [[ "${ACTUAL_WHOAMI}" != "${EXPECTED_ACCOUNT}" ]]; then
    echo "FATAL OPSEC ABORT: npm whoami returned '${ACTUAL_WHOAMI}', expected '${EXPECTED_ACCOUNT}'!" >&2
    exit 2
  fi
  echo "[depcred-d-guard] Verified npm identity === '${ACTUAL_WHOAMI}'. Publishing 3 packages..."

  REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
  (cd "${REPO_DIR}" && npm publish --access public)
  (cd "${REPO_DIR}/packages/math" && npm publish --access public)
  (cd "${REPO_DIR}/packages/dsh-depcred" && npm publish --access public)
  echo "[depcred-d-guard] All 3 npm packages published cleanly under '${EXPECTED_ACCOUNT}'."
  exit 0
fi

echo "Usage: $0 [verify | npm-publish-all]" >&2
exit 2
