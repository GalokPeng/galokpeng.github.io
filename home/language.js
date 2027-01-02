const button = document.getElementById('language');
let language = document.documentElement.lang === 'en' ? 'en' : 'zh';

export function localized(zh, en) {
  return language === 'en' && en ? en : zh;
}

if (button?.matches('a')) {
  // Keep story anchors, ranking tabs and other URL parameters when switching editions.
  const destination = new URL(button.href);
  function updateDestination() {
    destination.search = location.search;
    destination.searchParams.delete('lang');
    destination.hash = location.hash;
    button.href = destination.href;
  }
  updateDestination();
  window.addEventListener('hashchange', updateDestination);
} else if (button) {
  // Articles with Chinese-only bodies keep their original interface translation control.
  const translations = [];
  for (const node of document.querySelectorAll('[data-en], [data-en-label]')) {
    const property = node.hasAttribute('data-en-label') ? 'ariaLabel' :
      node.tagName === 'META' ? 'content' : 'textContent';
    translations.push({node, property, zh: node[property], en: node.dataset.enLabel ?? node.dataset.en});
  }
  for (const node of document.querySelectorAll('a[data-site-link]')) {
    const zh = node.getAttribute('href');
    translations.push({node, property: 'href', zh, en: '/en' + zh});
  }
  const url = new URL(location.href);
  language = url.searchParams.get('lang') === 'en' ? 'en' : 'zh';
  function applyLanguage() {
    document.documentElement.lang = localized('zh-CN', 'en');
    for (const {node, property, zh, en} of translations) node[property] = localized(zh, en);
    button.textContent = localized('EN', '中文');
    button.lang = localized('en', 'zh-CN');
    button.setAttribute('aria-label', localized('Switch interface to English', '切换到中文'));
    button.hidden = false;
    document.dispatchEvent(new Event('indexlanguagechange'));
  }
  button.addEventListener('click', () => {
    language = language === 'en' ? 'zh' : 'en';
    const target = new URL(location.href);
    if (language === 'en') target.searchParams.set('lang', language);
    else target.searchParams.delete('lang');
    history.replaceState(history.state, '', target);
    applyLanguage();
  });
  applyLanguage();
}
