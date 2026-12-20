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

    // Tab sync: the active tab is always the last surface (continuity under
    // settings/dialogs/admin).
    Array.prototype.slice.call(document.querySelectorAll('.tab')).forEach(function (tab) {
      var active = tab.getAttribute('data-route') === lastSurface;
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

  // ── one delegated click handler (record §9 wiring) ────────────────────
  document.addEventListener('click', function (e) {
    var t = e.target;

    var trigger = closest(t, '.row--detail');
    if (trigger) {
      openPopover(trigger);
      return;
    }
    if (popoverEl && !popoverEl.hidden && !popoverEl.contains(t)) closePopover();

    if (closest(t, '#gear')) {
      location.hash = '#settings';
      return;
    }

    var tab = closest(t, '.tab');
    if (tab) {
      location.hash = '#' + tab.getAttribute('data-route');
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