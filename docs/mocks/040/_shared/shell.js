/* ============================================================================
   shell.js — feature 040 v2 canvas script.
   Authoring source: inlined verbatim into the canvas page (never linked at
   runtime). The header markup is static in the page source (R3 superseded —
   one page, no renderer), so this script is: the compact-notation formatter,
   the scrollspy chip highlight (contract §4), dialog wiring (R15), and the
   deterministic micro-sim (contract §5). No Math.random anywhere — the
   scripted sequence keeps the Playwright walk stable (Constitution IV).
   File name kept for the build `//@SHARED_JS@` marker (R12/R13).
   ============================================================================ */
(function () {
  "use strict";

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

  /* ---- shared helpers (contract §5) --------------------------------------- */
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

  /* ---- scrollspy (contract §4): passive chip highlight for the section in
     view — a scroll-position indicator, NOT a mode switch (no role=tab,
     no aria-selected, no aria-current="page"; SC-009). Jump mechanics stay
     CSS-only (R14); this only toggles .is-active on the anchor chips. */
  function initScrollspy() {
    var header = document.querySelector(".canvas-header");
    var sections = Array.prototype.slice.call(document.querySelectorAll("[data-section]"));
    var chips = {};
    Array.prototype.forEach.call(document.querySelectorAll("[data-chip]"), function (chip) {
      chips[chip.getAttribute("data-chip")] = chip;
    });
    if (!sections.length || !Object.keys(chips).length) return;

    /* Probe line = header bottom + the scroll-margin breathing room, i.e.
       exactly where an anchor jump lands the section eyebrow. */
    function probeY() {
      return header ? header.getBoundingClientRect().bottom + 10 : 111;
    }

    function update() {
      var py = probeY();
      var active = null;
      var firstBelow = null;
      /* Deepest section that has started (top at or above the probe) wins.
         Spanning-with-break would let the previous section claim an exact
         anchor landing, where the boundary sits subpixels below the probe. */
      for (var i = 0; i < sections.length; i++) {
        var r = sections[i].getBoundingClientRect();
        if (r.top <= py + 2) { active = sections[i]; }
        else if (!firstBelow) { firstBelow = sections[i]; }
      }
      if (!active) active = firstBelow; /* page at rest above the first probe hit */
      var id = active ? active.getAttribute("data-section") : null;
      Object.keys(chips).forEach(function (key) {
        chips[key].classList.toggle("is-active", key === id);
      });
    }

    /* IntersectionObserver with a rootMargin accounting for --header-h (101px)
       fires on boundary crossings under the header; the passive scroll listener
       re-evaluates the probe line between crossings (tall sections can move the
       section-in-view without an intersection change). */
    var observer = new IntersectionObserver(update, {
      rootMargin: "-101px 0px 0px 0px",
      threshold: 0
    });
    sections.forEach(function (s) { observer.observe(s); });
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  /* ---- dialog wiring (contract §5, R15): native <dialog> overlays.
     Backdrop, Esc-to-close, and focus containment come from the platform. */
  function initDialogs() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-dialog-open]"), function (btn) {
      btn.addEventListener("click", function () {
        var name = btn.getAttribute("data-dialog-open");
        var dlg = document.getElementById("dlg-" + name);
        if (dlg && typeof dlg.showModal === "function") dlg.showModal();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-dialog-close]"), function (btn) {
      btn.addEventListener("click", function () {
        var dlg = btn.closest("dialog");
        if (dlg) dlg.close();
      });
    });
    /* Native backdrop click: the click lands on the dialog element itself. */
    Array.prototype.forEach.call(document.querySelectorAll("dialog"), function (dlg) {
      dlg.addEventListener("click", function (e) {
        if (e.target === dlg) dlg.close();
      });
    });
  }

  /* ---- deterministic micro-sim (contract §5): decorative state flips only,
     no economy math, scripted sequence, no Math.random. Port of v1. */
  function initMicroSim() {
    /* MINE: strike + ore pop + ring step-down + vein decrement + pack bump */
    var mineBtn = document.querySelector('[data-action="mine"]');
    if (mineBtn) {
      var pops = document.querySelector("[data-pops]");
      var ring = document.querySelector(".ring-fill");
      var pack = document.querySelector('[data-shell="backpack"]');
      var channel = document.querySelector('[data-vein-channel="chalcopyrite"]');
      var offset = 13;
      var held = 72;
      var total = 78;
      var capacity = 95;
      mineBtn.addEventListener("click", function () {
        mineBtn.classList.remove("strike");
        void mineBtn.offsetWidth;
        mineBtn.classList.add("strike");
        spawnPop(pops);
        if (ring) {
          offset = Math.min(100, offset + 2);
          ring.setAttribute("stroke-dashoffset", String(offset));
        }
        if (channel && held > 0) {
          held -= 1;
          channel.textContent = held + " / " + total;
        }
        if (pack) {
          capacity = Math.min(100, capacity + 1);
          pack.textContent = capacity + " / 100";
          pack.classList.toggle("is-full", capacity >= 100);
        }
      });
    }

    /* Sell: row qty decrement + credits glow pulse */
    var credits = document.querySelector('[data-shell="credits"]');
    function decrementHeld(row) {
      if (!row) return;
      var sub = row.querySelector(".row-sub");
      if (!sub) return;
      var m = sub.textContent.match(/(\d+) held/);
      if (!m) return;
      var qty = parseInt(m[1], 10);
      if (qty > 0) sub.textContent = " · " + (qty - 1) + " held";
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-action="sell"]'), function (btn) {
      btn.addEventListener("click", function () {
        decrementHeld(btn.closest(".row"));
        pulse(credits);
      });
    });
    var sellAll = document.querySelector('[data-action="sell-all"]');
    if (sellAll) {
      sellAll.addEventListener("click", function () {
        var haul = document.getElementById("haul");
        Array.prototype.forEach.call(haul ? haul.querySelectorAll(".row") : [], decrementHeld);
        pulse(credits);
      });
    }

    /* Craft / repair / upgrade / buy / smelt / research: disabled-state flips
       or row marks done — no economy math. */
    var LABELS = {
      repair: "Repaired", craft: "Crafted", upgrade: "Upgraded",
      buy: "Owned", smelt: "Queued", research: "Researched"
    };
    Array.prototype.forEach.call(document.querySelectorAll("[data-action]"), function (btn) {
      var action = btn.getAttribute("data-action");
      if (!Object.prototype.hasOwnProperty.call(LABELS, action)) return;
      btn.addEventListener("click", function () {
        if (btn.disabled) return;
        btn.disabled = true;
        btn.classList.add("is-disabled");
        btn.textContent = LABELS[action];
        if (action === "repair") {
          var bar = document.querySelector(".hero-card .bar-fill");
          if (bar) bar.style.width = "100%";
          var dur = document.querySelector(".hero-card .row-value");
          if (dur) dur.textContent = "400 / 400";
        }
        if (action === "research") {
          var node = btn.closest(".node");
          if (node) {
            var tag = node.querySelector(".tag");
            if (tag) {
              tag.textContent = "Researched";
              tag.classList.remove("ok");
              tag.classList.add("done");
            }
          }
        }
      });
    });

    /* Cloud Sync toggle: decorative aria-pressed flip (contract §5 spirit). */
    var toggle = document.querySelector('[data-action="toggle"]');
    if (toggle) {
      toggle.addEventListener("click", function () {
        var on = toggle.getAttribute("aria-pressed") === "true";
        toggle.setAttribute("aria-pressed", String(!on));
        var sw = toggle.querySelector(".switch");
        if (sw) sw.classList.toggle("is-on", !on);
      });
    }
  }

  window.MS = { format: formatCompact, pulse: pulse, spawnPop: spawnPop };

  function boot() {
    initScrollspy();
    initDialogs();
    initMicroSim();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();