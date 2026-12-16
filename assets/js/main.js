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
// Draws nothing, stores nothing in the browser, and is silently skipped if the request cannot be sent.
(function () {
  'use strict';
  try {
    if (!navigator.sendBeacon || !window.JSON) return;
    var URL_ = 'https://jx.jiayangx.workers.dev/v', id = '', secs = {}, clicks = [], t0 = Date.now(), active = 0, last = Date.now();
    for (var k = 0; k < 16; k++) id += 'abcdefghijklmnopqrstuvwxyz0123456789'.charAt(Math.floor(Math.random() * 36));
    var parts = [].slice.call(document.querySelectorAll('#top, section[id], article[id]'));
    function send() {
      try {
        navigator.sendBeacon(URL_, JSON.stringify({ id: id, p: location.pathname, r: document.referrer, l: navigator.language,
          sw: screen.width, sh: screen.height, vw: innerWidth, d: Math.round(active / 1000), s: secs, c: clicks }));
      } catch (e) {}
    }
    setInterval(function () {
      var now = Date.now(), dt = Math.min(now - last, 2000); last = now;
      if (document.visibilityState !== 'visible') return;
      active += dt;
      var h = innerHeight;
      parts.forEach(function (el) {
        var r = el.getBoundingClientRect(), seen = Math.min(r.bottom, h) - Math.max(r.top, 0);
        if (seen > 0 && seen >= Math.min(r.height, h) * 0.5) secs[el.id] = (secs[el.id] || 0) + dt / 1000;
      });
    }, 1000);
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a, button') : null;
      if (!a || clicks.length >= 60) return;
      var p = a.closest('[id]'), s = a.getAttribute('href') || (a.className + (a.getAttribute('data-i') ? ' ' + a.getAttribute('data-i') : ''));
      clicks.push(Math.round((Date.now() - t0) / 1000) + 's ' + s.split('?')[0] + (p && !a.getAttribute('href') ? ' @' + p.id : ''));
      if (a.getAttribute('href') && a.getAttribute('href').charAt(0) !== '#') send();
    }, true);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') send(); });
    addEventListener('pagehide', send);
    function start() { setTimeout(send, 1500); setInterval(function () { if (document.visibilityState === 'visible') send(); }, 30000); }
    if (document.readyState === 'complete') start(); else addEventListener('load', start);
  } catch (e) {}
})();
