// The dialog and its controls persist when the reader moves between lessons.
(() => {
  'use strict';
  const dialog = document.querySelector('.lightbox');
  const stage = dialog.querySelector('.lb-stage');
  const image = stage.querySelector('img');
  const fullSize = dialog.querySelector('[data-act="open"]');
  let trigger, drag;
  let scale = 1, x = 0, y = 0, width = 0, height = 0;

  function paint() {
    image.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }

  function fit() {
    scale = Math.min(stage.clientWidth / width, stage.clientHeight / height) * 0.96;
    x = (stage.clientWidth - width * scale) / 2;
    y = (stage.clientHeight - height * scale) / 2;
    paint();
  }

  function zoom(factor, cx = stage.clientWidth / 2, cy = stage.clientHeight / 2) {
    const next = Math.min(12, Math.max(0.01, scale * factor));
    x = cx - (cx - x) * next / scale;
    y = cy - (cy - y) * next / scale;
    scale = next;
    paint();
  }

  document.querySelector('main').addEventListener('click', event => {
    const button = event.target.closest('[data-zoom], [data-full]');
    if (!button) return;
    trigger = button;
    const figure = button.closest('figure');
    const original = figure.querySelector('.diagram-frame img');
    // Use the SVG viewBox dimensions even before a lazy image has loaded.
    width = Number(original.getAttribute('width')) || original.naturalWidth;
    height = Number(original.getAttribute('height')) || original.naturalHeight;
    image.style.width = width + 'px';
    image.style.height = height + 'px';
    image.alt = figure.querySelector('figcaption')?.textContent.trim() || original.alt || 'نمودار معماری';
    image.src = fullSize.href = button.dataset.zoom || button.dataset.full;
    dialog.showModal();
    fit();
  });

  function closeViewer() {
    dialog.close();
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  }
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeViewer(); });
  dialog.addEventListener('close', () => { drag = null; });
  dialog.addEventListener('click', event => {
    switch (event.target.closest('[data-act]')?.dataset.act) {
      case 'in': zoom(1.25); break;
      case 'out': zoom(0.8); break;
      case 'fit': fit(); break;
      case 'close': closeViewer(); break;
    }
  });
  dialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case '+': case '=': zoom(1.25); break;
      case '-': zoom(0.8); break;
      case 'Home': fit(); break;
      case 'ArrowLeft': x -= 48; break;
      case 'ArrowRight': x += 48; break;
      case 'ArrowUp': y -= 48; break;
      case 'ArrowDown': y += 48; break;
      default: return;
    }
    event.preventDefault();
    paint();
  });
  stage.addEventListener('wheel', event => {
    event.preventDefault();
    const rect = stage.getBoundingClientRect();
    zoom(event.deltaY < 0 ? 1.12 : 0.89, event.clientX - rect.left, event.clientY - rect.top);
  }, { passive: false });
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    stage.setPointerCapture(event.pointerId);
    drag = { x: event.clientX - x, y: event.clientY - y };
    stage.classList.add('dragging');
  });
  stage.addEventListener('pointermove', event => {
    if (!drag || !event.isPrimary) return;
    x = event.clientX - drag.x;
    y = event.clientY - drag.y;
    paint();
  });
  stage.addEventListener('lostpointercapture', () => {
    drag = null;
    stage.classList.remove('dragging');
  });
  window.addEventListener('resize', () => { if (dialog.open) fit(); });
})();
