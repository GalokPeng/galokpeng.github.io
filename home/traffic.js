(() => {
  if (location.origin !== 'https://galok.cn' || window.top !== window) return;

  const counter = document.querySelector('.site-totals');
  const key = 'galok.index.counted';
  const readOnly = navigator.webdriver || navigator.globalPrivacyControl || navigator.doNotTrack === '1';

  counter?.addEventListener('toggle', () => {
    if (counter.open) counter.scrollIntoView({block: 'nearest'});
  });

  function firstVisit() {
    try {
      if (localStorage.getItem(key) === '1') return false;
      // Storage can be readable but not writable. Count only the view then.
      localStorage.setItem(key, 'pending');
      return true;
    } catch {
      return false;
    }
  }

  async function requestTotals(record) {
    const first = record && firstVisit();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch('/api/site-totals', {
        method: record ? 'POST' : 'GET',
        headers: record ? {'X-Galok-Visit': first ? 'first' : 'view'} : {},
        mode: 'same-origin', credentials: 'omit', referrerPolicy: 'origin',
        cache: 'no-store', signal: controller.signal, priority: 'low'
      });
      if (!response.ok) throw new Error('Counter unavailable');
      const {views, visitors} = await response.json();
      if (!Number.isSafeInteger(views) || !Number.isSafeInteger(visitors) ||
          visitors < 0 || views < visitors) throw new Error('Invalid totals');
      if (first) {
        try { localStorage.setItem(key, '1'); } catch { /* Storage disabled. */ }
      }
      if (!counter) return;
      const format = new Intl.NumberFormat(document.documentElement.lang);
      counter.querySelector('[data-views]').textContent = format.format(views);
      counter.querySelector('[data-visitors]').textContent = format.format(visitors);
      counter.hidden = false;
    } finally {
      clearTimeout(timeout);
    }
  }

  async function start() {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', start);
    try {
      if (readOnly) {
        if (counter) await requestTotals(false);
      } else if (navigator.locks) {
        // Two new tabs must not both claim the first visit.
        await navigator.locks.request(key, () => requestTotals(true));
      } else {
        await requestTotals(true);
      }
    } catch { /* Keep the footer links usable. Never retry an uncertain write. */ }
  }

  document.addEventListener('visibilitychange', start);
  start();
  window.addEventListener('pageshow', event => {
    // Restore from the back/forward cache without adding a second view.
    if (event.persisted && counter) requestTotals(false).catch(() => {});
  });
})();
