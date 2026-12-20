/* router.js — hash router, hub-map placement, tap-opened popovers, overlay plumbing.
   Vanilla JS, zero dependencies, deterministic: no Math.random(), no
   Date.now()-derived display values (contract C2/C6; frozen-snapshot mocks).
   Route list is fixed by contract C2 (v2): #map (default) + the 7 pushed
   panel routes + #settings (sheet over the current view) + #dialogs
   (review stack) + #admin. The NODES table drives node placement AND the
   SVG edge geometry (research R8). Wiring convention: blocks carry data
   attributes; this file binds clicks by delegation — no inline handlers. */
(function () {
  'use strict';

  var SURFACES = ['mine', 'inventory', 'equipment', 'shop', 'market', 'furnace', 'research'];

  var popoverEl = document.getElementById('popover');
  var settingsLayer = document.getElementById('settings-layer');
  var dialogLayer = document.getElementById('dialog-layer');
  var gearBtn = document.getElementById('gear');

  // The view behind the settings sheet; deep-linking #settings defaults to map.
  var lastView = 'map';
  var popoverOwner = null;

  function closest(el, sel) {
    return el && el.closest ? el.closest(sel) : null;
  }

  function parseHash() {
    var h = (location.hash || '').replace(/^#/, '');
    if (h === 'map' || SURFACES.indexOf(h) !== -1 || h === 'settings' || h === 'dialogs' || h === 'admin') {
      return h;
    }
    return 'map'; // empty or unknown → #map (C2)
  }

  function sections() {
    return Array.prototype.slice.call(document.querySelectorAll('section[data-route]'));
  }

  function apply(route) {
    // The visible view: settings shows the sheet over the current view (map or panel).
    var visible = route === 'settings' ? lastView : route;
    sections().forEach(function (sec) {
      sec.hidden = sec.getAttribute('data-route') !== visible;
    });

    if (settingsLayer) settingsLayer.hidden = route !== 'settings';
    if (gearBtn) gearBtn.setAttribute('aria-expanded', route === 'settings' ? 'true' : 'false');
    closeDialog();
    closePopover();

    if (route === 'map' || SURFACES.indexOf(route) !== -1) lastView = route;

    window.scrollTo(0, 0);
  }

  // ── hub map: one NODES table drives placement AND edge geometry (R8) ──
  var NODES = [
    { id: 'mine', x: 50, y: 12 },
    { id: 'inventory', x: 24, y: 35 },
    { id: 'equipment', x: 76, y: 35 },
    { id: 'shop', x: 24, y: 58 },
    { id: 'market', x: 76, y: 58 },
    { id: 'furnace', x: 24, y: 81 },
    { id: 'research', x: 76, y: 81 }
  ];
  var MAP_W = 390; // design-space width of the map container (record §6.2)
  var MAP_H = 640;

  function buildMap() {
    NODES.forEach(function (n) {
      var el = document.querySelector('.node[data-node="' + n.id + '"]');
      if (el) {
        el.style.left = n.x + '%';
        el.style.top = n.y + '%';
      }
    });
    var svg = document.querySelector('.map-edges');
    if (!svg) return;
    var mine = NODES[0];
    var spineX = (mine.x / 100) * MAP_W;
    // pair nodes by row y; the spine descends from the hero to the last row
    var rows = {};
    NODES.slice(1).forEach(function (n) {
      (rows[n.y] = rows[n.y] || []).push(n.x);
    });
    var ys = Object.keys(rows).map(Number).sort(function (a, b) { return a - b; });
    var lastY = (ys[ys.length - 1] / 100) * MAP_H;
    var d = 'M' + spineX + ' ' + ((mine.y / 100) * MAP_H) + ' V' + lastY;
    ys.forEach(function (y) {
      var jy = (y / 100) * MAP_H;
      var lead = jy - 8; // rounded-corner lead-in on the spine
      rows[y].sort(function (a, b) { return a - b; }).forEach(function (x) {
        var ex = (x / 100) * MAP_W;
        var dir = ex < spineX ? -1 : 1;
        d += ' M' + spineX + ' ' + lead + ' Q' + spineX + ' ' + jy + ' ' + (spineX + dir * 8) + ' ' + jy + ' H' + ex;
      });
    });
    svg.querySelector('.edge-underlay path').setAttribute('d', d);
    svg.querySelector('.edge-line path').setAttribute('d', d);
    var grad = svg.querySelector('#spine-grad');
    if (grad) {
      grad.setAttribute('y1', String((mine.y / 100) * MAP_H));
      grad.setAttribute('y2', String(lastY));
    }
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
  var mineHintEl = document.querySelector('.node[data-node="mine"] .node-hint');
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
    // depleted state also readable on the map node hint (§A.5 / T008)
    if (mineHintEl) mineHintEl.textContent = total > 0 ? total + '/' + VEIN_CAP : 'depleted';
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
      // gear toggles (App.tsx gear-btn--open): open settings over the current
      // view, or back out to it
      location.hash = location.hash === '#settings' ? '#' + lastView : '#settings';
      return;
    }

    var node = closest(t, '.node');
    if (node) {
      location.hash = '#' + node.getAttribute('data-node');
      return;
    }

    if (closest(t, '.panel-back')) {
      location.hash = '#map';
      return;
    }

    if (settingsLayer && t === settingsLayer) {
      location.hash = '#' + lastView; // backdrop tap closes the sheet
      return;
    }
    if (dialogLayer && t === dialogLayer) {
      closeDialog(); // backdrop tap closes the dialog
      return;
    }

    var closeBtn = closest(t, '[data-close-settings]');
    if (closeBtn) {
      location.hash = '#' + lastView;
      return;
    }

    var entry = closest(t, '[data-open-dialog]');
    if (entry) {
      openDialog(entry.getAttribute('data-open-dialog'));
      return;
    }

    var nav = closest(t, '[data-nav]');
    if (nav) {
      var target = nav.getAttribute('data-nav');
      // "back" → the view beneath (admin: App.tsx adminReturnTo)
      location.hash = '#' + (target === 'back' ? lastView : target);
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

  buildMap();
  apply(parseHash());
})();