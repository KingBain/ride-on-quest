// Standalone diagnostic. No game state, analytics, API calls to ghosts or persisted tokens.
(async () => {
  'use strict';
  const callback = 'https://kingbain.github.io/ride-on-quest/play/auth-callback.html';
  const issuer = 'https://auth.bainer.ca';
  const oidc = issuer + '/module.php/oidc/';
  const slot = 'velo.oidc.diagnostic.v1';
  const query = new URLSearchParams(location.search);
  const returning = !!(location.search || location.hash);
  if (returning) history.replaceState(null, '', location.pathname);
  const el = id => document.getElementById(id);
  let en = false;
  const rows = [];
  let status = ['', ''];
  const tr = pair => pair[en ? 1 : 0];
  const yes = ['Oui','Yes'], no = ['Non','No'];
  function render() {
    document.documentElement.lang = en ? 'en' : 'fr';
    el('lang').textContent = en ? 'FR' : 'EN';
    el('heading').textContent = tr(['Diagnostic PKCE','PKCE diagnostic']);
    el('intro').textContent = tr(['Connexion de test avec Bainer Auth. Aucun fantôme ne sera envoyé.', 'Test sign-in with Bainer Auth. No ghosts will be uploaded.']);
    el('note').textContent = tr(['Partagez uniquement les résultats ci-dessus. Aucun jeton ni identifiant personnel affiché.', 'Share only the results above. Tokens and personal identifiers are hidden.']);
    el('start').textContent = tr(['Tester la connexion','Test sign-in']);
    el('status').textContent = tr(status);
    el('results').replaceChildren();
    for (const [name,value] of rows) {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = tr(name);
      dd.textContent = tr(value);
      el('results').append(dt,dd);
    }
  }
  function message(fr,english) { status = [fr,english]; render(); }
  function report(label,value) { rows.push([label,value]); render(); }
  el('lang').onclick = () => { en = !en; render(); };
  el('client').value = '_68b651998f3f4b093f51b7cc582f1b2156cac0d266';
  const encode = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  const random = () => encode(crypto.getRandomValues(new Uint8Array(32)));
  const bytes = value => new TextEncoder().encode(value);
  const decode = value => Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')), c => c.charCodeAt(0));
  const json = value => JSON.parse(new TextDecoder().decode(decode(value)));
  const request = (path,init={}) => fetch(oidc + path, {
    ...init, credentials:'omit', cache:'no-store', redirect:'error', signal:AbortSignal.timeout(15000)
  });
  render();
  if (location.origin + location.pathname !== callback || window.top !== window.self) {
    return message('Ouvrez la page officielle directement.','Open the official page directly.');
  }
  if (!returning) {
    el('setup').hidden = false;
    el('start').onclick = async () => {
      const client_id = el('client').value.trim();
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(client_id)) return message('Identifiant invalide','Invalid client ID');
      try {
        el('start').disabled = true;
        const verifier = random(), state = random(), nonce = random();
        const challenge = encode(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(verifier))));
        sessionStorage.setItem(slot,JSON.stringify({state,nonce,verifier,client_id,en,expires:Date.now()+300000}));
        location.assign(oidc+'authorization?'+new URLSearchParams({
          client_id,redirect_uri:callback,response_type:'code',scope:'openid',state,nonce,
          code_challenge:challenge,code_challenge_method:'S256'
        }));
      } catch {
        el('start').disabled = false;
        message('Vérifiez le stockage de session.','Check session storage availability.');
      }
    };
    return;
  }
  let phase = ['Session absente ou expirée','Missing or expired session'];
  try {
    const flow = JSON.parse(sessionStorage.getItem(slot));
    sessionStorage.removeItem(slot);
    if (!flow || !(flow.expires > Date.now()) || !flow.state || query.get('state') !== flow.state) throw Error();
    en = flow.en;
    report(['État vérifié','State verified'],yes);
    if (query.has('error') || !query.get('code')) return message('Connexion annulée ou refusée','Sign-in cancelled or denied');
    phase = ['Échange impossible (réseau ou CORS)','Exchange unavailable (network or CORS)'];
    message('Vérification…','Checking…');
    const sent = Date.now();
    const response = await request('token',{method:'POST',body:new URLSearchParams({
      grant_type:'authorization_code',code:query.get('code'),client_id:flow.client_id,
      code_verifier:flow.verifier,redirect_uri:callback
    })});
    const received = Date.now();
    const serverDate = Date.parse(response.headers.get('Date'));
    report(['Réponse CORS','CORS response'],yes);
    phase = ['Réponse de jeton invalide','Invalid token response'];
    const tokens = await response.json();
    if (!response.ok || !tokens.access_token) {
      const error = ['invalid_client','invalid_grant','invalid_request','unauthorized_client'].includes(tokens.error) ? tokens.error : 'HTTP '+response.status;
      return message('Échec PKCE · '+error,'PKCE failed · '+error);
    }
    report(['Échange S256 sans secret','S256 exchange without secret'],yes);
    phase = ['Clés inaccessibles (réseau ou CORS)','Keys unavailable (network or CORS)'];
    const jwks = await request('jwks');
    if (!jwks.ok) throw Error();
    const {keys} = await jwks.json();
    async function verified(token) {
      try {
        const parts = token.split('.');
        if (parts.length !== 3) return null;
        const [head,body,sig] = parts, h = json(head);
        if (h.alg !== 'RS256' || h.crit) return null;
        const matches = keys.filter(k=>k.kty==='RSA' && (!k.use || k.use==='sig') &&
          (!k.alg || k.alg==='RS256') && (h.kid === undefined || k.kid===h.kid));
        if (matches.length !== 1) return null;
        const key = await crypto.subtle.importKey('jwk',matches[0],{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
        if (await crypto.subtle.verify(key.algorithm.name,key,decode(sig),bytes(head+'.'+body))) return json(body);
      } catch { /* Never display provider data or exceptions. */ }
      return null;
    }
    phase = ['Vérification impossible','Unable to check claims'];
    const access = await verified(tokens.access_token), id = await verified(tokens.id_token);
    const now = Math.floor(Date.now()/1000);
    const unavailable = ['Indisponible','Unavailable'];
    const missing = ['Absent','Missing'];
    const same = text => [text,text];
    const seconds = n => (n > 0 ? '+' : '') + n + ' s';
    const present = value => typeof value === 'string' && value.length > 0;
    const audiences = t => Array.isArray(t.aud) ? t.aud : [t.aud];
    // Date may be hidden by CORS. Signed iat estimates issuance time, not an exact clock reading.
    const fromHeader = Number.isFinite(serverDate);
    const reference = fromHeader ? serverDate : (access?.iat ?? id?.iat) * 1000;
    const offset = Math.round((reference - (sent + received)/2)/1000);
    report(['Serveur − navigateur (estimé)','Server − browser (estimate)'],
      Number.isFinite(offset) ? same(seconds(offset) + (fromHeader ? ' (HTTP Date)' : ' (iat)')) : unavailable);

    function inspect(t, isId) {
      const row = (fr,english,value) => report(
        [(isId?'ID':'Accès')+' · '+fr,(isId?'ID':'Access')+' · '+english],value);
      row('Signature RS256','RS256 signature',t ? yes : missingToken(isId) ? missing : no);
      if (!t) return;
      row('Émetteur attendu','Expected issuer',t.iss === issuer ? yes : no);
      // Match the original diagnostic thresholds. Show signed seconds relative to the browser.
      for (const [claim,fr,english,ok] of [
        ['iat','Émission','Issued at',t.iat <= now+60],
        ['nbf','Début','Not before',t.nbf <= now],
        ['exp','Expiration','Expiry',t.exp > now]
      ]) {
        const value = t[claim];
        const result = value === undefined ? (claim==='nbf' ? ['Facultatif, absent','Optional, absent'] : missing)
          : !Number.isFinite(value) ? ['Invalide','Invalid']
          : (ok ? yes : no).map(label => label+' ('+seconds(Math.round(value-now))+')');
        row(fr+' ('+claim+')',english+' ('+claim+')',result);
      }
      if (Number.isFinite(t.exp) && Number.isFinite(t.iat)) {
        row('Durée','Lifetime',same(Math.round((t.exp-t.iat)/60)+' min'));
      }
      const aud = audiences(t);
      const client = aud.includes(flow.client_id);
      const ghost = aud.some(a=>['https://ghosts.velo514.bainer.ca','https://ghosts.velo514.bainer.ca/index.php'].includes(a));
      const classes = [];
      if (client) classes.push(['Client','Client']);
      if (ghost) classes.push(['URL fantômes','Ghost URL']);
      if (new Set(aud.filter(present)).size > classes.length) classes.push(['Autre','Other']);
      row('Audience','Audience',classes.length ? [0,1].map(i=>classes.map(c=>c[i]).join(' + ')) : missing);
      if (isId) {
        row('Nonce identique','Nonce matches',!present(t.nonce) ? missing : t.nonce===flow.nonce ? yes : no);
        row('Partie autorisée','Authorized party',t.azp===undefined && aud.length===1 ?
          ['Facultatif, absent','Optional, absent'] : t.azp===flow.client_id ? yes : no);
      } else {
        const scopes = t.scope ?? t.scopes;
        const list = typeof scopes==='string' ? scopes.split(' ') : scopes;
        row('Portée openid','openid scope',Array.isArray(list) && list.includes('openid') ? yes : no);
      }
    }
    function missingToken(isId) { return !(isId ? tokens.id_token : tokens.access_token); }
    inspect(access,false);
    inspect(id,true);
    report(['Même sujet (sub)','Subjects match (sub)'],
      !present(id?.sub) || !present(access?.sub) ? unavailable : id.sub===access.sub ? yes : no);
    message('Diagnostic terminé · accès API non testé','Diagnostic complete · API access untested');
  } catch { message(...phase); }
})();
