const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync('ride-on-quest/play/renderer/platform/fitnesssyncer.js', 'utf8');
const page = 'https://example.org/play/renderer/game.html';
function storage() {
  const items = new Map();
  return { getItem: k => items.get(k) ?? null, setItem: (k,v) => items.set(k,v),
    removeItem: k => items.delete(k), clear: () => items.clear() };
}

function browser(personal = false) {
  const sessionStorage = storage(), localStorage = storage(), requests = [];
  let next;
  function load(url = page) {
    const location = new URL(url);
    location.assign = location.replace = href => { next = new URL(href); };
    const RQ = { platform: { kind: 'web' } };
    const context = { RQ, location, crypto, btoa, sessionStorage, localStorage,
      URL, URLSearchParams, TextEncoder, AbortSignal, FormData, navigator: {},
      history: { replaceState() {} }, isSecureContext: true,
      async fetch(url, {body, headers}) {
        requests.push({url,body,headers});
        return Response.json(url.endsWith('/upload') ? { items: [{}] } :
          { access_token: 'access', refresh_token: 'refresh', expires_in: 0 });
      } };
    context.window = context;
    const script = personal ? source : source.replace(/const personalRedirect = .*?;/, "const personalRedirect = '';");
    vm.runInNewContext(script, context);
    return RQ.fitnessSyncer;
  }
  async function login(remember, badState = false) {
    await load().connect(remember);
    const grant = next.searchParams;
    assert.equal(grant.get('scope'), 'notebook_activity_write');
    const callback = new URL(grant.get('redirect_uri'));
    callback.search = new URLSearchParams({ code: 'example', state: badState ? 'bad' : grant.get('state') });
    load(callback.href);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(next.hash, badState ? '#fitnesssyncer-error' : '');
    if (!badState) {
      const verifier = requests[0].body.get('code_verifier');
      assert.equal(require('node:crypto').createHash('sha256').update(verifier).digest('base64url'),
        grant.get('code_challenge'));
      assert.equal(requests[0].body.has('client_secret'), false);
    }
  }
  return { load, login, requests, sessionStorage };
}

test('reject mismatched callback state before token exchange', async () => {
  const b = browser();
  await b.login(false, true);
  assert.equal(b.requests.length, 0);
});
test('tab-only connection does not survive clearing session storage', async () => {
  const b = browser();
  await b.login(false);
  assert.ok(b.load().status());
  b.sessionStorage.clear();
  assert.equal(b.load().status(), null);
});
test('remember, refresh, upload only to the original account and disconnect', async () => {
  const b = browser();
  await b.login(true);
  b.sessionStorage.clear();
  const sync = b.load();
  await assert.rejects(sync.upload('changed', {}));
  await sync.upload(sync.status().id, { activity: new Blob(['fit']), filename: 'ride.fit' });
  assert.equal(b.requests[1].body.get('grant_type'), 'refresh_token');
  assert.ok(b.requests[2].url.endsWith('/sources/notebook/items/upload'));
  assert.equal(b.requests[2].body.get('file').name, 'ride.fit');
  assert.equal(b.requests[2].headers.Authorization, 'Bearer access');
  await sync.disconnect();
  assert.ok(b.requests[3].url.endsWith('/revoke_token'));
  assert.equal(sync.status(), null);
});

test('personal flow validates the pasted URL and uses the registered redirect throughout', async () => {
  const b = browser(true);
  const sync = b.load();
  const grant = new URL(await sync.connect(true)).searchParams;
  const redirect = 'https://personal.fitnesssyncer.com/';
  assert.equal(grant.get('redirect_uri'), redirect);
  const query = '?code=example&state=' + grant.get('state');
  await assert.rejects(sync.finishPersonal('https://example.org/' + query));
  assert.equal(b.requests.length, 0);
  await sync.finishPersonal(redirect + query);
  await assert.rejects(sync.finishPersonal(redirect + query));
  b.sessionStorage.clear();
  const restored = b.load();
  await restored.upload(restored.status().id, { activity: new Blob(['fit']), filename: 'ride.fit' });
  for (const request of b.requests.slice(0, 2)) assert.equal(request.body.get('redirect_uri'), redirect);
});
