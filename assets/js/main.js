(function () {
  'use strict';
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var projects = $$('.project');

  // Figure tabs inside each project
  projects.forEach(function (p) {
    var tabs = $$('.tab', p), panels = $$('.panel', p);
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        var i = t.getAttribute('data-i');
        tabs.forEach(function (x) { var on = x === t; x.classList.toggle('on', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
        panels.forEach(function (x) { x.hidden = x.getAttribute('data-i') !== i; });
      });
    });
    // previous / next arrows: move to the neighbouring tab, wrapping around
    $$('.tabgo', p).forEach(function (g) {
      g.addEventListener('click', function () {
        var cur = tabs.indexOf(p.querySelector('.tab.on')), d = +g.getAttribute('data-d');
        tabs[(cur + d + tabs.length) % tabs.length].click();
      });
    });
  });

  // Lightbox: every figure of a project, previous / next across its tabs
  var box = document.getElementById('lightbox'), img = box.querySelector('img'), cap = box.querySelector('.lb-cap');
  var list = [], idx = 0;
  function show(i) {
    idx = (i + list.length) % list.length;
    var f = list[idx];
    img.src = f.getAttribute('data-full');
    img.alt = f.querySelector('img').alt;
    cap.innerHTML = f.closest('.panel').querySelector('.cap').innerHTML;
    box.querySelector('.lb-prev').hidden = box.querySelector('.lb-next').hidden = list.length < 2;
  }
  function open(fig) {
    list = $$('.fig', fig.closest('.project'));
    show(list.indexOf(fig));
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    box.querySelector('.lb-close').focus();
  }
  function close() { box.hidden = true; document.body.style.overflow = ''; img.removeAttribute('src'); }
  $$('.fig-btn').forEach(function (b) { b.addEventListener('click', function () { open(b.closest('.fig')); }); });
  box.querySelector('.lb-close').addEventListener('click', close);
  box.querySelector('.lb-prev').addEventListener('click', function (e) { e.stopPropagation(); show(idx - 1); });
  box.querySelector('.lb-next').addEventListener('click', function (e) { e.stopPropagation(); show(idx + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
})();

// Visit statistics: one anonymous record per page view, sent in the background after the page has loaded.
// Draws nothing; keeps one random number in this browser's storage so that a later visit from the same browser is recognised.
// Silently skipped if anything is unavailable.
(function () {
  'use strict';
  try {
    if (!navigator.sendBeacon || !window.JSON) return;
    var URL_ = 'https://jx.jiayangx.workers.dev/v', secs = {}, figs = {}, zoom = {}, clicks = [], t0 = Date.now(), active = 0, last = Date.now();
    var depth = 0, vid = '', vn = 1, pv = 0, tz = '';
    function rnd(n) { var r = ''; for (var k = 0; k < n; k++) r += 'abcdefghijklmnopqrstuvwxyz0123456789'.charAt(Math.floor(Math.random() * 36)); return r; }
    var id = rnd(16);
    try {
      var o = JSON.parse(localStorage.getItem('jxv') || 'null');
      if (o && /^[a-z0-9]{16}$/.test(o.v)) { vid = o.v; vn = (Math.round(+o.n) || 0) + 1; pv = Math.round(+o.t) || 0; } else vid = rnd(16);
      localStorage.setItem('jxv', JSON.stringify({ v: vid, n: vn, t: t0 }));
    } catch (e) { vid = ''; vn = 0; }
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var parts = [].slice.call(document.querySelectorAll('#top, section[id], article[id]'));
    var figEls = [].slice.call(document.querySelectorAll('.fig[data-full]')), box = document.getElementById('lightbox');
    var boxImg = box ? box.querySelector('img') : null;
    function fname(src) { var m = /([A-Za-z0-9_-]+)\.(png|webp|jpg|jpeg|svg)/.exec(src || ''); return m ? m[1].slice(0, 40) : ''; }
    function note(s) { if (clicks.length < 80) clicks.push(Math.round((Date.now() - t0) / 1000) + 's ' + s); }
    function send() {
      try {
        navigator.sendBeacon(URL_, JSON.stringify({ id: id, p: location.pathname, r: document.referrer, l: navigator.language,
          sw: screen.width, sh: screen.height, vw: innerWidth, d: Math.round(active / 1000), s: secs, c: clicks,
          v: vid, vn: vn, pv: pv, tz: tz, sd: depth, f: figs, z: zoom }));
      } catch (e) {}
    }
    setInterval(function () {
      var now = Date.now(), dt = Math.min(now - last, 2000); last = now;
      if (document.visibilityState !== 'visible') return;
      active += dt;
      var h = innerHeight, sec = dt / 1000, open = box && !box.hidden;
      parts.forEach(function (el) {
        var r = el.getBoundingClientRect(), seen = Math.min(r.bottom, h) - Math.max(r.top, 0);
        if (seen > 0 && seen >= Math.min(r.height, h) * 0.5) secs[el.id] = (secs[el.id] || 0) + sec;
      });
      if (open) {
        var z = fname(boxImg && boxImg.getAttribute('src'));
        if (z) zoom[z] = (zoom[z] || 0) + sec;
      } else {
        figEls.forEach(function (el) {
          var r = el.getBoundingClientRect(), seen = Math.min(r.bottom, h) - Math.max(r.top, 0);
          if (r.height > 0 && seen > 0 && seen >= Math.min(r.height, h) * 0.5) {
            var n = fname(el.getAttribute('data-full'));
            if (n) figs[n] = (figs[n] || 0) + sec;
          }
        });
        var H = document.documentElement.scrollHeight;
        if (H > 0) depth = Math.max(depth, Math.min(100, Math.round((scrollY + h) / H * 100)));
      }
    }, 1000);
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a, button') : null;
      if (!a) return;
      var p = a.closest('[id]'), f = a.closest('.fig[data-full]'), s = a.getAttribute('href') || (a.className + (a.getAttribute('data-i') ? ' ' + a.getAttribute('data-i') : ''));
      if (f) s += ' ' + fname(f.getAttribute('data-full'));
      note(s.split('?')[0] + (p && !a.getAttribute('href') ? ' @' + p.id : ''));
      if (a.getAttribute('href') && a.getAttribute('href').charAt(0) !== '#') send();
    }, true);
    document.addEventListener('copy', function () {
      try { var t = String(window.getSelection() || '').replace(/\s+/g, ' ').trim(); if (t) { note('copy: ' + t.slice(0, 100)); send(); } } catch (e) {}
    }, true);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') send(); });
    addEventListener('pagehide', send);
    function start() { setTimeout(send, 1500); setInterval(function () { if (document.visibilityState === 'visible') send(); }, 30000); }
    if (document.readyState === 'complete') start(); else addEventListener('load', start);
  } catch (e) {}
})();
