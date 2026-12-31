const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '../ride-on-quest/play/renderer');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const I = require(path.join(root, 'i18n/i18n.js'));
for (const lang of ['en', 'fr']) {
  require(path.join(root, 'i18n', lang));
  require(path.join(root, 'i18n/names.' + lang));
}

test('French by default, including legacy settings and unavailable storage', () => {
  function boot(value, world) {
    const window = { navigator: { language: 'en-CA' },
      localStorage: { getItem() { if (value instanceof Error) throw value; return value; } },
      RQ: { experiment: { storage: () => ({ getItem: () => world }) } } };
    vm.runInNewContext(read('i18n/i18n.js'), { window });
    return window.RQ.i18n.lang;
  }
  assert.deepEqual(I.LANGS.map(l => l.id), ['fr', 'en']);
  for (const value of [undefined, 'ja', 'unknown', new Error()]) assert.equal(boot(value), 'fr');
  assert.equal(boot('en'), 'en');
  assert.equal(boot(undefined, 'en'), 'en');
  assert.equal(boot('fr', 'en'), 'fr');
});

test('both catalogues cover the game shell and interpolate the same variables', () => {
  const html = read('game.html');
  assert.doesNotMatch(html, /i18n\/ja\.js|lang-pick|value="ja"/);
  assert.deepEqual(I.keys('fr').sort(), I.keys('en').sort());
  for (const [, key] of html.matchAll(/data-i18n(?:-ph|-title)?="([^"]+)"/g)) assert.ok(I.has(key, 'fr'), key);
  function vars(lang, key) {
    I.set(lang);
    const text = I.t(key);
    assert.doesNotMatch(text, /[ぁ-ん一-龯]/u, key);
    return [...text.matchAll(/\{(\w+)/g)].map(m => m[1]).sort();
  }
  for (const k of I.keys('en')) assert.deepEqual(vars('fr', k), vars('en', k), k);
});

test('race ranks, plural forms, rider names and backup errors follow the game language', () => {
  for (const [lang, rank, name, lap] of [['fr', '1er', 'Guerrier', 'tours'], ['en', '1st', 'Warrior', 'laps']]) {
    I.set(lang);
    assert.equal(I.ordinal(1), rank);
    assert.equal(I.n('戦士'), name);
    assert.ok(I.t('race.title', { laps: 2 }).includes('2 ' + lap));
    const window = { RQ: { i18n: I } };
    vm.runInNewContext(read('platform/backup.js'), { window });
    assert.throws(() => window.RQ.backup.parse(''), { message: I.t('backup.empty') });
  }
});

test('French dialogue covers every speaker, effect and line in English', () => {
  function shape(data) {
    if (typeof data === 'string') return [data.match(/^[→＃]/)?.[0], ...data.matchAll(/\{\w+\}/g)].map(x => x?.[0]);
    if (Array.isArray(data)) return data.map(shape);
    return Object.fromEntries(Object.entries(data).map(([k,v]) => [k, shape(v)]));
  }
  for (const table of ['talks', 'npclines', 'pacerlines']) {
    const load = lang => require(path.join(root, 'i18n', table + '.' + lang))[lang.toUpperCase()];
    assert.deepEqual(shape(load('fr')), shape(load('en')), table);
  }
});
