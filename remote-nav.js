/* ============================================================
   remote-nav.js — التنقل بالريموت / لوحة المفاتيح
   أسهم الريموت تنقل التركيز، و Enter يفتح، و Escape يخرج.
   لا تغيّر شكل الصفحة: بس مؤشر تركيز واضح على العنصر المحدد.
   ============================================================ */
(function () {
  'use strict';

  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([type="hidden"]):not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"]),[role="button"]';
  var ENHANCE = '[data-open-lesson],[data-toggle-unit],[data-lesson],[data-go-view],[data-action]';

  // مؤشر تركيز واضح على التليفزيون + هامش سكرول عشان العنصر مايتخبّاش تحت الشريط العلوي
  var style = document.createElement('style');
  style.textContent =
    ':where(a,button,input,select,textarea,[tabindex]):focus-visible{outline:4px solid #C3A05C !important;outline-offset:3px !important;border-radius:8px}' +
    '[tabindex]{scroll-margin:96px}';
  document.head.appendChild(style);

  function isVisible(el) {
    if (!el || el.disabled) return false;
    if (el.getAttribute && el.getAttribute('aria-hidden') === 'true') return false;
    var r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    var cs = window.getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0') return false;
    return true;
  }

  function items() {
    var out = [];
    Array.prototype.forEach.call(document.querySelectorAll(FOCUSABLE), function (el) {
      if (isVisible(el)) out.push(el);
    });
    return out;
  }

  function centre(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function nextInDirection(cur, dir) {
    var c = centre(cur), best = null, bestScore = Infinity;
    items().forEach(function (el) {
      if (el === cur) return;
      var p = centre(el), dx = p.x - c.x, dy = p.y - c.y, prim, sec, ok;
      if (dir === 'down') { ok = dy > 6; prim = dy; sec = Math.abs(dx); }
      else if (dir === 'up') { ok = dy < -6; prim = -dy; sec = Math.abs(dx); }
      else if (dir === 'left') { ok = dx < -6; prim = -dx; sec = Math.abs(dy); }
      else { ok = dx > 6; prim = dx; sec = Math.abs(dy); }
      if (!ok) return;
      var score = prim + sec * 2.4;
      if (score < bestScore) { bestScore = score; best = el; }
    });
    return best;
  }

  // العناصر اللي بتتفتح بالضغط بس (div) تبقى قابلة للتركيز
  function enhance() {
    Array.prototype.forEach.call(document.querySelectorAll(ENHANCE), function (el) {
      if (/^(button|a|input|select|textarea)$/i.test(el.tagName)) return;
      if (!el.hasAttribute('tabindex')) {
        el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'button');
      }
    });
  }

  function dirOf(e) {
    switch (e.key) {
      case 'ArrowDown': case 'Down': return 'down';
      case 'ArrowUp': case 'Up': return 'up';
      case 'ArrowLeft': case 'Left': return 'left';
      case 'ArrowRight': case 'Right': return 'right';
      default: return null;
    }
  }

  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target || {};
    var tag = (t.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable;

    if (e.key === 'Escape') { if (typing) t.blur(); return; }
    if (typing) return;

    var dir = dirOf(e);
    if (dir) {
      var all = items();
      if (!all.length) return;
      var cur = document.activeElement;
      if (!cur || cur === document.body || all.indexOf(cur) === -1) {
        e.preventDefault(); all[0].focus(); return;
      }
      var nx = nextInDirection(cur, dir);
      if (nx) {
        e.preventDefault();
        nx.focus();
        try { nx.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (_) {}
      }
      return;
    }

    if (e.key === 'Enter') {
      var el = document.activeElement;
      if (el && el !== document.body &&
          !/^(button|a|input|select|textarea)$/i.test(el.tagName) &&
          (el.getAttribute('role') === 'button' || el.hasAttribute('tabindex'))) {
        e.preventDefault();
        el.click();
      }
    }
  }, true);

  function boot() {
    enhance();
    var mo = new MutationObserver(function () { enhance(); });
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
