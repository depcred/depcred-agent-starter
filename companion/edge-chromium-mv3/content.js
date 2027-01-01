/**
 * DepCred Browser Companion — Manifest V3 Content Script Entry (`content.js`)
 *
 * Bridges `DepCredCompanionCore` to the MV3 background transport (`background.js`)
 * with automatic direct-CORS `fetch()` fallback.
 */
(function bootDepCredContentScript() {
  "use strict";

  var core = typeof DepCredCompanionCore !== "undefined" ? DepCredCompanionCore : null;
  if (!core || typeof core.startCompanionController !== "function") {
    return;
  }

  function fetchViaExtensionRuntime(url) {
    return new Promise(function (resolve, reject) {
      if (typeof browser !== "undefined" && browser.runtime && browser.runtime.sendMessage) {
        browser.runtime
          .sendMessage({ type: "DEPCRED_COMPANION_LOOKUP", url: url })
          .then(function (res) {
            if (res && res.ok && res.data) {
              resolve(res.data);
            } else {
              reject(new Error((res && res.error) || "lookup_failed"));
            }
          })
          .catch(reject);
        return;
      }

      if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime.sendMessage({ type: "DEPCRED_COMPANION_LOOKUP", url: url }, function (res) {
          var lastErr = chrome.runtime.lastError;
          if (lastErr) {
            reject(new Error(lastErr.message || "runtime_error"));
            return;
          }
          if (res && res.ok && res.data) {
            resolve(res.data);
          } else {
            reject(new Error((res && res.error) || "lookup_failed"));
          }
        });
        return;
      }

      fetch(url, { method: "GET", credentials: "omit", headers: { Accept: "application/json" } })
        .then(function (r) {
          if (!r.ok) throw new Error("http_" + r.status);
          return r.json();
        })
        .then(resolve, reject);
    });
  }

  core.startCompanionController(fetchViaExtensionRuntime);
})();
