(() => {
  const buttons = document.querySelectorAll('[data-set-lang]');
  function show(lang) {
    const root = document.documentElement;
    root.lang = root.dataset.lang = lang;
    document.title = document.querySelector(`article[lang="${lang}"] h1`).textContent + ' · Ride on Quest';
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setLang === lang)));
  }
  let lang;
  try { lang = localStorage.getItem('rq.lang'); } catch (_) {}
  show(lang === 'en' ? 'en' : 'fr');
  buttons.forEach(b => b.addEventListener('click', () => {
    show(b.dataset.setLang);
    try { localStorage.setItem('rq.lang', b.dataset.setLang); } catch (_) {}
  }));
})();
