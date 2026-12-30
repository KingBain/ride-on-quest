// A casual prompt only. Anyone can see this PIN or open game.html directly.
const PIN = '4567';
// Resolve from this script so both the landing page and old Play links work.
const game = new URL('game.html', document.currentScript.src);
const pin = document.querySelector('#pin');
const error = document.querySelector('#error');

let english = false;
try { english = window.localStorage.getItem('rq.lang') === 'en'; } catch (_) {}
if (english) {
  document.documentElement.lang = 'en';
  document.title = 'Ride on Quest | PIN';
  if (pin.form.id === 'play') {
    pin.placeholder = 'PIN';
    pin.setAttribute('aria-label', 'Enter your four-digit PIN');
  } else {
    document.querySelector('label').textContent = 'Enter your 4-digit PIN';
    document.querySelector('button').textContent = 'Play';
  }
}

pin.addEventListener('input', () => {
  error.textContent = '';
  pin.removeAttribute('aria-invalid');
  if (pin.form.id !== 'play') return;
  pin.value = pin.value.replace(/[^0-9]/g, '');
  if (pin.value.length === PIN.length) pin.form.requestSubmit();
});
pin.form.addEventListener('submit', event => {
  event.preventDefault();
  if (pin.form.id === 'play' && pin.value.length < PIN.length) return;
  if (pin.value !== PIN) {
    pin.setAttribute('aria-invalid', 'true');
    error.textContent = !english
      ? 'NIP incorrect. Réessayez.'
      : 'Incorrect PIN. Try again.';
    pin.value = '';
    pin.focus();
    return;
  }
  pin.value = '';
  if (location.hash === "#montreal") {
    location.assign(new URL("../montreal/", game).href);
    return;
  }
  game.search = location.search;
  game.hash = location.hash;
  if (pin.form.id === 'play') location.assign(game.href);
  else location.replace(game.href);
});
