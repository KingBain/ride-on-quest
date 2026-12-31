// UI languages. Original map and save identifiers remain stable.
(function (root) {
  const LANGS = [{ id: 'fr', n: 'Français' }, { id: 'en', n: 'English' }];
  const KEY = 'rq.lang';
  const tables = { fr: {}, en: {} };
  let lang = 'fr';

  const add = (l, obj) => { Object.assign(tables[l] || (tables[l] = {}), obj); };
  const names = {}, descs = {};
  const addNames = (l, obj) => { Object.assign(names[l] || (names[l] = {}), obj); };
  const addDesc = (l, obj) => { const d = descs[l] || (descs[l] = {}); for (const [k, v] of Object.entries(obj)) d[k] = Object.assign(d[k] || {}, v); };
  const n = ja => (ja != null && names[lang] && names[lang][ja] != null ? names[lang][ja] : names.en?.[ja] ?? ja);
  const NODE_LABEL = { 'トリカラスノ浜': '城下町' };
  const node = id => n(NODE_LABEL[id] || id);
  const desc = (kind, id, ja) => (descs[lang] && descs[lang][kind] && descs[lang][kind][id] != null ? descs[lang][kind][id] : descs.en?.[kind]?.[id] ?? ja);
  const tidy = (s, head) => (lang === 'en' ? (head ? s.replace(/^the\b/, 'The') : s).replace(/\b([Tt])he the\b/g, '$1he') : s);
  const plural = (s, vars) => s.replace(/\{(\w+)\|([^|{}]*)\|([^|{}]*)\}/g, (m, k, one, many) => (vars[k] != null ? `${vars[k]} ${(lang === 'fr' ? Number(vars[k]) < 2 : Number(vars[k]) === 1) ? one : many}` : m));
  const fill = (s, vars) => (vars ? tidy(plural(String(s), vars).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m)), /^\{/.test(String(s))) : String(s));
  const cap = s => (lang === 'en' && typeof s === 'string' ? s.replace(/^the\b/, 'The') : s);
  function t(key, vars) {
    const s = tables[lang] && tables[lang][key] != null ? tables[lang][key] : tables.en[key] != null ? tables.en[key] : key;
    return fill(s, vars);
  }
  const ordinal = n => lang === 'en' ? `${n}${(n % 100 >= 11 && n % 100 <= 13) ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}` : Number(n) === 1 ? '1er' : t('race.place', { n });
  const has = (key, l = lang) => !!(tables[l] && tables[l][key] != null);
  const saved = storage => { try { const v = storage.getItem(KEY); return LANGS.some(x => x.id === v) ? v : null; } catch (_) { return null; } };
  const guess = () => 'fr';
  function set(l) { if (LANGS.some(x => x.id === l)) lang = l; return lang; }
  function save(storage, l) { set(l); try { storage.setItem(KEY, lang); } catch (_) {} }

  function apply(el) {
    if (!el || !el.querySelectorAll) return;
    const each = (attr, fn) => el.querySelectorAll(`[${attr}]`).forEach(n => fn(n, n.getAttribute(attr)));
    each('data-i18n', (n, k) => { n.textContent = t(k); });
    each('data-i18n-ph', (n, k) => n.setAttribute('placeholder', t(k)));
    each('data-i18n-title', (n, k) => n.setAttribute('title', t(k)));
    if (el.documentElement) el.documentElement.lang = lang;
  }
  const keys = l => Object.keys(tables[l] || {});
  const missing = l => keys('en').filter(k => !has(k, l));

  const api = { LANGS, KEY, add, addNames, addDesc, n, node, desc, cap, t, ordinal, has, saved, guess, set, save, apply, keys, missing, get lang() { return lang; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else {
    (root.RQ = root.RQ || {}).i18n = api;
    // A shared language follows the rider between the PIN, guides and worlds.
    // Older Montréal saves may only have a world-specific preference.
    try {
      set(saved(root.localStorage) || (root.RQ.experiment && saved(root.RQ.experiment.storage())) || guess());
    } catch (_) {}
  }
})(typeof window !== 'undefined' ? window : globalThis);
