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
    const response = await request('token',{method:'POST',body:new URLSearchParams({
      grant_type:'authorization_code',code:query.get('code'),client_id:flow.client_id,
      code_verifier:flow.verifier,redirect_uri:callback
    })});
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
    const audiences = t => Array.isArray(t.aud) ? t.aud : [t.aud];
    const validTime = t => Number.isFinite(t.exp) && t.exp>now && Number.isFinite(t.iat) && t.iat<=now+60 &&
      (t.nbf===undefined || (Number.isFinite(t.nbf) && t.nbf<=now));
    const validId = id && id.iss===issuer && validTime(id) && id.nonce===flow.nonce &&
      typeof id.sub==='string' && id.sub && audiences(id).includes(flow.client_id) &&
      (id.azp===flow.client_id || (audiences(id).length===1 && id.azp===undefined));
    report(['Jeton ID et nonce','ID token and nonce'],validId?yes:no);
    report(['Signature RS256 (accès)','Access signature RS256'],access?yes:no);
    if (!access) return message('Jeton opaque ou signature non vérifiée','Opaque token or unverified signature');
    const aud = audiences(access);
    const scopes = access.scope ?? access.scopes;
    const hasScope = Array.isArray(scopes) ? scopes.includes('openid') : typeof scopes==='string' && scopes.split(' ').includes('openid');
    report(['Émetteur attendu','Expected issuer'],access.iss===issuer?yes:no);
    report(['Dates valides','Valid timestamps'],validTime(access)?yes:no);
    if (Number.isFinite(access.exp) && Number.isFinite(access.iat)) {
      const ttl = Math.round((access.exp-access.iat)/60)+' min';
      report(['Durée de vie','Token lifetime'],[ttl,ttl]);
    }
    report(['Même sujet que le jeton ID','Subject matches ID token'],validId && access.sub===id.sub?yes:no);
    report(['Portée openid','openid scope'],hasScope?yes:no);
    report(['Audience du client','Client audience'],aud.includes(flow.client_id)?yes:no);
    const ghost = aud.some(a=>['https://ghosts.velo514.bainer.ca','https://ghosts.velo514.bainer.ca/index.php'].includes(a));
    report(['Audience URL des fantômes','Ghost URL audience'],ghost?yes:no);
    message('Diagnostic terminé · accès API non testé','Diagnostic complete · API access untested');
  } catch { message(...phase); }
})();
