/**
 * DepCred Browser Companion — Toolbar Popup & Multi-Format README Badge Studio (`popup.js`)
 *
 * 100% pure DOM creation (zero `innerHTML`), zero permissions required beyond `https://depcred.com/*`.
 */
(function initDepCredPopup() {
  "use strict";

  var API_BASE = "https://depcred.com/api/companion/v1/lookup";
  var form = document.getElementById("dc-pop-form");
  var input = document.getElementById("dc-pop-input");
  var container = document.getElementById("dc-pop-result");
  if (!form || !input || !container) return;

  function clearNode(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (typeof txt === "string") n.textContent = txt;
    return n;
  }

  function scoreClass(pkg) {
    if (pkg.depcred_score === null) return "";
    if (pkg.red_count > 0 || pkg.verdict_tier === "HIGH_DIVERGENCE_RISK") {
      return pkg.verdict_tier === "HIGH_DIVERGENCE_RISK" ? "bad" : "warn";
    }
    return pkg.depcred_score >= 80 ? "good" : pkg.depcred_score >= 60 ? "warn" : "bad";
  }

  function renderMessage(msg) {
    clearNode(container);
    container.appendChild(el("div", "dc-pop-card", msg));
  }

  function renderPackageResult(pkg) {
    clearNode(container);
    var card = el("div", "dc-pop-card");

    var row = el("div", "dc-pop-row");
    row.appendChild(el("span", "dc-pop-pkg", pkg.pkg_id));
    var scoreTxt =
      pkg.depcred_score === null ? "Sample <400" : pkg.depcred_score.toFixed(1) + " / 100";
    row.appendChild(el("span", "dc-pop-score " + scoreClass(pkg), scoreTxt));
    card.appendChild(row);

    var headline = (pkg.verdict_headline && pkg.verdict_headline.en) || pkg.verdict_tier;
    card.appendChild(el("p", "dc-pop-summary", headline));

    var metrics = el("div", "dc-pop-metrics");
    var funnel = pkg.funnel || {};
    var m1 = el("div", "dc-pop-metric");
    m1.appendChild(el("span", null, "Non-CI Modern Share"));
    m1.appendChild(
      el(
        "strong",
        null,
        pkg.depcred_score === null ? "—" : Number(funnel.organic_dev_share_pct || 0).toFixed(1) + "%"
      )
    );
    metrics.appendChild(m1);

    var m2 = el("div", "dc-pop-metric");
    m2.appendChild(el("span", null, "Star Divergence"));
    var divTxt =
      typeof pkg.star_hype_inflation_pct === "number"
        ? (pkg.star_hype_inflation_pct > 0 ? "+" : "") + pkg.star_hype_inflation_pct.toFixed(1) + "%"
        : pkg.is_mature_stable_baseline
          ? "G5 Mature Bedrock"
          : "—";
    m2.appendChild(el("strong", null, divTxt));
    metrics.appendChild(m2);
    card.appendChild(metrics);

    var badgeBox = el("div", "dc-pop-badge-box");
    var badgeHead = el("div", "dc-pop-badge-head");
    badgeHead.appendChild(el("strong", null, "README Live SVG Badge"));
    var reportLink = el("a", "dc-pop-sandbox", "Full Audit ↗");
    reportLink.href = (pkg.urls && pkg.urls.report_url) || ("https://depcred.com/pkg/" + pkg.pkg_id + "?src=companion");
    reportLink.target = "_blank";
    reportLink.rel = "noopener noreferrer";
    badgeHead.appendChild(reportLink);
    badgeBox.appendChild(badgeHead);

    var badges = pkg.badges || {};
    var snippets = {
      md: badges.markdown || "[![DepCred](https://depcred.com/badge/" + pkg.pkg_id + ".svg)](https://depcred.com/pkg/" + pkg.pkg_id + "?src=badge)",
      rst: badges.rst || ".. image:: https://depcred.com/badge/" + pkg.pkg_id + ".svg\n   :target: https://depcred.com/pkg/" + pkg.pkg_id + "?src=badge\n   :alt: DepCred: " + pkg.pkg_id,
      html: badges.html || '<a href="https://depcred.com/pkg/' + pkg.pkg_id + '?src=badge"><img src="https://depcred.com/badge/' + pkg.pkg_id + '.svg" alt="DepCred: ' + pkg.pkg_id + '" height="20" /></a>'
    };
    var activeFmt = "md";
    var codePre = el("code", "dc-pop-code", snippets.md);
    badgeBox.appendChild(codePre);

    var btnRow = el("div", "dc-pop-btns");
    var fmtWrap = el("div", "dc-pop-fmt");
    var fmtBtns = {};
    ["md", "rst", "html"].forEach(function (fmt) {
      var b = el("button", fmt === activeFmt ? "dc-pop-btn active" : "dc-pop-btn", fmt.toUpperCase());
      b.type = "button";
      b.addEventListener("click", function () {
        activeFmt = fmt;
        codePre.textContent = snippets[fmt];
        Object.keys(fmtBtns).forEach(function (k) {
          fmtBtns[k].className = k === activeFmt ? "dc-pop-btn active" : "dc-pop-btn";
        });
      });
      fmtBtns[fmt] = b;
      fmtWrap.appendChild(b);
    });
    btnRow.appendChild(fmtWrap);

    var copyBtn = el("button", "dc-pop-btn", "Copy Badge");
    copyBtn.type = "button";
    copyBtn.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(snippets[activeFmt]).then(function () {
          copyBtn.textContent = "Copied ✓";
          setTimeout(function () {
            copyBtn.textContent = "Copy Badge";
          }, 1400);
        });
      }
    });
    btnRow.appendChild(copyBtn);
    badgeBox.appendChild(btnRow);

    card.appendChild(badgeBox);
    container.appendChild(card);
  }

  function runQuery(rawQuery) {
    var q = String(rawQuery || "").trim();
    if (!q) return;
    renderMessage("Querying DepCred 8,750+ package registry...");
    fetch(API_BASE + "?q=" + encodeURIComponent(q) + "&src=companion", {
      method: "GET",
      credentials: "omit",
      headers: { Accept: "application/json" }
    })
      .then(function (resp) {
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        return resp.json();
      })
      .then(function (doc) {
        if (!doc || !doc.tracked || !doc.pkg) {
          renderMessage('No tracked Python package matched "' + q + '".');
          return;
        }
        renderPackageResult(doc.pkg);
      })
      .catch(function () {
        renderMessage("Unable to reach https://depcred.com right now.");
      });
  }

  form.addEventListener("submit", function (evt) {
    evt.preventDefault();
    runQuery(input.value);
  });

  runQuery(input.value || "pydantic");
})();
