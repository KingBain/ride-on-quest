import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import share from '../../../ride-on-quest/play/renderer/platform/sharecore.js';
import cfg from '../../../ride-on-quest/play/renderer/game/sharecfg.js';
import ghost from '../../../ride-on-quest/play/renderer/game/ghost.js';
import race from '../../../ride-on-quest/play/renderer/game/race.js';
import RN from '../../../ride-on-quest/play/renderer/game/roadnet.js';
import {createIsland} from '../../../ride-on-quest/play/montreal/island.mjs';

const {net,map} = createIsland(RN);
const course = map.courses.find(c => c.id === 'canal');
const run = race.runner(net,course,1,()=>190,{name:'Émile',hero:'monk'}).ghost;
const query = {net:net.version,course:course.id,laps:1,near:run.sec};
function client() {
  let keys = {};
  return share.create({store:{load:()=>keys,save:value=>{keys=value;}}});
}

test('remote sharing requires explicit selection and connection', async () => {
  const url = 'https://api.example.org/rides/index.php';
  assert.equal(share.baseUrl(url+'/'),url);
  for (const bad of ['http://example.org','https://a:b@host','https://host/?q','https://host/#part']) {
    assert.equal(share.baseUrl(bad),null);
  }
  const old = {shareUrl:url,shareAuto:true};
  cfg.migrate(old);
  assert.equal(old.shareUrl,'');
  assert.equal(old.shareAuto,false);
  assert.equal(await client().upload(url,run),null);
});

test('Montréal road IDs survive replay and a full race field', () => {
  const other = ghost.fromServer(net, JSON.parse(JSON.stringify(run)));
  assert.deepEqual(other.route.map(r=>r[0]),course.roads);
  const field = race.pickField({net,course,laps:1,mineTime:run.sec,imported:[other]});
  assert.equal(field.length,9);
  assert.equal(field[0].kind,'imported');
  assert.ok(field.every(g=>g.course===course.id && ghost.valid(net,g)));
  assert.ok(Number.isFinite(ghost.positionAt(net,other,100).lat));
});

const {RQ_TEST_URL:base,RQ_TEST_KEY:key,RQ_TEST_ORIGIN:origin} = process.env;
test('two clients against a disposable HTTPS API', {skip:!base}, async t => {
  assert.ok(key && origin && base.startsWith('https://'));
  const http = globalThis.fetch;
  globalThis.fetch = (url,init={})=>http(url,{...init,headers:{origin,...init.headers}});
  const a = client(), b = client();
  t.after(async()=>{try {await a.revokeAll(base)} finally {globalThis.fetch=http}});
  const preflight = await fetch(base+'/ghosts',{method:'OPTIONS',headers:{'access-control-request-method':'POST','access-control-request-headers':'x-ride-key,content-type'}});
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
  assert.match(preflight.headers.get('access-control-allow-headers'),/x-ride-key/i);
  assert.equal((await fetch(base+'/health',{headers:{origin:'https://other.invalid'}})).status,403);
  assert.equal((await fetch(base+'/health')).status,401);
  assert.equal(await share.connect(base,key),true);
  const headers={'x-ride-key':key,'content-type':'application/json'};
  assert.equal((await fetch(base+'/ghosts',{method:'POST',headers,body:'{}'})).status,422);
  const netId = randomBytes(8).toString('hex');
  const q = {...query,net:netId};
  const ride = {...run,net:netId,race:undefined,hr:147};
  const saved = await a.upload(base,ride);
  assert.ok(saved);
  assert.deepEqual(await a.fetchGhosts(base,q),[]);
  assert.deepEqual(await b.fetchGhosts(base,{...q,side:'left'}),[]);
  const [other] = await b.fetchGhosts(base,{...q,side:'right'});
  assert.equal(other.name,run.name);
  assert.ok(!('hr' in other) && !('key' in other));
  assert.equal((await fetch(base+'/ghosts/'+other.id,{method:'DELETE',headers})).status,403);
  for (const power of [190,140]) {
    const g=race.runner(net,course,1,()=>power).ghost;
    assert.ok(await a.upload(base,{...g,net:netId}));
  }
  assert.equal((await b.fetchGhosts(base,q)).length,1);
  assert.equal((await b.fetchRaces(base,q))[0].race.time,run.sec);
  assert.deepEqual(await b.fetchRaces(base,{...q,laps:2}),[]);
  assert.deepEqual(await a.revokeAll(base),{deleted:3,failed:0});
  assert.deepEqual(await b.fetchRaces(base,q),[]);
});
