// Register a public PKCE client for this deployment. Never add a client secret.
(() => {
  const clientId = 'B8F55CA73C464C1F817517E63813A846';
  // Clear this override when switching to a registered multi-user callback.
  const personalRedirect = 'https://personal.fitnesssyncer.com/';
  const callback = new URL('fitnesssyncer.html', location.href).href;
  const issuer = 'https://www.fitnesssyncer.com';
  const api = 'https://api.fitnesssyncer.com/api/';
  const scope = 'notebook_activity_write';
  // Deliberately outside rq.* (included in game backups).
  const key = 'velo514.fs.' + callback + '.' + clientId;
  const pending = key + '.pending';
  const enabled = !!clientId && window.isSecureContext && !!crypto.subtle;
  const encode = bytes => btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  const random = () => encode(crypto.getRandomValues(new Uint8Array(32)));
  const lock = fn => navigator.locks ? navigator.locks.request(key, fn) : fn();

  function account() {
    if (!enabled) return null;
    try {
      return JSON.parse(sessionStorage.getItem(key) || localStorage.getItem(key));
    } catch { return null; }
  }

  async function connect(remember) {
    if (!enabled || account()) throw Error('Unavailable');
    const verifier = random(), state = random();
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    sessionStorage.setItem(pending, JSON.stringify({ verifier, state, remember, time: Date.now() }));
    const params = new URLSearchParams({ client_id: clientId, redirect_uri: personalRedirect || callback,
      response_type: 'code', scope, state, code_challenge: encode(new Uint8Array(digest)),
      code_challenge_method: 'S256' });
    const url = issuer + '/api/oauth/authorize?' + params;
    if (personalRedirect) return url;
    location.assign(url);
  }

  async function post(path, body, headers = {}) {
    const res = await fetch(api + path, { method: 'POST', body, headers, redirect: 'error',
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw Error('FitnessSyncer ' + res.status);
    return res;
  }

  async function exchange(grant, remember, id) {
    const body = new URLSearchParams({ client_id: clientId, redirect_uri: personalRedirect || callback, ...grant });
    const data = await (await post('oauth/access_token', body)).json();
    if (!data.access_token || !data.refresh_token || (data.scope && !data.scope.split(' ').includes(scope))) {
      throw Error('Activity permission required');
    }
    const entry = { id, remember, refresh: data.refresh_token, access: data.access_token,
      expires: Date.now() + Number(data.expires_in) * 1000 };
    (remember ? localStorage : sessionStorage).setItem(key, JSON.stringify(entry));
    return entry;
  }

  async function finish(returnUrl) {
    const url = new URL(returnUrl);
    const params = new URLSearchParams(url.search);
    url.search = '';
    if (url.href !== (personalRedirect || callback)) throw Error('Unexpected return URL');
    const request = JSON.parse(sessionStorage.getItem(pending));
    sessionStorage.removeItem(pending);
    const code = params.get('code');
    if (!enabled || !request || Date.now() - request.time > 600000 ||
        params.get('state') !== request.state || (params.has('iss') && params.get('iss') !== issuer) ||
        params.has('error') || !code || code === 'error') throw Error('Invalid authorization');
    await lock(() => {
      if (account()) throw Error('Already connected');
      return exchange({ grant_type: 'authorization_code', code, code_verifier: request.verifier },
        request.remember, random());
    });
  }

  const disconnect = () => lock(async () => {
    const current = account();
    if (!current) return;
    (current.remember ? localStorage : sessionStorage).removeItem(key);
    await post('oauth/revoke_token', new URLSearchParams({ client_id: clientId,
      token: current.refresh, token_type_hint: 'refresh_token' }));
  });

  // Re-read under the lock because FitnessSyncer rotates refresh tokens.
  const upload = (id, bundle) => lock(async () => {
    let current = account();
    if (!id || current?.id !== id) throw Error('Account changed');
    if (!(current.expires > Date.now() + 60000)) {
      current = await exchange({ grant_type: 'refresh_token', refresh_token: current.refresh },
        current.remember, id);
    }
    const form = new FormData();
    form.append('file', bundle.activity, bundle.filename);
    const response = await post('providers/sources/notebook/items/upload', form,
      { Authorization: 'Bearer ' + current.access });
    if (!(await response.json()).items?.length) throw Error('No activity imported');
  });

  if (location.pathname.endsWith('/fitnesssyncer.html')) {
    const back = new URL('game.html', callback);
    const returnUrl = location.href;
    history.replaceState(null, '', callback);
    finish(returnUrl).catch(() => { back.hash = 'fitnesssyncer-error'; }).finally(() => location.replace(back.href));
  } else if (window.RQ?.platform?.kind === 'web' && enabled) {
    RQ.fitnessSyncer = { connect, disconnect, upload, finishPersonal: personalRedirect ? finish : null, status() {
      const current = account();
      return current && { id: current.id, remember: current.remember };
    } };
  }
})();
