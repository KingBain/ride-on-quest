// Start the Pages server. Pass its URL and a disposable screenshot directory.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const [base,out]=process.argv.slice(2);
fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const p=await browser.newPage({viewport:{width:844,height:390}}),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250));});
    p.setDefaultTimeout(45000);
    await p.goto(base+'/?world=montreal');
    await p.evaluate(()=>localStorage.setItem('rq.lang','en'));
    await p.fill('#pin','4567');
    await p.locator('.mt-title').waitFor();
    assert.equal(await p.locator('.mt-title button').count(),2);
    await p.getByText('Island network · 11 routes').click();
    await p.getByRole('button',{name:'Unicyclist'}).click();
    await p.locator('.mt-map').click({position:await p.locator('.mt-map').evaluate(e=>({x:e.clientWidth*71/1600,y:e.clientHeight*143/720}))});
    assert.equal(await p.locator('.mt-area').innerText(),'Senneville');
    await p.locator('.side-btn.l').click();
    await p.screenshot({path:out+'/start.png'});
    await p.locator('.go-btn').click();
    await p.locator('.ask-sim').click();
    await p.waitForFunction(()=>window.__rq?.ride?.ridden>1&&window.__rq?.scene);
    const state=await p.evaluate(()=>{
      const r=__rq.ride;
      return [r.road,r.dir,r.goal>117000,r.total===Infinity];
    });
    assert.deepEqual(state,[14,-1,true,true]);
    await p.screenshot({path:out+'/west.png'});
    await p.evaluate(()=>{const r=__rq.ride;r.ridden=r.goal-2;});
    await p.locator('.ride3d').waitFor({state:'detached'});
    await p.setViewportSize({width:390,height:844});
    assert.equal(await p.locator('.report .back').innerText(),'Main menu');
    assert.equal(await p.locator('.report .again').innerText(),'Ride again');
    assert.equal(await p.locator('.report .brand [role=img]').getAttribute('aria-label'),'Unicyclist');
    await p.locator('.report .back').click();
    await p.locator('.mt-title').waitFor();
    assert.deepEqual(errors,[]);
    console.log('Tour entry, reverse start, distance HUD and simulated finish passed');
  } finally { await browser.close(); }
})();
