/* ============================================================
   platform.js — شريط أدوات المنصة
   وضع التليفزيون · ملء الشاشة · حجم الخط · الوضع الليلي
   في الواجهة بيشتغل لوحده، وفي صفحات المواد بيسلّم الأوامر
   لصفحة المادة (PlatformSubject) عشان الملف نفسه مايتلمسش.
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'p2.prefs';
  var STEPS = [0.9, 1, 1.1, 1.25, 1.45, 1.7];
  var p = { tv: false, idx: 1, dark: false };

  var SVG = 'width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var ICON = {
    tv: '<svg ' + SVG + '><rect x="2.5" y="4" width="19" height="13" rx="2.4"/><path d="M8.5 20.5h7"/><path d="M12 17v3.5"/></svg>',
    fs: '<svg ' + SVG + '><path d="M4 9V5.6A1.6 1.6 0 0 1 5.6 4H9"/><path d="M15 4h3.4A1.6 1.6 0 0 1 20 5.6V9"/><path d="M20 15v3.4a1.6 1.6 0 0 1-1.6 1.6H15"/><path d="M9 20H5.6A1.6 1.6 0 0 1 4 18.4V15"/></svg>',
    moon: '<svg ' + SVG + '><path d="M20 14.4A8.4 8.4 0 0 1 9.6 4a8.5 8.5 0 1 0 10.4 10.4Z"/></svg>',
    home: '<svg ' + SVG + '><path d="M4 10.6 12 4l8 6.6"/><path d="M6.2 9.6V20h11.6V9.6"/></svg>'
  };

  function subj() { return window.PlatformSubject || null; }
  function isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function scale() { return p.tv ? Math.max(1.15, STEPS[p.idx]) : STEPS[p.idx]; }

  function load() {
    try {
      var r = JSON.parse(localStorage.getItem(KEY) || '{}');
      if (typeof r.idx === 'number' && r.idx >= 0 && r.idx < STEPS.length) p.idx = r.idx;
      p.tv = !!r.tv;
      p.dark = !!r.dark;
    } catch (e) {}
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} }

  function tvOn() { var s = subj(); if (s) { try { return !!s.getTV(); } catch (e) {} } return p.tv; }
  function darkOn() { var s = subj(); if (s) { try { return !!s.getDark(); } catch (e) {} } return p.dark; }
  function fontText() {
    var s = subj();
    if (s) { try { var l = s.fontLabel(); if (l) return l; } catch (e) {} return '—'; }
    return Math.round(scale() * 100) + '%';
  }

  function toast(msg) {
    var t = document.querySelector('.p2-toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'p2-toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._t);
    t._t = setTimeout(function () { t.classList.remove('on'); }, 2600);
  }

  async function setFs(on) {
    try {
      if (on && !isFs()) {
        var el = document.documentElement;
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      } else if (!on && isFs()) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      }
    } catch (e) {
      toast('المتصفح مش سامح بملء الشاشة من هنا');
    }
    sync();
  }

  function applyLocal() {
    document.body.classList.toggle('tv-mode', p.tv);
    document.body.classList.toggle('dark', p.dark);
    document.documentElement.style.setProperty('--font-scale', String(scale()));
    sync();
  }

  function sync() {
    var bar = document.querySelector('.platform-bar');
    if (!bar) return;
    var tv = tvOn(), dk = darkOn();
    var tvBtn = bar.querySelector('[data-p2="tv"]');
    var fsBtn = bar.querySelector('[data-p2="fs"]');
    var dkBtn = bar.querySelector('[data-p2="dark"]');
    var lbl = bar.querySelector('.p2-fs');
    if (tvBtn) { tvBtn.classList.toggle('on', tv); tvBtn.setAttribute('aria-pressed', tv ? 'true' : 'false'); }
    if (fsBtn) { fsBtn.classList.toggle('on', isFs()); fsBtn.setAttribute('aria-pressed', isFs() ? 'true' : 'false'); }
    if (dkBtn) { dkBtn.classList.toggle('on', dk); dkBtn.setAttribute('aria-pressed', dk ? 'true' : 'false'); }
    if (lbl) lbl.textContent = fontText();
  }

  function toggleTV() {
    var s = subj();
    var next = !tvOn();
    if (s) { try { s.setTV(next); } catch (e) {} }
    else { p.tv = next; save(); applyLocal(); }
    if (next) setFs(true); else if (isFs()) setFs(false);
    setTimeout(sync, 80);
    toast(next ? 'وضع التليفزيون مُفعّل' : 'رجعت للعرض العادي');
  }

  function fontStep(dir) {
    var s = subj();
    if (s) {
      try { dir > 0 ? s.fontUp() : s.fontDown(); } catch (e) {}
      setTimeout(sync, 80);
      toast('حجم الخط: ' + fontText());
      return;
    }
    if (dir > 0 && p.idx < STEPS.length - 1) p.idx++;
    else if (dir < 0 && p.idx > 0) p.idx--;
    applyLocal(); save();
    toast('حجم الخط: ' + fontText());
  }

  function toggleDark() {
    var s = subj();
    if (s) { try { s.setDark(!darkOn()); } catch (e) {} setTimeout(sync, 80); return; }
    p.dark = !p.dark; applyLocal(); save();
  }

  function buildBar() {
    var bar = document.createElement('div');
    bar.className = 'platform-bar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'إعدادات العرض');
    var home = document.body.getAttribute('data-home');
    bar.innerHTML =
      (home ? '<a class="p2-home" href="' + home + '" title="رجوع للمنصة">' + ICON.home + '<span class="p2-label">المنصة</span></a><span class="p2-sep" aria-hidden="true"></span>' : '') +
      '<button type="button" data-p2="tv" title="وضع التليفزيون: خط أكبر وملء الشاشة">' + ICON.tv + '<span class="p2-label">وضع التليفزيون</span></button>' +
      '<button type="button" data-p2="fs" title="ملء الشاشة">' + ICON.fs + '<span class="p2-label">ملء الشاشة</span></button>' +
      '<span class="p2-sep" aria-hidden="true"></span>' +
      '<button type="button" data-p2="fontDown" title="تصغير الخط">A-</button>' +
      '<span class="p2-fs" aria-live="polite">100%</span>' +
      '<button type="button" data-p2="fontUp" title="تكبير الخط">A+</button>' +
      '<span class="p2-sep" aria-hidden="true"></span>' +
      '<button type="button" data-p2="dark" title="الوضع الليلي">' + ICON.moon + '<span class="p2-label">ليلي</span></button>';
    document.body.appendChild(bar);

    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-p2]');
      if (!b) return;
      var act = b.getAttribute('data-p2');
      if (act === 'tv') toggleTV();
      else if (act === 'fs') setFs(!isFs());
      else if (act === 'fontUp') fontStep(1);
      else if (act === 'fontDown') fontStep(-1);
      else if (act === 'dark') toggleDark();
    });

    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
  }

  window.PlatformBarSync = sync;

  function boot() {
    load();
    buildBar();
    if (!subj()) applyLocal(); else sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
