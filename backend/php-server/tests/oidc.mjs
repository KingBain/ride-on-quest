// Run only against the disposable CI database, with the legacy key still configured.
import assert from 'node:assert/strict';
const {RQ_TEST_URL:base,RQ_TEST_ORIGIN:origin,RQ_TEST_KEY:key} = process.env;
const get = (path,headers={}) => fetch(base+path,{headers,redirect:'manual'});
assert.equal((await get('/health',{'x-ride-key':key})).status,401);
assert.equal((await get('/login?game=https://other.invalid')).status,403);
const login=await get('/login?game='+encodeURIComponent(origin));
assert.equal(login.status,302);
const url=new URL(login.headers.get('location'));
assert.equal(url.origin,'https://auth.bainer.ca');
assert.equal(url.searchParams.get('code_challenge_method'),'S256');
assert.match(url.searchParams.get('code_challenge'),/^[A-Za-z0-9_-]{43}$/);
assert.equal(url.searchParams.has('client_secret'),false);
const cookie=login.headers.getSetCookie().at(-1).split(';')[0];
assert.equal((await get('/callback?code=test&state=wrong',{cookie})).status,400);
const headers={'x-ghost-session':'a'.repeat(64),origin};
assert.equal((await get('/health',headers)).status,200);
assert.equal((await fetch(base+'/logout',{method:'POST',headers})).status,204);
assert.equal((await get('/health',headers)).status,401);
