// Small, dependency-free helpers for the tutorial site (works from file:// without a server).
(function () {
  'use strict';

  // Mobile navigation
  var toggle = document.querySelector('.menu-toggle');
  if (toggle) toggle.addEventListener('click', function () { document.body.classList.toggle('nav-open'); });

  // Copy buttons on code blocks
  document.querySelectorAll('figure.code .copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var code = btn.closest('figure').querySelector('pre').innerText;
      var done = function () { btn.textContent = 'کپی شد'; btn.classList.add('done'); setTimeout(function () { btn.textContent = 'کپی'; btn.classList.remove('done'); }, 1500); };
      if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(code).then(done); }
      else {
        var ta = document.createElement('textarea'); ta.value = code; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) {} document.body.removeChild(ta);
      }
    });
  });

  // Diagram key (legend) toggle
  document.querySelectorAll('[data-key]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var fig = btn.closest('figure');
      var panel = fig.querySelector('.key-panel');
      if (!panel) {
        panel = document.createElement('div'); panel.className = 'key-panel';
        panel.innerHTML = '<img alt="راهنمای نمودار" src="' + btn.getAttribute('data-key') + '">';
        fig.appendChild(panel); btn.textContent = 'پنهان کردن راهنما';
      } else {
        var hidden = panel.hidden = !panel.hidden;
        btn.textContent = hidden ? 'نمایش راهنمای نمودار' : 'پنهان کردن راهنما';
      }
    });
  });

  // Lightbox with wheel zoom and drag to pan
  var lb = document.getElementById('lightbox');
  if (!lb) return;
  var stage = lb.querySelector('.lb-stage'), img = stage.querySelector('img'), openLink = lb.querySelector('[data-act="open"]');
  var scale = 1, tx = 0, ty = 0, drag = null;
  function apply() { img.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')'; }
  function fit() {
    var w = img.naturalWidth || 1600, h = img.naturalHeight || 1000;
    img.style.width = w + 'px'; img.style.height = h + 'px';
    var sw = stage.clientWidth, sh = stage.clientHeight;
    scale = Math.min(sw / w, sh / h) * 0.96; tx = (sw - w * scale) / 2; ty = (sh - h * scale) / 2; apply();
  }
  function zoomAt(factor, cx, cy) {
    var ns = Math.max(0.05, Math.min(6, scale * factor));
    tx = cx - (cx - tx) * (ns / scale); ty = cy - (cy - ty) * (ns / scale); scale = ns; apply();
  }
  function open(src) {
    lb.hidden = false; document.body.style.overflow = 'hidden'; openLink.href = src;
    img.onload = fit; img.src = src; if (img.complete) setTimeout(fit, 0);
  }
  function close() { lb.hidden = true; document.body.style.overflow = ''; }
  document.querySelectorAll('[data-zoom]').forEach(function (b) { b.addEventListener('click', function () { open(b.getAttribute('data-zoom')); }); });
  document.querySelectorAll('.diagram-frame').forEach(function (f) { f.addEventListener('click', function () { open(f.getAttribute('data-full')); }); });
  lb.querySelector('[data-act="close"]').addEventListener('click', close);
  lb.querySelector('[data-act="fit"]').addEventListener('click', fit);
  lb.querySelector('[data-act="in"]').addEventListener('click', function () { zoomAt(1.25, stage.clientWidth / 2, stage.clientHeight / 2); });
  lb.querySelector('[data-act="out"]').addEventListener('click', function () { zoomAt(0.8, stage.clientWidth / 2, stage.clientHeight / 2); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) close(); });
  stage.addEventListener('wheel', function (e) {
    e.preventDefault(); var r = stage.getBoundingClientRect();
    zoomAt(e.deltaY < 0 ? 1.12 : 0.89, e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  stage.addEventListener('mousedown', function (e) { drag = { x: e.clientX - tx, y: e.clientY - ty }; stage.classList.add('dragging'); });
  window.addEventListener('mousemove', function (e) { if (drag) { tx = e.clientX - drag.x; ty = e.clientY - drag.y; apply(); } });
  window.addEventListener('mouseup', function () { drag = null; stage.classList.remove('dragging'); });
  // touch: one finger pans
  stage.addEventListener('touchstart', function (e) { var t = e.touches[0]; drag = { x: t.clientX - tx, y: t.clientY - ty }; }, { passive: true });
  stage.addEventListener('touchmove', function (e) { if (drag) { var t = e.touches[0]; tx = t.clientX - drag.x; ty = t.clientY - drag.y; apply(); } }, { passive: true });
  stage.addEventListener('touchend', function () { drag = null; });

  // Tabs (explorer page)
  document.querySelectorAll('.tabs').forEach(function (tabs) {
    var buttons = tabs.querySelectorAll('button');
    buttons.forEach(function (b) {
      b.addEventListener('click', function (e) {
        buttons.forEach(function (x) { x.classList.toggle('active', x === b); });
        document.querySelectorAll('.tab-panel').forEach(function (p) { p.classList.toggle('active', p.id === b.getAttribute('data-tab')); });
        if (e.isTrusted) history.replaceState(null, '', '#' + b.getAttribute('data-tab'));
      });
    });
    var hash = location.hash.slice(1);
    var initial = hash && tabs.querySelector('[data-tab="' + hash + '"]');
    (initial || buttons[0]).click();
    if (initial) setTimeout(function () { window.scrollTo(0, 0); }, 0);
  });
  document.querySelectorAll('[data-goto-tab]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var t = document.querySelector('.tabs [data-tab="' + a.getAttribute('data-goto-tab') + '"]');
      if (t) { e.preventDefault(); t.click(); window.scrollTo({ top: document.querySelector('.tabs').offsetTop - 80, behavior: 'smooth' }); }
    });
  });
})();
