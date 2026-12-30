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
    const selector=p.locator('.mt-index button');
    assert.equal(await selector.count(),11);
    assert.equal(await selector.getByText('Old Port').count(),0);
    assert.equal(await p.locator('.mt-area').innerText(),'Vieux-Port');
    const boot = await p.evaluate(()=>performance.timeOrigin);
    await p.setViewportSize({width:390,height:844});
    await selector.nth(1).click();
    const go = await p.locator('.go-btn').boundingBox();
    const hunt = await p.locator('.no-monsters:visible').boundingBox();
    assert.ok(go.y+go.height<=hunt.y);
    await p.setViewportSize({width:844,height:390});
    for(let i=0;i<=10;i++){
      await selector.nth(i).click();
      await p.locator('.side-btn.l').click();
      await p.locator('.side-btn.r').click();
      assert.equal(await p.locator('.mt-area').isVisible(),i===0);
      assert.equal(await p.locator('.mt-details strong').innerText(),await p.evaluate(i=>RQ.mapData.courses[i].name,i));
    }
    await selector.nth(1).click();
    assert.equal(await p.evaluate(()=>performance.timeOrigin),boot);
    assert.equal(await p.evaluate(()=>JSON.parse(RQ.experiment.storage().getItem('rq.settings')).cyclist),'uni');
    await p.screenshot({path:out+'/routes.png'});
    await p.locator('.go-btn').click();
    await p.locator('.ask-sim').click();
    await p.waitForFunction(()=>window.__rq?.ride?.ridden>1&&window.__rq?.scene);
    const branch=await p.evaluate(()=>{
      const r=__rq.ride,rd=RQ.ride;
      r.s=r.net.roads[r.road].len-2;
      const exit=rd.choice(r).options.find(o=>r.net.roads[o.road].key==='arts-1');
      if(!exit||!rd.toggle(r,exit.key))throw Error('Missing Atwater turn');
      const before=r.ridden;
      rd.step(r,1,5);
      return [r.net.roads[r.road].key,r.plan.seq.length,r.ridden-before,Math.round(r.goal-before)];
    });
    assert.deepEqual(branch.slice(0,3),['arts-1',3,5]);
    assert.ok(branch[3]>5000&&branch[3]<11000);
    console.log('Atwater turn',branch);
    // Move the camera through the real course-switch path and sample
    // representative sections without waiting for the entire ride.
    for(const [n,leg,offset] of [[1,0,395],[5,2,-268],[3,0,-250],[6,1,380],[4,2,180]]){
      await p.evaluate(([n,leg,offset])=>{
        const c=RQ.mapData.courses[n];
        __rq.switchCourse(c.id,'right');
        const r=__rq.ride;
        r.road=r.net.byName.get(c.roads[leg]);
        r.s=offset<0?r.net.roads[r.road].len+offset:offset;
        r.ridden=r.goal-c.dist+c.roads.slice(0,leg).reduce((s,k)=>s+r.net.roads[r.net.byName.get(k)].len,0)+r.s;
      },[n,leg,offset]);
      await p.waitForFunction(()=>window.__rq?.scene);
      await p.evaluate(()=>new Promise(resolve=>{
        let count=0;function frame(){if(++count>6)resolve();else requestAnimationFrame(frame)}frame();
      }));
      await p.screenshot({path:out+'/route-'+n+'.png'});
      console.log('Rendered route',n);
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})();
