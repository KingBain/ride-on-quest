// Run with the local Pages server URL and a disposable screenshot directory.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const [base, out] = process.argv.slice(2);
fs.mkdirSync(out, {recursive:true});

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    for (const lang of ['en','fr']) {
      const p = await browser.newPage({viewport:{width:355,height:768},isMobile:true,hasTouch:true});
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      p.on('response', r => { if (r.status()>=400) errors.push(r.url()); });
      p.on('request', r => { if (/\/hero3d|\/assets\/hero\/(?!cyclists\/)/.test(r.url())) errors.push(r.url()); });
      await p.goto(base+'/?world=montreal');
      await p.evaluate(lang => {
        localStorage.setItem('rq.lang',lang);
        localStorage.setItem('rq.montreal.tour.v1.rq.settings',JSON.stringify({rideHero:'wizard',cyclist:null}));
      },lang);
      await p.fill('#pin','4567');
      await p.click('.mt-title .gold');
      assert.equal(await p.locator('.mt-riders .mt-nav button').count(),1);
      assert.equal(await p.locator('.mt-card').count(),4);
      assert.ok(await p.locator('.mt-card').first().evaluate(el => el.classList.contains('chosen')));
      await p.screenshot({path:out+'/'+lang+'.png'});
      for (const id of ['uni','single','office','cargo']) {
        const name = await p.evaluate(id=>RQ.cyclists.names[id],id);
        await p.getByRole('button',{name,exact:true}).click();
        assert.equal(await p.evaluate(()=>JSON.parse(RQ.experiment.storage().getItem('rq.settings')).cyclist),id);
        if (id!=='cargo') {
          await p.locator('.course-foot button').first().click();
          await p.locator('.mt-riders').waitFor({timeout:3000});
        }
      }
      if (lang==='en') {
        await p.setViewportSize({width:844,height:390});
        await p.click('.go-btn');
        await p.click('.ask-sim');
        await p.waitForFunction(()=>window.__rq.ride?.ridden>1 && window.__rq.scene);
        assert.ok(await p.evaluate(()=>!!__rq.scene.getObjectByName('player-cyclist')));
        await p.evaluate(()=>{ __rq.ride.clock=190; });
        const art = p.locator('.hero-side img');
        await art.waitFor();
        assert.match(await art.getAttribute('src'),/cyclists\/cargo-/);
        await p.screenshot({path:out+'/battle.png'});
        assert.deepEqual(await p.evaluate(()=>__rq.errors),[]);
      }
      assert.deepEqual(errors,[]);
      console.log(lang+' cyclist menu passed');
      await p.close();
    }
  } finally { await browser.close(); }
})();
