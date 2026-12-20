/* router.js — hash router, tap-opened popovers, overlay plumbing.
   Vanilla JS, zero dependencies, deterministic: no Math.random(), no
   Date.now()-derived display values (contract C2/C6; frozen-snapshot mocks).
   Route list is fixed by contract C2: the 7 surface sections + #settings
   (sheet over the last surface) + #dialogs (review stack) + #admin.
   Wiring convention: blocks carry data attributes; this file binds clicks
   by delegation — no inline handlers anywhere. */
(function () {
  'use strict';

  var SURFACES = ['mine', 'inventory', 'equipment', 'shop', 'market', 'furnace', 'research'];

  var popoverEl = document.getElementById('popover');
  var settingsLayer = document.getElementById('settings-layer');
  var dialogLayer = document.getElementById('dialog-layer');
  var gearBtn = document.getElementById('gear');

  // The surface behind the settings sheet; deep-linking #settings defaults to mine.
  var lastSurface = 'mine';
  var popoverOwner = null;

  function closest(el, sel) {
    return el && el.closest ? el.closest(sel) : null;
  }

  function parseHash() {
    var h = (location.hash || '').replace(/^#/, '');
    if (SURFACES.indexOf(h) !== -1 || h === 'settings' || h === 'dialogs' || h === 'admin') {
      return h;
    }
    return 'mine'; // empty or unknown → #mine (C2)
  }

  function sections() {
    return Array.prototype.slice.call(document.querySelectorAll('section[data-route]'));
  }

  function apply(route) {
    // The visible surface section: settings shows the sheet over the last surface.
    var visible = route === 'settings' ? lastSurface : route;
    sections().forEach(function (sec) {
      sec.hidden = sec.getAttribute('data-route') !== visible;
    });

    // Tab sync: highlight the surface that is on screen; under
    // settings/dialogs/admin keep the last gameplay surface (continuity).
    var highlight = SURFACES.indexOf(route) !== -1 ? route : lastSurface;
    Array.prototype.slice.call(document.querySelectorAll('.tab')).forEach(function (tab) {
      var active = tab.getAttribute('data-route') === highlight;
      tab.classList.toggle('tab--active', active);
      if (active) {
        tab.setAttribute('aria-current', 'page');
        var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        tab.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
      } else {
        tab.removeAttribute('aria-current');
      }
    });

    if (settingsLayer) settingsLayer.hidden = route !== 'settings';
    if (gearBtn) gearBtn.setAttribute('aria-expanded', route === 'settings' ? 'true' : 'false');
    closeDialog();
    closePopover();

    if (SURFACES.indexOf(route) !== -1) lastSurface = route;

    window.scrollTo(0, 0);
  }

  // ── popover (FR-011: tap-opened row detail, record §5) ─────────────────
  function closePopover() {
    if (!popoverEl || popoverEl.hidden) return;
    popoverEl.hidden = true;
    popoverEl.innerHTML = '';
    if (popoverOwner) {
      popoverOwner.setAttribute('aria-expanded', 'false');
      popoverOwner = null;
    }
  }

  function openPopover(trigger) {
    var tpl = trigger.querySelector('template.pop-src');
    if (!tpl || !popoverEl) return;
    if (popoverOwner === trigger) {
      closePopover(); // tap again closes
      return;
    }
    closePopover();
    popoverEl.innerHTML = '';
    popoverEl.appendChild(tpl.content.cloneNode(true));
    popoverEl.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    popoverOwner = trigger;

    // Position: below the row when there is room, else above; clamped to viewport.
    var r = trigger.getBoundingClientRect();
    var pr = popoverEl.getBoundingClientRect();
    var margin = 8;
    var below = r.bottom + pr.height + 12 <= window.innerHeight;
    var top = below ? r.bottom + 6 : r.top - pr.height - 6;
    top = Math.max(margin, Math.min(top, window.innerHeight - pr.height - margin));
    var left = Math.max(margin, Math.min(r.left, window.innerWidth - pr.width - margin));
    popoverEl.style.top = top + 'px';
    popoverEl.style.left = left + 'px';
  }

  // ── dialog overlays (settings entries; FR-014) ─────────────────────────
  function closeDialog() {
    if (dialogLayer) dialogLayer.hidden = true;
  }

  function openDialog(kind) {
    if (!dialogLayer) return;
    Array.prototype.slice.call(dialogLayer.querySelectorAll('[data-dialog-state]')).forEach(function (d) {
      d.hidden = d.getAttribute('data-dialog-state') !== kind;
    });
    dialogLayer.hidden = false;
  }

  function dialogAction(action, el) {
    if (action === 'dialog-close') {
      closeDialog();
      return;
    }
    if (action === 'reset-ok') {
      // Depicted only: the mock has no save to reset — the confirmation
      // flow (message, danger button, Cancel) is what FR-014 represents.
      closeDialog();
      return;
    }
    if (action === 'import-load') {
      // Mirrors the real gate: empty code does nothing; any code that is
      // not a valid save shows the error line (App.tsx handleImportLoad).
      var box = closest(el, '[data-dialog-state="import"]');
      if (!box) return;
      var field = box.querySelector('.field');
      var err = box.querySelector('[data-import-error]');
      if (!field || field.value.trim() === '') return;
      if (err) err.hidden = false;
    }
  }

  // ── Mine micro-sim (tasks.md Appendix A + Note B) ─────────────────────
  // Display-only FIXED deltas, no RNG: each swing consumes perSwing units
  // channel-order (Magnetite → Iron → Vanadium Magnetite), +xpPerSwing level
  // XP, consumed units land in the backpack. The wallet chip does NOT tick
  // (Note B override). ~11 taps deplete the 103-unit vein; Resurvey resets
  // the sim vein (XP / carried stay — a resurvey strikes a fresh vein).
  var RING_C = 2 * Math.PI * 101; // record §3 geometry: r=101 → C ≈ 634.60
  var VEIN_CAP = 146; // §A: 110 + 24 + 12
  var XP_NEXT = 976; // §A: next-level threshold
  var BAG_CAP = 400; // §A: backpack capacity

  var SIM = {
    channels: [
      { id: 'magnetite', name: 'Magnetite', remaining: 78, cap: 110, start: 78 },
      { id: 'iron', name: 'Iron', remaining: 19, cap: 24, start: 19 },
      { id: 'vanadium-magnetite', name: 'Vanadium Magnetite', remaining: 6, cap: 12, start: 6 }
    ],
    perSwing: 10,
    xpPerSwing: 10,
    xpInto: 69,
    carried: 213,
    // §A carried quantities + pinned market prices → haul value (+595 cr start)
    qty: { magnetite: 84, iron: 46, 'vanadium-magnetite': 24, 'brown-limonite': 28, 'banded-iron': 16, 'yellow-limonite': 9, malachite: 6 },
    prices: { magnetite: 2.14, iron: 1.87, 'vanadium-magnetite': 8.4, 'brown-limonite': 2.42, 'banded-iron': 1.63, 'yellow-limonite': 1.94, malachite: 2.71 }
  };

  var swingBtn = document.querySelector('[data-swing]');
  var ringFill = document.querySelector('[data-ring-fill]');
  var depletedPanel = document.querySelector('[data-depleted-panel]');
  var remainderEl = document.querySelector('[data-remainder]');
  var veinSumEl = document.querySelector('[data-vein-sum]');
  var xpReadoutEl = document.querySelector('[data-xp-readout]');
  var xpMeterEl = document.querySelector('[data-xp-meter]');
  var xpBarEl = document.querySelector('[data-xp-bar]');
  var xpMiniEl = document.querySelector('[data-xp-mini]');
  var carriedEl = document.querySelector('[data-carried]');
  var haulEl = document.querySelector('[data-haul-value]');
  var chanEls = {};
  SIM.channels.forEach(function (ch) {
    chanEls[ch.id] = document.querySelector('[data-chan="' + ch.id + '"]');
  });

  function veinTotal() {
    var total = 0;
    SIM.channels.forEach(function (ch) { total += ch.remaining; });
    return total;
  }

  function renderMine() {
    var total = veinTotal();
    remainderEl.textContent = String(total);
    ringFill.setAttribute('stroke-dashoffset', (RING_C * (1 - total / VEIN_CAP)).toFixed(2));
    veinSumEl.textContent = total + ' / ' + VEIN_CAP;
    SIM.channels.forEach(function (ch) {
      if (chanEls[ch.id]) chanEls[ch.id].textContent = ch.remaining + '/' + ch.cap;
    });
    xpReadoutEl.textContent = SIM.xpInto + ' / ' + XP_NEXT;
    var pct = (SIM.xpInto / XP_NEXT) * 100;
    xpBarEl.style.width = pct + '%';
    xpMeterEl.setAttribute('aria-valuenow', String(SIM.xpInto));
    if (xpMiniEl) xpMiniEl.style.width = pct + '%';
    carriedEl.textContent = SIM.carried + '/' + BAG_CAP + ' · ' + Math.round((SIM.carried / BAG_CAP) * 100) + '%';
    var haul = 0;
    Object.keys(SIM.qty).forEach(function (k) { haul += SIM.qty[k] * SIM.prices[k]; });
    haulEl.textContent = '+' + Math.round(haul) + ' cr';
  }

  function clearFloats() {
    if (!swingBtn) return;
    Array.prototype.slice.call(swingBtn.parentNode.querySelectorAll('.float')).forEach(function (el) {
      el.remove();
    });
  }

  function swingMine() {
    if (swingBtn.disabled) return;
    var parts = [];
    var left = SIM.perSwing;
    for (var i = 0; i < SIM.channels.length && left > 0; i++) {
      var ch = SIM.channels[i];
      if (ch.remaining <= 0) continue;
      var take = Math.min(ch.remaining, left);
      ch.remaining -= take;
      left -= take;
      SIM.qty[ch.id] += take;
      parts.push({ name: ch.name, qty: take });
    }
    SIM.carried += SIM.perSwing - left;
    SIM.xpInto += SIM.xpPerSwing;

    // Floats (SwingButton FloatItem vocabulary): "+qty ORENAME" uppercase;
    // multi-channel swings stagger left/top so the parts stay readable.
    clearFloats();
    var host = swingBtn.parentNode;
    var n = parts.length;
    parts.forEach(function (p, i) {
      var el = document.createElement('span');
      el.className = 'float';
      el.textContent = '+' + p.qty + ' ' + p.name.toUpperCase();
      var off = (i - (n - 1) / 2) * 44; // calc() rejects "+ -22px": split the sign
      el.style.left = off === 0 ? '50%' : 'calc(50% ' + (off > 0 ? '+ ' : '- ') + Math.abs(off) + 'px)';
      if (i > 0) el.style.top = 2 - i * 18 + 'px';
      host.appendChild(el);
    });

    renderMine();

    if (veinTotal() <= 0) {
      swingBtn.disabled = true;
      swingBtn.setAttribute('aria-label', 'Depleted');
      depletedPanel.hidden = false;
    }
  }

  function resurveyMine() {
    SIM.channels.forEach(function (ch) { ch.remaining = ch.start; });
    swingBtn.disabled = false;
    swingBtn.setAttribute('aria-label', 'Mine');
    depletedPanel.hidden = true;
    clearFloats();
    renderMine();
  }

  if (swingBtn) renderMine();

  // ── one delegated click handler (record §9 wiring) ────────────────────
  document.addEventListener('click', function (e) {
    var t = e.target;

    var trigger = closest(t, '.row--detail');
    if (trigger) {
      openPopover(trigger);
      return;
    }
    if (closest(t, '.popover-close')) {
      closePopover(); // ✕ button (record §5)
      return;
    }
    if (popoverEl && !popoverEl.hidden && !popoverEl.contains(t)) closePopover();

    if (closest(t, '#gear')) {
      // gear toggles (App.tsx gear-btn--open): open settings, or back out
      location.hash = location.hash === '#settings' ? '#' + lastSurface : '#settings';
      return;
    }

    var tab = closest(t, '.tab');
    if (tab) {
      location.hash = '#' + tab.getAttribute('data-route');
      return;
    }

    var subtab = closest(t, '[data-subtab]');
    if (subtab) {
      // Market Ores/Bars: internal show/hide state — never a hash route (C2).
      var subBtns = document.querySelectorAll('[data-subtab]');
      for (var si = 0; si < subBtns.length; si++) {
        var subOn = subBtns[si] === subtab;
        subBtns[si].setAttribute('aria-pressed', subOn ? 'true' : 'false');
        subBtns[si].classList.toggle('seg-btn--active', subOn);
      }
      var subPanels = document.querySelectorAll('[data-subpanel]');
      for (var pi = 0; pi < subPanels.length; pi++) {
        subPanels[pi].hidden = subPanels[pi].getAttribute('data-subpanel') !== subtab.getAttribute('data-subtab');
      }
      return;
    }

    if (settingsLayer && t === settingsLayer) {
      location.hash = '#' + lastSurface; // backdrop tap closes the sheet
      return;
    }
    if (dialogLayer && t === dialogLayer) {
      closeDialog(); // backdrop tap closes the dialog
      return;
    }

    var closeBtn = closest(t, '[data-close-settings]');
    if (closeBtn) {
      location.hash = '#' + lastSurface;
      return;
    }

    var entry = closest(t, '[data-open-dialog]');
    if (entry) {
      openDialog(entry.getAttribute('data-open-dialog'));
      return;
    }

    var nav = closest(t, '[data-nav]');
    if (nav) {
      location.hash = '#' + nav.getAttribute('data-nav');
      return;
    }

    if (closest(t, '[data-swing]')) {
      swingMine(); // Mine micro-sim (C5): remainder + ring + XP + backpack
      return;
    }
    if (closest(t, '[data-resurvey]')) {
      resurveyMine();
      return;
    }

    var act = closest(t, '[data-dialog-action]');
    if (act) {
      dialogAction(act.getAttribute('data-dialog-action'), act);
    }
  });

  window.addEventListener('scroll', closePopover, { passive: true });

  window.addEventListener('hashchange', function () {
    apply(parseHash());
  });

  apply(parseHash());
})();