/**
 * DepCred Browser Companion — Manifest V3 Background Transport (`background.js`)
 *
 * Executes read-only, cookie-less (`credentials: "omit"`) GET lookups against
 * `https://depcred.com/api/companion/v1/*` on behalf of the isolated content script,
 * ensuring GitHub & PyPI page Content-Security-Policy (`connect-src`) never blocks lookups.
 */
(function initDepCredBackground() {
  "use strict";

  var ALLOWED_PREFIX = "https://depcred.com/api/companion/v1/";
  var runtimeApi =
    typeof browser !== "undefined" && browser.runtime
      ? browser.runtime
      : typeof chrome !== "undefined" && chrome.runtime
        ? chrome.runtime
        : null;

  if (!runtimeApi || !runtimeApi.onMessage) {
    return;
  }

  runtimeApi.onMessage.addListener(function handleCompanionMessage(message, _sender, sendResponse) {
    if (!message || message.type !== "DEPCRED_COMPANION_LOOKUP") {
      return false;
    }
    var url = String(message.url || "");
    if (url.indexOf(ALLOWED_PREFIX) !== 0) {
      sendResponse({ ok: false, error: "disallowed_origin" });
      return false;
    }

    fetch(url, {
      method: "GET",
      credentials: "omit",
      headers: {
        Accept: "application/json"
      }
    })
      .then(function (resp) {
        if (!resp.ok) {
          throw new Error("http_" + resp.status);
        }
        return resp.json();
      })
      .then(function (data) {
        sendResponse({ ok: true, data: data });
      })
      .catch(function (err) {
        sendResponse({ ok: false, error: String(err && err.message ? err.message : "network_error") });
      });

    return true; // keep async message channel open for `sendResponse`
  });
})();
