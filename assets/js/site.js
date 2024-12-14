(() => {
  'use strict';
  const main = document.querySelector('main');
  const nav = document.querySelector('#lesson-nav');
  const rail = document.querySelector('.sidebar');
  const drawer = document.querySelector('.drawer');
  const menu = document.querySelector('.menu-toggle');
  const shortcut = document.querySelector('.toc-shortcut');
  const topLink = document.querySelector('.to-top');
  const lightbox = document.querySelector('.lightbox');
  const feedback = document.querySelector('#feedback');
  const courseTitle = document.title;
  const templates = new Map(Array.from(document.querySelectorAll('template[data-lesson]'),
    template => [template.dataset.lesson, template]));
  const cache = new Map();
  const positions = new Map();
  let lesson, entry, renderedURL;

  menu.addEventListener('click', () => {
    drawer.append(nav);
    drawer.showModal();
    menu.setAttribute('aria-expanded', 'true');
    const current = nav.querySelector('[aria-current]') || nav.querySelector('a');
    current.focus();
  });
  function closeMenu() {
    if (!drawer.open) return;
    drawer.close();
    rail.append(nav);
    menu.setAttribute('aria-expanded', 'false');
    menu.focus({ preventScroll: true });
  }
  drawer.addEventListener('cancel', event => { event.preventDefault(); closeMenu(); });
  drawer.addEventListener('click', event => {
    if (event.target === drawer || event.target.closest('.menu-close')) closeMenu();
  });
  matchMedia('(min-width: 901px)').addEventListener('change', event => {
    if (event.matches && drawer.open) {
      closeMenu();
      (nav.querySelector('[aria-current]') || nav.querySelector('a'))?.focus({ preventScroll: true });
    }
  });

  function prepare(fragment) {
    const toc = fragment.querySelector('.toc');
    if (toc) {
      toc.id = 'contents';
      toc.setAttribute('aria-label', toc.querySelector('h4').textContent);
    }
    fragment.querySelector('.pager').setAttribute('aria-label', 'درس قبلی و بعدی');
    fragment.querySelectorAll('.diagram-frame').forEach(frame => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = frame.className;
      button.dataset.full = frame.dataset.full;
      button.setAttribute('aria-label', 'بزرگ‌نمایی نمودار');
      button.setAttribute('aria-haspopup', 'dialog');
      button.append(...frame.childNodes);
      frame.replaceWith(button);
    });
    fragment.querySelectorAll('[data-key]').forEach(button => button.setAttribute('aria-expanded', 'false'));
    fragment.querySelectorAll('pre, .table-wrap').forEach(region => region.tabIndex = 0);
    const tabs = fragment.querySelector('.tabs');
    if (tabs) {
      tabs.setAttribute('aria-label', 'نماهای معماری');
      tabs.querySelectorAll('[data-tab]').forEach(button => {
        const panel = fragment.getElementById(button.dataset.tab);
        button.id = 'tab-' + panel.id;
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-controls', panel.id);
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', button.id);
        panel.tabIndex = 0;
      });
    }
  }

  function mount(name) {
    if (lesson === name) return;
    if (lesson) {
      const fragment = document.createDocumentFragment();
      fragment.append(...main.childNodes);
      cache.set(lesson, fragment);
    }
    main.replaceChildren();
    lesson = name;
    document.body.dataset.page = name || '';
    if (!name) return;
    let fragment = cache.get(name);
    if (!fragment) {
      fragment = templates.get(name).content.cloneNode(true);
      prepare(fragment);
    }
    main.append(fragment);
    cache.delete(name);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      main.animate([{ opacity: 0.65 }, { opacity: 1 }], { duration: 140 });
    }
  }

  function selectTab(panel) {
    const tabs = main.querySelector('.tabs');
    if (!tabs) return null;
    const id = panel?.id || tabs.querySelector('[data-tab]').dataset.tab;
    let selected;
    for (const button of tabs.querySelectorAll('[data-tab]')) {
      const active = button.dataset.tab === id;
      button.classList.toggle('active', active);
      button.tabIndex = active ? 0 : -1;
      button.setAttribute('aria-selected', String(active));
      const section = document.getElementById(button.dataset.tab);
      section.classList.toggle('active', active);
      section.hidden = !active;
      if (active) selected = button;
    }
    return selected;
  }

  function focusOn(element) {
    if (!element.matches('a, button, [tabindex]')) element.tabIndex = -1;
    element.focus({ preventScroll: true });
  }

  function recovery(name) {
    mount(null);
    const heading = document.createElement('h1');
    heading.textContent = 'این نشانی پیدا نشد';
    const link = document.createElement('a');
    link.className = 'btn';
    link.href = '#/' + (name || 'index');
    link.textContent = name ? 'رفتن به ابتدای درس' : 'بازگشت به صفحه‌ی آغاز دوره';
    main.replaceChildren(heading, link);
    return heading;
  }

  function render({ restore = false, initial = false } = {}) {
    closeMenu();
    if (lightbox.open) lightbox.close();
    // Every history entry owns its scroll offset, even when two entries share a URL.
    const state = history.state;
    const saved = restore && state?.courseEntry ? positions.get(state.courseEntry) ?? state.y : undefined;
    entry = state?.courseEntry || crypto.randomUUID();
    history.replaceState({ courseEntry: entry, y: saved ?? 0 }, '', location.href);
    renderedURL = location.href;
    const route = /^#\/([\w-]+)(?:\/([\w-]+))?$/.exec(location.hash);
    const name = route && templates.has(route[1]) ? route[1] : null;
    mount(name);
    const id = route?.[2];
    let target = id && Array.from(main.querySelectorAll('[id]')).find(el => el.id === id);
    if (!name || (id && !target)) {
      target = recovery(name);
    } else {
      const tab = selectTab(target?.closest('.tab-panel'));
      if (target?.classList.contains('tab-panel')) target = tab;
    }
    const heading = main.querySelector('h1');
    document.title = heading.textContent + ' | ' + courseTitle;
    const active = nav.querySelector('[aria-current]');
    active?.removeAttribute('aria-current');
    const next = nav.querySelector(`a[href="#/${lesson}"]`);
    next?.setAttribute('aria-current', 'page');
    if (next && active !== next && rail.clientHeight) {
      const box = next.getBoundingClientRect(), bounds = rail.getBoundingClientRect();
      if (box.bottom > bounds.bottom || box.top < bounds.top) rail.scrollTop += box.top - bounds.top - rail.clientHeight / 2;
    }
    shortcut.hidden = !main.querySelector('.toc');
    shortcut.href = '#/' + lesson + '/contents';
    topLink.href = '#/' + (lesson || 'index');
    if (!initial || target) focusOn(target || heading);
    if (typeof saved === 'number') window.scrollTo(0, saved);
    else if (target) target.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
  }

  function remember() {
    positions.set(entry, scrollY);
    history.replaceState({ courseEntry: entry, y: scrollY }, '');
  }
  function navigate(hash) {
    if (hash !== location.hash) {
      remember();
      history.pushState(null, '', hash);
    }
    render();
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
        event.altKey || event.shiftKey || link.target || link.hasAttribute('download')) return;
    const hash = link.getAttribute('href');
    if (link.classList.contains('skip')) {
      event.preventDefault();
      focusOn(main);
      window.scrollTo(0, 0);
    } else if (hash.startsWith('#/')) {
      event.preventDefault();
      navigate(hash);
    }
  });
  function traverse() {
    if (renderedURL !== location.href || entry !== history.state?.courseEntry) render({ restore: true });
  }
  window.addEventListener('popstate', traverse);
  window.addEventListener('hashchange', traverse);
  window.addEventListener('scroll', () => positions.set(entry, scrollY), { passive: true });
  window.addEventListener('pagehide', remember);
  history.scrollRestoration = 'manual';

  main.addEventListener('keydown', event => {
    const tab = event.target.closest('[role="tab"]');
    if (!tab || event.altKey || event.ctrlKey || event.metaKey) return;
    const tabs = Array.from(tab.parentElement.querySelectorAll('[role="tab"]'));
    let index = tabs.indexOf(tab);
    switch (event.key) {
      case 'ArrowLeft': index++; break;
      case 'ArrowRight': index--; break;
      case 'Home': index = 0; break;
      case 'End': index = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    navigate('#/' + lesson + '/' + tabs[(index + tabs.length) % tabs.length].dataset.tab);
  });

  async function copy(button) {
    const text = button.closest('figure').querySelector('pre').textContent;
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      const field = document.createElement('textarea');
      field.value = text;
      field.className = 'sr-only';
      document.body.append(field);
      field.focus({ preventScroll: true });
      field.select();
      try { copied = document.execCommand('copy'); } catch { copied = false; } finally {
        field.remove();
        if (button.isConnected) button.focus({ preventScroll: true });
      }
    }
    feedback.textContent = button.textContent = copied ? 'کپی شد' : 'کپی انجام نشد';
    button.classList.toggle('done', copied);
    setTimeout(() => { button.textContent = 'کپی'; button.classList.remove('done'); }, 1500);
  }

  main.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.tab) navigate('#/' + lesson + '/' + button.dataset.tab);
    if (button.matches('.copy')) copy(button);
    if (button.dataset.key) {
      const figure = button.closest('figure');
      let panel = figure.querySelector('.key-panel');
      if (!panel) {
        panel = document.createElement('div');
        panel.className = 'key-panel';
        panel.hidden = true;
        const image = new Image();
        image.alt = 'راهنمای نمودار';
        image.src = button.dataset.key;
        panel.append(image);
        figure.append(panel);
      }
      panel.hidden = !panel.hidden;
      button.setAttribute('aria-expanded', String(!panel.hidden));
      button.textContent = panel.hidden ? 'نمایش راهنمای نمودار' : 'پنهان کردن راهنما';
    }
  });

  // Old home-page bookmarks use a bare section ID.
  if (!location.hash || /^#s\d+$/.test(location.hash)) {
    history.replaceState(null, '', '#/index' + (location.hash ? '/' + location.hash.slice(1) : ''));
  }
  render({ initial: true });
  // Account for local font metrics on a cold deep link.
  const initialURL = location.href;
  const initialY = scrollY;
  const initialTarget = document.activeElement;
  document.fonts.ready.then(() => {
    if (initialTarget === document.activeElement && location.href === initialURL &&
        Math.abs(scrollY - initialY) < 2 && location.hash.split('/').length === 3) {
      initialTarget.scrollIntoView({ block: 'start' });
    }
  });
})();
