/* ============================================================================
   shell.js — feature 040 mock shell renderer.
   Authoring source: inlined verbatim into every page (never linked at runtime).
   Renders the persistent shell into #shell per contract §3: brand slot, status
   strip (credits / RP / backpack / gear), five-tab bar in loop order (FR-005).
   Inner-tab hash logic per contract §4. Compact-notation formatter mirrors
   src/lib/format.ts. Decorative interaction helpers per contract §5 — no
   Math.random anywhere (Constitution IV discipline keeps the walk stable).
   ============================================================================ */
(function () {
  "use strict";

  /* Recommended logo mark (Horizon). build.mjs injects _shared/logo.svg here. */
  var LOGO_SVG = `__LOGO_SVG__`;

  /* ---- compact notation (matches src/lib/format.ts behavior) ------------- */
  var SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No"];

  function trimZeros(s) {
    return s.indexOf(".") !== -1 ? s.replace(/\.?0+$/, "") : s;
  }

  function formatCompact(value, decimals) {
    var dec = decimals === undefined ? 2 : decimals;
    var n = Number(value);
    if (!isFinite(n) || n === 0) return "0";
    var negative = n < 0;
    var abs = Math.abs(n);
    var out;
    if (abs < 1000) {
      out = Number.isInteger(abs) ? String(abs) : trimZeros(abs.toFixed(dec));
    } else {
      var exp = Math.floor(Math.log10(abs));
      var tier = Math.floor(exp / 3);
      if (tier < SUFFIXES.length) {
        out = trimZeros((abs / Math.pow(10, tier * 3)).toFixed(dec)) + SUFFIXES[tier];
      } else {
        out = trimZeros(abs.toExponential(dec).split("e")[0]) + "e" + exp;
      }
    }
    return (negative ? "-" : "") + out;
  }

  /* ---- tab glyphs (hand-built inline SVG, R10; tinted per system) -------- */
  function svg(inner) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + "</svg>";
  }
  var ICONS = {
    mine: svg('<path d="M6 10l6 6 6-6"/><path d="M4 20h16"/>'),
    haul: svg('<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M4 13h16"/>'),
    tools: svg('<circle cx="12" cy="12" r="3.5"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>'),
    furnace: svg('<path d="M12 4c2 3 5 5 5 9a5 5 0 0 1-10 0c0-4 3-6 5-9z"/>'),
    research: svg('<path d="M9.5 3h5"/><path d="M10 3v5.5L5.5 17a2.5 2.5 0 0 0 2.2 3.7h8.6a2.5 2.5 0 0 0 2.2-3.7L14 8.5V3"/>')
  };
  var GEAR_SVG = svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>');

  /* ---- tabs in gameplay-loop order (FR-005): dig > sell > upgrade > smelt > research */
  var TABS = [
    { id: "mine", label: "Mine", href: "index.html" },
    { id: "haul", label: "Haul", href: "haul.html" },
    { id: "tools", label: "Tools", href: "tools.html" },
    { id: "furnace", label: "Furnace", href: "furnace.html" },
    { id: "research", label: "Research", href: "research.html" }
  ];

  /* ---- snapshot wallet (data-model §1) — identical on every page --------- */
  var WALLET = { credits: 420, rp: 50, backpack: 95, backpackMax: 100 };

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function renderShell() {
    var mount = document.getElementById("shell");
    if (!mount) return;
    var page = document.body.getAttribute("data-page") || "";

    var credits = formatCompact(WALLET.credits, 0);
    var rp = formatCompact(WALLET.rp, 0);
    var packFull = WALLET.backpack >= WALLET.backpackMax;
    var backpack = WALLET.backpack + " / " + WALLET.backpackMax;

    var tabsHtml = TABS.map(function (t) {
      var active = t.id === page ? " is-active" : "";
      var current = t.id === page ? ' aria-current="page"' : "";
      return '<a class="tab' + active + '" data-tab="' + t.id + '" href="' + t.href + '"' + current + ">" +
        ICONS[t.id] + "<span>" + esc(t.label) + "</span></a>";
    }).join("");

    mount.innerHTML =
      '<header class="statusbar">' +
        '<a class="brand" href="index.html" data-shell="brand" aria-label="Infinity Miner home">' +
          '<span class="brand-logo">' + LOGO_SVG + "</span>" +
          '<span class="brand-word">Infinity Miner</span>' +
        "</a>" +
        '<div class="status-counters">' +
          '<span class="counter glow-cyan" data-shell="credits" aria-label="Credits">' + credits + "</span>" +
          '<span class="counter glow-violet" data-shell="rp" aria-label="Research points">' + rp + "</span>" +
          '<span class="counter' + (packFull ? " is-full" : "") + '" data-shell="backpack" aria-label="Backpack headroom">' + backpack + "</span>" +
        "</div>" +
        '<a class="gear" href="settings.html" data-shell="settings-gear" aria-label="Settings">' + GEAR_SVG + "</a>" +
      "</header>" +
      '<nav class="tabbar" data-nav aria-label="Primary">' + tabsHtml + "</nav>";
  }

  /* ---- inner-tab hash logic (contract §4) -------------------------------- */
  function initInnerTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-inner-tab]"));
    var panels = Array.prototype.slice.call(document.querySelectorAll("[data-panel]"));
    if (!panels.length) return;

    function panelIdFromHash() {
      var hash = (location.hash || "").replace(/^#/, "");
      for (var i = 0; i < panels.length; i++) {
        if (panels[i].getAttribute("data-panel") === hash) return hash;
      }
      return null; // unknown/absent hash falls back to the first tab
    }

    function activate() {
      var id = panelIdFromHash();
      if (!id) id = panels[0].getAttribute("data-panel"); // first tab default
      panels.forEach(function (p) {
        p.classList.toggle("is-active", p.getAttribute("data-panel") === id);
      });
      tabs.forEach(function (t) {
        t.classList.toggle("is-active", t.getAttribute("data-inner-tab") === id);
      });
    }

    window.addEventListener("hashchange", activate);
    activate();
  }

  /* ---- shared decorative helpers (contract §5) --------------------------- */
  function pulse(el) {
    if (!el) return;
    el.classList.remove("pulse");
    /* restart the animation deterministically */
    void el.offsetWidth;
    el.classList.add("pulse");
  }

  /* Floating compact-notation ore pops above a [data-pops] host. Fixed
     deterministic sequence — no Math.random (Constitution IV). */
  var POP_SEQUENCE = ["+3", "+4", "+2", "+5", "+3"];
  var popIndex = 0;
  function spawnPop(host) {
    if (!host) return;
    var text = POP_SEQUENCE[popIndex % POP_SEQUENCE.length];
    popIndex += 1;
    var pop = document.createElement("span");
    pop.className = "pop";
    pop.textContent = text;
    pop.style.left = (38 + (popIndex % 3) * 12) + "%";
    pop.style.top = "46%";
    host.appendChild(pop);
    window.setTimeout(function () {
      if (pop.parentNode) pop.parentNode.removeChild(pop);
    }, 950);
  }

  window.MS = {
    format: formatCompact,
    pulse: pulse,
    spawnPop: spawnPop,
    wallet: WALLET
  };

  function boot() {
    renderShell();
    initInnerTabs();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();