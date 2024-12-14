// Some browsers ignore the download attribute between two local file origins.
// Keep real asset hrefs for menus and modified clicks. Load bytes only on demand.
(() => {
  if (location.protocol !== 'file:') return;
  const packets = new Map();

  function loadPair(name) {
    if (!packets.has(name)) {
      packets.set(name, new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'assets/downloads/' + name + '.js';
        script.onload = () => {
          resolve(script.payload);
          script.remove();
        };
        script.onerror = () => {
          packets.delete(name);
          script.remove();
          reject(new Error('Missing local diagram download'));
        };
        document.head.append(script);
      }));
    }
    return packets.get(name);
  }

  document.querySelector('main').addEventListener('click', async event => {
    const link = event.target.closest('a[download]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
        event.altKey || event.shiftKey || link.target) return;
    const match = /^diagrams\/([\w-]+)\.(png|svg)$/.exec(link.getAttribute('href'));
    if (!match) return;
    event.preventDefault();
    const [, name, extension] = match;
    try {
      const pair = await loadPair(name);
      const binary = atob(pair[extension]);
      const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
      const blob = new Blob([bytes], { type: extension === 'svg' ? 'image/svg+xml' : 'image/png' });
      const save = document.createElement('a');
      save.href = URL.createObjectURL(blob);
      save.download = name + '.' + extension;
      document.body.append(save);
      save.click();
      save.remove();
      setTimeout(() => URL.revokeObjectURL(save.href), 30000);
    } catch {
      location.assign(link.href);
    }
  });
})();
