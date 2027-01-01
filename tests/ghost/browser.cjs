const {chromium} = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:844,height:390},ignoreHTTPSErrors:true});
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e); });
    await page.goto(process.env.RQ_TEST_ORIGIN+'/?world=montreal');
    await page.fill('#pin','4567');
    await page.waitForSelector('.mt-race');
    const signIn = page.locator('.mt-ghost-login');
    assert.equal(await signIn.textContent(), 'Se connecter à Vélo 514');
    await page.click('#b-settings');
    await page.click('#ride-server summary');
    await page.fill('#share-url',process.env.RQ_TEST_URL);
    await page.click('summary[data-i18n="set.legacy"]');
    await page.fill('#ride-key',process.env.RQ_TEST_KEY);
    const health = page.waitForResponse(r=>r.url().endsWith('/health') && r.request().method()==='GET');
    await page.click('#ride-connect');
    assert.equal((await health).status(),200);
    await page.waitForSelector('#ride-logout:visible');
    assert.equal(await page.isVisible('#ride-login'),false);
    await page.click('#settings-close');
    assert.equal(await signIn.textContent(), 'Connexion active · Réglages');
    await page.click('.mt-race');
    const opponents = page.waitForResponse(r=>r.url().includes('/races?') && r.request().method()==='GET');
    await page.evaluate(()=>window.__rq.startRace());
    assert.equal((await opponents).status(),200);
    await page.waitForSelector('.r-rank');
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
