/* ============================================================
   science-shell.js — الجسر بين غلاف المنصة وملف العلوم
   ملف العلوم بيتحمّل جوّه إطار من نفس الأصل، والغلاف بيدير
   وضع التليفزيون وحجم الخط والوضع الليلي من غير ما يلمس الملف.
   لو الملف اتغيّر وبقت الدوال مختلفة، كل حاجة بتقع بأمان.
   ============================================================ */
(function () {
  'use strict';

  var frame = null;
  function F() { return frame || (frame = document.getElementById('sci')); }
  function W() { try { return F() ? F().contentWindow : null; } catch (e) { return null; } }
  function D() { try { return F() ? F().contentDocument : null; } catch (e) { return null; } }
  function sync() { if (window.PlatformBarSync) { try { window.PlatformBarSync(); } catch (e) {} } }

  // نضيف طبقة التنقل بالريموت جوّه صفحة العلوم نفسها
  function injectNav() {
    var d = D();
    if (!d || !d.body || d.getElementById('p2-remote-nav')) return;
    try {
      var s = d.createElement('script');
      s.id = 'p2-remote-nav';
      s.src = '../remote-nav.js';
      d.body.appendChild(s);
      new MutationObserver(sync).observe(d.body, { attributes: true, attributeFilter: ['class'] });
    } catch (e) {}
  }

  window.PlatformSubject = {
    getTV: function () {
      var w = W();
      try { return !!(w && w.state && w.state.tvMode); } catch (e) { return false; }
    },
    setTV: function (v) {
      var w = W();
      try {
        if (!w || !w.state) throw new Error('no state');
        if (!!w.state.tvMode === !!v) return;
        w.state.tvMode = !!v;
        if (typeof w.applyVisualPrefs === 'function') w.applyVisualPrefs();
        if (typeof w.renderMain === 'function') w.renderMain();
        if (typeof w.saveState === 'function') w.saveState();
      } catch (e) {
        var d = D();
        if (d && d.body) d.body.classList.toggle('tv-mode', !!v);
      }
    },
    getDark: function () {
      var w = W();
      try { return !!(w && w.state && w.state.darkMode); } catch (e) { return false; }
    },
    setDark: function (v) {
      var w = W();
      try {
        if (!w || !w.state) throw new Error('no state');
        if (!!w.state.darkMode === !!v) return;
        w.state.darkMode = !!v;
        if (typeof w.applyVisualPrefs === 'function') w.applyVisualPrefs();
        if (typeof w.updateHeaderAndSidebar === 'function') w.updateHeaderAndSidebar();
        if (typeof w.renderMain === 'function') w.renderMain();
        if (typeof w.saveState === 'function') w.saveState();
      } catch (e) {
        var d = D();
        if (d && d.body) d.body.classList.toggle('dark', !!v);
      }
    },
    fontUp: function () { step(1); },
    fontDown: function () { step(-1); },
    fontLabel: function () {
      var w = W();
      try {
        if (w && w.FONT_SCALES && w.state) return Math.round(w.FONT_SCALES[w.state.fontScaleIdx] * 100) + '%';
      } catch (e) {}
      return '';
    }
  };

  function step(dir) {
    var w = W();
    try {
      if (!w || !w.state || !w.FONT_SCALES) throw new Error('no state');
      var last = w.FONT_SCALES.length - 1;
      var i = w.state.fontScaleIdx + (dir > 0 ? 1 : -1);
      if (i < 0 || i > last) return;
      w.state.fontScaleIdx = i;
      if (typeof w.applyVisualPrefs === 'function') w.applyVisualPrefs();
      if (typeof w.saveState === 'function') w.saveState();
    } catch (e) {
      var d = D();
      if (!d) return;
      var cur = parseFloat(d.documentElement.style.getPropertyValue('--font-scale')) || 1;
      var nx = Math.min(1.6, Math.max(0.9, Math.round((cur + dir * 0.1) * 100) / 100));
      d.documentElement.style.setProperty('--font-scale', String(nx));
    }
  }

  function boot() {
    var el = F();
    if (!el) return;
    el.addEventListener('load', function () { injectNav(); sync(); });
    var d = D();
    if (d && d.readyState === 'complete') { injectNav(); sync(); }
    setTimeout(function () { injectNav(); sync(); }, 1500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
